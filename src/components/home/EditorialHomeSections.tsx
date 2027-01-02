import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  getExtractionAudit,
  getWeeklySummaries,
} from '../../services/surveillanceApi';
import { formatNumber } from '../../utils/format';

export function EditorialHomeSections() {
  const audit = getExtractionAudit();
  const weeklySummaries = getWeeklySummaries();

  const signalPreviewData = weeklySummaries.map(w => ({
    label: `Wk ${w.weekNumber}`,
    alerts: w.extractedCount,
    cases: w.totalCases,
    period: w.periodLabel,
    isPeak: w.weekNumber === 8,
  }));

  return (
    <>
      {/* Snapshot KPIs */}
      <section aria-label="National surveillance snapshot" className="an-container mt-8 lg:mt-10">
        <div className="an-depth-1 overflow-hidden">
          <div className="grid grid-cols-2 divide-y divide-[var(--an-border-ink)] sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            <div className="p-5 sm:p-6">
              <div className="font-sans text-[13px] font-semibold text-[var(--an-ink-muted)]">
                Outbreak alerts
              </div>
              <div className="mt-1.5 font-mono text-[clamp(28px,3vw,38px)] font-bold tabular-nums leading-none tracking-[-0.025em] text-[var(--an-brand)]">
                {formatNumber(audit.recordsExtracted)}
              </div>
              <div className="mt-2 font-mono text-[12px] text-[var(--an-ink-subtle)]">
                Verified IDSP rows
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <div className="font-sans text-[13px] font-semibold text-[var(--an-ink-muted)]">
                Reported cases
              </div>
              <div className="mt-1.5 font-mono text-[clamp(28px,3vw,38px)] font-bold tabular-nums leading-none tracking-[-0.025em] text-[var(--an-ink)]">
                {formatNumber(audit.totalCases)}
              </div>
              <div className="mt-2 font-mono text-[12px] text-[var(--an-ink-subtle)]">
                {audit.uniqueStates} States/UTs · {audit.uniqueDistricts} districts
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <div className="font-sans text-[13px] font-semibold text-[var(--an-ink-muted)]">
                Reported deaths
              </div>
              <div className="mt-1.5 font-mono text-[clamp(28px,3vw,38px)] font-bold tabular-nums leading-none tracking-[-0.025em] text-[var(--an-ink)]">
                {formatNumber(audit.totalDeaths)}
              </div>
              <div className="mt-2 font-mono text-[12px] text-[var(--an-ink-subtle)]">
                Observed bulletin count
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <div className="font-sans text-[13px] font-semibold text-[var(--an-ink-muted)]">
                Diseases tracked
              </div>
              <div className="mt-1.5 font-mono text-[clamp(28px,3vw,38px)] font-bold tabular-nums leading-none tracking-[-0.025em] text-[var(--an-teal-ink)]">
                {formatNumber(audit.uniqueDiseases)}
              </div>
              <div className="mt-2 font-mono text-[12px] text-[var(--an-ink-subtle)]">
                Weeks 1–8 · 2026
              </div>
            </div>
          </div>

          <div className="border-t border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-5 py-2.5 text-[13px] text-[var(--an-ink-muted)] sm:px-6">
            Source: {audit.dateCoverage.reportingPeriod}.
          </div>
        </div>
      </section>

      {/* Simple Weekly Overview & Core Actions */}
      <section aria-labelledby="weekly-summary-heading" className="an-container mt-10 lg:mt-12">
        <div className="an-depth-1 overflow-hidden p-5 sm:p-6">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-5">
              <h2
                id="weekly-summary-heading"
                className="font-editorial text-2xl font-bold tracking-[-0.02em] text-[var(--an-ink)]"
              >
                Explore the data
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--an-ink-muted)]">
                Use the tabs above to view outbreak locations on the map, track weekly trends, check short-term forecasts, or review data sources.
              </p>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link to="/atlas" className="an-btn-primary">
                  Open Map
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to="/timeline" className="an-btn-secondary">
                  View Timeline
                </Link>
                <Link to="/forecast" className="an-btn-secondary">
                  Forecast
                </Link>
                <Link to="/data-quality" className="an-btn-secondary">
                  Data Sources
                </Link>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <div className="rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                  <span className="font-display font-semibold text-[var(--an-ink)]">
                    Weekly outbreak alerts (Wk 1–8)
                  </span>
                  <span className="font-mono text-[12px] text-[var(--an-ink-subtle)]">
                    Amber highlights Week 8 peak
                  </span>
                </div>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={signalPreviewData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(20, 40, 58, 0.12)" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 12, fill: '#415263' }}
                        axisLine={{ stroke: 'rgba(20, 40, 58, 0.15)' }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 12, fill: '#415263' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          border: '1px solid rgba(20, 40, 58, 0.2)',
                          borderRadius: '10px',
                          fontSize: '13px',
                        }}
                        formatter={(val, _name, item) => [
                          `${formatNumber(Number(val ?? 0))} alerts (${formatNumber(item?.payload?.cases ?? 0)} cases)`,
                          'IDSP Observed',
                        ]}
                        labelFormatter={(label, payload) => {
                          const period = payload?.[0]?.payload?.period;
                          return period ? `${label} · ${period}` : String(label);
                        }}
                      />
                      <Bar dataKey="alerts" radius={[4, 4, 0, 0]}>
                        {signalPreviewData.map(entry => (
                          <Cell
                            key={entry.label}
                            fill={entry.isPeak ? '#E6A23C' : '#1E4D6B'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
