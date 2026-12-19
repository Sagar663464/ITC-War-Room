import { ArrowRight, Upload } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { ReconciliationStatus } from '../types/gst';
import { formatINR, formatPercent } from '../utils/format';
import { StatusLabel } from './StatusLabel';

const BUCKET_ORDER: ReconciliationStatus[] = ['matched', 'pending', 'mismatch', 'rollover'];

const BAR_COLORS: Record<ReconciliationStatus, string> = {
  matched: 'bg-[#059669]',
  pending: 'bg-[#D97706]',
  mismatch: 'bg-[#E11D48]',
  rollover: 'bg-[#64748B]',
};

const TEXT_COLORS: Record<ReconciliationStatus, string> = {
  matched: 'text-[#059669]',
  pending: 'text-[#B45309]',
  mismatch: 'text-[#BE123C]',
  rollover: 'text-[#475569]',
};

export function OverviewView() {
  const { activeGstin, activePeriod, snapshot, parsedDataset, setActiveTab } = useWorkspace();

  const totalBooks = snapshot.totalBooksItc;
  const totalInvoices = BUCKET_ORDER.reduce(
    (sum, key) => sum + snapshot.buckets[key].invoiceCount,
    0,
  );
  const gapTo2b = snapshot.totalBooksItc - snapshot.total2bItc;

  return (
    <div className="space-y-6 animate-view-enter">
      {/* Context header row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#E2E8F0] pb-4">
        <div className="space-y-1">
          <h1 className="text-[20px] font-semibold tracking-tight text-[#0F172A]">
            Overview
          </h1>
          <p className="text-[13px] text-[#475569]">
            <span>{activeGstin.legalName}</span>
            <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
            <span>{activeGstin.stateName}</span>
            <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
            <span>{activePeriod.label} ({activePeriod.financialYear})</span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] px-3 text-[12px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] hover:border-[#CBD5E1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/20 whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
            <span>Import CSV / XLSX</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reconcile')}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#0F172A] px-3 text-[12px] font-medium text-[#FFFFFF] hover:bg-[#1E293B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A] focus-visible:ring-offset-2 whitespace-nowrap"
          >
            <span>Open Reconcile</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Primary KPI strip */}
      <section aria-label="ITC summary metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {BUCKET_ORDER.map((status) => {
          const bucket = snapshot.buckets[status];
          return (
            <button
              key={status}
              type="button"
              onClick={() => setActiveTab('reconcile')}
              className="group rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-4 text-left hover:border-[#CBD5E1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/20"
            >
              <div className="flex items-center justify-between gap-2">
                <StatusLabel status={status} text={bucket.label} />
                <span className="tabular-mono text-[12px] text-[#64748B]">
                  {formatPercent(bucket.amount, totalBooks)}
                </span>
              </div>
              <div className={`mt-3 tabular-mono text-[22px] font-semibold tracking-tight ${TEXT_COLORS[status]}`}>
                {formatINR(bucket.amount)}
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2 text-[12px] text-[#64748B]">
                <span className="truncate">{bucket.description}</span>
                <span className="tabular-mono shrink-0">{bucket.invoiceCount} inv</span>
              </div>
            </button>
          );
        })}
      </section>

      {/* Allocation bar & summary ledger */}
      <section className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
          <div>
            <h2 className="text-[14px] font-semibold text-[#0F172A]">
              Period ITC Distribution
            </h2>
            <p className="mt-0.5 text-[12px] text-[#64748B]">
              Sample workspace figures scaled for {activeGstin.tradeName} · {activePeriod.label}
            </p>
          </div>
          <div className="flex items-baseline gap-4 text-[12px]">
            <div>
              <span className="text-[#64748B] mr-1.5">Total Books ITC</span>
              <span className="tabular-mono font-semibold text-[#0F172A]">
                {formatINR(totalBooks)}
              </span>
            </div>
            <div>
              <span className="text-[#64748B] mr-1.5">Total Invoices</span>
              <span className="tabular-mono font-semibold text-[#0F172A]">
                {totalInvoices}
              </span>
            </div>
          </div>
        </div>

        {/* Segmented horizontal bar */}
        <div
          className="mt-4 flex h-2.5 w-full overflow-hidden rounded-[4px] bg-[#F1F5F9]"
          role="img"
          aria-label={`ITC split: Matched ${formatPercent(snapshot.buckets.matched.amount, totalBooks)}, Pending ${formatPercent(snapshot.buckets.pending.amount, totalBooks)}, Mismatch ${formatPercent(snapshot.buckets.mismatch.amount, totalBooks)}, Rollover ${formatPercent(snapshot.buckets.rollover.amount, totalBooks)}`}
        >
          {BUCKET_ORDER.map((status) => {
            const pct = totalBooks > 0 ? (snapshot.buckets[status].amount / totalBooks) * 100 : 0;
            return (
              <div
                key={status}
                className={`${BAR_COLORS[status]} h-full transition-all duration-150`}
                style={{ width: `${pct}%` }}
                title={`${snapshot.buckets[status].label}: ${formatINR(snapshot.buckets[status].amount)} (${pct.toFixed(1)}%)`}
              />
            );
          })}
        </div>

        {/* Clean divider breakdown below bar */}
        <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-3 border-t border-[#F1F5F9] pt-4 sm:grid-cols-3 text-[13px]">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[#64748B]">Books vs. GSTR-2B Gap</span>
            <span className="tabular-mono font-medium text-[#0F172A]">{formatINR(gapTo2b)}</span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[#64748B]">GSTR-2B Generated</span>
            <span className="tabular-mono text-[#0F172A]">{activePeriod.gstr2bDate}</span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[#64748B]">GSTR-3B Due Date</span>
            <span className="tabular-mono text-[#0F172A]">{activePeriod.gstr3bDueDate}</span>
          </div>
        </div>
      </section>

      {/* Two-column readiness & workspace status */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] overflow-hidden">
          <div className="border-b border-[#E2E8F0] px-5 py-3.5">
            <h2 className="text-[14px] font-semibold text-[#0F172A]">Reconciliation Modules</h2>
            <p className="mt-0.5 text-[12px] text-[#64748B]">
              Initial client-side workspace views ready for rule engine integration.
            </p>
          </div>
          <ul className="divide-y divide-[#F1F5F9] text-[13px]">
            <li className="flex items-center justify-between gap-4 px-5 py-3">
              <div>
                <p className="font-medium text-[#0F172A]">Invoice Matching Queue</p>
                <p className="text-[12px] text-[#64748B]">
                  Preview sample slice with status filters and delta alignment.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('reconcile')}
                className="text-[12px] font-medium text-[#0F172A] hover:underline whitespace-nowrap shrink-0"
              >
                Reconcile
              </button>
            </li>
            <li className="flex items-center justify-between gap-4 px-5 py-3">
              <div>
                <p className="font-medium text-[#0F172A]">Vendor Filing Compliance</p>
                <p className="text-[12px] text-[#64748B]">
                  Inspect supplier cadence and ITC exposure ranked by risk.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('vendors')}
                className="text-[12px] font-medium text-[#0F172A] hover:underline whitespace-nowrap shrink-0"
              >
                Vendors
              </button>
            </li>
            <li className="flex items-center justify-between gap-4 px-5 py-3">
              <div>
                <p className="font-medium text-[#0F172A]">IMS &amp; GSTR-3B Table 4 Bridge</p>
                <p className="text-[12px] text-[#64748B]">
                  Simulate deferring pending IMS items against net claimable ITC.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('ims-bridge')}
                className="text-[12px] font-medium text-[#0F172A] hover:underline whitespace-nowrap shrink-0"
              >
                IMS &amp; 3B Bridge
              </button>
            </li>
          </ul>
        </section>

        <section className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] flex flex-col justify-between p-5">
          <div>
            <h2 className="text-[14px] font-semibold text-[#0F172A]">Local Data Ingestion</h2>
            <p className="mt-1 text-[13px] text-[#475569] leading-relaxed">
              {parsedDataset
                ? `Loaded "${parsedDataset.fileName}" (${parsedDataset.rows.length} rows, ${parsedDataset.headers.length} columns) strictly in browser memory.`
                : 'No file loaded in this session yet. Drop a Purchase Register, GSTR-2B, or IMS export (.csv, .xlsx, .xls) in Import & Packs to inspect detected columns and rows immediately.'}
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-[#F1F5F9] pt-4 text-[12px]">
              <div>
                <dt className="text-[#64748B]">Persistence Scope</dt>
                <dd className="mt-0.5 font-medium text-[#0F172A]">GSTIN &amp; Period only</dd>
              </div>
              <div>
                <dt className="text-[#64748B]">External Calls</dt>
                <dd className="mt-0.5 font-medium text-[#0F172A]">Zero (no GSTN API)</dd>
              </div>
            </dl>
          </div>
          <div className="mt-5 pt-2">
            <button
              type="button"
              onClick={() => setActiveTab('import')}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[12px] font-medium text-[#0F172A] hover:bg-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/20 whitespace-nowrap"
            >
              <span>{parsedDataset ? 'Inspect Loaded File' : 'Open CSV / XLSX Dropzone'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
