export type TabId = 'overview' | 'reconcile' | 'vendors' | 'ims-bridge' | 'import';

export type ReconciliationStatus = 'matched' | 'pending' | 'mismatch' | 'rollover';

export type ImportSourceType = 'auto' | 'purchase-register' | 'gstr-2b' | 'ims-extract';

export interface GstinEntity {
  id: string;
  gstin: string;
  legalName: string;
  tradeName: string;
  stateName: string;
  stateCode: string;
  filingFrequency: 'Monthly' | 'QRMP';
}

export interface TaxPeriod {
  id: string; // MMYYYY e.g. '112026'
  label: string; // e.g. 'Nov 2026'
  financialYear: string; // e.g. 'FY 2026–27'
  gstr2bDate: string; // e.g. '14 Dec 2026'
  gstr3bDueDate: string; // e.g. '20 Dec 2026'
}

export interface WorkspaceSelection {
  gstinId: string;
  periodId: string;
}

export interface BucketSummary {
  status: ReconciliationStatus;
  label: string;
  description: string;
  invoiceCount: number;
  amount: number;
}

export interface LedgerRow {
  id: string;
  vendorGstin: string;
  vendorName: string;
  invoiceNumber: string;
  invoiceDate: string;
  source: 'Both' | 'Books Only' | 'GSTR-2B Only';
  booksTax: number;
  gstr2bTax: number;
  delta: number;
  imsAction: 'Accepted' | 'Pending' | 'Rejected' | 'No Action';
  status: ReconciliationStatus;
  note: string;
}

export interface VendorSummaryRow {
  id: string;
  vendorGstin: string;
  vendorName: string;
  stateName: string;
  filingCadence: 'On Time' | 'Delayed' | 'Unfiled';
  lastFiledPeriod: string;
  invoiceCount: number;
  totalItc: number;
  atRiskItc: number;
  status: ReconciliationStatus;
}

export interface BridgeLineItem {
  id: string;
  step: string;
  description: string;
  tableRef: string;
  amount: number;
  deltaType: 'base' | 'add' | 'subtract' | 'total';
  status: ReconciliationStatus;
  deferrable?: boolean;
}

export interface PeriodSnapshot {
  gstinId: string;
  periodId: string;
  totalBooksItc: number;
  total2bItc: number;
  claimable3bBaseline: number;
  buckets: Record<ReconciliationStatus, BucketSummary>;
  ledgerRows: LedgerRow[];
  vendors: VendorSummaryRow[];
  bridgeLines: BridgeLineItem[];
}

export type ColumnKind = 'gstin' | 'invoice' | 'currency' | 'date' | 'text';

export interface DetectedColumn {
  key: string;
  header: string;
  kind: ColumnKind;
  matchedField: string | null;
}

export interface ParsedDataset {
  fileName: string;
  fileSizeBytes: number;
  fileType: 'csv' | 'xlsx' | 'xls' | 'sample';
  sourceType: ImportSourceType;
  sheetNames: string[];
  activeSheet: string;
  headers: string[];
  columns: DetectedColumn[];
  rows: Record<string, string>[];
  warnings: string[];
  parsedAt: string;
}
