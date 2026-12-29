import type { DatasetStatus } from '../services/researchDataService';

const STATUS_STYLES: Record<DatasetStatus, { bg: string; text: string; border: string; label: string }> = {
  'Verified source data': {
    bg: 'bg-[var(--an-teal-tint)]',
    text: 'text-[var(--an-teal-ink)]',
    border: 'border-[#B5D4CE]',
    label: 'Observed / Verified',
  },
  'Partially verified': {
    bg: 'bg-[var(--an-amber-tint)]',
    text: 'text-[var(--an-amber-ink)]',
    border: 'border-[#E5CA99]',
    label: 'Partially verified',
  },
  'Historical data': {
    bg: 'bg-[var(--an-brand-tint)]',
    text: 'text-[var(--an-brand)]',
    border: 'border-[#B9D0DE]',
    label: 'Historical baseline',
  },
  'Derived indicator': {
    bg: 'bg-[var(--an-stone)]',
    text: 'text-[var(--an-ink)]',
    border: 'border-[var(--an-border-ink)]',
    label: 'Derived indicator',
  },
  'Forecast estimate': {
    bg: 'bg-[var(--an-research-tint)]',
    text: 'text-[var(--an-research-ink)]',
    border: 'border-[var(--an-research-border)]',
    label: 'Forecast estimate',
  },
  'Simulated demonstration data': {
    bg: 'bg-[var(--an-crimson-tint)]',
    text: 'text-[var(--an-crimson-ink)]',
    border: 'border-[#D9AEB2]',
    label: 'Simulated demo',
  },
  'Data unavailable': {
    bg: 'bg-[var(--an-stone)]',
    text: 'text-[var(--an-ink-muted)]',
    border: 'border-[var(--an-border-ink)]',
    label: 'Not reported',
  },
};

interface DataStatusBadgeProps {
  status: DatasetStatus;
  compact?: boolean;
  fullLabel?: boolean;
}

export function DataStatusBadge({ status, compact = false, fullLabel = false }: DataStatusBadgeProps) {
  const s = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center rounded-[8px] border font-display font-semibold whitespace-nowrap ${s.bg} ${s.text} ${s.border} ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-[12px]'
      }`}
      title={status}
    >
      {fullLabel ? status : s.label}
    </span>
  );
}
