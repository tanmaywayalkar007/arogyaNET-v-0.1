import { useEffect } from 'react';
import { X, CheckCircle2, AlertTriangle, FileText } from 'lucide-react';
import { getExtractionAudit, getWeeklySummaries } from '../services/surveillanceApi';
import { formatNumber, formatTimestampIST } from '../utils/format';

export function ModelHealthModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const audit = getExtractionAudit();
  const summaries = getWeeklySummaries();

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
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-[#14283A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="model-health-title"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="an-depth-3 flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden"
      >
        <div className="flex items-start justify-between border-b border-[var(--an-border-ink)] bg-[var(--an-sidebar)] px-6 py-4">
          <div>
            <p className="font-mono text-[12px] font-semibold text-[var(--an-brand)]">
              Surveillance audit &amp; provenance
            </p>
            <h2 id="model-health-title" className="mt-0.5 font-editorial text-[22px] font-bold text-[var(--an-ink)]">
              Model Health &amp; Data Quality
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Model Health panel"
            className="rounded-[10px] p-1.5 text-[var(--an-ink-muted)] hover:bg-[var(--an-stone)] hover:text-[var(--an-ink)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto px-6 py-5">
          {/* Summary metrics */}
          <div className="grid grid-cols-2 gap-4 border-b border-[var(--an-border-ink)] pb-5 sm:grid-cols-4">
            <div>
              <div className="text-[13px] text-[var(--an-ink-muted)]">Pages Inspected</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--an-ink)]">
                {audit.pagesInspected}
              </div>
              <div className="text-[12px] text-[var(--an-ink-muted)]">{audit.tablePagesParsed} table pages parsed</div>
            </div>
            <div>
              <div className="text-[13px] text-[var(--an-ink-muted)]">Records Extracted</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--an-teal-ink)]">
                {audit.recordsExtracted} / {audit.expectedRecordsFromCharts}
              </div>
              <div className="text-[12px] text-[var(--an-ink-muted)]">Exact match to weekly N= totals</div>
            </div>
            <div>
              <div className="text-[13px] text-[var(--an-ink-muted)]">Extraction Anomalies</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--an-ink)]">
                {audit.anomalyCount}
              </div>
              <div className="text-[12px] text-[var(--an-ink-muted)]">0 missing cases or deaths</div>
            </div>
            <div>
              <div className="text-[13px] text-[var(--an-ink-muted)]">Late-Reported Records</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--an-amber-ink)]">
                {audit.lateReportedRecords}
              </div>
              <div className="text-[12px] text-[var(--an-ink-muted)]">Reporting date null in source PDF</div>
            </div>
          </div>

          {/* Provenance & Freshness */}
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-4">
              <h3 className="flex items-center gap-2 font-display text-[14px] font-semibold text-[var(--an-ink)]">
                <FileText className="h-3.5 w-3.5 text-[var(--an-brand)]" aria-hidden="true" />
                Source provenance
              </h3>
              <dl className="mt-3 space-y-2 text-[13px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--an-ink-muted)]">Document</dt>
                  <dd className="text-right font-mono text-[var(--an-ink)]">{audit.sourceFileName}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--an-ink-muted)]">Reporting Period</dt>
                  <dd className="text-right font-medium text-[var(--an-ink)]">{audit.dateCoverage.reportingPeriod}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--an-ink-muted)]">Onset Range</dt>
                  <dd className="text-right font-mono text-[var(--an-ink)]">
                    {audit.dateCoverage.earliestOnsetDate} to {audit.dateCoverage.latestOnsetDate}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--an-ink-muted)]">Dataset Compiled</dt>
                  <dd className="text-right font-mono text-[var(--an-ink)]">{formatTimestampIST(audit.generatedAtIso)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--an-ink-muted)]">Geographic Resolution</dt>
                  <dd className="text-right text-[var(--an-ink)]">37 State/UT · 760 District polygons</dd>
                </div>
              </dl>
              <a
                href={audit.sourceAssetPath}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-block text-[13px] font-semibold text-[var(--an-brand)] underline underline-offset-2 hover:text-[var(--an-brand-hover)]"
              >
                Open original source PDF
              </a>
            </div>

            <div className="rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-4">
              <h3 className="font-display text-[14px] font-semibold text-[var(--an-ink)]">
                Model validation metrics
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-[var(--an-ink-muted)]">
                AarogyNet does not fabricate evaluation metrics when ground-truth labels or prospective baselines are absent.
              </p>
              <dl className="mt-3 space-y-2 text-[13px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--an-ink-muted)]">Precision / Recall / F1</dt>
                  <dd className="font-mono text-[var(--an-ink-muted)]">Not available</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--an-ink-muted)]">False Alarm Rate</dt>
                  <dd className="font-mono text-[var(--an-ink-muted)]">Not available</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--an-ink-muted)]">Detection Lead Time</dt>
                  <dd className="font-mono text-[var(--an-ink-muted)]">Not available (no pre-alert logs)</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--an-ink-muted)]">Forecast Backtest (MAE/MAPE)</dt>
                  <dd className="text-right text-[var(--an-brand)]">Computed live on Forecast screen</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--an-ink-muted)]">Missing Fields (Age / Report Date)</dt>
                  <dd className="font-mono text-[var(--an-ink)]">
                    {audit.missingFields.ageGroupUnextracted} / {audit.missingFields.reportingDateMissing}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          {/* Week-by-week cross-validation */}
          <section>
            <h3 className="font-display text-[14px] font-semibold text-[var(--an-ink)]">
              Weekly PDF cross-validation (extracted vs embedded chart totals)
            </h3>
            <div className="mt-2 overflow-x-auto rounded-[12px] border border-[var(--an-border-ink)]">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-[var(--an-sidebar)] text-[var(--an-ink-muted)]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Week</th>
                    <th className="px-3 py-2 font-semibold">Period</th>
                    <th className="px-3 py-2 text-right font-semibold">States Submitted</th>
                    <th className="px-3 py-2 text-right font-semibold">NIL</th>
                    <th className="px-3 py-2 text-right font-semibold">On-Time</th>
                    <th className="px-3 py-2 text-right font-semibold">Late</th>
                    <th className="px-3 py-2 text-right font-semibold">Extracted / Expected</th>
                    <th className="px-3 py-2 text-right font-semibold">Cases</th>
                    <th className="px-3 py-2 text-right font-semibold">Deaths</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--an-border-ink)] bg-[var(--an-surface)]">
                  {summaries.map(w => (
                    <tr key={w.weekNumber}>
                      <td className="px-3 py-2 font-mono font-medium text-[var(--an-ink)]">Wk {w.weekNumber}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-[var(--an-ink-muted)]">{w.periodLabel}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{w.statesSubmitted ?? 'N/A'}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{w.nilReports ?? 'N/A'}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{w.onTimeCount}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-[var(--an-amber-ink)]">{w.lateReportedCount}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1 text-[var(--an-teal-ink)]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {w.extractedCount}/{w.expectedTotalAlerts}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{formatNumber(w.totalCases)}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{w.totalDeaths}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Limitations */}
          <section>
            <h3 className="flex items-center gap-1.5 font-display text-[14px] font-semibold text-[var(--an-amber-ink)]">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              Known extraction &amp; methodology limitations
            </h3>
            <ul className="mt-2 space-y-2 text-[13px] leading-relaxed text-[var(--an-ink-muted)]">
              {audit.limitations.map((lim, i) => (
                <li key={i} className="flex gap-2">
                  <span className="font-mono text-[var(--an-ink-subtle)]">{String(i + 1).padStart(2, '0')}.</span>
                  <span>{lim}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="flex justify-end border-t border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="an-btn-primary"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
