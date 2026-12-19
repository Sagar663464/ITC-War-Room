import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type {
  ColumnKind,
  DetectedColumn,
  ImportSourceType,
  ParsedDataset,
} from '../types/gst';

const FIELD_PATTERNS: Array<{ field: string; patterns: RegExp[] }> = [
  { field: 'Supplier GSTIN', patterns: [/gstin/i, /ctin/i, /supplier.*tax.*id/i] },
  { field: 'Vendor Name', patterns: [/vendor/i, /supplier.*name/i, /trade.*name/i, /party/i] },
  { field: 'Invoice No.', patterns: [/inv.*no/i, /invoice.*num/i, /doc.*no/i, /bill.*no/i] },
  { field: 'Invoice Date', patterns: [/inv.*date/i, /invoice.*dt/i, /doc.*date/i, /bill.*date/i] },
  { field: 'Taxable Value', patterns: [/taxable/i, /base.*val/i, /assessable/i] },
  { field: 'IGST', patterns: [/\bigst\b/i, /integrated.*tax/i] },
  { field: 'CGST', patterns: [/\bcgst\b/i, /central.*tax/i] },
  { field: 'SGST', patterns: [/\bsgst\b/i, /utgst/i, /state.*tax/i] },
  { field: 'Cess', patterns: [/\bcess\b/i] },
  { field: 'Total Tax', patterns: [/total.*tax/i, /itc.*amt/i, /tax.*amount/i] },
  { field: 'Invoice Value', patterns: [/inv.*val/i, /invoice.*value/i, /gross.*val/i, /total.*val/i] },
  { field: 'Place of Supply', patterns: [/pos/i, /place.*supply/i] },
  { field: 'IMS Action', patterns: [/ims/i, /action/i] },
];

export function detectGstField(header: string): string | null {
  const clean = header.trim();
  for (const entry of FIELD_PATTERNS) {
    if (entry.patterns.some((re) => re.test(clean))) {
      return entry.field;
    }
  }
  return null;
}

export function detectColumnKind(header: string, sampleValues: string[]): ColumnKind {
  const h = header.toLowerCase();
  if (/gstin|ctin/.test(h)) return 'gstin';
  if (/inv.*no|invoice.*num|doc.*no|bill.*no|hsn|sac/.test(h)) return 'invoice';
  if (/date|\bdt\b/.test(h)) return 'date';
  if (/tax|igst|cgst|sgst|cess|val|amount|amt|total|rate|delta/.test(h)) return 'currency';

  const nonEmpty = sampleValues.map((v) => v.trim()).filter(Boolean).slice(0, 12);
  if (nonEmpty.length === 0) return 'text';

  const gstinMatches = nonEmpty.filter((v) => /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/i.test(v)).length;
  if (gstinMatches / nonEmpty.length >= 0.7) return 'gstin';

  const numericMatches = nonEmpty.filter((v) => /^-?₹?\s*[\d,]+(\.\d+)?$/.test(v)).length;
  if (numericMatches / nonEmpty.length >= 0.8) return 'currency';

  return 'text';
}

export function inferSourceType(headers: string[]): ImportSourceType {
  const joined = headers.join(' ').toLowerCase();
  if (/ims|action.*status|pending.*action/.test(joined)) return 'ims-extract';
  if (/gstr.*1.*period|filing.*date|itc.*availability|2b/.test(joined)) return 'gstr-2b';
  if (/voucher|ledger|purchase|book/.test(joined)) return 'purchase-register';
  return 'purchase-register';
}

function buildColumns(headers: string[], rows: Record<string, string>[]): DetectedColumn[] {
  return headers.map((header) => ({
    key: header,
    header,
    kind: detectColumnKind(
      header,
      rows.slice(0, 20).map((row) => row[header] ?? ''),
    ),
    matchedField: detectGstField(header),
  }));
}

function normalizeHeaders(rawHeaders: string[]): string[] {
  const seen = new Map<string, number>();
  return rawHeaders.map((raw, idx) => {
    const base = (raw ?? '').toString().trim() || `Column ${idx + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base} (${count + 1})`;
  });
}

export function parseCsvText(
  csvText: string,
  meta: { fileName: string; fileSizeBytes: number; sourceType: ImportSourceType; fileType?: 'csv' | 'sample' },
): ParsedDataset {
  const trimmed = csvText.replace(/^\uFEFF/, '').trim();
  if (!trimmed) {
    throw new Error('The CSV file appears to be empty.');
  }

  const result = Papa.parse<string[]>(trimmed, {
    skipEmptyLines: 'greedy',
  });

  if (result.errors.length > 0 && result.data.length === 0) {
    throw new Error(`Could not parse CSV: ${result.errors[0].message}`);
  }

  const matrix = result.data.filter((row) => row.some((cell) => String(cell ?? '').trim() !== ''));
  if (matrix.length < 2) {
    throw new Error('CSV must include a header row and at least one data row.');
  }

  const headers = normalizeHeaders(matrix[0].map((cell) => String(cell ?? '')));
  const rows = matrix.slice(1).map((values) => {
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = String(values[idx] ?? '').trim();
    });
    return record;
  });

  const warnings: string[] = [];
  if (result.errors.length > 0) {
    warnings.push(`${result.errors.length} row(s) had formatting warnings and were best-effort parsed.`);
  }

  const resolvedSource = meta.sourceType === 'auto' ? inferSourceType(headers) : meta.sourceType;

  return {
    fileName: meta.fileName,
    fileSizeBytes: meta.fileSizeBytes,
    fileType: meta.fileType ?? 'csv',
    sourceType: resolvedSource,
    sheetNames: ['CSV Sheet'],
    activeSheet: 'CSV Sheet',
    headers,
    columns: buildColumns(headers, rows),
    rows,
    warnings,
    parsedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
  };
}

export function extractSheetDataset(
  workbook: XLSX.WorkBook,
  sheetName: string,
  meta: {
    fileName: string;
    fileSizeBytes: number;
    fileType: 'xlsx' | 'xls';
    sourceType: ImportSourceType;
  },
): ParsedDataset {
  const worksheet = workbook.Sheets[sheetName];
  if (!worksheet) {
    throw new Error(`Sheet "${sheetName}" could not be found in this workbook.`);
  }

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    defval: '',
    raw: false,
  });

  const nonEmptyRows = matrix.filter(
    (row) => Array.isArray(row) && row.some((cell) => String(cell ?? '').trim() !== ''),
  );

  if (nonEmptyRows.length < 2) {
    throw new Error(`Sheet "${sheetName}" has fewer than 2 non-empty rows.`);
  }

  const headers = normalizeHeaders(nonEmptyRows[0].map((cell) => String(cell ?? '')));
  const rows = nonEmptyRows.slice(1).map((values) => {
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = String(values[idx] ?? '').trim();
    });
    return record;
  });

  const warnings: string[] = [];
  if (workbook.SheetNames.length > 1) {
    warnings.push(`Workbook contains ${workbook.SheetNames.length} sheets. Use the sheet switcher to inspect others.`);
  }

  const resolvedSource = meta.sourceType === 'auto' ? inferSourceType(headers) : meta.sourceType;

  return {
    fileName: meta.fileName,
    fileSizeBytes: meta.fileSizeBytes,
    fileType: meta.fileType,
    sourceType: resolvedSource,
    sheetNames: workbook.SheetNames,
    activeSheet: sheetName,
    headers,
    columns: buildColumns(headers, rows),
    rows,
    warnings,
    parsedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
  };
}

export async function parseUploadedFile(
  file: File,
  sourceType: ImportSourceType,
): Promise<{ dataset: ParsedDataset; workbook?: XLSX.WorkBook }> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!['csv', 'xlsx', 'xls'].includes(ext)) {
    throw new Error('Unsupported file format. Upload a .csv, .xlsx, or .xls file.');
  }

  if (file.size === 0) {
    throw new Error('The selected file is empty (0 bytes).');
  }

  if (ext === 'csv') {
    const text = await file.text();
    const dataset = parseCsvText(text, {
      fileName: file.name,
      fileSizeBytes: file.size,
      sourceType,
      fileType: 'csv',
    });
    return { dataset };
  }

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  if (!workbook.SheetNames.length) {
    throw new Error('The Excel workbook contains no readable sheets.');
  }

  const dataset = extractSheetDataset(workbook, workbook.SheetNames[0], {
    fileName: file.name,
    fileSizeBytes: file.size,
    fileType: ext === 'xls' ? 'xls' : 'xlsx',
    sourceType,
  });

  return { dataset, workbook };
}

export const SAMPLE_PURCHASE_REGISTER_CSV = [
  'Supplier GSTIN,Vendor Name,Invoice No.,Invoice Date,Place of Supply,Taxable Value,IGST,CGST,SGST,Total Tax,Invoice Value,Ledger Type',
  '27AABCK8921F1Z4,Kaveri Precision Components Pvt Ltd,KPC/26-27/1184,2026-11-04,27-Maharashtra,485000.00,0.00,43650.00,43650.00,87300.00,572300.00,Purchase Register',
  '29AADCS4512B1Z8,Sahyadri Logistics & Freight LLP,SLF/26-27/0419,2026-11-06,27-Maharashtra,210000.00,37800.00,0.00,0.00,37800.00,247800.00,Purchase Register',
  '24AABCN7740H1Z2,Narmada Industrial Polymers Ltd,NIP-2627-908,2026-11-09,27-Maharashtra,820000.00,147600.00,0.00,0.00,147600.00,967600.00,Purchase Register',
  '27AAECV6621Q1Z9,Vidyut Switchgear Systems,VSS/1126/0073,2026-11-11,27-Maharashtra,312500.00,0.00,28125.00,28125.00,56250.00,368750.00,Purchase Register',
  '07AABCT1190D1Z5,Thames Cloud Infrastructure India,TCI/2026/4410,2026-11-12,27-Maharashtra,190000.00,34200.00,0.00,0.00,34200.00,224200.00,Purchase Register',
  '27AAHCP3308K1Z1,Pragati Packaging Solutions,PPS/26-27/612,2026-11-14,27-Maharashtra,145000.00,0.00,13050.00,13050.00,26100.00,171100.00,Purchase Register',
  '33AAECM9082L1Z7,Meenakshi Tooling Works,MTW/26/3105,2026-11-16,27-Maharashtra,540000.00,97200.00,0.00,0.00,97200.00,637200.00,Purchase Register',
  '27AADFR2219M1Z3,Reliance Analytical Calibration,RAC-26-0842,2026-11-18,27-Maharashtra,92000.00,0.00,8280.00,8280.00,16560.00,108560.00,Purchase Register',
  '24AAHCG5543E1Z6,Girnar Specialty Lubricants,GSL/26-27/229,2026-11-19,27-Maharashtra,378000.00,68040.00,0.00,0.00,68040.00,446040.00,Purchase Register',
  '29AAFCK1804P1Z0,Kaveri Cloud Automation LLP,KCA-INV-771,2026-11-21,27-Maharashtra,265000.00,47700.00,0.00,0.00,47700.00,312700.00,Purchase Register',
  '27AABCB8123R1Z4,Bhagirathi Civil Contractors,BCC/26-27/019,2026-11-23,27-Maharashtra,610000.00,0.00,54900.00,54900.00,109800.00,719800.00,Purchase Register',
  '19AADCV4491N1Z8,Viswakarma Bearings Corp,VBC/26/1504,2026-11-25,27-Maharashtra,156000.00,28080.00,0.00,0.00,28080.00,184080.00,Purchase Register',
].join('\n');

export function loadSamplePurchaseRegister(): ParsedDataset {
  return parseCsvText(SAMPLE_PURCHASE_REGISTER_CSV, {
    fileName: 'sample-purchase-register-nov2026.csv',
    fileSizeBytes: SAMPLE_PURCHASE_REGISTER_CSV.length,
    sourceType: 'purchase-register',
    fileType: 'sample',
  });
}

export function triggerTemplateDownload(): void {
  const blob = new Blob([SAMPLE_PURCHASE_REGISTER_CSV], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'itc-war-room-purchase-register-template.csv';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
