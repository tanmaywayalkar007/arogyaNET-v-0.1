import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  tone?: 'brand' | 'critical' | 'watchlist';
  requireRationale?: boolean;
  rationaleLabel?: string;
  rationalePlaceholder?: string;
  onConfirm: (rationale?: string) => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  tone = 'brand',
  requireRationale = false,
  rationaleLabel = 'Rationale',
  rationalePlaceholder = 'Document evidence or reasoning for this analyst action...',
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [rationale, setRationale] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setRationale('');
      setError('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const btnBg =
    tone === 'critical'
      ? 'bg-[#881C24] hover:bg-[#6E151C]'
      : tone === 'watchlist'
        ? 'bg-[#8A5300] hover:bg-[#6D4100]'
        : 'bg-[#1E4D6B] hover:bg-[#14354A]';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (requireRationale && rationale.trim().length < 8) {
      setError('Please enter a rationale of at least 8 characters.');
      return;
    }
    onConfirm(rationale.trim() || undefined);
  };

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-[#14283A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={e => e.stopPropagation()}
        className="an-depth-3 w-full max-w-md p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="confirm-dialog-title" className="font-editorial text-[20px] font-bold text-[var(--an-ink)]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation dialog"
            className="rounded-[10px] p-1.5 text-[var(--an-ink-muted)] transition-colors hover:bg-[var(--an-sidebar)] hover:text-[var(--an-ink)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-2 text-[15px] leading-relaxed text-[var(--an-ink-muted)]">{description}</p>

        {requireRationale && (
          <div className="mt-4">
            <label htmlFor="confirm-rationale" className="block text-[13px] font-semibold text-[var(--an-ink)]">
              {rationaleLabel} <span className="text-[var(--an-crimson-ink)]">*</span>
            </label>
            <textarea
              id="confirm-rationale"
              rows={3}
              value={rationale}
              onChange={e => {
                setRationale(e.target.value);
                if (error) setError('');
              }}
              placeholder={rationalePlaceholder}
              className="mt-1.5 w-full rounded-[12px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-2 text-[14px] text-[var(--an-ink)] placeholder:text-[var(--an-ink-subtle)] focus:border-[var(--an-brand)]"
            />
            {error && (
              <p className="mt-1 text-[13px] font-medium text-[var(--an-crimson-ink)]" role="alert">
                {error}
              </p>
            )}
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-3 border-t border-[var(--an-border-ink)] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="an-btn-secondary"
          >
            Cancel
          </button>
          <button
            type="submit"
            className={`whitespace-nowrap rounded-[12px] px-4 py-2 font-display text-[14px] font-semibold text-white transition-colors ${btnBg}`}
          >
            {confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
