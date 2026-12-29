import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';
import type { ExplainableInsight } from '../utils/intelligence';

const CATEGORY_LABEL: Record<ExplainableInsight['category'], string> = {
  volume: 'Burden & Volume',
  priority: 'Priority & Mortality',
  reporting: 'Reporting Timeliness',
  geography: 'Geographic Pattern',
  recurrence: 'Recurrence Signal',
};

export function ExplainableInsightPanel({
  insights,
  title = 'Explainable Intelligence Summary',
  subtitle = 'Structured, evidence-linked observations computed directly from the active filter. Zero unverified causal claims.',
  defaultExpandedFirst = false,
}: {
  insights: ExplainableInsight[];
  title?: string;
  subtitle?: string;
  defaultExpandedFirst?: boolean;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(
    defaultExpandedFirst && insights[0] ? insights[0].id : null
  );

  if (insights.length === 0) return null;

  return (
    <section
      aria-label={title}
      className="an-depth-1 p-5"
    >
      <div className="flex flex-col gap-1 border-b border-[var(--an-border-ink)] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-editorial text-[20px] font-bold text-[var(--an-ink)]">{title}</h2>
          <p className="mt-0.5 text-[14px] text-[var(--an-ink-muted)]">{subtitle}</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[12px] text-[var(--an-brand)]">
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
          Traceable to source rows
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {insights.map(insight => {
          const isOpen = expandedId === insight.id;
          return (
            <article
              key={insight.id}
              className="flex flex-col rounded-[14px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-4"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div>
                  <div className="font-mono text-[12px] font-medium text-[var(--an-brand)]">
                    {CATEGORY_LABEL[insight.category]} · {insight.confidence}
                  </div>
                  <h3 className="mt-1 font-editorial text-[16px] font-bold text-[var(--an-ink)]">
                    {insight.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : insight.id)}
                  aria-expanded={isOpen}
                  aria-controls={`evidence-${insight.id}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--an-brand)] transition-colors hover:bg-[var(--an-brand-tint)]"
                >
                  {isOpen ? 'Hide Audit' : 'Why?'}
                  {isOpen ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              <p className="mt-2 text-[14px] leading-relaxed text-[var(--an-ink)]">
                {insight.observation}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[var(--an-ink-muted)]">
                <span className="font-semibold text-[var(--an-ink)]">Evidence:</span>
                {insight.supportingIds.map(id => (
                  <Link
                    key={id}
                    to={`/investigation/${encodeURIComponent(id)}`}
                    className="font-mono font-medium text-[var(--an-brand)] underline decoration-[var(--an-brand)]/40 underline-offset-2 hover:decoration-[var(--an-brand)]"
                  >
                    {id}
                  </Link>
                ))}
              </div>

              {isOpen && (
                <div
                  id={`evidence-${insight.id}`}
                  className="mt-3 space-y-2 border-t border-[var(--an-border-ink)] pt-3 text-[13px] leading-relaxed"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <span className="font-semibold text-[var(--an-ink)]">Reporting Period: </span>
                      <span className="text-[var(--an-ink-muted)]">{insight.reportingPeriod}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[var(--an-ink)]">Geography: </span>
                      <span className="text-[var(--an-ink-muted)]">{insight.geography}</span>
                    </div>
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--an-ink)]">Calculation: </span>
                    <span className="text-[var(--an-ink-muted)]">{insight.calculation}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--an-ink)]">Missing Fields: </span>
                    <span className="text-[var(--an-ink-muted)]">{insight.missingFields}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--an-ink)]">Data Quality: </span>
                    <span className="text-[var(--an-ink-muted)]">{insight.dataQualityNote}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--an-ink)]">Interpretation: </span>
                    <span className="text-[var(--an-ink-muted)]">{insight.interpretation}</span>
                  </div>
                  <div className="rounded-[10px] border border-[#B8D4CA] bg-[var(--an-teal-tint)] px-3 py-2 text-[var(--an-ink)]">
                    <span className="font-semibold text-[var(--an-teal-ink)]">Recommended Verification: </span>
                    {insight.recommendedVerification}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
