import type { AnalystDisposition, SeverityTier } from '../types/surveillance';
import { DISPOSITION_META, SEVERITY_META } from '../utils/format';

export function SeverityLabel({ tier, showScore }: { tier: SeverityTier; showScore?: number }) {
  const m = SEVERITY_META[tier];
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold"
      style={{ color: m.color }}
    >
      <span>{m.label}</span>
      {showScore !== undefined && (
        <span className="font-mono text-[12px] font-normal tabular-nums text-[var(--an-ink-muted)]">
          {showScore}
        </span>
      )}
    </span>
  );
}

export function DispositionLabel({ disposition }: { disposition: AnalystDisposition }) {
  const m = DISPOSITION_META[disposition];
  return (
    <span className="whitespace-nowrap text-[13px] font-medium" style={{ color: m.color }}>
      {m.label}
    </span>
  );
}

export function ProvenanceNote({
  kind,
  text,
}: {
  kind: 'observed' | 'derived' | 'illustrative' | 'unavailable';
  text?: string;
}) {
  const cfg = {
    observed: { label: 'IDSP observed', color: 'var(--an-teal-ink)' },
    derived: { label: 'Derived metric', color: 'var(--an-research-ink)' },
    illustrative: { label: 'Illustrative scenario', color: 'var(--an-amber-ink)' },
    unavailable: { label: 'Not reported', color: 'var(--an-ink-muted)' },
  }[kind];

  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12px] font-medium"
      style={{ color: cfg.color }}
    >
      <span>{text ?? cfg.label}</span>
    </span>
  );
}
