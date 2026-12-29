import { useId, useState, type ReactNode } from 'react';
import { HelpCircle } from 'lucide-react';

interface TooltipProps {
  term: string;
  definition: string;
  children?: ReactNode;
}

export function GlossaryTooltip({ term, definition, children }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <span
      className="relative inline-flex items-center gap-1 align-middle"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {children}
      <button
        type="button"
        aria-label={`Explain ${term}`}
        aria-describedby={open ? id : undefined}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={e => {
          e.stopPropagation();
          setOpen(v => !v);
        }}
        className="inline-flex h-5 w-5 items-center justify-center rounded-md text-[var(--an-ink-muted)] transition-colors hover:text-[var(--an-brand)]"
      >
        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          className="an-depth-3 pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-64 -translate-x-1/2 !rounded-[12px] p-3 text-left text-[13px] font-normal leading-relaxed text-[var(--an-ink)]"
        >
          <span className="block font-display font-semibold text-[var(--an-brand)]">{term}</span>
          <span className="mt-0.5 block text-[var(--an-ink-muted)]">{definition}</span>
        </span>
      )}
    </span>
  );
}
