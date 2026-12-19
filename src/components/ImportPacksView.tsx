import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  tableFeatures,
  useTable,
  type ColumnDef,
} from '@tanstack/react-table';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Search,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import type * as XLSX from 'xlsx';
import { useWorkspace } from '../context/WorkspaceContext';
import type { ColumnKind, ImportSourceType } from '../types/gst';
import {
  extractSheetDataset,
  loadSamplePurchaseRegister,
  parseUploadedFile,
  triggerTemplateDownload,
} from '../utils/fileParser';
import { formatFileSize } from '../utils/format';

const previewFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric },
});

const SOURCE_LABELS: Record<ImportSourceType, string> = {
  auto: 'Auto-Detect',
  'purchase-register': 'Purchase Register',
  'gstr-2b': 'GSTR-2B Export',
  'ims-extract': 'IMS Extract',
};

export function ImportPacksView() {
  const { parsedDataset, setParsedDataset, activeGstin, activePeriod } = useWorkspace();
  const [sourceType, setSourceType] = useState<ImportSourceType>('auto');
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [globalFilter, setGlobalFilter] = useState('');
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const workbookRef = useRef<XLSX.WorkBook | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = async (file: File) => {
    setErrorMessage(null);
    setIsParsing(true);
    try {
      const { dataset, workbook } = await parseUploadedFile(file, sourceType);
      workbookRef.current = workbook ?? null;
      setParsedDataset(dataset);
      setGlobalFilter('');
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to parse the selected file.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleSheetChange = (sheetName: string) => {
    const wb = workbookRef.current;
    if (!wb || !parsedDataset) return;
    setErrorMessage(null);
    try {
      const next = extractSheetDataset(wb, sheetName, {
        fileName: parsedDataset.fileName,
        fileSizeBytes: parsedDataset.fileSizeBytes,
        fileType: parsedDataset.fileType === 'xls' ? 'xls' : 'xlsx',
        sourceType: parsedDataset.sourceType,
      });
      setParsedDataset(next);
      setGlobalFilter('');
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to switch worksheet.');
    }
  };

  const handleLoadSample = () => {
    setErrorMessage(null);
    workbookRef.current = null;
    const sample = loadSamplePurchaseRegister();
    setParsedDataset(sample);
    setGlobalFilter('');
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const handleReset = () => {
    workbookRef.current = null;
    setParsedDataset(null);
    setErrorMessage(null);
    setGlobalFilter('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const onFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const kindMap = useMemo(() => {
    const map = new Map<string, ColumnKind>();
    if (parsedDataset) {
      for (const col of parsedDataset.columns) {
        map.set(col.key, col.kind);
      }
    }
    return map;
  }, [parsedDataset]);

  const tableColumns = useMemo<ColumnDef<typeof previewFeatures, Record<string, string>>[]>(() => {
    if (!parsedDataset) return [];
    return parsedDataset.headers.map((header) => {
      const kind = kindMap.get(header) ?? 'text';
      const isMono = kind === 'gstin' || kind === 'invoice' || kind === 'currency' || kind === 'date';
      return {
        accessorKey: header,
        header,
        cell: ({ getValue }) => {
          const val = String(getValue() ?? '');
          return (
            <span
              className={`block max-w-[220px] truncate text-[12px] ${
                isMono ? 'tabular-mono text-[#0F172A]' : 'text-[#0F172A]'
              }`}
              title={val}
            >
              {val || '—'}
            </span>
          );
        },
      };
    });
  }, [parsedDataset, kindMap]);

  const rows = useMemo(() => parsedDataset?.rows ?? [], [parsedDataset]);

  const table = useTable({
    features: previewFeatures,
    data: rows,
    columns: tableColumns,
    state: { globalFilter, pagination },
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    globalFilterFn: 'includesString',
  });

  const detectedGstFields = useMemo(
    () => parsedDataset?.columns.filter((c) => c.matchedField !== null) ?? [],
    [parsedDataset],
  );

  const totalFilteredRows = table.getFilteredRowModel().rows.length;
  const pageCount = Math.max(1, table.getPageCount());

  return (
    <div className="space-y-5 animate-view-enter">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#E2E8F0] pb-4">
        <div className="space-y-1">
          <h1 className="text-[20px] font-semibold tracking-tight text-[#0F172A]">
            Import &amp; Packs
          </h1>
          <p className="text-[13px] text-[#475569]">
            Parse Purchase Register, GSTR-2B, or IMS exports locally in memory ·{' '}
            <span className="tabular-mono text-[12px] text-[#0F172A]">{activeGstin.gstin}</span> ·{' '}
            {activePeriod.label}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={triggerTemplateDownload}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] px-3 text-[12px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] hover:border-[#CBD5E1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/20 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
            <span>CSV Template</span>
          </button>
          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#0F172A] px-3 text-[12px] font-medium text-[#FFFFFF] hover:bg-[#1E293B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A] focus-visible:ring-offset-2 whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Load Sample Register</span>
          </button>
        </div>
      </div>

      {/* Dropzone & Source selector */}
      <section className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-5 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <label htmlFor="source-type-select" className="text-[12px] font-medium text-[#475569]">
              Expected file type
            </label>
            <select
              id="source-type-select"
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value as ImportSourceType)}
              className="h-8 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[12px] text-[#0F172A] hover:border-[#CBD5E1] focus:border-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/15"
            >
              {(Object.keys(SOURCE_LABELS) as ImportSourceType[]).map((key) => (
                <option key={key} value={key}>
                  {SOURCE_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
          <span className="text-[12px] text-[#64748B]">
            Accepted: <span className="tabular-mono">.csv</span>, <span className="tabular-mono">.xlsx</span>,{' '}
            <span className="tabular-mono">.xls</span> · Processed via PapaParse &amp; SheetJS
          </span>
        </div>

        <div
          onDragEnter={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Upload CSV or Excel file"
          className={`flex flex-col items-center justify-center rounded-[6px] border border-dashed px-6 py-10 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A] focus-visible:ring-offset-2 ${
            isDragging
              ? 'border-[#0F172A] bg-[#F1F5F9]'
              : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#94A3B8] hover:bg-[#F1F5F9]/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={onFileInputChange}
            className="hidden"
          />
          <Upload className="h-5 w-5 text-[#475569]" aria-hidden="true" />
          <p className="mt-2.5 text-[13px] font-medium text-[#0F172A]">
            {isParsing ? 'Parsing file locally...' : 'Drop a CSV or Excel file here, or click to browse'}
          </p>
          <p className="mt-1 text-[12px] text-[#64748B]">
            Your file never leaves this browser tab. Large exports preview instantly without upload.
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[6px] border border-[#FECDD3] bg-[#FFF1F2] px-3.5 py-2.5 text-[12px] text-[#BE123C]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}
      </section>

      {/* Parsed Preview Section */}
      {parsedDataset ? (
        <section className="space-y-4">
          {/* File metadata bar */}
          <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3.5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[13px]">
                  <span className="font-semibold text-[#0F172A] truncate">
                    {parsedDataset.fileName}
                  </span>
                  <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                  <span className="text-[#475569]">
                    {SOURCE_LABELS[parsedDataset.sourceType]}
                  </span>
                  <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                  <span className="tabular-mono text-[12px] text-[#64748B]">
                    {formatFileSize(parsedDataset.fileSizeBytes)}
                  </span>
                  <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                  <span className="tabular-mono text-[12px] text-[#0F172A]">
                    {parsedDataset.rows.length} rows
                  </span>
                  <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                  <span className="tabular-mono text-[12px] text-[#0F172A]">
                    {parsedDataset.headers.length} columns
                  </span>
                </div>

                {detectedGstFields.length > 0 && (
                  <p className="text-[12px] text-[#64748B]">
                    Detected GST columns:{' '}
                    <span className="text-[#0F172A]">
                      {detectedGstFields.map((c) => c.matchedField).join(' · ')}
                    </span>
                  </p>
                )}

                {parsedDataset.warnings.map((warning) => (
                  <p key={warning} className="text-[12px] text-[#B45309]">
                    {warning}
                  </p>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {parsedDataset.sheetNames.length > 1 && (
                  <select
                    aria-label="Select worksheet"
                    value={parsedDataset.activeSheet}
                    onChange={(e) => handleSheetChange(e.target.value)}
                    className="h-8 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[12px] text-[#0F172A] focus:border-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/15"
                  >
                    {parsedDataset.sheetNames.map((name) => (
                      <option key={name} value={name}>
                        Sheet: {name}
                      </option>
                    ))}
                  </select>
                )}

                <div className="relative w-[200px]">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={globalFilter}
                    onChange={(e) => {
                      setGlobalFilter(e.target.value);
                      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                    }}
                    placeholder="Search preview..."
                    className="h-8 w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] pl-8 pr-2.5 text-[12px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F172A] focus:bg-[#FFFFFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/15"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] px-2.5 text-[12px] font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/20 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>
            </div>
          </div>

          {/* TanStack Table preview grid */}
          <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id} className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                      {headerGroup.headers.map((header) => {
                        const kind = kindMap.get(header.id) ?? 'text';
                        const isNumeric = kind === 'currency';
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
                      <td
                        colSpan={Math.max(1, tableColumns.length)}
                        className="px-4 py-10 text-center text-[13px] text-[#64748B]"
                      >
                        No rows match &ldquo;{globalFilter}&rdquo;.
                      </td>
                    </tr>
                  ) : (
                    table.getRowModel().rows.map((row) => (
                      <tr key={row.id} className="h-9 hover:bg-[#F8FAFC]">
                        {row.getAllCells().map((cell) => {
                          const kind = kindMap.get(cell.column.id) ?? 'text';
                          const isNumeric = kind === 'currency';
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

            {/* Pagination bar */}
            <div className="flex flex-col gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between text-[12px] text-[#475569]">
              <div className="flex items-center gap-3">
                <span className="tabular-mono">
                  {totalFilteredRows} row{totalFilteredRows === 1 ? '' : 's'}
                </span>
                <label className="inline-flex items-center gap-1.5">
                  <span>Rows per page</span>
                  <select
                    value={pagination.pageSize}
                    onChange={(e) =>
                      setPagination({ pageIndex: 0, pageSize: Number(e.target.value) })
                    }
                    className="h-7 rounded-[4px] border border-[#E2E8F0] bg-[#FFFFFF] px-1.5 text-[12px] text-[#0F172A] tabular-mono focus:border-[#0F172A] focus-visible:outline-none"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <span className="tabular-mono">
                  Page {pagination.pageIndex + 1} of {pageCount}
                </span>
                <button
                  type="button"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                  aria-label="Previous page"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] border border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                  aria-label="Next page"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] border border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-5 py-4 text-[13px] text-[#64748B]">
          No file preview loaded yet. Drop a Purchase Register, GSTR-2B, or IMS file above, or click{' '}
          <button
            type="button"
            onClick={handleLoadSample}
            className="font-medium text-[#0F172A] hover:underline"
          >
            Load Sample Register
          </button>{' '}
          to test sorting, filtering, and GST column auto-detection immediately.
        </section>
      )}
    </div>
  );
}
