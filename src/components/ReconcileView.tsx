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
import type { LedgerRow, ReconciliationStatus } from '../types/gst';
import { formatDeltaINR, formatINR } from '../utils/format';
import { StatusLabel } from './StatusLabel';

const reconcileFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
});

type FilterOption = 'all' | ReconciliationStatus;

const FILTER_OPTIONS: Array<{ id: FilterOption; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'matched', label: 'Matched' },
  { id: 'pending', label: 'Pending' },
  { id: 'mismatch', label: 'Mismatch' },
  { id: 'rollover', label: 'Rollover' },
];

export function ReconcileView() {
  const { activeGstin, activePeriod, snapshot } = useWorkspace();
  const [statusFilter, setStatusFilter] = useState<FilterOption>('all');
  const [globalFilter, setGlobalFilter] = useState('');
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);

  const filteredData = useMemo(() => {
    if (statusFilter === 'all') return snapshot.ledgerRows;
    return snapshot.ledgerRows.filter((row) => row.status === statusFilter);
  }, [snapshot.ledgerRows, statusFilter]);

  const counts = useMemo(() => {
    const map: Record<FilterOption, number> = {
      all: snapshot.ledgerRows.length,
      matched: 0,
      pending: 0,
      mismatch: 0,
      rollover: 0,
    };
    for (const row of snapshot.ledgerRows) {
      map[row.status] += 1;
    }
    return map;
  }, [snapshot.ledgerRows]);

  const columns = useMemo<ColumnDef<typeof reconcileFeatures, LedgerRow>[]>(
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
        header: 'Vendor',
        cell: ({ getValue }) => (
          <span className="block max-w-[200px] truncate text-[12px] text-[#0F172A]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: 'invoiceNumber',
        header: 'Invoice No.',
        cell: ({ getValue }) => (
          <span className="tabular-mono text-[12px] text-[#0F172A]">{String(getValue())}</span>
        ),
      },
      {
        accessorKey: 'invoiceDate',
        header: 'Date',
        cell: ({ getValue }) => (
          <span className="tabular-mono text-[12px] text-[#475569]">{String(getValue())}</span>
        ),
      },
      {
        accessorKey: 'booksTax',
        header: 'Books Tax',
        sortFn: 'basic',
        cell: ({ getValue }) => (
          <span className="tabular-mono text-[12px] text-[#0F172A]">
            {formatINR(Number(getValue()))}
          </span>
        ),
      },
      {
        accessorKey: 'gstr2bTax',
        header: '2B Tax',
        sortFn: 'basic',
        cell: ({ getValue }) => (
          <span className="tabular-mono text-[12px] text-[#0F172A]">
            {formatINR(Number(getValue()))}
          </span>
        ),
      },
      {
        accessorKey: 'delta',
        header: 'Delta',
        sortFn: 'basic',
        cell: ({ getValue }) => {
          const val = Number(getValue());
          const color =
            val === 0 ? 'text-[#64748B]' : Math.abs(val) < 1000 ? 'text-[#B45309]' : 'text-[#BE123C]';
          return (
            <span className={`tabular-mono text-[12px] font-medium ${color}`}>
              {formatDeltaINR(val)}
            </span>
          );
        },
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ getValue }) => <StatusLabel status={getValue() as ReconciliationStatus} />,
      },
    ],
    [],
  );

  const table = useTable({
    features: reconcileFeatures,
    data: filteredData,
    columns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: 'includesString',
  });

  const selectedRow = useMemo(
    () => filteredData.find((r) => r.id === selectedRowId) ?? null,
    [filteredData, selectedRowId],
  );

  return (
    <div className="space-y-5 animate-view-enter">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-[#E2E8F0] pb-4">
        <div className="space-y-1">
          <h1 className="text-[20px] font-semibold tracking-tight text-[#0F172A]">Reconcile</h1>
          <p className="text-[13px] text-[#475569]">
            Placeholder queue for invoice-level Purchase Register vs. GSTR-2B matching ·{' '}
            <span className="tabular-mono text-[12px] text-[#0F172A]">{activeGstin.gstin}</span> ·{' '}
            {activePeriod.label}
          </p>
        </div>
        <span className="text-[12px] text-[#64748B] tabular-mono whitespace-nowrap">
          Sample slice: {filteredData.length} of {snapshot.ledgerRows.length} rows
        </span>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-1"
          role="group"
          aria-label="Filter invoices by reconciliation status"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = statusFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setStatusFilter(opt.id);
                  setSelectedRowId(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-[12px] font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/20 ${
                  active
                    ? 'bg-[#0F172A] text-[#FFFFFF]'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                <span>{opt.label}</span>
                <span className={`tabular-mono text-[11px] ${active ? 'text-[#CBD5E1]' : 'text-[#64748B]'}`}>
                  {counts[opt.id]}
                </span>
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
            placeholder="Search GSTIN, vendor, invoice..."
            className="h-8 w-full rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] pl-8 pr-3 text-[12px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/15"
          />
        </div>
      </div>

      {/* Data table */}
      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                  {headerGroup.headers.map((header) => {
                    const isNumeric = ['booksTax', 'gstr2bTax', 'delta'].includes(header.id);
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
                    No invoices match the current filter.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => {
                  const isSelected = row.original.id === selectedRowId;
                  return (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedRowId(isSelected ? null : row.original.id)}
                      className={`h-10 cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#F1F5F9]' : 'hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {row.getAllCells().map((cell) => {
                        const isNumeric = ['booksTax', 'gstr2bTax', 'delta'].includes(cell.column.id);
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Selected invoice detail bar */}
        {selectedRow && (
          <div className="flex flex-col gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 sm:flex-row sm:items-center sm:justify-between text-[12px]">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-[#0F172A]">{selectedRow.vendorName}</span>
                <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                <span className="tabular-mono text-[#475569]">{selectedRow.invoiceNumber}</span>
                <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                <span className="text-[#64748B]">Source: {selectedRow.source}</span>
                <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                <span className="text-[#64748B]">IMS: {selectedRow.imsAction}</span>
              </div>
              <p className="text-[#475569]">{selectedRow.note}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedRowId(null)}
              className="text-[12px] font-medium text-[#475569] hover:text-[#0F172A] whitespace-nowrap self-start sm:self-center"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
