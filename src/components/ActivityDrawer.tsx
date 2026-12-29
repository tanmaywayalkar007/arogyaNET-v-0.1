import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Clock, History } from 'lucide-react';
import { useAnalystState } from '../hooks/useAnalystState';
import { getOutbreakById } from '../services/surveillanceApi';
import { formatTimestampIST } from '../utils/format';

export function ActivityDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, markActivitiesRead } = useAnalystState();
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      markActivitiesRead();
    }
  }, [open, markActivitiesRead]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[1200] flex justify-end bg-[#14283A]/35"
      role="dialog"
      aria-modal="true"
      aria-label="Analyst activity and recently viewed briefs"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l border-[var(--an-border-ink)] bg-[var(--an-surface)] shadow-[var(--an-shadow-3)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--an-border-ink)] bg-[var(--an-sidebar)] px-5 py-4">
          <h2 className="font-editorial text-[20px] font-bold text-[var(--an-ink)]">
            Activity &amp; Recent Views
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close activity drawer"
            className="rounded-[10px] p-1.5 text-[var(--an-ink-muted)] transition-colors hover:bg-[var(--an-stone)] hover:text-[var(--an-ink)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 divide-y divide-[var(--an-border-ink)] overflow-y-auto">
          <section className="p-5">
            <h3 className="flex items-center gap-1.5 font-display text-[13px] font-semibold text-[var(--an-ink-muted)]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Recently viewed investigations
            </h3>
            {state.recentlyViewed.length === 0 ? (
              <p className="mt-2 text-[14px] text-[var(--an-ink-muted)]">
                Open any outbreak brief to keep a quick reference list here.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {state.recentlyViewed.map(id => {
                  const rec = getOutbreakById(id);
                  if (!rec) return null;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => {
                          navigate(`/investigation/${encodeURIComponent(id)}`);
                          onClose();
                        }}
                        className="w-full rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-3.5 py-2.5 text-left transition-colors hover:border-[var(--an-brand)] hover:bg-[var(--an-brand-tint)]/55"
                      >
                        <div className="font-mono text-[12px] font-medium text-[var(--an-brand)]">{rec.id}</div>
                        <div className="truncate text-[14px] font-medium text-[var(--an-ink)]">
                          {rec.disease} · {rec.district}, {rec.state}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="p-5">
            <h3 className="flex items-center gap-1.5 font-display text-[13px] font-semibold text-[var(--an-ink-muted)]">
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              Analyst activity log (local browser only)
            </h3>
            {state.activityLog.length === 0 ? (
              <p className="mt-2 text-[14px] text-[var(--an-ink-muted)]">
                Actions such as acknowledging records, saving filter presets, adding notes, or exporting briefs appear here.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {state.activityLog.map(ev => (
                  <li key={ev.id} className="border-b border-[var(--an-border-ink)] pb-2.5 text-[13px] last:border-b-0">
                    <div className="text-[var(--an-ink)]">{ev.summary}</div>
                    <div className="mt-1 flex items-center justify-between text-[12px] text-[var(--an-ink-muted)]">
                      <span className="font-mono">{formatTimestampIST(ev.timestampIso)}</span>
                      {ev.outbreakId && (
                        <button
                          type="button"
                          onClick={() => {
                            navigate(`/investigation/${encodeURIComponent(ev.outbreakId!)}`);
                            onClose();
                          }}
                          className="font-semibold text-[var(--an-brand)] hover:underline"
                        >
                          Open
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
