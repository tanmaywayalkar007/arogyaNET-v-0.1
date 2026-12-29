import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Info,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  getOutbreakRecordsSync,
  getWeeklySummaries,
} from '../services/surveillanceApi';
import {
  buildTimelineWeekSnapshot,
  generateExplainableInsights,
} from '../utils/intelligence';
import { formatIsoDateIST, formatNumber } from '../utils/format';
import { ProvenanceNote, SeverityLabel } from '../components/SeverityTag';
import { ExplainableInsightPanel } from '../components/ExplainableInsightPanel';
import {
  ChartFrame,
  EditorialPageHeader,
  LegendItem,
} from '../components/EditorialPrimitives';
import { DepthStage, ScrollReveal } from '../components/MotionPrimitives';

export function TimelineExplorerPage() {
  const allRecords = getOutbreakRecordsSync();
  const weeklySummaries = getWeeklySummaries();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialWeek = (() => {
    const p = Number(searchParams.get('week'));
    return Number.isInteger(p) && p >= 1 && p <= 8 ? p : 8;
  })();

  const [mode, setMode] = useState<'week' | 'range'>('week');
  const [activeWeek, setActiveWeek] = useState<number>(initialWeek);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [dateFrom, setDateFrom] = useState<string>('2025-12-29');
  const [dateTo, setDateTo] = useState<string>('2026-02-22');
  const [reportingFilter, setReportingFilter] = useState<'all' | 'on_time' | 'late'>('all');

  useEffect(() => {
    const p = Number(searchParams.get('week'));
    if (Number.isInteger(p) && p >= 1 && p <= 8 && p !== activeWeek) {
      setActiveWeek(p);
      setMode('week');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Controlled calm playback across Weeks 1–8
  useEffect(() => {
    if (!isPlaying) return;
    if (activeWeek >= 8) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setActiveWeek(w => {
        const next = Math.min(8, w + 1);
        setSearchParams({ week: String(next) }, { replace: true });
        return next;
      });
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [isPlaying, activeWeek, setSearchParams]);

  const selectWeek = (wk: number) => {
    const clamped = Math.max(1, Math.min(8, wk));
    setIsPlaying(false);
    setMode('week');
    setActiveWeek(clamped);
    setSearchParams({ week: String(clamped) }, { replace: true });
  };

  const weekOverviewChart = useMemo(
    () =>
      weeklySummaries.map(s => ({
        weekNumber: s.weekNumber,
        label: `Wk ${s.weekNumber}`,
        onTime: s.onTimeCount,
        late: s.lateReportedCount,
        cases: s.totalCases,
        period: s.periodLabel ?? '',
      })),
    [weeklySummaries]
  );

  const weekSnapshot = useMemo(
    () => buildTimelineWeekSnapshot(allRecords, weeklySummaries, activeWeek),
    [allRecords, weeklySummaries, activeWeek]
  );

  const activeRecords = useMemo(() => {
    let base =
      mode === 'week'
        ? allRecords.filter(r => r.weekNumber === activeWeek)
        : allRecords.filter(r => {
            if (!r.startDateIso) return false;
            return r.startDateIso >= dateFrom && r.startDateIso <= dateTo;
          });
    if (reportingFilter === 'on_time') base = base.filter(r => !r.isLateReported);
    if (reportingFilter === 'late') base = base.filter(r => r.isLateReported);
    return base.sort((a, b) => b.severityScore - a.severityScore || (b.cases ?? 0) - (a.cases ?? 0));
  }, [allRecords, mode, activeWeek, dateFrom, dateTo, reportingFilter]);

  const rangeTotals = useMemo(() => {
    const cases = activeRecords.reduce((s, r) => s + (r.cases ?? 0), 0);
    const deaths = activeRecords.reduce((s, r) => s + (r.deaths ?? 0), 0);
    const onTime = activeRecords.filter(r => !r.isLateReported).length;
    const late = activeRecords.filter(r => r.isLateReported).length;
    return {
      alerts: activeRecords.length,
      cases,
      deaths,
      onTime,
      late,
      states: new Set(activeRecords.map(r => r.state)).size,
      districts: new Set(activeRecords.map(r => `${r.state}::${r.district}`)).size,
    };
  }, [activeRecords]);

  const diseaseBreakdown = useMemo(() => {
    const map = new Map<string, { disease: string; alerts: number; cases: number }>();
    for (const r of activeRecords) {
      const cur = map.get(r.disease) ?? { disease: r.disease, alerts: 0, cases: 0 };
      cur.alerts += 1;
      cur.cases += r.cases ?? 0;
      map.set(r.disease, cur);
    }
    return [...map.values()].sort((a, b) => b.alerts - a.alerts || b.cases - a.cases).slice(0, 8);
  }, [activeRecords]);

  const stateBreakdown = useMemo(() => {
    const map = new Map<string, { state: string; alerts: number; cases: number }>();
    for (const r of activeRecords) {
      const cur = map.get(r.state) ?? { state: r.state, alerts: 0, cases: 0 };
      cur.alerts += 1;
      cur.cases += r.cases ?? 0;
      map.set(r.state, cur);
    }
    return [...map.values()].sort((a, b) => b.cases - a.cases || b.alerts - a.alerts).slice(0, 8);
  }, [activeRecords]);

  const insights = useMemo(
    () =>
      generateExplainableInsights(activeRecords, {
        periodLabel:
          mode === 'week'
            ? `IDSP Week ${activeWeek} (${weekSnapshot.periodLabel})`
            : `Onset ${formatIsoDateIST(dateFrom)} – ${formatIsoDateIST(dateTo)}`,
        maxItems: 2,
      }),
    [activeRecords, mode, activeWeek, weekSnapshot.periodLabel, dateFrom, dateTo]
  );

  const handleReset = () => {
    setIsPlaying(false);
    setMode('week');
    setActiveWeek(8);
    setReportingFilter('all');
    setDateFrom('2025-12-29');
    setDateTo('2026-02-22');
    setSearchParams({ week: '8' }, { replace: true });
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 lg:px-6 lg:py-8">
      <EditorialPageHeader
        index="04"
        kicker="Temporal surveillance · IDSP Weeks 1–8 (2026)"
        title="Outbreak timeline explorer"
        description="Step week by week or inspect a custom onset date range to examine reporting shifts, on-time versus late-reported tables, and district–disease co-occurrences."
        actions={
          <>
            <div className="inline-flex min-h-[44px] rounded-[12px] border border-[var(--an-control-border)] bg-[var(--an-sidebar)] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setMode('week');
                }}
                aria-pressed={mode === 'week'}
                className={`rounded-[10px] px-3 py-1.5 text-[13px] font-semibold transition-colors ${
                  mode === 'week'
                    ? 'bg-[var(--an-brand)] text-white'
                    : 'text-[var(--an-ink-muted)] hover:text-[var(--an-ink)]'
                }`}
              >
                By reporting week
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setMode('range');
                }}
                aria-pressed={mode === 'range'}
                className={`rounded-[10px] px-3 py-1.5 text-[13px] font-semibold transition-colors ${
                  mode === 'range'
                    ? 'bg-[var(--an-brand)] text-white'
                    : 'text-[var(--an-ink-muted)] hover:text-[var(--an-ink)]'
                }`}
              >
                Onset date range
              </button>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="an-btn-secondary min-h-[44px]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </button>
          </>
        }
      />

      {/* Week Scrubber or Custom Date Range */}
      <section aria-label="Timeline controls" className="an-depth-1 mt-5 p-4 sm:p-5">
        {mode === 'week' ? (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={activeWeek <= 1}
                  onClick={() => selectWeek(activeWeek - 1)}
                  aria-label="Previous reporting week"
                  className="an-btn-secondary min-h-[44px] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isPlaying && activeWeek === 8) setActiveWeek(1);
                    setIsPlaying(p => !p);
                  }}
                  className="an-btn-primary min-h-[44px]"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-4 w-4" aria-hidden="true" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" aria-hidden="true" />
                      {activeWeek === 8 ? 'Replay Wk 1–8' : 'Step playback'}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={activeWeek >= 8}
                  onClick={() => selectWeek(activeWeek + 1)}
                  aria-label="Next reporting week"
                  className="an-btn-secondary min-h-[44px] disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <div className="ml-1 sm:ml-2">
                  <span className="font-editorial text-lg font-bold text-[var(--an-ink)]">
                    Week {activeWeek}
                  </span>
                  <span className="ml-2 font-mono text-[12px] text-[var(--an-ink-muted)]">
                    {weekSnapshot.periodLabel}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="timeline-table-filter" className="text-[12px] font-semibold text-[var(--an-ink-muted)]">
                  Table:
                </label>
                <select
                  id="timeline-table-filter"
                  value={reportingFilter}
                  onChange={e => setReportingFilter(e.target.value as 'all' | 'on_time' | 'late')}
                  className="min-h-[44px] rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-1.5 text-[13px] text-[var(--an-ink)]"
                >
                  <option value="all">Regular &amp; Late-Reported</option>
                  <option value="on_time">Regular Weekly Table Only</option>
                  <option value="late">Late-Reported Table Only</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-3.5 py-2.5">
              <span className="font-mono text-[12px] font-semibold text-[var(--an-ink-muted)]">Wk 1</span>
              <input
                type="range"
                min={1}
                max={8}
                step={1}
                value={activeWeek}
                onChange={e => selectWeek(Number(e.target.value))}
                aria-label="Select IDSP reporting week"
                className="h-6 flex-1 cursor-pointer accent-[var(--an-brand)]"
              />
              <span className="font-mono text-[12px] font-semibold text-[var(--an-ink-muted)]">Wk 8</span>
            </div>

            <div className="h-48 w-full rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekOverviewChart} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(20,40,58,0.12)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#415263' }} axisLine={{ stroke: 'rgba(20,40,58,0.15)' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#415263' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #586979',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#14283A',
                    }}
                    labelFormatter={(lbl, payload) => {
                      const period = payload?.[0]?.payload?.period;
                      return period ? `${lbl} · ${period}` : String(lbl);
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar
                    dataKey="onTime"
                    name="Regular Table"
                    stackId="a"
                    fill="#1E4D6B"
                    cursor="pointer"
                    onClick={entry => {
                      const wk = (entry?.payload as { weekNumber?: number } | undefined)?.weekNumber;
                      if (wk) selectWeek(wk);
                    }}
                  >
                    {weekOverviewChart.map(entry => (
                      <Cell
                        key={`on-${entry.weekNumber}`}
                        fill={entry.weekNumber === activeWeek ? '#1E4D6B' : '#9EB6C6'}
                      />
                    ))}
                  </Bar>
                  <Bar
                    dataKey="late"
                    name="Late-reported table"
                    stackId="a"
                    fill="#E6A23C"
                    radius={[3, 3, 0, 0]}
                    cursor="pointer"
                    onClick={entry => {
                      const wk = (entry?.payload as { weekNumber?: number } | undefined)?.weekNumber;
                      if (wk) selectWeek(wk);
                    }}
                  >
                    {weekOverviewChart.map(entry => (
                      <Cell
                        key={`late-${entry.weekNumber}`}
                        fill={entry.weekNumber === activeWeek ? '#C6821E' : '#E5CA99'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <label htmlFor="onset-from" className="block text-[12px] font-semibold text-[var(--an-ink-muted)]">
                Onset Start Date (From)
              </label>
              <input
                id="onset-from"
                type="date"
                value={dateFrom}
                min="2025-11-01"
                max={dateTo}
                onChange={e => setDateFrom(e.target.value)}
                className="mt-1.5 min-h-[44px] rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-1.5 text-[13px] text-[var(--an-ink)]"
              />
            </div>
            <div>
              <label htmlFor="onset-to" className="block text-[12px] font-semibold text-[var(--an-ink-muted)]">
                Onset Start Date (To)
              </label>
              <input
                id="onset-to"
                type="date"
                value={dateTo}
                min={dateFrom}
                max="2026-02-28"
                onChange={e => setDateTo(e.target.value)}
                className="mt-1.5 min-h-[44px] rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-1.5 text-[13px] text-[var(--an-ink)]"
              />
            </div>
            <div>
              <label htmlFor="range-table-filter" className="block text-[12px] font-semibold text-[var(--an-ink-muted)]">
                Reporting Table
              </label>
              <select
                id="range-table-filter"
                value={reportingFilter}
                onChange={e => setReportingFilter(e.target.value as 'all' | 'on_time' | 'late')}
                className="mt-1.5 min-h-[44px] rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-1.5 text-[13px] text-[var(--an-ink)]"
              >
                <option value="all">Regular &amp; Late-Reported</option>
                <option value="on_time">Regular Weekly Table Only</option>
                <option value="late">Late-Reported Table Only</option>
              </select>
            </div>
            <p className="pb-2 text-[13px] text-[var(--an-ink-muted)]">
              Filters all 302 records by reported <strong className="text-[var(--an-ink)]">Outbreak Start Date</strong> (earliest in source: 15 Nov 2025).
            </p>
          </div>
        )}
      </section>

      {/* Hairline-Divided Period KPI Strip */}
      <section aria-label="Selected period metrics" className="an-depth-1 mt-5 overflow-hidden">
        <div className="grid grid-cols-2 divide-x divide-y divide-[var(--an-border-ink)] md:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
          <div className="p-4 sm:p-5">
            <span className="text-[12px] font-medium text-[var(--an-ink-muted)]">Alerts</span>
            <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[var(--an-ink)]">
              {rangeTotals.alerts}
            </div>
            <div className="mt-1.5 font-mono text-[11px] text-[var(--an-ink-muted)]">
              {mode === 'week' && weekSnapshot.prevAlertsDelta !== null
                ? `${weekSnapshot.prevAlertsDelta >= 0 ? '+' : ''}${weekSnapshot.prevAlertsDelta} vs Wk ${activeWeek - 1}`
                : 'IDSP observed'}
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <span className="text-[12px] font-medium text-[var(--an-ink-muted)]">Reported cases</span>
            <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[var(--an-ink)]">
              {formatNumber(rangeTotals.cases)}
            </div>
            <div className="mt-1.5 font-mono text-[11px] text-[var(--an-ink-muted)]">
              {mode === 'week' && weekSnapshot.prevCasesPctDelta !== null
                ? `${weekSnapshot.prevCasesPctDelta >= 0 ? '+' : ''}${weekSnapshot.prevCasesPctDelta}% vs Wk ${activeWeek - 1}`
                : 'IDSP observed'}
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <span className="text-[12px] font-medium text-[var(--an-ink-muted)]">Reported deaths</span>
            <div
              className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
                rangeTotals.deaths > 0 ? 'text-[var(--an-crimson-ink)]' : 'text-[var(--an-ink)]'
              }`}
            >
              {rangeTotals.deaths}
            </div>
            <div className="mt-1.5"><ProvenanceNote kind="observed" text="PDF row sum" /></div>
          </div>

          <div className="p-4 sm:p-5">
            <span className="text-[12px] font-medium text-[var(--an-ink-muted)]">Regular table</span>
            <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[var(--an-brand)]">
              {rangeTotals.onTime}
            </div>
            <div className="mt-1.5"><ProvenanceNote kind="observed" text="Has report date" /></div>
          </div>

          <div className="p-4 sm:p-5">
            <span className="text-[12px] font-medium text-[var(--an-ink-muted)]">Late-reported</span>
            <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[var(--an-amber-ink)]">
              {rangeTotals.late}
            </div>
            <div className="mt-1.5"><ProvenanceNote kind="observed" text="No report date" /></div>
          </div>

          <div className="p-4 sm:p-5">
            <span className="text-[12px] font-medium text-[var(--an-ink-muted)]">Geography</span>
            <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[var(--an-ink)]">
              {rangeTotals.states} <span className="text-sm font-normal text-[var(--an-ink-muted)]">ST</span>
            </div>
            <div className="mt-1.5 font-mono text-[11px] text-[var(--an-ink-muted)]">
              {rangeTotals.districts} active districts
            </div>
          </div>
        </div>
      </section>

      {/* Explainable insights for the active slice */}
      <div className="mt-5">
        <ExplainableInsightPanel
          insights={insights}
          title={
            mode === 'week'
              ? `Explainable Period Summary — Week ${activeWeek}`
              : 'Explainable Period Summary — Custom Onset Range'
          }
          subtitle="Descriptive observations derived strictly from the active time slice."
        />
      </div>

      {/* Disease & State Shift Charts */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ChartFrame
          title="Top diseases (alerts)"
          subtitle="Leading conditions reported during the active period."
          actions={<LegendItem swatchColor="#1E4D6B" label="Alerts" />}
        >
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={diseaseBreakdown}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(20,40,58,0.12)" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#415263' }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="disease"
                  width={135}
                  tick={{ fontSize: 11, fill: '#14283A' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #586979',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#14283A',
                  }}
                />
                <Bar dataKey="alerts" name="Alerts" fill="#1E4D6B" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartFrame>

        <ChartFrame
          title="Top states / UTs (reported cases)"
          subtitle="Absolute reported cases — not population-adjusted rates."
          actions={<LegendItem swatchColor="#247C73" label="Cases" />}
        >
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stateBreakdown}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(20,40,58,0.12)" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#415263' }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="state"
                  width={120}
                  tick={{ fontSize: 11, fill: '#14283A' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #586979',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#14283A',
                  }}
                />
                <Bar dataKey="cases" name="Cases" fill="#247C73" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartFrame>
      </div>

      {/* Repeat District-Disease Co-occurrences in Week Mode */}
      {mode === 'week' && (
        <section aria-label="Cross-week repeat co-occurrences" className="an-depth-1 mt-5 p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-editorial text-lg font-bold text-[var(--an-ink)]">
                Repeat district–disease co-occurrences ({weekSnapshot.repeatCoOccurrences.length})
              </h2>
              <p className="mt-0.5 text-[13px] text-[var(--an-ink-muted)]">
                District and disease combinations appearing in Week {activeWeek} that also appeared in an earlier week.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--an-amber)]/50 bg-[var(--an-amber-tint)] px-3 py-1.5 text-[12px] font-semibold text-[var(--an-amber-ink)]">
              <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Unlinked co-occurrences — verify sub-district details
            </span>
          </div>

          {weekSnapshot.repeatCoOccurrences.length === 0 ? (
            <p className="mt-3 text-[13px] text-[var(--an-ink-muted)]">
              {activeWeek === 1
                ? 'Week 1 is the opening baseline bulletin in this dataset — no prior weeks exist for comparison.'
                : 'No district–disease combinations in this week appeared in earlier weeks.'}
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {weekSnapshot.repeatCoOccurrences.map(item => (
                <div
                  key={`${item.state}-${item.district}-${item.disease}`}
                  className="rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3.5 text-xs"
                >
                  <div className="text-[13.5px] font-semibold text-[var(--an-ink)]">{item.disease}</div>
                  <div className="mt-0.5 text-[var(--an-ink-muted)]">
                    {item.district}, {item.state}
                  </div>
                  <div className="mt-2 font-mono text-[11px] text-[var(--an-brand)]">
                    Prior weeks: {item.priorWeekNumbers.map(w => `Wk ${w}`).join(', ')}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {item.currentWeekIds.map(id => (
                      <Link
                        key={id}
                        to={`/investigation/${encodeURIComponent(id)}`}
                        className="font-mono text-[11px] font-semibold text-[var(--an-brand)] underline underline-offset-2 hover:text-[var(--an-brand-hover)]"
                      >
                        {id}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Records Table */}
      <section aria-label="Records in selected timeline period" className="an-depth-1 mt-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--an-border-ink)] px-5 py-3.5">
          <div>
            <h2 className="font-editorial text-lg font-bold text-[var(--an-ink)]">
              Source records ({activeRecords.length})
            </h2>
            <p className="text-[13px] text-[var(--an-ink-muted)]">
              Sorted by derived triage severity score descending. Click any ID for full provenance and field notes.
            </p>
          </div>
          {mode === 'week' && weekSnapshot.statesSubmitted !== null && (
            <div className="font-mono text-[12px] text-[var(--an-ink-muted)]">
              Cover sheet: {weekSnapshot.statesSubmitted} States/UTs reported ({weekSnapshot.nilReports ?? 0} NIL)
            </div>
          )}
        </div>

        <div className="overflow-x-auto bg-[var(--an-surface)]">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--an-border-ink)] bg-[var(--an-sidebar)]/70 text-[11.5px] font-semibold text-[var(--an-ink-muted)]">
                <th className="px-3.5 py-2.5">Severity</th>
                <th className="px-3.5 py-2.5">Unique ID</th>
                <th className="px-3.5 py-2.5">Location</th>
                <th className="px-3.5 py-2.5">Disease</th>
                <th className="px-3.5 py-2.5 text-right">Cases</th>
                <th className="px-3.5 py-2.5 text-right">Deaths</th>
                <th className="px-3.5 py-2.5">Onset</th>
                <th className="px-3.5 py-2.5">Reported</th>
                <th className="px-3.5 py-2.5">Table</th>
                <th className="px-3.5 py-2.5 text-right">Brief</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--an-border-ink)]">
              {activeRecords.map(r => (
                <tr key={r.id} className="hover:bg-[var(--an-brand-tint)]/35">
                  <td className="px-3.5 py-2.5 whitespace-nowrap">
                    <SeverityLabel tier={r.severity} showScore={r.severityScore} />
                  </td>
                  <td className="px-3.5 py-2.5 font-mono text-[11.5px] font-medium text-[var(--an-brand)] whitespace-nowrap">
                    <Link to={`/investigation/${encodeURIComponent(r.id)}`} className="hover:underline">
                      {r.id}
                    </Link>
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span className="font-medium text-[var(--an-ink)]">{r.district}</span>
                    <span className="text-[var(--an-ink-muted)]">, {r.state}</span>
                  </td>
                  <td className="px-3.5 py-2.5 font-medium text-[var(--an-ink)]">{r.disease}</td>
                  <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">{formatNumber(r.cases)}</td>
                  <td className={`px-3.5 py-2.5 text-right font-mono tabular-nums ${(r.deaths ?? 0) > 0 ? 'font-bold text-[var(--an-crimson-ink)]' : 'text-[var(--an-ink-muted)]'}`}>
                    {formatNumber(r.deaths)}
                  </td>
                  <td className="px-3.5 py-2.5 font-mono whitespace-nowrap text-[11.5px]">{formatIsoDateIST(r.startDateIso)}</td>
                  <td className="px-3.5 py-2.5 font-mono whitespace-nowrap text-[11.5px] text-[var(--an-ink-muted)]">
                    {r.reportingDateIso ? formatIsoDateIST(r.reportingDateIso) : <span className="italic text-[var(--an-amber-ink)]">Not recorded</span>}
                  </td>
                  <td className="px-3.5 py-2.5 whitespace-nowrap text-[11.5px]">
                    {r.isLateReported ? (
                      <span className="font-semibold text-[var(--an-amber-ink)]">Late table</span>
                    ) : (
                      <span className="text-[var(--an-teal-ink)]">Regular</span>
                    )}
                  </td>
                  <td className="px-3.5 py-2.5 text-right">
                    <Link
                      to={`/investigation/${encodeURIComponent(r.id)}`}
                      aria-label={`Open brief for ${r.id}`}
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[8px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] text-[var(--an-brand)] hover:border-[var(--an-brand)] hover:bg-[var(--an-brand-tint)]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Restrained Signals Observatory Reference Band (Role E decorative artwork) */}
      <ScrollReveal className="mt-6">
        <section
          aria-label="Early Signal Observatory methodology"
          className="an-depth-1 overflow-hidden p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--an-amber-ink)]">
                Early Signal Observatory
              </span>
              <h2 className="mt-1 font-editorial text-[22px] font-bold text-[var(--an-ink)]">
                Unusual patterns, not confirmed outbreaks.
              </h2>
              <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-[var(--an-ink-muted)]">
                Week-over-week reporting deltas, late-reported table spikes, and repeat district–disease co-occurrences act as statistical triage pointers across IDSP Weeks 1–8. Continue to cluster linkage or illustrative trend projections for cross-validation.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Link to="/graph" className="an-btn-secondary min-h-[44px]">
                  Inspect cluster graph
                </Link>
                <Link to="/forecast" className="an-btn-secondary min-h-[44px]">
                  Open forecast &amp; demand
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5">
              <DepthStage enableTilt maxTiltDeg={4}>
                <div className="overflow-hidden rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-2.5">
                  <img
                    src="/assets/aistudio/pg_6_494c06b5.png"
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    width={1408}
                    height={768}
                    className="an-scroll-float h-auto w-full rounded-[8px] object-cover"
                  />
                </div>
              </DepthStage>
            </div>
          </div>
        </section>
      </ScrollReveal>
    </div>
  );
}
