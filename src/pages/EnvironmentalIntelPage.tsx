import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Activity,
  Building2,
  CloudRain,
  Droplets,
  ExternalLink,
  MapPin,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ComposedChart,
} from 'recharts';
import { DataStatusBadge } from '../components/DataStatusBadge';
import { getOutbreakRecordsSync } from '../services/surveillanceApi';
import {
  dengueMortalityAudit,
  environmentalSources,
  fetchNasaPowerDailyWeather,
  healthInfrastructure,
  maharashtraPopulationLgd,
  ncvbdcJeData,
  washWaterQuality,
  week26MhPilot,
  type NasaPowerResult,
} from '../services/researchDataService';
import {
  calculateCompatibleIncidencePer100k,
  detectSequenceGaps,
  reconcileHeadlineSum,
} from '../utils/researchValidation';
import { formatNumber } from '../utils/format';
import { ChartFrame, EditorialPageHeader } from '../components/EditorialPrimitives';

type EnvTabId = 'maharashtra' | 'vbd-audit' | 'weather-air' | 'wash' | 'infrastructure';

const TABS: { id: EnvTabId; label: string; shortLabel: string; icon: typeof MapPin }[] = [
  { id: 'maharashtra', label: 'Maharashtra Pilot', shortLabel: 'MH Pilot', icon: MapPin },
  { id: 'vbd-audit', label: 'Vector-Borne & Mortality Audit', shortLabel: 'VBD & Audit', icon: Activity },
  { id: 'weather-air', label: 'Weather & Air Quality', shortLabel: 'Weather & Air', icon: CloudRain },
  { id: 'wash', label: 'WASH & Water Quality', shortLabel: 'WASH', icon: Droplets },
  { id: 'infrastructure', label: 'Healthcare Infrastructure', shortLabel: 'Infrastructure', icon: Building2 },
];

const JE_LINE_COLORS: Record<string, string> = {
  Assam: '#1E4D6B',
  'Uttar Pradesh': '#E6A23C',
  'Tamil Nadu': '#247C73',
  'West Bengal': '#A52A35',
  Karnataka: '#7161A8',
  Maharashtra: '#C65D3A',
};

export function EnvironmentalIntelPage() {
  const [activeTab, setActiveTab] = useState<EnvTabId>('maharashtra');

  // NASA POWER user-triggered live fetch state
  const [selectedCentroidId, setSelectedCentroidId] = useState<string>('pune');
  const [startDate, setStartDate] = useState<string>('2026-06-01');
  const [endDate, setEndDate] = useState<string>('2026-06-30');
  const [weatherResult, setWeatherResult] = useState<NasaPowerResult | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  // Weeks 1–8 Maharashtra slice (strictly isolated from Week 26!)
  const w1to8Records = getOutbreakRecordsSync();
  const mhW1to8 = useMemo(
    () => w1to8Records.filter((r) => r.state === 'Maharashtra'),
    [w1to8Records]
  );
  const mhW1to8Summary = useMemo(() => {
    const districts = Array.from(new Set(mhW1to8.map((r) => r.district))).sort();
    return {
      alerts: mhW1to8.length,
      cases: mhW1to8.reduce((s, r) => s + (r.cases ?? 0), 0),
      deaths: mhW1to8.reduce((s, r) => s + (r.deaths ?? 0), 0),
      districts,
    };
  }, [mhW1to8]);

  // Week 26 validation diagnostics
  const w26Reconciliation = useMemo(
    () =>
      reconcileHeadlineSum(
        week26MhPilot.bulletinHeadlineAlerts,
        week26MhPilot.diseaseChartBreakdown.map((d) => d.count)
      ),
    []
  );
  const w26GapReport = useMemo(
    () => detectSequenceGaps(week26MhPilot.records.map((r) => r.sequenceNumber)),
    []
  );
  const w26Totals = useMemo(
    () => ({
      alerts: week26MhPilot.records.length,
      cases: week26MhPilot.records.reduce((s, r) => s + r.reported_cases, 0),
      deaths: week26MhPilot.records.reduce((s, r) => s + r.reported_deaths, 0),
    }),
    []
  );

  // Blocked denominator guard demonstration (real check!)
  const denominatorCheck = useMemo(
    () =>
      calculateCompatibleIncidencePer100k(
        w26Totals.cases,
        2026,
        maharashtraPopulationLgd.stateTotal2011.total,
        2011
      ),
    [w26Totals.cases]
  );

  // JE chart data preserving null for West Bengal 2020–2026 (connectNulls={false})
  const jeChartData = useMemo(() => {
    return ncvbdcJeData.years.map((year) => {
      const row: Record<string, string | number | null> = { year };
      ncvbdcJeData.states.forEach((st) => {
        const entry = st.series.find((x) => x.year === year);
        row[st.state] = entry ? entry.cases : null;
      });
      return row;
    });
  }, []);

  const handleFetchWeather = async () => {
    const centroid = environmentalSources.nasaPowerConfig.maharashtraCentroids.find(
      (c) => c.id === selectedCentroidId
    );
    if (!centroid) return;

    const startYmd = startDate.replace(/-/g, '');
    const endYmd = endDate.replace(/-/g, '');
    if (startYmd.length !== 8 || endYmd.length !== 8 || startYmd > endYmd) {
      setWeatherError('Please choose a valid start date on or before the end date.');
      return;
    }

    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const data = await fetchNasaPowerDailyWeather(centroid, startYmd, endYmd);
      setWeatherResult(data);
    } catch (err) {
      setWeatherError(
        err instanceof Error
          ? err.message
          : 'Could not reach NASA POWER API. Please verify connectivity and retry.'
      );
      setWeatherResult(null);
    } finally {
      setWeatherLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 lg:px-6">
      <EditorialPageHeader
        index="08"
        kicker="Research integration · Audit cutoff Dec 2026"
        title="Maharashtra pilot & environmental intelligence"
        description="Verified government research baselines covering Maharashtra LGD/Census crosswalks, IDSP Week 26 pilot records, vector-borne disease audits, weather & air quality sources, WASH water testing, and public healthcare infrastructure."
        accent="teal"
        actions={
          <>
            <Link
              to="/map?focus=maharashtra"
              className="an-btn-primary min-h-[44px]"
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Focus Maharashtra map
            </Link>
            <Link
              to="/data-quality?tab=registry"
              className="an-btn-secondary min-h-[44px]"
            >
              Source registry (14)
            </Link>
          </>
        }
      />

      {/* Tabs */}
      <div
        className="mt-5 flex gap-1 overflow-x-auto border-b border-[var(--an-border-ink)]"
        role="tablist"
        aria-label="Environmental and research intelligence sections"
      >
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-t-[10px] border-b-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'border-[var(--an-brand)] bg-[var(--an-surface)] text-[var(--an-brand)]'
                  : 'border-transparent text-[var(--an-ink-muted)] hover:text-[var(--an-ink)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t.label}</span>
              <span className="sm:hidden">{t.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: MAHARASHTRA PILOT */}
      {activeTab === 'maharashtra' && (
        <div className="mt-5 space-y-5">
          {/* Strict Period Separation Notice */}
          <div className="rounded-[12px] border border-[var(--an-amber)]/50 bg-[var(--an-amber-tint)] p-4 text-xs text-[var(--an-amber-ink)]">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--an-amber-ink)]" aria-hidden="true" />
              <div>
                <strong>Non-aggregable reporting periods:</strong> IDSP Weeks 1–8 (29 Dec 2025 – 22 Feb 2026) and IDSP Week 26 MH Pilot (22–28 Jun 2026) are displayed side-by-side in separate tables and are <strong>never summed together</strong>. {denominatorCheck.reason}
              </div>
            </div>
          </div>

          {/* Two separately scoped KPI blocks */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section className="an-depth-1 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--an-border-ink)] pb-3">
                <div>
                  <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                    Maharashtra · IDSP Weeks 1–8 baseline
                  </h2>
                  <p className="text-[11px] text-[var(--an-ink-muted)]">29 Dec 2025 – 22 Feb 2026 (from full 302-record PDF)</p>
                </div>
                <DataStatusBadge status="Verified source data" compact />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-3">
                <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
                  <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">Alerts</div>
                  <div className="an-kpi-value mt-1 text-2xl font-bold text-[var(--an-brand)]">{mhW1to8Summary.alerts}</div>
                </div>
                <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
                  <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">Cases</div>
                  <div className="an-kpi-value mt-1 text-2xl font-bold text-[var(--an-ink)]">{formatNumber(mhW1to8Summary.cases)}</div>
                </div>
                <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
                  <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">Deaths</div>
                  <div className="an-kpi-value mt-1 text-2xl font-bold text-[var(--an-ink)]">{mhW1to8Summary.deaths}</div>
                </div>
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-[var(--an-ink-muted)]">
                <strong>{mhW1to8Summary.districts.length} districts reported:</strong> {mhW1to8Summary.districts.join(', ')}.
              </p>
            </section>

            <section className="an-depth-1 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--an-border-ink)] pb-3">
                <div>
                  <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                    Maharashtra · IDSP Week 26 pilot extract
                  </h2>
                  <p className="text-[11px] text-[var(--an-ink-muted)]">{week26MhPilot.reportingWindow} (separate June bulletin)</p>
                </div>
                <DataStatusBadge status="Partially verified" compact />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-3">
                <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
                  <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">Extracted Alerts</div>
                  <div className="an-kpi-value mt-1 text-2xl font-bold text-[var(--an-brand)]">{w26Totals.alerts}</div>
                </div>
                <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
                  <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">Cases</div>
                  <div className="an-kpi-value mt-1 text-2xl font-bold text-[var(--an-ink)]">{formatNumber(w26Totals.cases)}</div>
                </div>
                <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
                  <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">Deaths</div>
                  <div className="an-kpi-value mt-1 text-2xl font-bold text-[var(--an-crimson-ink)]">{w26Totals.deaths}</div>
                </div>
              </div>
              <div className="mt-3 space-y-1 text-[11px] text-[var(--an-amber-ink)]">
                <div>
                  <strong>Hazard 1:</strong> {w26Reconciliation.statusLabel} (national cover vs disease chart).
                </div>
                <div>
                  <strong>Hazard 2:</strong> Sequence ID gap detected — missing{' '}
                  <span className="font-mono font-semibold">
                    {w26GapReport.missingNumbers.join(', ')}
                  </span>{' '}
                  between Raigad (1041) and Solapur (1043).
                </div>
              </div>
            </section>
          </div>

          {/* Week 26 MH 6 Exact Records Table */}
          <section className="an-depth-1 p-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                  IDSP Week 26, 2026 — Extracted Maharashtra Records (6)
                </h2>
                <p className="text-xs text-[var(--an-ink-muted)]">
                  Verbatim fields from official NCDC Week 26 bulletin ({week26MhPilot.reportingWindow}). Note missing village/sub-district in ID 1041 and partial narrative in ID 1045.
                </p>
              </div>
              <a
                href={week26MhPilot.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="an-btn-secondary min-h-[36px] shrink-0"
              >
                Week 26 PDF <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
            <div className="mt-3 overflow-x-auto rounded-[12px] border border-[var(--an-border-ink)]">
              <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--an-ink)] bg-[var(--an-sidebar)] text-[10px] font-semibold uppercase tracking-wide text-[var(--an-ink-muted)]">
                    <th className="px-3 py-2.5">Record ID</th>
                    <th className="px-3 py-2.5">District (LGD)</th>
                    <th className="px-3 py-2.5">Location</th>
                    <th className="px-3 py-2.5">Condition</th>
                    <th className="px-3 py-2.5 text-right">Cases / Deaths</th>
                    <th className="px-3 py-2.5">Onset → Report (Lag)</th>
                    <th className="px-3 py-2.5">Lab / Cause &amp; QA Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD8CE]">
                  {week26MhPilot.records.map((rec) => (
                    <tr key={rec.record_id} className="align-top">
                      <td className="px-3 py-2.5 font-mono text-[11px] font-semibold text-[#1E4D6B] whitespace-nowrap">
                        {rec.record_id}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className="font-semibold text-[#1C242B]">{rec.district_name}</span>
                        <span className="ml-1 font-mono text-[10px] text-[#4A5560]">({rec.lgd_district_code})</span>
                      </td>
                      <td className="px-3 py-2.5 text-[#1C242B]">{rec.subdistrict_name}</td>
                      <td className="px-3 py-2.5 font-medium text-[#1C242B]">{rec.disease_name}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-[#1C242B]">{rec.reported_cases}</span>
                        <span className="text-[#4A5560]"> / </span>
                        <span className={rec.reported_deaths > 0 ? 'font-bold text-[#881C24]' : 'text-[#4A5560]'}>
                          {rec.reported_deaths}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-[#4A5560] whitespace-nowrap">
                        {rec.outbreak_start_date} → {rec.reporting_date} ({rec.reporting_delay_days}d)
                      </td>
                      <td className="px-3 py-2.5 text-[11px] text-[#1C242B]">
                        <div>{rec.key_lab_or_cause}</div>
                        {rec.data_quality_flag !== 'VERIFIED_PILOT_EXTRACT' && (
                          <div className="mt-0.5 font-mono text-[10px] text-[#8A5300]">
                            Flag: {rec.data_quality_flag}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Week 26 National Disease Breakdown Chart + Dual-URL Archive */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
            <ChartFrame
              title="Week 26 National Disease Chart Breakdown (Sum = 58)"
              subtitle="Source PDF cover reports headline N=43 while the disease-wise chart bars total 58. Preserved verbatim to document the discrepancy."
              actions={<DataStatusBadge status="Partially verified" compact />}
              className="lg:col-span-3"
            >
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={week26MhPilot.diseaseChartBreakdown}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8E3D9" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#4A5560' }} />
                    <YAxis
                      type="category"
                      dataKey="disease"
                      width={165}
                      tick={{ fontSize: 11, fill: '#1C242B' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#DDD8CE',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="count" name="Chart alerts" fill="#1E4D6B" radius={[0, 2, 2, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartFrame>

            <section className="an-depth-1 p-5 lg:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                  Indexed 2026 IDSP Bulletins (8)
                </h2>
                <DataStatusBadge status="Data unavailable" compact />
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--an-ink-muted)]">
                Dual-URL official archive catalogue (bulk PDF extraction queued).
              </p>
              <ul className="mt-3 divide-y divide-[var(--an-divider)] text-xs">
                {week26MhPilot.archiveBulletinsIndexed.map((b) => (
                  <li key={b.week} className="flex items-start justify-between gap-2 py-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--an-ink)]">
                        {b.week} <span className="font-normal text-[var(--an-ink-muted)]">· {b.window}</span>
                      </div>
                      <div className="text-[11px] text-[var(--an-ink-muted)]">{b.note}</div>
                    </div>
                    <a
                      href={b.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-[8px] border border-[var(--an-border-ink)] px-2.5 py-1 text-[10px] font-semibold text-[var(--an-brand)] hover:border-[var(--an-brand)]"
                      aria-label={`Open ${b.week} PDF`}
                    >
                      PDF <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Maharashtra Census 2011 & LGD Crosswalk */}
          <section className="an-depth-1 p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                  Maharashtra Census 2011 Baseline &amp; LGD District Crosswalk
                </h2>
                <p className="mt-0.5 text-xs text-[var(--an-ink-muted)]">
                  LGD Directory total: <strong>{formatNumber(maharashtraPopulationLgd.lgdEntityCounts.totalEntities)}</strong> administrative entities ({maharashtraPopulationLgd.lgdEntityCounts.districts} Districts · {maharashtraPopulationLgd.lgdEntityCounts.talukas} Talukas · {formatNumber(maharashtraPopulationLgd.lgdEntityCounts.villages)} Villages · {formatNumber(maharashtraPopulationLgd.lgdEntityCounts.gramPanchayats)} Gram Panchayats · {maharashtraPopulationLgd.lgdEntityCounts.municipalCorporations} Municipal Corporations).
                </p>
              </div>
              <DataStatusBadge status="Historical data" compact />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3.5 text-xs sm:grid-cols-4">
              <div>
                <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">State Total (2011)</div>
                <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[var(--an-ink)]">
                  {formatNumber(maharashtraPopulationLgd.stateTotal2011.total)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">Male / Female</div>
                <div className="mt-0.5 font-mono text-[11px] font-semibold tabular-nums text-[var(--an-ink)]">
                  {formatNumber(maharashtraPopulationLgd.stateTotal2011.male)} / {formatNumber(maharashtraPopulationLgd.stateTotal2011.female)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">District Count</div>
                <div className="mt-0.5 text-[11px] font-semibold text-[var(--an-ink)]">35 (2011) → 36 (Current)</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">Denominator Rule</div>
                <div className="mt-0.5 text-[11px] font-semibold text-[var(--an-crimson-ink)]">Blocked for 2026 rates</div>
              </div>
            </div>

            <div className="mt-3 overflow-x-auto rounded-[12px] border border-[var(--an-border-ink)]">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--an-ink)] bg-[var(--an-sidebar)] text-[10px] font-semibold uppercase tracking-wide text-[var(--an-ink-muted)]">
                    <th className="px-3 py-2.5">Official District</th>
                    <th className="px-3 py-2.5">GeoJSON / Legacy Name</th>
                    <th className="px-3 py-2.5">LGD / Census 2011</th>
                    <th className="px-3 py-2.5 text-right">Population 2011</th>
                    <th className="px-3 py-2.5">Boundary &amp; Discrepancy Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD8CE]">
                  {maharashtraPopulationLgd.districts.map((d) => (
                    <tr key={d.lgdCode} className="align-top">
                      <td className="px-3 py-2 font-semibold text-[#1C242B] whitespace-nowrap">
                        {d.officialName}
                      </td>
                      <td className="px-3 py-2 text-[#4A5560]">
                        {d.geojsonName}
                        {d.legacyNames.join(', ') !== d.officialName && (
                          <span className="ml-1 text-[10px] text-[#8A5300]">
                            (legacy: {d.legacyNames.join(', ')})
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-[#1E4D6B] whitespace-nowrap">
                        LGD {d.lgdCode} · {d.census2011Code ? `C11 ${d.census2011Code}` : 'No C11 code'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums whitespace-nowrap">
                        {d.total2011 !== null ? (
                          <span className="font-semibold text-[#1C242B]">{formatNumber(d.total2011)}</span>
                        ) : (
                          <span className="italic text-[#4A5560]">Not reported</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-[11px] leading-relaxed text-[#4A5560]">
                        {d.splitCaveat ?? 'No boundary caveat recorded.'}
                        {d.discrepancyNote && (
                          <div className="mt-0.5 text-[#8A5300]">
                            <strong>Discrepancy:</strong> {d.discrepancyNote}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: VECTOR-BORNE & MORTALITY AUDIT */}
      {activeTab === 'vbd-audit' && (
        <div className="mt-5 space-y-5">
          {/* JE Chart + Table */}
          <section className="an-depth-1 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                  NCVBDC Japanese Encephalitis Cases (2018 – Jul 2026 Provisional)
                </h2>
                <p className="mt-0.5 text-xs text-[var(--an-ink-muted)]">
                  {ncvbdcJeData.referenceNote}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <DataStatusBadge status="Verified source data" compact />
                <a
                  href={ncvbdcJeData.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-[8px] border border-[var(--an-border-ink)] px-2.5 py-1 text-[10px] font-semibold text-[var(--an-brand)] hover:border-[var(--an-brand)]"
                >
                  NCVBDC <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="mt-4 h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={jeChartData} margin={{ top: 8, right: 20, left: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8E3D9" />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#4A5560' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#4A5560' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#DDD8CE',
                      fontSize: 12,
                    }}
                    formatter={(val) =>
                      val === null || val === undefined ? ['Not reported (null)', ''] : [val, 'Cases']
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  {ncvbdcJeData.states.map((st) => (
                    <Line
                      key={st.state}
                      type="monotone"
                      dataKey={st.state}
                      stroke={JE_LINE_COLORS[st.state] ?? '#1E4D6B'}
                      strokeWidth={st.state === 'Maharashtra' ? 2.5 : 1.75}
                      dot={{ r: 3 }}
                      connectNulls={false}
                      isAnimationActive={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 overflow-x-auto rounded-[12px] border border-[var(--an-border-ink)]">
              <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--an-ink)] bg-[var(--an-sidebar)] text-[10px] font-semibold uppercase tracking-wide text-[var(--an-ink-muted)]">
                    <th className="px-3 py-2">State</th>
                    {ncvbdcJeData.years.map((y) => (
                      <th key={y} className="px-2 py-2 text-right whitespace-nowrap">
                        {y}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--an-divider)]">
                  {ncvbdcJeData.states.map((st) => (
                    <tr key={st.state}>
                      <td className="px-3 py-2 font-semibold text-[var(--an-ink)] whitespace-nowrap">{st.state}</td>
                      {st.series.map((pt) => (
                        <td
                          key={pt.year}
                          className="px-2 py-2 text-right font-mono text-[11px] tabular-nums whitespace-nowrap"
                        >
                          {pt.cases === null ? (
                            <span className="italic text-[var(--an-amber-ink)]" title="Blank cell in source PDF/HTML preserved as null">
                              NR
                            </span>
                          ) : (
                            <>
                              <span className="text-[var(--an-ink)]">{pt.cases}</span>
                              <span className="text-[var(--an-ink-muted)]"> / {pt.deaths ?? 'NR'}</span>
                            </>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2.5 text-[11px] text-[var(--an-ink-muted)]">
              Format: <span className="font-mono">Cases / Deaths</span> · <span className="font-mono text-[var(--an-amber-ink)]">NR</span> = blank source cell preserved strictly as null (West Bengal 2020–2026). Normalization log: {ncvbdcJeData.normalizationLog.join(' ')}
            </p>
          </section>

          {/* Dengue 2026 Jan-Jun + NCVBDC vs MCCD Audit */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ChartFrame
              title="Dengue 2026 Provisional (Jan–Jun)"
              subtitle={`National: ${formatNumber(dengueMortalityAudit.dengue2026JanJunProvisional.indiaTotalCases)} cases · ${dengueMortalityAudit.dengue2026JanJunProvisional.indiaTotalDeaths} deaths (Rajya Sabha reply, 28 Jul 2026). MH deaths unspecified (null).`}
              actions={<DataStatusBadge status="Partially verified" compact />}
              footer="Do not compare Jan–Jun 2026 provisional counts directly to full-year 2025 (121,824 cases / 131 deaths) — peak monsoon transmission occurs Aug–Oct."
            >
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dengueMortalityAudit.dengue2026JanJunProvisional.states}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8E3D9" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#4A5560' }} />
                    <YAxis type="category" dataKey="state" width={110} tick={{ fontSize: 11, fill: '#1C242B' }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#DDD8CE', fontSize: 12 }}
                    />
                    <Bar dataKey="cases" name="Jan–Jun 2026 cases" fill="#3B5B78" radius={[0, 2, 2, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartFrame>

            <ChartFrame
              title={dengueMortalityAudit.mortalityAudit2023.title}
              subtitle="Medically certified dengue deaths (MCCD) diverge sharply from programme surveillance (NCVBDC)."
              actions={<DataStatusBadge status="Historical data" compact />}
              footer={
                <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                  {dengueMortalityAudit.mortalityAudit2023.rows.map((r) => (
                    <span key={r.region} className="rounded-[8px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] px-2.5 py-0.5">
                      {r.region}: <strong className="text-[var(--an-crimson-ink)]">{r.gapFactor}×</strong>
                    </span>
                  ))}
                </div>
              }
            >
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dengueMortalityAudit.mortalityAudit2023.rows}
                    margin={{ top: 8, right: 14, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8E3D9" />
                    <XAxis dataKey="region" tick={{ fontSize: 11, fill: '#1C242B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#4A5560' }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#DDD8CE', fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="ncvbdcDeaths" name="NCVBDC Deaths" fill="#1E4D6B" radius={[2, 2, 0, 0]} />
                    <Bar dataKey="mccdDeaths" name="MCCD Certified Deaths" fill="#881C24" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartFrame>
          </div>

          {/* Historical Benchmarks Table */}
          <section className="an-depth-1 p-5">
            <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
              Official Multi-Year Vector-Borne Benchmarks
            </h2>
            <div className="mt-3 overflow-x-auto rounded-[12px] border border-[var(--an-border-ink)]">
              <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--an-ink)] bg-[var(--an-sidebar)] text-[10px] font-semibold uppercase tracking-wide text-[var(--an-ink-muted)]">
                    <th className="px-3 py-2">Benchmark</th>
                    <th className="px-3 py-2">Period</th>
                    <th className="px-3 py-2 text-right">Cases</th>
                    <th className="px-3 py-2 text-right">Deaths</th>
                    <th className="px-3 py-2">Source Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--an-divider)]">
                  {dengueMortalityAudit.historicalBenchmarks.map((b) => (
                    <tr key={b.label}>
                      <td className="px-3 py-2 font-semibold text-[var(--an-ink)]">{b.label}</td>
                      <td className="px-3 py-2 text-[var(--an-ink-muted)]">{b.period}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-[var(--an-ink)]">
                        {formatNumber(b.cases)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {b.deaths === null ? (
                          <span className="italic text-[var(--an-ink-muted)]">Not reported</span>
                        ) : (
                          b.deaths
                        )}
                      </td>
                      <td className="px-3 py-2 text-[11px] text-[var(--an-ink-muted)]">{b.sourceNote}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: WEATHER & AIR QUALITY */}
      {activeTab === 'weather-air' && (
        <div className="mt-5 space-y-5">
          {/* NASA POWER User-Triggered Live Fetcher */}
          <section className="an-depth-1 p-5">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--an-border-ink)] pb-3">
              <div>
                <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                  NASA POWER Daily Agro-Climatology Explorer (On-Demand Open API)
                </h2>
                <p className="mt-0.5 text-xs text-[var(--an-ink-muted)]">
                  Resolution 0.5° × 0.625° (1981–present, satellite/reanalysis estimate). Sentinel fill values (<span className="font-mono">-999</span>) are strictly masked to <span className="font-mono">null</span>.
                </p>
              </div>
              <DataStatusBadge status="Verified source data" compact />
            </div>

            <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-end">
              <div className="flex-1">
                <label htmlFor="nasa-district" className="block text-[11px] font-semibold text-[var(--an-ink-muted)]">
                  Maharashtra Pilot Centroid
                </label>
                <select
                  id="nasa-district"
                  value={selectedCentroidId}
                  onChange={(e) => setSelectedCentroidId(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-2 text-xs text-[var(--an-ink)]"
                >
                  {environmentalSources.nasaPowerConfig.maharashtraCentroids.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.district} ({c.lat.toFixed(4)}°N, {c.lon.toFixed(4)}°E)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="nasa-start" className="block text-[11px] font-semibold text-[var(--an-ink-muted)]">
                  Start Date
                </label>
                <input
                  id="nasa-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1 min-h-[44px] rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-2 text-xs text-[var(--an-ink)]"
                />
              </div>

              <div>
                <label htmlFor="nasa-end" className="block text-[11px] font-semibold text-[var(--an-ink-muted)]">
                  End Date
                </label>
                <input
                  id="nasa-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1 min-h-[44px] rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-2 text-xs text-[var(--an-ink)]"
                />
              </div>

              <button
                type="button"
                onClick={handleFetchWeather}
                disabled={weatherLoading}
                className="an-btn-primary min-h-[44px] disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${weatherLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                {weatherLoading ? 'Fetching...' : 'Fetch Daily Weather'}
              </button>
            </div>

            {weatherError && (
              <div className="mt-3 rounded border border-[#E3B8BE] bg-[#F9ECEE] p-3 text-xs text-[#7A1E26]">
                {weatherError}
              </div>
            )}

            {weatherResult ? (
              <div className="mt-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4A5560]">
                  <span>
                    Loaded <strong>{weatherResult.points.length}</strong> daily points for{' '}
                    <strong>{weatherResult.district}</strong> ({weatherResult.lat.toFixed(4)}°N, {weatherResult.lon.toFixed(4)}°E)
                  </span>
                  <span className="font-mono">
                    Sentinel -999 cells masked to null: {weatherResult.missingCellsMasked}
                  </span>
                </div>
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={weatherResult.points} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E8E3D9" />
                      <XAxis dataKey="dateLabel" tick={{ fontSize: 10, fill: '#4A5560' }} />
                      <YAxis
                        yAxisId="temp"
                        tick={{ fontSize: 11, fill: '#881C24' }}
                        label={{ value: '°C', angle: -90, position: 'insideLeft', style: { fontSize: 10 } }}
                      />
                      <YAxis
                        yAxisId="rain"
                        orientation="right"
                        tick={{ fontSize: 11, fill: '#1E4D6B' }}
                        label={{ value: 'mm', angle: 90, position: 'insideRight', style: { fontSize: 10 } }}
                      />
                      <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#DDD8CE', fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar
                        yAxisId="rain"
                        dataKey="precipMm"
                        name="Precipitation (mm/day)"
                        fill="#B9D0DE"
                      />
                      <Line
                        yAxisId="temp"
                        type="monotone"
                        dataKey="t2mMax"
                        name="Tmax (°C)"
                        stroke="#881C24"
                        strokeWidth={1.75}
                        dot={false}
                        connectNulls={false}
                      />
                      <Line
                        yAxisId="temp"
                        type="monotone"
                        dataKey="t2mMin"
                        name="Tmin (°C)"
                        stroke="#2B6A5B"
                        strokeWidth={1.5}
                        dot={false}
                        connectNulls={false}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : (
              !weatherError && (
                <p className="mt-3 rounded border border-dashed border-[#DDD8CE] bg-[#F7F6F2] p-3 text-xs text-[#4A5560]">
                  Select a Maharashtra centroid and date window, then click <strong>Fetch Daily Weather</strong> to load daily temperature and rainfall directly from NASA POWER without requiring an API key.
                </p>
              )
            )}
          </section>

          {/* IMD Pune Gridded Products */}
          <section className="an-depth-1 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                  IMD Pune Gridded Rainfall &amp; Temperature Archives
                </h2>
                <p className="text-xs text-[var(--an-ink-muted)]">{environmentalSources.metadata.sentinelRule}</p>
              </div>
              <DataStatusBadge status="Data unavailable" compact />
            </div>
            <div className="mt-3 overflow-x-auto rounded-[12px] border border-[var(--an-border-ink)]">
              <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--an-ink)] bg-[var(--an-sidebar)] text-[10px] font-semibold uppercase tracking-wide text-[var(--an-ink-muted)]">
                    <th className="px-3 py-2">Product</th>
                    <th className="px-3 py-2">Grid Size</th>
                    <th className="px-3 py-2">Coverage</th>
                    <th className="px-3 py-2">Format &amp; Citation</th>
                    <th className="px-3 py-2 text-right">Official Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--an-divider)]">
                  {environmentalSources.imdPuneProducts.map((p) => (
                    <tr key={p.id}>
                      <td className="px-3 py-2 font-semibold text-[var(--an-ink)]">{p.product}</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-[var(--an-ink-muted)]">{p.gridSize}</td>
                      <td className="px-3 py-2 text-[var(--an-ink)]">{p.coverage}</td>
                      <td className="px-3 py-2 text-[11px] text-[var(--an-ink-muted)]">
                        {p.format} · {p.citation} (sentinel <span className="font-mono">{p.sentinelValue}</span>)
                      </td>
                      <td className="px-3 py-2 text-right">
                        <a
                          href={p.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--an-brand)] hover:underline"
                        >
                          IMD Portal <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* CPCB & MPCB 10 Cities */}
          <section className="an-depth-1 p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                  CPCB &amp; MPCB Ambient Air Quality Registry (10 Maharashtra Cities)
                </h2>
                <p className="mt-0.5 text-xs text-[var(--an-ink-muted)]">
                  {environmentalSources.airQualityNetworks.mpcbPortal.teriSeries} · {environmentalSources.airQualityNetworks.mpcbPortal.emissionInventory}.
                </p>
              </div>
              <DataStatusBadge status="Data unavailable" compact />
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {environmentalSources.airQualityNetworks.cpcbPortals.map((cp) => (
                <a
                  key={cp.name}
                  href={cp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-3 py-1.5 text-[11px] font-semibold text-[var(--an-brand)] hover:border-[var(--an-brand)]"
                >
                  {cp.name} <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {environmentalSources.airQualityNetworks.mpcbCities.map((c) => (
                <div key={c.city} className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3 text-xs">
                  <div className="font-semibold text-[var(--an-ink)]">{c.city}</div>
                  <div className="mt-0.5 text-[10px] text-[var(--an-ink-muted)]">{c.statusNote}</div>
                  {c.stationPageUrl && (
                    <a
                      href={c.stationPageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--an-brand)] hover:underline"
                    >
                      Station Page <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-[var(--an-amber-ink)]">
              Note: {environmentalSources.airQualityNetworks.mpcbPortal.legacyCaveat} Daily PM2.5/PM10 station time series are not bundled offline.
            </p>
          </section>
        </div>
      )}

      {/* TAB 4: WASH & WATER QUALITY */}
      {activeTab === 'wash' && (
        <div className="mt-5 space-y-5">
          <div className="rounded-[12px] border border-[var(--an-amber)]/50 bg-[var(--an-amber-tint)] p-4 text-xs text-[var(--an-amber-ink)]">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--an-amber-ink)]" aria-hidden="true" />
              <div>
                <strong>Epidemiological Guardrail:</strong> {washWaterQuality.metadata.epidemiologicalGuardrail}
              </div>
            </div>
          </div>

          {/* JJM WQMIS KPIs */}
          <section className="an-depth-1 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--an-border-ink)] pb-3">
              <div>
                <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                  Jal Jeevan Mission — WQMIS National Testing Snapshot ({washWaterQuality.jjmWqmisFY2026_27.fiscalYear})
                </h2>
                <p className="text-[11px] text-[var(--an-ink-muted)]">
                  Verified as of {washWaterQuality.jjmWqmisFY2026_27.asOf}
                </p>
              </div>
              <DataStatusBadge status="Verified source data" compact />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-5">
              <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
                <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">Active Labs</div>
                <div className="an-kpi-value mt-1 text-xl font-bold text-[var(--an-brand)]">
                  {formatNumber(washWaterQuality.jjmWqmisFY2026_27.laboratoriesTotal)}
                </div>
                <div className="mt-0.5 text-[10px] text-[var(--an-ink-muted)]">
                  {formatNumber(washWaterQuality.jjmWqmisFY2026_27.laboratoriesInstitutional)} inst. · {washWaterQuality.jjmWqmisFY2026_27.laboratoriesWtp} WTP
                </div>
              </div>
              <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
                <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">Lab Samples Tested</div>
                <div className="an-kpi-value mt-1 text-xl font-bold text-[var(--an-ink)]">
                  {formatNumber(washWaterQuality.jjmWqmisFY2026_27.labSamplesTested)}
                </div>
                <div className="mt-0.5 text-[10px] text-[var(--an-ink-muted)]">
                  {formatNumber(washWaterQuality.jjmWqmisFY2026_27.labVillagesCovered)} villages
                </div>
              </div>
              <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
                <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">Contaminated</div>
                <div className="an-kpi-value mt-1 text-xl font-bold text-[var(--an-crimson-ink)]">
                  {formatNumber(washWaterQuality.jjmWqmisFY2026_27.labSamplesContaminated)}
                </div>
                <div className="mt-0.5 text-[10px] text-[var(--an-ink-muted)]">
                  {washWaterQuality.jjmWqmisFY2026_27.labContaminationRatePct}% of lab samples
                </div>
              </div>
              <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
                <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">Remedial Action</div>
                <div className="an-kpi-value mt-1 text-xl font-bold text-[var(--an-teal-ink)]">
                  {formatNumber(washWaterQuality.jjmWqmisFY2026_27.remedialActionTaken)}
                </div>
                <div className="mt-0.5 text-[10px] text-[var(--an-ink-muted)]">
                  {washWaterQuality.jjmWqmisFY2026_27.remedialActionPct}% of flagged
                </div>
              </div>
              <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
                <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">Field Test Kits (FTK)</div>
                <div className="an-kpi-value mt-1 text-xl font-bold text-[var(--an-ink)]">
                  {formatNumber(washWaterQuality.jjmWqmisFY2026_27.ftkTests)}
                </div>
                <div className="mt-0.5 text-[10px] text-[var(--an-ink-muted)]">
                  {formatNumber(washWaterQuality.jjmWqmisFY2026_27.ftkVillagesCovered)} villages
                </div>
              </div>
            </div>
          </section>

          {/* CGWB Comparison */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
            <ChartFrame
              title="CGWB Chemical Groundwater Exceedances (% of Samples, 2024 vs 2025)"
              subtitle="Distinct chemical groundwater surveys; blank bars indicate not reported in that excerpt."
              actions={<DataStatusBadge status="Historical data" compact />}
              className="lg:col-span-3"
            >
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={washWaterQuality.cgwbGroundwaterComparison}
                    margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8E3D9" />
                    <XAxis dataKey="shortLabel" tick={{ fontSize: 11, fill: '#1C242B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#4A5560' }} unit="%" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#DDD8CE', fontSize: 12 }}
                      formatter={(val) =>
                        val === null || val === undefined ? ['Not reported', ''] : [`${val}%`, '']
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="pct2024" name="CGWB 2024 (15,259 locs)" fill="#6E7780" radius={[2, 2, 0, 0]} />
                    <Bar dataKey="pct2025" name="CGWB 2025 Annual Report" fill="#1E4D6B" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartFrame>

            <section className="an-depth-1 p-5 lg:col-span-2">
              <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                Secondary CGWB 2025 Monitoring
              </h2>
              <div className="mt-3 space-y-2.5 text-xs">
                <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
                  <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">Hotspot Grids (2025)</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-[var(--an-ink)]">
                    {washWaterQuality.cgwb2025Secondary.hotspotCount2025} grids
                  </div>
                  <div className="text-[11px] text-[var(--an-ink-muted)]">
                    {washWaterQuality.cgwb2025Secondary.hotspotGrid} resolution · {formatNumber(washWaterQuality.cgwb2025Secondary.hotspotSamples2025)} samples
                  </div>
                </div>
                <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
                  <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">Uranium (&gt;30 ppb)</div>
                  <div className="mt-1 flex gap-4 font-mono text-sm font-bold text-[var(--an-ink)]">
                    <span>Pre: {washWaterQuality.cgwb2025Secondary.uraniumOver30ppbPreMonsoonPct}%</span>
                    <span>Post: {washWaterQuality.cgwb2025Secondary.uraniumOver30ppbPostMonsoonPct}%</span>
                  </div>
                </div>
                <p className="text-[11px] leading-relaxed text-[var(--an-ink-muted)]">
                  {washWaterQuality.cgwb2025Secondary.note}
                </p>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 5: HEALTHCARE INFRASTRUCTURE */}
      {activeTab === 'infrastructure' && (
        <div className="mt-5 space-y-5">
          {/* ABDM Registry KPIs with explicit non-bed disclaimer */}
          <section className="an-depth-1 p-5">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--an-border-ink)] pb-3">
              <div>
                <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                  ABDM Digital Health Registry ({healthInfrastructure.abdmDigitalRegistry.asOf})
                </h2>
                <p className="text-[11px] font-medium text-[var(--an-amber-ink)]">
                  {healthInfrastructure.abdmDigitalRegistry.disclaimer}
                </p>
              </div>
              <DataStatusBadge status="Verified source data" compact />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {healthInfrastructure.abdmDigitalRegistry.metrics.map((m) => (
                <div key={m.key} className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3">
                  <div className="text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">{m.label}</div>
                  <div className="an-kpi-value mt-1 text-2xl font-bold text-[var(--an-brand)]">{m.display}</div>
                  <div className="mt-0.5 text-[10px] text-[var(--an-ink-muted)]">Digital registry count only</div>
                </div>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* HMIS Public Facilities */}
            <ChartFrame
              title={`Public Health Facilities (HMIS 2.0, ${healthInfrastructure.hmisPublicFacilities2020_21.period})`}
              subtitle={`${healthInfrastructure.hmisPublicFacilities2020_21.approxTotalLabel} (${formatNumber(healthInfrastructure.hmisPublicFacilities2020_21.approxTotal)} exact sum)`}
              actions={<DataStatusBadge status="Historical data" compact />}
            >
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={healthInfrastructure.hmisPublicFacilities2020_21.categories}
                    layout="vertical"
                    margin={{ top: 4, right: 24, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8E3D9" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#4A5560' }} />
                    <YAxis type="category" dataKey="code" width={45} tick={{ fontSize: 11, fill: '#1C242B' }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#DDD8CE', fontSize: 12 }}
                      formatter={(val, _name, props) => [formatNumber(Number(val)), props.payload?.label ?? 'Count']}
                    />
                    <Bar dataKey="count" name="Facilities" fill="#1E4D6B" radius={[0, 2, 2, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartFrame>

            {/* NHA Financing */}
            <ChartFrame
              title="National Health Accounts Share Shift (2013–14 → 2023–24)"
              subtitle="Percentage of Total Health Expenditure (NHA Report 2023–24, NHSRC)."
              actions={<DataStatusBadge status="Historical data" compact />}
            >
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={healthInfrastructure.nhaFinancingComparison.metrics}
                    margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8E3D9" />
                    <XAxis dataKey="key" tick={{ fontSize: 11, fill: '#1C242B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#4A5560' }} unit="%" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#DDD8CE', fontSize: 12 }}
                      formatter={(val) => [`${val}%`, '']}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="value2013_14" name="2013–14" fill="#6E7780" radius={[2, 2, 0, 0]} />
                    <Bar dataKey="value2023_24" name="2023–24" fill="#2B6A5B" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartFrame>
          </div>

          {/* Workforce & Institutional References */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section className="an-depth-1 p-5">
              <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                Public Workforce Snapshot (Health Dynamics {healthInfrastructure.healthDynamicsWorkforce2022_23.period})
              </h2>
              <p className="mt-0.5 text-[11px] text-[var(--an-ink-muted)]">
                Source: {healthInfrastructure.healthDynamicsWorkforce2022_23.source}
              </p>
              <div className="mt-3 overflow-x-auto rounded-[12px] border border-[var(--an-border-ink)]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--an-ink)] bg-[var(--an-sidebar)] text-[10px] font-semibold uppercase text-[var(--an-ink-muted)]">
                      <th className="px-3 py-2">Cadre</th>
                      <th className="px-3 py-2">Setting</th>
                      <th className="px-3 py-2 text-right">Count</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--an-divider)]">
                    {healthInfrastructure.healthDynamicsWorkforce2022_23.cadres.map((c) => (
                      <tr key={c.label}>
                        <td className="px-3 py-2 font-semibold text-[var(--an-ink)]">{c.label}</td>
                        <td className="px-3 py-2 text-[var(--an-ink-muted)]">{c.setting}</td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums font-semibold text-[var(--an-ink)]">
                          {formatNumber(c.count)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="an-depth-1 p-5">
              <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                Primary Publications &amp; Institutional Partners
              </h2>
              <ul className="mt-3 divide-y divide-[var(--an-divider)] text-xs">
                {healthInfrastructure.metadata.primarySources.slice(0, 4).map((s) => (
                  <li key={s.name} className="flex items-center justify-between gap-2 py-2.5">
                    <span className="text-[var(--an-ink)]">{s.name}</span>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 text-[11px] font-semibold text-[var(--an-brand)] hover:underline"
                    >
                      Open <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </li>
                ))}
                {healthInfrastructure.institutionalLinks.map((l) => (
                  <li key={l.name} className="flex items-center justify-between gap-2 py-2.5">
                    <span className="font-medium text-[var(--an-ink)]">{l.name}</span>
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 text-[11px] font-semibold text-[var(--an-brand)] hover:underline"
                    >
                      Portal <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
