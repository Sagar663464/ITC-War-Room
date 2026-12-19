import {
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
  type ColumnDef,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { ReconciliationStatus, VendorSummaryRow } from '../types/gst';
import { formatINR } from '../utils/format';
import { StatusLabel } from './StatusLabel';

const vendorFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
});

type CadenceFilter = 'all' | 'Unfiled' | 'Delayed' | 'On Time';

export function VendorsView() {
  const { activeGstin, activePeriod, snapshot } = useWorkspace();
  const [cadenceFilter, setCadenceFilter] = useState<CadenceFilter>('all');
  const [globalFilter, setGlobalFilter] = useState('');

  const filteredVendors = useMemo(() => {
    if (cadenceFilter === 'all') return snapshot.vendors;
    return snapshot.vendors.filter((v) => v.filingCadence === cadenceFilter);
  }, [snapshot.vendors, cadenceFilter]);

  const totalAtRisk = useMemo(
    () => snapshot.vendors.reduce((sum, v) => sum + v.atRiskItc, 0),
    [snapshot.vendors],
  );
  const unfiledCount = useMemo(
    () => snapshot.vendors.filter((v) => v.filingCadence === 'Unfiled').length,
    [snapshot.vendors],
  );
  const delayedCount = useMemo(
    () => snapshot.vendors.filter((v) => v.filingCadence === 'Delayed').length,
    [snapshot.vendors],
  );

  const columns = useMemo<ColumnDef<typeof vendorFeatures, VendorSummaryRow>[]>(
    () => [
      {
        accessorKey: 'vendorGstin',
        header: 'Supplier GSTIN',
        cell: ({ getValue }) => (
          <span className="tabular-mono text-[12px] text-[#0F172A]">{String(getValue())}</span>
        ),
      },
      {
        accessorKey: 'vendorName',
        header: 'Vendor Name',
        cell: ({ getValue }) => (
          <span className="block max-w-[240px] truncate text-[12px] font-medium text-[#0F172A]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: 'stateName',
        header: 'State',
        cell: ({ getValue }) => <span className="text-[12px] text-[#475569]">{String(getValue())}</span>,
      },
      {
        accessorKey: 'filingCadence',
        header: 'GSTR-1 Filing',
        cell: ({ getValue }) => {
          const cadence = String(getValue()) as VendorSummaryRow['filingCadence'];
          const tone =
            cadence === 'On Time'
              ? 'text-[#059669]'
              : cadence === 'Delayed'
                ? 'text-[#B45309]'
                : 'text-[#BE123C]';
          return <span className={`text-[12px] font-medium ${tone}`}>{cadence}</span>;
        },
      },
      {
        accessorKey: 'lastFiledPeriod',
        header: 'Last Filed',
        cell: ({ getValue }) => (
          <span className="tabular-mono text-[12px] text-[#475569]">{String(getValue())}</span>
        ),
      },
      {
        accessorKey: 'invoiceCount',
        header: 'Invoices',
        sortFn: 'basic',
        cell: ({ getValue }) => (
          <span className="tabular-mono text-[12px] text-[#0F172A]">{String(getValue())}</span>
        ),
      },
      {
        accessorKey: 'totalItc',
        header: 'Total ITC',
        sortFn: 'basic',
        cell: ({ getValue }) => (
          <span className="tabular-mono text-[12px] text-[#0F172A]">
            {formatINR(Number(getValue()))}
          </span>
        ),
      },
      {
        accessorKey: 'atRiskItc',
        header: 'ITC at Risk',
        sortFn: 'basic',
        cell: ({ getValue }) => {
          const val = Number(getValue());
          return (
            <span
              className={`tabular-mono text-[12px] font-medium ${
                val > 0 ? 'text-[#BE123C]' : 'text-[#64748B]'
              }`}
            >
              {formatINR(val)}
            </span>
          );
        },
      },
      {
        accessorKey: 'status',
        header: 'Posture',
        cell: ({ getValue }) => <StatusLabel status={getValue() as ReconciliationStatus} />,
      },
    ],
    [],
  );

  const table = useTable({
    features: vendorFeatures,
    data: filteredVendors,
    columns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: 'includesString',
  });

  return (
    <div className="space-y-5 animate-view-enter">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-[#E2E8F0] pb-4">
        <div className="space-y-1">
          <h1 className="text-[20px] font-semibold tracking-tight text-[#0F172A]">Vendors</h1>
          <p className="text-[13px] text-[#475569]">
            Placeholder supplier compliance register and GSTR-1 cadence tracker ·{' '}
            <span className="tabular-mono text-[12px] text-[#0F172A]">{activeGstin.gstin}</span> ·{' '}
            {activePeriod.label}
          </p>
        </div>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-4">
          <p className="text-[12px] text-[#64748B]">ITC at Risk (Sample)</p>
          <p className="mt-1.5 tabular-mono text-[20px] font-semibold text-[#BE123C]">
            {formatINR(totalAtRisk)}
          </p>
        </div>
        <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-4">
          <p className="text-[12px] text-[#64748B]">Unfiled Suppliers</p>
          <p className="mt-1.5 tabular-mono text-[20px] font-semibold text-[#0F172A]">
            {unfiledCount}
          </p>
        </div>
        <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-4">
          <p className="text-[12px] text-[#64748B]">Delayed Filers</p>
          <p className="mt-1.5 tabular-mono text-[20px] font-semibold text-[#B45309]">
            {delayedCount}
          </p>
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-1"
          role="group"
          aria-label="Filter vendors by filing cadence"
        >
          {(['all', 'Unfiled', 'Delayed', 'On Time'] as CadenceFilter[]).map((opt) => {
            const active = cadenceFilter === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setCadenceFilter(opt)}
                className={`rounded-[6px] px-2.5 py-1 text-[12px] font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/20 ${
                  active
                    ? 'bg-[#0F172A] text-[#FFFFFF]'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                {opt === 'all' ? 'All Vendors' : opt}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-[260px]">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Filter vendor name or GSTIN..."
            className="h-8 w-full rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] pl-8 pr-3 text-[12px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/15"
          />
        </div>
      </div>

      {/* Vendors Table */}
      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                  {headerGroup.headers.map((header) => {
                    const isNumeric = ['invoiceCount', 'totalItc', 'atRiskItc'].includes(header.id);
                    const sorted = header.column.getIsSorted();
                    return (
                      <th
                        key={header.id}
                        className={`px-3.5 py-2.5 text-[11px] font-medium text-[#475569] whitespace-nowrap ${
                          isNumeric ? 'text-right' : 'text-left'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className={`inline-flex items-center gap-1 hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/20 rounded-[4px] ${
                            isNumeric ? 'flex-row-reverse' : ''
                          }`}
                        >
                          <table.FlexRender header={header} />
                          {sorted === 'asc' ? (
                            <ArrowUp className="h-3 w-3 text-[#0F172A]" aria-hidden="true" />
                          ) : sorted === 'desc' ? (
                            <ArrowDown className="h-3 w-3 text-[#0F172A]" aria-hidden="true" />
                          ) : (
                            <ArrowUpDown className="h-3 w-3 text-[#94A3B8]" aria-hidden="true" />
                          )}
                        </button>
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-10 text-center text-[13px] text-[#64748B]">
                    No vendors match the selected cadence filter.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="h-10 hover:bg-[#F8FAFC]">
                    {row.getAllCells().map((cell) => {
                      const isNumeric = ['invoiceCount', 'totalItc', 'atRiskItc'].includes(cell.column.id);
                      return (
                        <td
                          key={cell.id}
                          className={`px-3.5 py-2 whitespace-nowrap ${
                            isNumeric ? 'text-right' : 'text-left'
                          }`}
                        >
                          <table.FlexRender cell={cell} />
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
