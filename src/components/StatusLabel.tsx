import type { ReconciliationStatus } from '../types/gst';

interface StatusMeta {
  label: string;
  classes: string;
}

const STATUS_STYLES: Record<ReconciliationStatus, StatusMeta> = {
  matched: {
    label: 'Matched',
    classes: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]',
  },
  pending: {
    label: 'Pending',
    classes: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  },
  mismatch: {
    label: 'Mismatch',
    classes: 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]',
  },
  rollover: {
    label: 'Rollover',
    classes: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
  },
};

export function StatusLabel({
  status,
  text,
}: {
  status: ReconciliationStatus;
  text?: string;
}) {
  const meta = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-[6px] border px-2 py-0.5 text-[11px] font-medium leading-4 ${meta.classes}`}
    >
      {text ?? meta.label}
    </span>
  );
}
