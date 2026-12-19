import type {
  BridgeLineItem,
  GstinEntity,
  LedgerRow,
  PeriodSnapshot,
  ReconciliationStatus,
  TaxPeriod,
  VendorSummaryRow,
} from '../types/gst';

export const SAMPLE_GSTINS: GstinEntity[] = [
  {
    id: 'mh-27',
    gstin: '27AABCS8421M1Z5',
    legalName: 'Sahyadri Industrial Equipments Pvt Ltd',
    tradeName: 'Sahyadri Pune',
    stateName: 'Maharashtra',
    stateCode: '27',
    filingFrequency: 'Monthly',
  },
  {
    id: 'ka-29',
    gstin: '29AABCS8421M1Z1',
    legalName: 'Sahyadri Industrial Equipments Pvt Ltd',
    tradeName: 'Sahyadri Bengaluru',
    stateName: 'Karnataka',
    stateCode: '29',
    filingFrequency: 'Monthly',
  },
  {
    id: 'gj-24',
    gstin: '24AABCS8421M1Z9',
    legalName: 'Sahyadri Industrial Equipments Pvt Ltd',
    tradeName: 'Sahyadri Ahmedabad',
    stateName: 'Gujarat',
    stateCode: '24',
    filingFrequency: 'Monthly',
  },
];

export const SAMPLE_PERIODS: TaxPeriod[] = [
  {
    id: '112026',
    label: 'Nov 2026',
    financialYear: 'FY 2026–27',
    gstr2bDate: '14 Dec 2026',
    gstr3bDueDate: '20 Dec 2026',
  },
  {
    id: '102026',
    label: 'Oct 2026',
    financialYear: 'FY 2026–27',
    gstr2bDate: '14 Nov 2026',
    gstr3bDueDate: '20 Nov 2026',
  },
  {
    id: '092026',
    label: 'Sep 2026',
    financialYear: 'FY 2026–27',
    gstr2bDate: '14 Oct 2026',
    gstr3bDueDate: '20 Oct 2026',
  },
  {
    id: '082026',
    label: 'Aug 2026',
    financialYear: 'FY 2026–27',
    gstr2bDate: '14 Sep 2026',
    gstr3bDueDate: '20 Sep 2026',
  },
];

const ENTITY_SCALE: Record<string, number> = {
  'mh-27': 1.0,
  'ka-29': 0.72,
  'gj-24': 0.48,
};

const PERIOD_SCALE: Record<string, number> = {
  '112026': 1.0,
  '102026': 0.94,
  '092026': 1.08,
  '082026': 0.86,
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

const BASE_LEDGER_ROWS: Omit<LedgerRow, 'id'>[] = [
  {
    vendorGstin: '27AABCK8921F1Z4',
    vendorName: 'Kaveri Precision Components Pvt Ltd',
    invoiceNumber: 'KPC/26-27/1184',
    invoiceDate: '04 Nov 2026',
    source: 'Both',
    booksTax: 87300,
    gstr2bTax: 87300,
    delta: 0,
    imsAction: 'Accepted',
    status: 'matched',
    note: 'Exact match on GSTIN, invoice number, date, and IGST/CGST/SGST.',
  },
  {
    vendorGstin: '24AABCN7740H1Z2',
    vendorName: 'Narmada Industrial Polymers Ltd',
    invoiceNumber: 'NIP-2627-908',
    invoiceDate: '09 Nov 2026',
    source: 'Both',
    booksTax: 147600,
    gstr2bTax: 147600,
    delta: 0,
    imsAction: 'Accepted',
    status: 'matched',
    note: 'Exact invoice match; eligible under GSTR-3B Table 4(A)(5).',
  },
  {
    vendorGstin: '29AADCS4512B1Z8',
    vendorName: 'Sahyadri Logistics & Freight LLP',
    invoiceNumber: 'SLF/26-27/0419',
    invoiceDate: '06 Nov 2026',
    source: 'Both',
    booksTax: 37800,
    gstr2bTax: 37260,
    delta: 540,
    imsAction: 'Pending',
    status: 'pending',
    note: 'Fuzzy match: ₹540 rounding variance in freight surcharge line.',
  },
  {
    vendorGstin: '27AAECV6621Q1Z9',
    vendorName: 'Vidyut Switchgear Systems',
    invoiceNumber: 'VSS/1126/0073',
    invoiceDate: '11 Nov 2026',
    source: 'Both',
    booksTax: 56250,
    gstr2bTax: 56250,
    delta: 0,
    imsAction: 'Accepted',
    status: 'matched',
    note: 'Exact match verified against GSTR-2B B2B section.',
  },
  {
    vendorGstin: '07AABCT1190D1Z5',
    vendorName: 'Thames Cloud Infrastructure India',
    invoiceNumber: 'TCI/2026/4410',
    invoiceDate: '12 Nov 2026',
    source: 'Books Only',
    booksTax: 34200,
    gstr2bTax: 0,
    delta: 34200,
    imsAction: 'No Action',
    status: 'mismatch',
    note: 'Supplier has not filed GSTR-1 for this period. Follow up required.',
  },
  {
    vendorGstin: '27AABCB8123R1Z4',
    vendorName: 'Bhagirathi Civil Contractors',
    invoiceNumber: 'BCC/26-27/019',
    invoiceDate: '23 Nov 2026',
    source: 'Both',
    booksTax: 109800,
    gstr2bTax: 109800,
    delta: 0,
    imsAction: 'Rejected',
    status: 'mismatch',
    note: 'Blocked under Section 17(5) — works contract for immovable property.',
  },
  {
    vendorGstin: '33AAECM9082L1Z7',
    vendorName: 'Meenakshi Tooling Works',
    invoiceNumber: 'MTW/26/3105',
    invoiceDate: '16 Nov 2026',
    source: 'GSTR-2B Only',
    booksTax: 0,
    gstr2bTax: 97200,
    delta: -97200,
    imsAction: 'Pending',
    status: 'pending',
    note: 'Present in GSTR-2B; goods in transit pending GRN posting in ERP.',
  },
  {
    vendorGstin: '24AAHCG5543E1Z6',
    vendorName: 'Girnar Specialty Lubricants',
    invoiceNumber: 'GSL/26-27/229',
    invoiceDate: '19 Nov 2026',
    source: 'Both',
    booksTax: 68040,
    gstr2bTax: 68040,
    delta: 0,
    imsAction: 'Pending',
    status: 'rollover',
    note: 'Deferred to next period pending physical invoice receipt verification.',
  },
  {
    vendorGstin: '27AAHCP3308K1Z1',
    vendorName: 'Pragati Packaging Solutions',
    invoiceNumber: 'PPS/26-27/612',
    invoiceDate: '14 Nov 2026',
    source: 'Both',
    booksTax: 26100,
    gstr2bTax: 26100,
    delta: 0,
    imsAction: 'Accepted',
    status: 'matched',
    note: 'Exact match; auto-accepted in IMS preview.',
  },
  {
    vendorGstin: '29AAFCK1804P1Z0',
    vendorName: 'Kaveri Cloud Automation LLP',
    invoiceNumber: 'KCA-INV-771',
    invoiceDate: '21 Nov 2026',
    source: 'Books Only',
    booksTax: 47700,
    gstr2bTax: 0,
    delta: 47700,
    imsAction: 'No Action',
    status: 'rollover',
    note: 'QRMP vendor — scheduled to furnish invoice in quarterly GSTR-1.',
  },
];

const BASE_VENDORS: Omit<VendorSummaryRow, 'id'>[] = [
  {
    vendorGstin: '07AABCT1190D1Z5',
    vendorName: 'Thames Cloud Infrastructure India',
    stateName: 'Delhi',
    filingCadence: 'Unfiled',
    lastFiledPeriod: 'Oct 2026',
    invoiceCount: 4,
    totalItc: 184200,
    atRiskItc: 184200,
    status: 'mismatch',
  },
  {
    vendorGstin: '27AABCB8123R1Z4',
    vendorName: 'Bhagirathi Civil Contractors',
    stateName: 'Maharashtra',
    filingCadence: 'On Time',
    lastFiledPeriod: 'Nov 2026',
    invoiceCount: 2,
    totalItc: 162400,
    atRiskItc: 109800,
    status: 'mismatch',
  },
  {
    vendorGstin: '29AADCS4512B1Z8',
    vendorName: 'Sahyadri Logistics & Freight LLP',
    stateName: 'Karnataka',
    filingCadence: 'Delayed',
    lastFiledPeriod: 'Nov 2026',
    invoiceCount: 14,
    totalItc: 412600,
    atRiskItc: 48300,
    status: 'pending',
  },
  {
    vendorGstin: '33AAECM9082L1Z7',
    vendorName: 'Meenakshi Tooling Works',
    stateName: 'Tamil Nadu',
    filingCadence: 'On Time',
    lastFiledPeriod: 'Nov 2026',
    invoiceCount: 6,
    totalItc: 329400,
    atRiskItc: 97200,
    status: 'pending',
  },
  {
    vendorGstin: '29AAFCK1804P1Z0',
    vendorName: 'Kaveri Cloud Automation LLP',
    stateName: 'Karnataka',
    filingCadence: 'Delayed',
    lastFiledPeriod: 'Sep 2026',
    invoiceCount: 3,
    totalItc: 143100,
    atRiskItc: 47700,
    status: 'rollover',
  },
  {
    vendorGstin: '24AABCN7740H1Z2',
    vendorName: 'Narmada Industrial Polymers Ltd',
    stateName: 'Gujarat',
    filingCadence: 'On Time',
    lastFiledPeriod: 'Nov 2026',
    invoiceCount: 18,
    totalItc: 1428500,
    atRiskItc: 0,
    status: 'matched',
  },
  {
    vendorGstin: '27AABCK8921F1Z4',
    vendorName: 'Kaveri Precision Components Pvt Ltd',
    stateName: 'Maharashtra',
    filingCadence: 'On Time',
    lastFiledPeriod: 'Nov 2026',
    invoiceCount: 22,
    totalItc: 1186400,
    atRiskItc: 0,
    status: 'matched',
  },
];

export function getPeriodSnapshot(gstinId: string, periodId: string): PeriodSnapshot {
  const eScale = ENTITY_SCALE[gstinId] ?? 1.0;
  const pScale = PERIOD_SCALE[periodId] ?? 1.0;
  const factor = eScale * pScale;

  const matchedAmount = round2(2842560 * factor);
  const pendingAmount = round2(418340 * factor);
  const mismatchAmount = round2(236180 * factor);
  const rolloverAmount = round2(174920 * factor);

  const totalBooksItc = round2(matchedAmount + pendingAmount + mismatchAmount + rolloverAmount);
  const total2bItc = round2(matchedAmount + pendingAmount + round2(109800 * factor));
  const claimable3bBaseline = round2(matchedAmount + pendingAmount);

  const buckets: Record<ReconciliationStatus, PeriodSnapshot['buckets'][ReconciliationStatus]> = {
    matched: {
      status: 'matched',
      label: 'Matched',
      description: 'Verified across Books & GSTR-2B',
      invoiceCount: Math.max(12, Math.round(142 * factor)),
      amount: matchedAmount,
    },
    pending: {
      status: 'pending',
      label: 'Pending / IMS Review',
      description: 'Fuzzy variance or awaiting IMS action',
      invoiceCount: Math.max(3, Math.round(19 * factor)),
      amount: pendingAmount,
    },
    mismatch: {
      status: 'mismatch',
      label: 'Blocked / Mismatch',
      description: 'Unfiled vendor or Sec. 17(5) blocked',
      invoiceCount: Math.max(2, Math.round(11 * factor)),
      amount: mismatchAmount,
    },
    rollover: {
      status: 'rollover',
      label: 'Rollover',
      description: 'Deferred to subsequent tax period',
      invoiceCount: Math.max(1, Math.round(8 * factor)),
      amount: rolloverAmount,
    },
  };

  const ledgerRows: LedgerRow[] = BASE_LEDGER_ROWS.map((row, index) => {
    const booksTax = round2(row.booksTax * factor);
    const gstr2bTax = round2(row.gstr2bTax * factor);
    return {
      ...row,
      id: `${gstinId}-${periodId}-row-${index + 1}`,
      booksTax,
      gstr2bTax,
      delta: round2(booksTax - gstr2bTax),
    };
  });

  const vendors: VendorSummaryRow[] = BASE_VENDORS.map((vendor, index) => ({
    ...vendor,
    id: `${gstinId}-${periodId}-vnd-${index + 1}`,
    invoiceCount: Math.max(1, Math.round(vendor.invoiceCount * factor)),
    totalItc: round2(vendor.totalItc * factor),
    atRiskItc: round2(vendor.atRiskItc * factor),
  }));

  const bridgeLines: BridgeLineItem[] = [
    {
      id: 'b-1',
      step: '01',
      description: 'Total ITC per GSTR-2B (Auto-populated)',
      tableRef: 'GSTR-2B · Part A',
      amount: total2bItc,
      deltaType: 'base',
      status: 'matched',
    },
    {
      id: 'b-2',
      step: '02',
      description: 'Less: Rejected via IMS / Sec. 17(5) Ineligible',
      tableRef: 'Table 4(B)(1)',
      amount: -round2(109800 * factor),
      deltaType: 'subtract',
      status: 'mismatch',
    },
    {
      id: 'b-3',
      step: '03',
      description: 'Pending IMS Review (Accept vs. Defer decision)',
      tableRef: 'IMS Queue',
      amount: -pendingAmount,
      deltaType: 'subtract',
      status: 'pending',
      deferrable: true,
    },
    {
      id: 'b-4',
      step: '04',
      description: 'Prior Period Rollover Re-claimed this month',
      tableRef: 'Table 4(D)(1)',
      amount: round2(64200 * factor),
      deltaType: 'add',
      status: 'rollover',
    },
    {
      id: 'b-5',
      step: '05',
      description: 'Projected Net ITC Available in GSTR-3B',
      tableRef: 'Table 4(C)',
      amount: round2(total2bItc - round2(109800 * factor) - pendingAmount + round2(64200 * factor)),
      deltaType: 'total',
      status: 'matched',
    },
  ];

  return {
    gstinId,
    periodId,
    totalBooksItc,
    total2bItc,
    claimable3bBaseline,
    buckets,
    ledgerRows,
    vendors,
    bridgeLines,
  };
}
