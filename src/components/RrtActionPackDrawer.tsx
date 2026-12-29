import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, X } from 'lucide-react';
import { RrtActionPackPanel } from './RrtActionPackPanel';

export function RrtActionPackDrawer({
  open,
  onClose,
  recordId,
  title = 'Multilingual RRT Action Pack (EN / HI / MR)',
}: {
  open: boolean;
  onClose: () => void;
  recordId?: string;
  title?: string;
}) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    window.setTimeout(() => closeBtnRef.current?.focus(), 30);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const fullPath = recordId ? `/rrt-pack/${encodeURIComponent(recordId)}` : '/rrt-pack';

  return (
    <div
      className="fixed inset-0 z-[1100] flex justify-end bg-[#14283A]/45"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="flex h-full w-full max-w-2xl flex-col border-l border-[var(--an-border-ink)] bg-[var(--an-canvas)] shadow-[var(--an-shadow-3)]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--an-border-ink)] bg-[var(--an-surface)] px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="truncate font-editorial text-lg font-bold text-[var(--an-ink)]">
              {title}
            </h2>
            <p className="font-mono text-[11px] text-[var(--an-ink-muted)]">
              WhatsApp · SMS · Noto Sans Devanagari Action PDF
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to={fullPath}
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-2.5 py-1.5 font-display text-xs font-semibold text-[var(--an-brand)] hover:border-[var(--an-brand)]"
            >
              Full view
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close RRT Action Pack drawer"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[var(--an-border-ink)] text-[var(--an-ink-muted)] transition-colors hover:bg-[var(--an-sidebar)] hover:text-[var(--an-ink)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <RrtActionPackPanel
            initialRecordId={recordId}
            compact
            onNavigate={onClose}
          />
        </div>
      </div>
    </div>
  );
}
