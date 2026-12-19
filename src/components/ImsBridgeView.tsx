import { useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { formatDeltaINR, formatINR } from '../utils/format';
import { StatusLabel } from './StatusLabel';

export function ImsBridgeView() {
  const { activeGstin, activePeriod, snapshot } = useWorkspace();
  const [includePending, setIncludePending] = useState(false);

  const pendingLine = snapshot.bridgeLines.find((line) => line.deferrable);
  const pendingAbsAmount = pendingLine ? Math.abs(pendingLine.amount) : 0;

  const baseLine = snapshot.bridgeLines.find((l) => l.deltaType === 'base');
  const totalLine = snapshot.bridgeLines.find((l) => l.deltaType === 'total');

  const baseAmount = baseLine?.amount ?? 0;
  const projectedClaimable = (totalLine?.amount ?? 0) + (includePending ? pendingAbsAmount : 0);

  return (
    <div className="space-y-5 animate-view-enter">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#E2E8F0] pb-4">
        <div className="space-y-1">
          <h1 className="text-[20px] font-semibold tracking-tight text-[#0F172A]">
            IMS &amp; 3B Bridge
          </h1>
          <p className="text-[13px] text-[#475569]">
            Placeholder GSTR-2B to GSTR-3B Table 4 tie-out ·{' '}
            <span className="tabular-mono text-[12px] text-[#0F172A]">{activeGstin.gstin}</span> ·{' '}
            {activePeriod.label}
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-1 self-start sm:self-auto"
          role="group"
          aria-label="IMS pending item assumption"
        >
          <button
            type="button"
            onClick={() => setIncludePending(false)}
            className={`rounded-[6px] px-2.5 py-1 text-[12px] font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/20 ${
              !includePending
                ? 'bg-[#0F172A] text-[#FFFFFF]'
                : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
            }`}
          >
            Defer Pending IMS
          </button>
          <button
            type="button"
            onClick={() => setIncludePending(true)}
            className={`rounded-[6px] px-2.5 py-1 text-[12px] font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/20 ${
              includePending
                ? 'bg-[#0F172A] text-[#FFFFFF]'
                : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
            }`}
          >
            Accept Pending IMS
          </button>
        </div>
      </div>

      {/* Bridge headline summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-4">
          <p className="text-[12px] text-[#64748B]">GSTR-2B Baseline</p>
          <p className="mt-1.5 tabular-mono text-[20px] font-semibold text-[#0F172A]">
            {formatINR(baseAmount)}
          </p>
        </div>
        <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-4">
          <p className="text-[12px] text-[#64748B]">Pending IMS Adjustment</p>
          <p className="mt-1.5 tabular-mono text-[20px] font-semibold text-[#B45309]">
            {includePending ? '₹0.00' : formatDeltaINR(-pendingAbsAmount)}
          </p>
        </div>
        <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-4">
          <p className="text-[12px] text-[#64748B]">Projected 3B Table 4(C)</p>
          <p className="mt-1.5 tabular-mono text-[20px] font-semibold text-[#059669]">
            {formatINR(projectedClaimable)}
          </p>
        </div>
      </div>

      {/* Bridge ledger table */}
      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-medium text-[#475569]">
                <th className="px-4 py-2.5 w-14">Step</th>
                <th className="px-4 py-2.5">Bridge Line Item</th>
                <th className="px-4 py-2.5">Return Reference</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Amount (INR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {snapshot.bridgeLines.map((line) => {
                const isTotal = line.deltaType === 'total';
                const displayAmount = line.deferrable
                  ? includePending
                    ? 0
                    : line.amount
                  : isTotal
                    ? projectedClaimable
                    : line.amount;

                const amountClass = isTotal
                  ? 'font-semibold text-[#0F172A]'
                  : line.deferrable && includePending
                    ? 'text-[#64748B]'
                    : displayAmount < 0
                      ? 'text-[#BE123C]'
                      : line.deltaType === 'add'
                        ? 'text-[#059669]'
                        : 'text-[#0F172A]';

                return (
                  <tr
                    key={line.id}
                    className={`${isTotal ? 'bg-[#F8FAFC] border-t border-[#E2E8F0]' : 'hover:bg-[#F8FAFC]'}`}
                  >
                    <td className="px-4 py-3 tabular-mono text-[12px] text-[#64748B]">{line.step}</td>
                    <td className={`px-4 py-3 text-[13px] ${isTotal ? 'font-semibold text-[#0F172A]' : 'text-[#0F172A]'}`}>
                      {line.description}
                      {line.deferrable && (
                        <span className="ml-2 text-[11px] text-[#64748B]">
                          ({includePending ? 'Included in claim' : 'Deferred to next period'})
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-mono text-[12px] text-[#475569] whitespace-nowrap">
                      {line.tableRef}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusLabel
                        status={line.deferrable && includePending ? 'matched' : line.status}
                        text={
                          line.deferrable
                            ? includePending
                              ? 'Accepted'
                              : 'Deferred'
                            : isTotal
                              ? 'Net Claimable'
                              : undefined
                        }
                      />
                    </td>
                    <td className={`px-4 py-3 text-right tabular-mono text-[13px] whitespace-nowrap ${amountClass}`}>
                      {line.deltaType === 'base' || isTotal
                        ? formatINR(displayAmount)
                        : formatDeltaINR(displayAmount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-[12px] text-[#64748B]">
        Values above are deterministic sample figures tied to the active GSTIN and tax period. Automated
        IMS action exports and GSTR-3B Table 4 JSON packs will be wired into this bridge in the next phase.
      </p>
    </div>
  );
}
