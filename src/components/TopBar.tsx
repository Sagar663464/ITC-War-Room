import { ShieldCheck } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { TabId } from '../types/gst';

const NAV_TABS: Array<{ id: TabId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'reconcile', label: 'Reconcile' },
  { id: 'vendors', label: 'Vendors' },
  { id: 'ims-bridge', label: 'IMS & 3B Bridge' },
  { id: 'import', label: 'Import & Packs' },
];

export function TopBar() {
  const {
    gstins,
    periods,
    activeGstin,
    activePeriod,
    activeTab,
    parsedDataset,
    setGstinId,
    setPeriodId,
    setActiveTab,
  } = useWorkspace();

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-[#FFFFFF]">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
        {/* Top Row: Brand, GSTIN/Period selectors, Local-Only privacy badge */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2.5">
          <div className="flex items-center gap-5 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className="font-sans text-[15px] font-semibold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A] focus-visible:ring-offset-2 rounded-[4px]"
            >
              ITC WAR ROOM
            </button>

            <div className="h-4 w-px bg-[#E2E8F0] hidden sm:block shrink-0" aria-hidden="true" />

            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <label className="sr-only" htmlFor="gstin-selector">
                Active GSTIN
              </label>
              <select
                id="gstin-selector"
                value={activeGstin.id}
                onChange={(e) => setGstinId(e.target.value)}
                className="h-8 max-w-[260px] sm:max-w-[300px] truncate rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[12px] text-[#0F172A] tabular-mono hover:border-[#CBD5E1] focus:border-[#0F172A] focus:bg-[#FFFFFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/15"
              >
                {gstins.map((entity) => (
                  <option key={entity.id} value={entity.id}>
                    {entity.gstin} · {entity.stateName}
                  </option>
                ))}
              </select>

              <label className="sr-only" htmlFor="period-selector">
                Tax Period
              </label>
              <select
                id="period-selector"
                value={activePeriod.id}
                onChange={(e) => setPeriodId(e.target.value)}
                className="h-8 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[12px] text-[#0F172A] hover:border-[#CBD5E1] focus:border-[#0F172A] focus:bg-[#FFFFFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/15"
              >
                {periods.map((period) => (
                  <option key={period.id} value={period.id}>
                    {period.label} ({period.id})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[12px] font-medium text-[#475569] whitespace-nowrap shrink-0"
            title="All files are parsed locally in browser memory. Zero backend, zero uploads."
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#475569] shrink-0" aria-hidden="true" />
            <span>Data stays in this browser</span>
          </div>
        </div>

        {/* Navigation Tab Bar */}
        <nav
          aria-label="Workspace views"
          className="-mb-px flex items-center gap-6 overflow-x-auto border-t border-[#F1F5F9]"
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const hasImport = tab.id === 'import' && parsedDataset !== null;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex items-center gap-1.5 border-b-2 py-2.5 text-[13px] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F172A]/20 ${
                  isActive
                    ? 'border-[#0F172A] font-medium text-[#0F172A]'
                    : 'border-transparent font-normal text-[#64748B] hover:border-[#CBD5E1] hover:text-[#0F172A]'
                }`}
              >
                <span>{tab.label}</span>
                {hasImport && (
                  <span className="tabular-mono text-[11px] text-[#64748B]">
                    ({parsedDataset.rows.length})
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
