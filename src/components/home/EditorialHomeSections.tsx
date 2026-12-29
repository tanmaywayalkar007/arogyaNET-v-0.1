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
import { getDatasetRegistry, week26MhPilot } from '../../services/researchDataService';
import { formatNumber } from '../../utils/format';
import { SectionHeading } from '../EditorialPrimitives';
import { DepthStage, ScrollReveal } from '../MotionPrimitives';

export function EditorialHomeSections() {
  const audit = getExtractionAudit();
  const weeklySummaries = getWeeklySummaries();
  const registry = getDatasetRegistry();
  const week13Entry = registry.find(d => d.datasetId === 'IDSP-2026-W13-INDEX');

  const signalPreviewData = weeklySummaries.map(w => ({
    label: `Wk ${w.weekNumber}`,
    alerts: w.extractedCount,
    cases: w.totalCases,
    period: w.periodLabel,
    isPeak: w.weekNumber === 8,
  }));

  return (
    <>
      {/* Section 3: Compact Editorial Data Snapshot */}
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
                100% cover-matched PDF rows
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
                Observed IDSP bulletin count
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <div className="font-sans text-[13px] font-semibold text-[var(--an-ink-muted)]">
                Diseases &amp; syndromes
              </div>
              <div className="mt-1.5 font-mono text-[clamp(28px,3vw,38px)] font-bold tabular-nums leading-none tracking-[-0.025em] text-[var(--an-teal-ink)]">
                {formatNumber(audit.uniqueDiseases)}
              </div>
              <div className="mt-2 font-mono text-[12px] text-[var(--an-ink-subtle)]">
                {audit.lateReportedRecords} late-reported rows (null date)
              </div>
            </div>
          </div>

          <div className="border-t border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-5 py-2.5 text-[13px] text-[var(--an-ink-muted)] sm:px-6">
            Source: {audit.dateCoverage.reportingPeriod}. Excludes unextracted Weeks 9–13 and the isolated Maharashtra Week 26 pilot.
          </div>
        </div>
      </section>

      {/* Section 4: Three Flagship Innovations — Asymmetric 7 / 5 Publication Covers */}
      <section aria-labelledby="flagships-heading" className="an-container mt-16 lg:mt-24">
        <ScrollReveal>
          <SectionHeading
            index="01"
            title="Three flagship intelligence workspaces"
            description="Verified public-health boundaries, evidence-based guidance, and multi-edition storytelling connected by transparent provenance."
          />

          <div className="mt-6 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
            {/* Left 7 columns: India Public Health Digital Atlas (Role B Artwork) */}
            <article className="lg:col-span-7">
              <DepthStage enableTilt maxTiltDeg={4} className="h-full">
                <Link
                  to="/atlas"
                  className="an-depth-2 group flex h-full flex-col justify-between overflow-hidden p-6 lg:p-8"
                >
                  <div>
                    <div className="text-[13px] font-medium text-[var(--an-teal-ink)]">
                      <span>01</span>
                      <span aria-hidden="true" className="mx-1.5 text-[var(--an-ink-subtle)]">·</span>
                      <span>Digital Atlas</span>
                      <span aria-hidden="true" className="mx-1.5 text-[var(--an-ink-subtle)]">·</span>
                      <span className="font-mono text-[var(--an-ink-subtle)]">760 India districts</span>
                    </div>

                    <h3
                      id="flagships-heading"
                      className="an-type-section mt-2 text-[var(--an-ink)] group-hover:text-[var(--an-brand)] transition-colors"
                    >
                      India Public Health Digital Atlas
                    </h3>
                    <p className="mt-2.5 max-w-xl text-[16px] leading-relaxed text-[var(--an-ink-muted)]">
                      Interactive Leaflet choropleth and district marker explorer linking IDSP outbreak
                      reports with Census 2011 baselines, WASH water-quality benchmarks, and honest
                      hatched treatment for missing reporting areas.
                    </p>
                  </div>

                  <figure className="an-scroll-float mt-6 overflow-hidden rounded-[12px] border border-[var(--an-border-ink)] bg-[#F7F6F2]">
                    <img
                      src="/assets/aistudio/Layered_Topographic_Data_Map_pg_3_research_97bb27ac.png"
                      alt=""
                      aria-hidden="true"
                      width={1376}
                      height={768}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="aspect-[16/10] w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.015]"
                    />
                  </figure>

                  <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-[var(--an-border-ink)] pt-4 sm:grid-cols-3">
                    <div>
                      <dt className="font-sans text-[12px] text-[var(--an-ink-subtle)]">Coverage</dt>
                      <dd className="mt-0.5 font-mono text-[15px] font-semibold text-[var(--an-ink)]">
                        {audit.uniqueStates} States · {audit.uniqueDistricts} active
                      </dd>
                    </div>
                    <div>
                      <dt className="font-sans text-[12px] text-[var(--an-ink-subtle)]">Boundaries</dt>
                      <dd className="mt-0.5 font-mono text-[15px] font-semibold text-[var(--an-ink)]">
                        SOI / NWIC GeoJSON
                      </dd>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <dt className="font-sans text-[12px] text-[var(--an-ink-subtle)]">Missing rule</dt>
                      <dd className="mt-0.5 font-mono text-[15px] font-semibold text-[var(--an-ink)]">
                        Hatched stone (never 0)
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 flex items-center justify-between border-t border-[var(--an-border-ink)] pt-4">
                    <span className="font-mono text-[12px] text-[var(--an-ink-subtle)]">
                      Choropleth · Side-by-side compare · District profile
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-display text-[14px] font-semibold text-[var(--an-brand)]">
                      Open Digital Atlas
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </DepthStage>
            </article>

            {/* Right 5 columns: Evidence Engine + Story Engine */}
            <div className="flex flex-col gap-6 lg:col-span-5">
              {/* Evidence-Based Solution Engine (Role C Artwork) */}
              <article className="flex-1">
                <Link
                  to="/evidence"
                  className="an-depth-2 group flex h-full flex-col justify-between overflow-hidden p-6"
                >
                  <div>
                    <div className="text-[13px] font-medium text-[var(--an-brand)]">
                      <span>02</span>
                      <span aria-hidden="true" className="mx-1.5 text-[var(--an-ink-subtle)]">·</span>
                      <span>Evidence Engine</span>
                    </div>
                    <h3 className="an-type-card mt-1.5 text-[var(--an-ink)] group-hover:text-[var(--an-brand)] transition-colors">
                      Evidence-Based Solution Engine
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-[var(--an-ink-muted)]">
                      Structured disease guidance separating verified findings from actionable district
                      RRT response pathways across MoHFW, IDSP, and WHO references.
                    </p>
                  </div>

                  <div className="mt-4 overflow-hidden rounded-[12px] border border-[var(--an-border-ink)] bg-[#F7F6F2]">
                    <img
                      src="/assets/aistudio/Connected_Data_Analysis_Illustration_pg_4_7c3e5516.png"
                      alt=""
                      aria-hidden="true"
                      width={1376}
                      height={768}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="aspect-[16/9] w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>

                  <div className="mt-4 flex items-center justify-between pt-1">
                    <span className="font-mono text-[12px] text-[var(--an-ink-subtle)]">
                      Action checklists &amp; citations
                    </span>
                    <span className="inline-flex items-center gap-1 font-display text-[14px] font-semibold text-[var(--an-brand)]">
                      Browse evidence
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </article>

              {/* Public Health Story Engine (Role D Artwork) */}
              <article className="flex-1">
                <Link
                  to="/stories"
                  className="an-depth-2 group flex h-full flex-col justify-between overflow-hidden p-6"
                >
                  <div>
                    <div className="text-[13px] font-medium text-[var(--an-teal-ink)]">
                      <span>03</span>
                      <span aria-hidden="true" className="mx-1.5 text-[var(--an-ink-subtle)]">·</span>
                      <span>Story Engine</span>
                    </div>
                    <h3 className="an-type-card mt-1.5 text-[var(--an-ink)] group-hover:text-[var(--an-teal-ink)] transition-colors">
                      Public Health Story Engine
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-[var(--an-ink-muted)]">
                      Publication-ready Simple, Student, and Research editions with deterministic PDF
                      export and claim-type classification labels.
                    </p>
                  </div>

                  <div className="mt-4 overflow-hidden rounded-[12px] border border-[var(--an-border-ink)] bg-[#F7F6F2]">
                    <img
                      src="/assets/aistudio/pg_5__4bc23597.png"
                      alt=""
                      aria-hidden="true"
                      width={1376}
                      height={768}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="aspect-[16/9] w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>

                  <div className="mt-4 flex items-center justify-between pt-1">
                    <span className="font-mono text-[12px] text-[var(--an-ink-subtle)]">
                      3 editions · Identical metrics
                    </span>
                    <span className="inline-flex items-center gap-1 font-display text-[14px] font-semibold text-[var(--an-teal-ink)]">
                      Open Story Studio
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </article>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* Section 5: Early Signal Observatory */}
      <section aria-labelledby="signals-heading" className="an-container mt-16 lg:mt-24">
        <ScrollReveal>
          <SectionHeading
            index="02"
            title="Early Signal Observatory"
            description="Temporal volume tracking, district cluster co-occurrence, and statistical trend inspection across reporting weeks."
          />

          <div className="an-depth-1 mt-6 overflow-hidden p-6 lg:p-8">
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-5">
                <div className="inline-block rounded-[10px] border border-[#DFC7A0] bg-[var(--an-amber-tint)] px-3.5 py-2 text-[14px] font-semibold text-[var(--an-amber-ink)]">
                  Unusual patterns, not confirmed outbreaks.
                </div>

                <h3
                  id="signals-heading"
                  className="an-type-section mt-4 text-[var(--an-ink)]"
                >
                  Weekly volume shifted from 26 alerts in Week 2 to 58 in Week 8
                </h3>
                <p className="mt-3 text-[16px] leading-relaxed text-[var(--an-ink-muted)]">
                  Observatory tools track week-over-week alert volume, onset-to-reporting delay,
                  and recurring state–district–disease co-occurrence without extrapolating missing
                  reporting weeks or claiming confirmed transmission linkage.
                </p>

                <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-[var(--an-border-ink)] pt-4">
                  <div>
                    <dt className="font-sans text-[13px] text-[var(--an-ink-muted)]">Week 8 observed</dt>
                    <dd className="mt-1 font-mono text-[22px] font-bold tabular-nums text-[var(--an-amber-ink)]">
                      {weeklySummaries[weeklySummaries.length - 1]?.extractedCount ?? 58} alerts
                    </dd>
                  </div>
                  <div>
                    <dt className="font-sans text-[13px] text-[var(--an-ink-muted)]">Reporting window</dt>
                    <dd className="mt-1 font-mono text-[15px] font-semibold text-[var(--an-ink)]">
                      Wk 1–8 · 2026
                    </dd>
                  </div>
                </dl>

                <div className="mt-6 flex flex-wrap gap-2.5">
                  <Link to="/timeline" className="an-btn-primary">
                    Explore Timeline
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link to="/graph" className="an-btn-secondary">
                    Cluster Graph
                  </Link>
                  <Link to="/forecast" className="an-btn-secondary">
                    Forecast
                  </Link>
                </div>
              </div>

              <div className="min-w-0 lg:col-span-7">
                {/* Decorative Signals Curve Artwork (Role E) */}
                <div className="mb-4 overflow-hidden rounded-[12px] border border-[var(--an-border-ink)] bg-[#F7F6F2]">
                  <img
                    src="/assets/aistudio/pg_6_494c06b5.png"
                    alt=""
                    aria-hidden="true"
                    width={1376}
                    height={768}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-32 w-full object-cover object-center sm:h-36"
                  />
                </div>

                {/* Live Flat Interactive Recharts Bar Chart (Observed IDSP W1–8 alerts) */}
                <div className="rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <span className="font-display font-semibold text-[var(--an-ink)]">
                      Observed weekly outbreak alerts (Wk 1–8)
                    </span>
                    <span className="font-mono text-[12px] text-[var(--an-ink-subtle)]">
                      Signal amber marks Wk 8 high volume
                    </span>
                  </div>
                  <div className="h-52 w-full">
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
        </ScrollReveal>
      </section>

      {/* Section 6: Latest Stories Magazine Block */}
      <section aria-labelledby="stories-heading" className="an-container mt-16 lg:mt-24">
        <ScrollReveal>
          <SectionHeading
            index="03"
            title="Public health stories &amp; editions"
            description="Compiled directly from verified IDSP records across three reading depths with identical underlying numbers."
            action={
              <Link to="/stories" className="an-btn-secondary">
                All report editions
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Featured Lead Story (7 cols) */}
            <Link
              to="/stories?edition=research&scope=india-w1-w8"
              className="an-depth-2 group flex flex-col justify-between overflow-hidden p-6 lg:col-span-7"
            >
              <div>
                <div className="overflow-hidden rounded-[12px] border border-[var(--an-border-ink)] bg-[#F7F6F2]">
                  <img
                    src="/assets/aistudio/pg_5__4bc23597.png"
                    alt=""
                    aria-hidden="true"
                    width={1376}
                    height={768}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="aspect-[16/9] w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.015]"
                  />
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-2 text-[13px] text-[var(--an-teal-ink)] font-medium">
                  <span>Research Edition</span>
                  <span aria-hidden="true" className="text-[var(--an-ink-subtle)]">·</span>
                  <span className="font-mono text-[var(--an-ink-subtle)]">29 Dec 2025 – 22 Feb 2026</span>
                </div>
                <h3
                  id="stories-heading"
                  className="an-type-section mt-1.5 text-[var(--an-ink)] group-hover:text-[var(--an-brand)] transition-colors"
                >
                  National Surveillance Brief: IDSP Weeks 1–8 Overview
                </h3>
                <p className="mt-2.5 text-[16px] leading-relaxed text-[var(--an-ink-muted)]">
                  Full epidemiological synthesis of {formatNumber(audit.recordsExtracted)} outbreak alerts,{' '}
                  {formatNumber(audit.totalCases)} cases, and {formatNumber(audit.totalDeaths)} deaths across{' '}
                  {audit.uniqueStates} States/UTs with explicit Claim-Type classification and denominator caveats.
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-[var(--an-border-ink)] pt-4 text-[14px] font-display font-semibold text-[var(--an-brand)]">
                <span>Read Research Edition brief</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
              </div>
            </Link>

            {/* 2 Compact Supporting Story Covers (5 cols stacked) */}
            <div className="flex flex-col gap-6 lg:col-span-5">
              <Link
                to="/stories?edition=simple&scope=india-w1-w8"
                className="an-depth-2 group flex flex-1 flex-col justify-between p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-x-2 text-[13px] font-medium text-[var(--an-teal-ink)]">
                    <span>Simple Edition</span>
                    <span aria-hidden="true" className="text-[var(--an-ink-subtle)]">·</span>
                    <span className="font-mono text-[var(--an-ink-subtle)]">Ages 10–13</span>
                  </div>
                  <h4 className="an-type-card mt-1.5 text-[var(--an-ink)] group-hover:text-[var(--an-teal-ink)] transition-colors">
                    Public Health Basics: Waterborne &amp; Seasonal Illness Clusters
                  </h4>
                  <p className="mt-2 text-[15px] leading-relaxed text-[var(--an-ink-muted)]">
                    Clear everyday language explaining outbreak reports, safe drinking water, and
                    why blank reporting cells never imply zero illness — using identical verified counts.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[var(--an-border-ink)] pt-3 text-[14px] font-display font-semibold text-[var(--an-teal-ink)]">
                  <span>Open Simple Edition</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </div>
              </Link>

              <Link
                to="/stories?scope=mh-w26-pilot&edition=research"
                className="an-depth-2 group flex flex-1 flex-col justify-between p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-x-2 text-[13px] font-medium text-[var(--an-amber-ink)]">
                    <span>Isolated Pilot Extract</span>
                    <span aria-hidden="true" className="text-[var(--an-ink-subtle)]">·</span>
                    <span className="font-mono text-[var(--an-ink-subtle)]">{week26MhPilot.reportingWindow}</span>
                  </div>
                  <h4 className="an-type-card mt-1.5 text-[var(--an-ink)] group-hover:text-[var(--an-brand)] transition-colors">
                    Maharashtra Week 26 Pilot Brief ({week26MhPilot.records.length} Extracted Alerts)
                  </h4>
                  <p className="mt-2 text-[15px] leading-relaxed text-[var(--an-ink-muted)]">
                    Kept strictly separate from Weeks 1–8 denominators. Documents the national cover
                    headline ({week26MhPilot.bulletinHeadlineAlerts}) vs bar-chart sum ({week26MhPilot.bulletinChartSumAlerts}) discrepancy.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[var(--an-border-ink)] pt-3 text-[14px] font-display font-semibold text-[var(--an-brand)]">
                  <span>Inspect Week 26 Pilot Brief</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </div>
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* Section 7: Data Transparency & Reporting Provenance */}
      <section aria-labelledby="transparency-heading" className="an-container mt-16 lg:mt-24">
        <ScrollReveal>
          <SectionHeading
            index="04"
            title="Data transparency &amp; reporting provenance"
            description="Every count preserves source boundaries, missing dates, and verification gaps explicitly."
          />

          <div className="an-depth-1 mt-6 overflow-hidden">
            <div className="grid grid-cols-1 divide-y divide-[var(--an-border-ink)] md:grid-cols-3 md:divide-x md:divide-y-0">
              <div className="p-6">
                <div className="font-mono text-[12px] font-semibold text-[var(--an-teal-ink)]">
                  Verified · Active Core Dataset
                </div>
                <h3 id="transparency-heading" className="an-type-card mt-1.5 text-[var(--an-ink)]">
                  IDSP Weeks 1–8, 2026
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[var(--an-ink-muted)]">
                  All {formatNumber(audit.recordsExtracted)} records from 176 source PDF pages match
                  bulletin cover counts ({audit.anomalyCount} anomalies). {audit.lateReportedRecords}{' '}
                  late-reported alerts preserve <code className="font-mono text-[13px]">reportingDate</code> as null.
                </p>
              </div>

              <div className="p-6">
                <div className="font-mono text-[12px] font-semibold text-[var(--an-amber-ink)]">
                  Gap disclosure · Weeks 9–13, 2026
                </div>
                <h3 className="an-type-card mt-1.5 text-[var(--an-ink)]">
                  Weeks 9–12 absent · Week 13 URL-indexed
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[var(--an-ink-muted)]">
                  Weekly reports for Weeks 9–12 are not integrated. Week 13 ({week13Entry?.referencePeriod ?? '23–29 Mar 2026'})
                  is logged by official portal reference only ({week13Entry?.dataStatus ?? 'Data unavailable'}).
                </p>
              </div>

              <div className="p-6">
                <div className="font-mono text-[12px] font-semibold text-[var(--an-brand)]">
                  Isolated Pilot · Never Merged
                </div>
                <h3 className="an-type-card mt-1.5 text-[var(--an-ink)]">
                  Maharashtra Week 26 &amp; Multi-Source Registry
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[var(--an-ink-muted)]">
                  {week26MhPilot.records.length} Week 26 Maharashtra alerts, NCVBDC JE/Dengue audits,
                  Census 2011 baselines, and WASH indicators span {registry.length} official registry sources.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-6 py-3.5">
              <span className="text-[13px] text-[var(--an-ink-muted)]">
                Blank or unavailable values remain blank and never render as zero.
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/data-quality"
                  className="font-display text-[14px] font-semibold text-[var(--an-brand)] underline-offset-2 hover:underline"
                >
                  Data Sources &amp; Quality
                </Link>
                <span aria-hidden="true" className="text-[var(--an-divider)]">·</span>
                <Link
                  to="/environment"
                  className="font-display text-[14px] font-semibold text-[var(--an-brand)] underline-offset-2 hover:underline"
                >
                  Environment &amp; MH Pilot
                </Link>
                <span aria-hidden="true" className="text-[var(--an-divider)]">·</span>
                <Link
                  to="/history"
                  className="font-display text-[14px] font-semibold text-[var(--an-brand)] underline-offset-2 hover:underline"
                >
                  Historical Intelligence
                </Link>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </>
  );
}
