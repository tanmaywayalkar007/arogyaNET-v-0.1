import { useMemo, useState } from 'react';
import { RotateCcw, ShieldAlert } from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getOutbreakRecordsSync } from '../services/surveillanceApi';
import { runCounterfactualScenario } from '../utils/analytics';
import { formatNumber } from '../utils/format';
import { ProvenanceNote } from '../components/SeverityTag';
import { ChartFrame, EditorialPageHeader } from '../components/EditorialPrimitives';
import type { ScenarioParams } from '../types/surveillance';

const DEFAULT_PARAMS: ScenarioParams = {
  interventionDelayDays: 3,
  testingExpansionPct: 20,
  capacityBufferPct: 15,
  staffingReadinessPct: 90,
  advisoryAdherencePct: 25,
  mobilityReductionPct: 10,
};

const SCENARIO_PRESETS: { id: string; label: string; desc: string; params: ScenarioParams }[] = [
  {
    id: 'baseline',
    label: 'Current Baseline',
    desc: 'Moderate defaults',
    params: DEFAULT_PARAMS,
  },
  {
    id: 'rapid',
    label: 'Rapid Containment',
    desc: 'Fast RRT + high adherence',
    params: {
      interventionDelayDays: 1,
      testingExpansionPct: 45,
      capacityBufferPct: 35,
      staffingReadinessPct: 110,
      advisoryAdherencePct: 50,
      mobilityReductionPct: 25,
    },
  },
  {
    id: 'testing',
    label: 'Expanded Testing',
    desc: 'Lab surge priority',
    params: {
      interventionDelayDays: 2,
      testingExpansionPct: 60,
      capacityBufferPct: 25,
      staffingReadinessPct: 100,
      advisoryAdherencePct: 30,
      mobilityReductionPct: 5,
    },
  },
  {
    id: 'delayed',
    label: 'Delayed Response',
    desc: 'Late mobilization stress test',
    params: {
      interventionDelayDays: 12,
      testingExpansionPct: 5,
      capacityBufferPct: 5,
      staffingReadinessPct: 70,
      advisoryAdherencePct: 10,
      mobilityReductionPct: 0,
    },
  },
];

const SLIDER_SPECS: {
  key: keyof ScenarioParams;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  helper: string;
}[] = [
  {
    key: 'interventionDelayDays',
    label: 'Intervention Delay',
    min: 0,
    max: 14,
    step: 1,
    unit: 'days',
    helper: 'Days before rapid-response measures begin ramping up.',
  },
  {
    key: 'testingExpansionPct',
    label: 'Testing Expansion',
    min: 0,
    max: 60,
    step: 5,
    unit: '%',
    helper: 'Additional lab/diagnostic screening relative to Week 8 baseline.',
  },
  {
    key: 'capacityBufferPct',
    label: 'Healthcare Capacity Buffer',
    min: 0,
    max: 50,
    step: 5,
    unit: '%',
    helper: 'Surge isolation/bed buffer assumed available during peak weeks.',
  },
  {
    key: 'staffingReadinessPct',
    label: 'Staffing Readiness',
    min: 50,
    max: 120,
    step: 5,
    unit: '%',
    helper: 'Available field/hospital staffing relative to Week 8 baseline load.',
  },
  {
    key: 'advisoryAdherencePct',
    label: 'Public Advisory Adherence',
    min: 0,
    max: 60,
    step: 5,
    unit: '%',
    helper: 'Assumed community adherence to hygiene, water-safety, and isolation advisories.',
  },
  {
    key: 'mobilityReductionPct',
    label: 'Mobility Reduction',
    min: 0,
    max: 40,
    step: 5,
    unit: '%',
    helper: 'Illustrative reduction in high-density gathering contact rates.',
  },
];

export function ScenariosPage() {
  const allRecords = getOutbreakRecordsSync();
  const [anchorState, setAnchorState] = useState<string>('all');
  const [params, setParams] = useState<ScenarioParams>(DEFAULT_PARAMS);

  const stateOptions = useMemo(
    () => [...new Set(allRecords.map(r => r.state))].sort(),
    [allRecords]
  );

  // Anchor counterfactual to real observed Week 8 cases (national = 2,149)
  const anchorCases = useMemo(() => {
    const wk8 = allRecords.filter(
      r => r.weekNumber === 8 && (anchorState === 'all' || r.state === anchorState)
    );
    return wk8.reduce((s, r) => s + (r.cases ?? 0), 0);
  }, [allRecords, anchorState]);

  const result = useMemo(
    () => runCounterfactualScenario(anchorCases, params),
    [anchorCases, params]
  );

  // Add illustrative ±20% sensitivity envelope around scenario path
  const chartSeries = useMemo(
    () =>
      result.series.map(pt => {
        const low = Math.max(0, Math.round(pt.scenarioCases * 0.8));
        const high = Math.round(pt.scenarioCases * 1.2);
        return {
          ...pt,
          uncertaintyBand: [low, high] as [number, number],
          lowBand: low,
          highBand: high,
        };
      }),
    [result.series]
  );

  const updateParam = (key: keyof ScenarioParams, value: number) => {
    setParams(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 lg:px-6 lg:py-8">
      <EditorialPageHeader
        index="07"
        kicker="Counterfactual simulation · Illustrative assumptions"
        title="What-if scenarios"
        description="Adjust illustrative response parameters anchored to observed Week 8 reported cases to compare a baseline path against a counterfactual intervention curve over 6 projected weeks."
        actions={
          <>
            <select
              aria-label="Anchor state"
              value={anchorState}
              onChange={e => setAnchorState(e.target.value)}
              className="min-h-[44px] rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-1.5 text-[13px] text-[var(--an-ink)]"
            >
              <option value="all">National anchor (Wk 8)</option>
              {stateOptions.map(s => (
                <option key={s} value={s}>
                  {s} anchor (Wk 8)
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setParams(DEFAULT_PARAMS)}
              className="an-btn-secondary min-h-[44px]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset sliders
            </button>
          </>
        }
      />

      {/* Required Explicit Disclaimer */}
      <div className="mt-5 flex items-start gap-2.5 rounded-[12px] border border-[var(--an-amber)]/50 bg-[var(--an-amber-tint)] px-4 py-3 text-[13px] leading-relaxed text-[var(--an-amber-ink)]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          These are illustrative counterfactual scenarios based on selected assumptions, not clinical prescriptions or guaranteed outcomes. Observed anchor: Week 8 reported cases ={' '}
          <strong className="font-mono">{formatNumber(anchorCases)}</strong>
          {anchorCases < 10 ? ' (floored to 10 internally for relative scaling display).' : '.'}
        </p>
      </div>

      {/* Named Planning Presets */}
      <section aria-label="Scenario presets" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SCENARIO_PRESETS.map(preset => {
          const isActive = JSON.stringify(preset.params) === JSON.stringify(params);
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => setParams(preset.params)}
              className={`min-h-[56px] rounded-[14px] border px-4 py-3 text-left transition-all ${
                isActive
                  ? 'border-[var(--an-brand)] bg-[var(--an-brand-tint)] text-[var(--an-ink)] shadow-[var(--an-shadow-1)]'
                  : 'an-depth-2 border-[var(--an-border-ink)] bg-[var(--an-surface)] text-[var(--an-ink)] hover:border-[var(--an-brand)]'
              }`}
            >
              <div className="font-editorial text-[14px] font-bold">{preset.label}</div>
              <div className="mt-0.5 text-[12px] text-[var(--an-ink-muted)]">{preset.desc}</div>
            </button>
          );
        })}
      </section>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[340px_1fr]">
        {/* Controls Panel */}
        <section aria-label="Scenario sliders" className="an-depth-1 space-y-4 p-5 self-start">
          <div className="flex items-center justify-between border-b border-[var(--an-border-ink)] pb-3">
            <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
              Response parameters
            </h2>
            <ProvenanceNote kind="illustrative" text="Simulated" />
          </div>

          {SLIDER_SPECS.map(spec => (
            <div key={spec.key}>
              <div className="flex items-center justify-between text-[13px]">
                <label htmlFor={`slider-${spec.key}`} className="font-semibold text-[var(--an-ink)]">
                  {spec.label}
                </label>
                <span className="font-mono font-semibold tabular-nums text-[var(--an-brand)]">
                  {params[spec.key]} {spec.unit}
                </span>
              </div>
              <input
                id={`slider-${spec.key}`}
                type="range"
                min={spec.min}
                max={spec.max}
                step={spec.step}
                value={params[spec.key]}
                onChange={e => updateParam(spec.key, Number(e.target.value))}
                className="mt-1.5 h-6 w-full cursor-pointer accent-[var(--an-brand)]"
              />
              <p className="mt-0.5 text-[12px] leading-snug text-[var(--an-ink-muted)]">{spec.helper}</p>
            </div>
          ))}
        </section>

        {/* Results Column */}
        <div className="space-y-5 min-w-0">
          {/* Hairline-Divided KPI Comparison Strip */}
          <div className="an-depth-1 overflow-hidden">
            <div className="grid grid-cols-2 divide-x divide-y divide-[var(--an-border-ink)] lg:grid-cols-4 lg:divide-y-0">
              <div className="p-4 sm:p-5">
                <span className="text-[12px] font-medium text-[var(--an-ink-muted)]">6-wk baseline sum*</span>
                <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[var(--an-ink)]">
                  {formatNumber(result.cumulativeBaseline)}
                </div>
                <div className="mt-1.5">
                  <ProvenanceNote kind="illustrative" text="Unmitigated ref." />
                </div>
              </div>

              <div className="p-4 sm:p-5">
                <span className="text-[12px] font-medium text-[var(--an-ink-muted)]">6-wk scenario sum*</span>
                <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[var(--an-brand)]">
                  {formatNumber(result.cumulativeScenario)}
                </div>
                <div className="mt-1.5">
                  <ProvenanceNote kind="illustrative" text="Adjusted path" />
                </div>
              </div>

              <div className="p-4 sm:p-5">
                <span className="text-[12px] font-medium text-[var(--an-ink-muted)]">Net case delta*</span>
                <div
                  className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
                    result.cumulativeDelta <= 0 ? 'text-[var(--an-teal-ink)]' : 'text-[var(--an-crimson-ink)]'
                  }`}
                >
                  {result.cumulativeDelta > 0 ? '+' : ''}
                  {formatNumber(result.cumulativeDelta)}
                </div>
                <div className="mt-1.5">
                  <ProvenanceNote
                    kind="illustrative"
                    text={`${result.reductionPct >= 0 ? '−' : '+'}${Math.abs(result.reductionPct)}% vs base`}
                  />
                </div>
              </div>

              <div className="p-4 sm:p-5">
                <span className="text-[12px] font-medium text-[var(--an-ink-muted)]">Projected peak*</span>
                <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[var(--an-ink)]">
                  {formatNumber(result.peakScenario)}
                </div>
                <div className="mt-1.5">
                  <ProvenanceNote
                    kind="illustrative"
                    text={`Base peak ${formatNumber(result.peakBaseline)}`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Comparison Chart */}
          <ChartFrame
            title="Baseline vs counterfactual weekly case path"
            subtitle="Solid slate = baseline anchor wave · Dashed blue = selected intervention scenario."
            actions={
              <div className="flex flex-wrap items-center gap-4 text-[12px] text-[var(--an-ink-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-0.5 w-5 bg-[#415263]" /> Baseline*
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <svg width="20" height="4" aria-hidden="true">
                    <line x1="0" y1="2" x2="20" y2="2" stroke="#1E4D6B" strokeWidth="2.5" strokeDasharray="5 3" />
                  </svg>
                  Scenario*
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-3 w-4 rounded-sm border border-[#9EB6C6] bg-[#E6EFF4]" />
                  ±20% Sensitivity*
                </span>
              </div>
            }
          >
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartSeries} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(20,40,58,0.12)" vertical={false} />
                  <XAxis dataKey="weekLabel" tick={{ fontSize: 11, fill: '#415263' }} axisLine={{ stroke: 'rgba(20,40,58,0.15)' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#415263' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #586979',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#14283A',
                    }}
                    formatter={(val, name) => {
                      if (name === '±20% Sensitivity Band*' && Array.isArray(val)) {
                        return [`${formatNumber(Number(val[0]))} – ${formatNumber(Number(val[1]))}`, name];
                      }
                      return [formatNumber(Number(val ?? 0)), String(name)];
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="uncertaintyBand"
                    name="±20% Sensitivity Band*"
                    fill="#1E4D6B"
                    fillOpacity={0.12}
                    stroke="#9EB6C6"
                    strokeOpacity={0.5}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="baselineCases"
                    name="Baseline Cases*"
                    stroke="#415263"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#415263' }}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="scenarioCases"
                    name="Scenario Cases*"
                    stroke="#1E4D6B"
                    strokeWidth={2.5}
                    strokeDasharray="6 4"
                    dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#1E4D6B', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </ChartFrame>

          {/* 6-Week Comparison Table */}
          <section aria-label="Weekly comparison table" className="an-depth-1 p-5">
            <h2 className="font-editorial text-lg font-bold text-[var(--an-ink)]">
              Week-by-week counterfactual comparison
            </h2>
            <div className="mt-3 overflow-x-auto rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-surface)]">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--an-border-ink)] bg-[var(--an-sidebar)]/70 text-[11.5px] font-semibold text-[var(--an-ink-muted)]">
                    <th className="px-3.5 py-2.5">Week</th>
                    <th className="px-3.5 py-2.5 text-right">Baseline cases*</th>
                    <th className="px-3.5 py-2.5 text-right">Scenario cases*</th>
                    <th className="px-3.5 py-2.5 text-right">Delta</th>
                    <th className="px-3.5 py-2.5 text-right">Illustrative ICU (2.5%)*</th>
                    <th className="px-3.5 py-2.5 text-right">Staff load gap index*</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--an-border-ink)]">
                  {result.series.map(pt => (
                    <tr key={pt.weekLabel} className="hover:bg-[var(--an-canvas)]">
                      <td className="px-3.5 py-2.5 font-mono font-semibold text-[var(--an-ink)]">
                        {pt.weekLabel}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[var(--an-ink-muted)]">
                        {formatNumber(pt.baselineCases)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums font-semibold text-[var(--an-brand)]">
                        {formatNumber(pt.scenarioCases)}
                      </td>
                      <td
                        className={`px-3.5 py-2.5 text-right font-mono tabular-nums font-semibold ${
                          pt.deltaCases <= 0 ? 'text-[var(--an-teal-ink)]' : 'text-[var(--an-crimson-ink)]'
                        }`}
                      >
                        {pt.deltaCases > 0 ? '+' : ''}
                        {formatNumber(pt.deltaCases)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[var(--an-ink)]">
                        {formatNumber(pt.icuNeedIllustrative)}
                      </td>
                      <td
                        className={`px-3.5 py-2.5 text-right font-mono tabular-nums ${
                          pt.staffGapIndex > 0 ? 'font-semibold text-[var(--an-terracotta-ink)]' : 'text-[var(--an-teal-ink)]'
                        }`}
                      >
                        {pt.staffGapIndex > 0 ? `+${pt.staffGapIndex}` : pt.staffGapIndex} pts
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[12px] leading-relaxed text-[var(--an-ink-muted)]">
              <strong className="text-[var(--an-ink)]">Assumptions:</strong> Multipliers are deterministic sensitivity coefficients (delay penalty +2.2%/day, testing up to −16.8%, advisory adherence up to −20.4%, mobility reduction up to −16.8%, capacity buffer up to −5%), bounded to [0.35×, 1.55×] baseline load. Positive Staff Load Gap Index indicates projected demand index exceeds the selected staffing readiness percentage.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
