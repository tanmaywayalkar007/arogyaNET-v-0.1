import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDownRight, ArrowRight, MapPin, Search } from 'lucide-react';
import {
  getExtractionAudit,
  getOutbreakRecordsSync,
} from '../../services/surveillanceApi';
import {
  INDIA_ACTIVE_MARKERS,
  INDIA_OUTLINE_VIEWBOX,
  INDIA_STATE_PATHS,
} from '../../data/processed/indiaOutlineSvg';
import { formatNumber } from '../../utils/format';
import { DepthStage, ParallaxLayer, useScrollProgressVar } from '../MotionPrimitives';

export function HeroSection() {
  const navigate = useNavigate();
  const heroRef = useRef<HTMLElement | null>(null);
  useScrollProgressVar(heroRef, true);

  const audit = getExtractionAudit();
  const records = getOutbreakRecordsSync();

  const stateList = useMemo(
    () => [...new Set(records.map(r => r.state))].sort(),
    [records]
  );

  const [stateQuery, setStateQuery] = useState('');
  const [searchError, setSearchError] = useState<string | null>(null);

  const handleStateSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = stateQuery.trim();
    if (!q) {
      setSearchError('Enter or select a State/UT name to open it in the Digital Atlas.');
      return;
    }
    const exact = stateList.find(s => s.toLowerCase() === q.toLowerCase());
    const partial =
      exact ?? stateList.find(s => s.toLowerCase().includes(q.toLowerCase()));
    if (!partial) {
      setSearchError(`No reported IDSP Weeks 1–8 records found matching "${q}". Try e.g. Maharashtra or Kerala.`);
      return;
    }
    setSearchError(null);
    navigate(`/atlas?state=${encodeURIComponent(partial)}`);
  };

  return (
    <section
      ref={heroRef}
      aria-labelledby="hero-heading"
      className="border-b border-[var(--an-border-ink)] bg-[var(--an-canvas)] pb-10 pt-8 lg:pb-14 lg:pt-12"
    >
      <div className="an-container">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left 45% (5 cols) — Stable headline, quick state lookup & primary actions */}
          <div className="min-w-0 lg:col-span-5">
            <p className="font-mono text-[13px] font-medium text-[var(--an-teal-ink)]">
              India Public Health Intelligence · IDSP Weeks 1–8, 2026
            </p>
            <h1
              id="hero-heading"
              className="mt-3 font-editorial text-[clamp(40px,4.5vw,62px)] font-bold leading-[1.04] tracking-[-0.03em] text-[var(--an-ink)]"
            >
              Public health, mapped and understood.
            </h1>
            <p className="an-type-body mt-4 max-w-xl text-[var(--an-ink-muted)]">
              AarogyNet connects {formatNumber(audit.recordsExtracted)} verified IDSP district
              outbreak reports across {audit.uniqueStates} States/UTs with geographic boundaries,
              evidence-based guidance, and transparent provenance.
            </p>

            {/* Quick State Finder routed cleanly to /atlas?state=... */}
            <form
              onSubmit={handleStateSubmit}
              className="mt-6 max-w-md"
              noValidate
            >
              <label
                htmlFor="hero-state-search"
                className="block font-display text-[13px] font-semibold text-[var(--an-ink)]"
              >
                Find your state
              </label>
              <div className="mt-1.5 flex items-stretch gap-2">
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--an-ink-subtle)]"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-state-search"
                    list="hero-state-options"
                    type="search"
                    value={stateQuery}
                    onChange={e => {
                      setStateQuery(e.target.value);
                      if (searchError) setSearchError(null);
                    }}
                    placeholder="e.g., Kerala, Maharashtra, Gujarat..."
                    aria-describedby={searchError ? 'hero-state-error' : undefined}
                    className="h-11 w-full rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] pl-9 pr-3 text-[15px] text-[var(--an-ink)] placeholder:text-[var(--an-ink-subtle)] shadow-[var(--an-shadow-1)] focus:border-[var(--an-brand)]"
                  />
                  <datalist id="hero-state-options">
                    {stateList.map(st => (
                      <option key={st} value={st} />
                    ))}
                  </datalist>
                </div>
                <button
                  type="submit"
                  className="an-btn-secondary h-11 shrink-0 px-4"
                >
                  Open map
                </button>
              </div>
              {searchError && (
                <p
                  id="hero-state-error"
                  role="alert"
                  className="mt-1.5 text-[13px] font-medium text-[var(--an-crimson-ink)]"
                >
                  {searchError}
                </p>
              )}
            </form>

            {/* Primary & Secondary CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link to="/atlas" className="an-btn-primary h-11 px-5 text-[15px]">
                Explore Digital Atlas
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="#triage-workbench"
                className="an-btn-secondary h-11 px-5 text-[15px]"
              >
                Jump to triage queue
                <ArrowDownRight className="h-4 w-4 text-[var(--an-ink-muted)]" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Right 55% (7 cols) — 3-layer scroll-driven spatial terrain, GeoJSON preview & live telemetry */}
          <div className="min-w-0 lg:col-span-7">
            <DepthStage
              enableTilt
              maxTiltDeg={4}
              className="relative"
            >
              <div className="relative overflow-hidden rounded-[16px] border border-[var(--an-border-ink)] bg-gradient-to-br from-[#F7F6F2] via-[#E6EFF4]/45 to-[#E6F1ED]/55 p-4 shadow-[var(--an-shadow-1)] sm:p-6">
                {/* Layer 1: Decorative wide paper-cut terrain artwork */}
                <ParallaxLayer
                  offsetPx={22}
                  className="pointer-events-none select-none overflow-hidden rounded-[12px] border border-[var(--an-border-ink)] bg-[#F7F6F2]"
                >
                  <div className="relative aspect-[16/10] w-full">
                    <img
                      src="/assets/aistudio/Teal_Paper-Cut_Network_Landscape_pg_2_hero_89b5f763.png"
                      alt=""
                      aria-hidden="true"
                      width={1376}
                      height={768}
                      loading="eager"
                      fetchPriority="high"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                </ParallaxLayer>

                {/* Layer 2: Framed verified India GeoJSON boundary preview card */}
                <ParallaxLayer
                  offsetPx={-10}
                  className="mt-4 lg:mt-0 lg:absolute lg:left-5 lg:top-5 lg:w-[228px] xl:w-[244px]"
                >
                  <Link
                    to="/atlas"
                    aria-label="Open interactive India Digital Atlas"
                    className="block rounded-[16px] border border-[var(--an-border-ink)] bg-[var(--an-surface)]/95 p-3 shadow-[var(--an-shadow-2)] transition-transform duration-200 hover:-translate-y-0.5 sm:p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--an-border-ink)] pb-2">
                      <span className="inline-flex items-center gap-1.5 font-display text-[13px] font-semibold text-[var(--an-ink)]">
                        <MapPin className="h-3.5 w-3.5 text-[var(--an-teal-ink)]" aria-hidden="true" />
                        India Digital Atlas
                      </span>
                      <span className="font-mono text-[11px] font-medium text-[var(--an-ink-subtle)]">
                        Wk 1–8
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-center rounded-[10px] bg-[var(--an-canvas)] p-2">
                      <svg
                        viewBox={INDIA_OUTLINE_VIEWBOX}
                        role="img"
                        aria-label="Verified India state boundary preview with active IDSP Weeks 1 to 8 district centroids"
                        className="h-36 w-auto max-w-full xl:h-40"
                      >
                        {INDIA_STATE_PATHS.map(st => (
                          <path
                            key={st.name}
                            d={st.d}
                            fill={st.alerts > 0 ? '#D9EAE5' : '#EFECE6'}
                            stroke="#1E4D6B"
                            strokeWidth="0.75"
                            strokeOpacity="0.65"
                          />
                        ))}
                        {INDIA_ACTIVE_MARKERS.map((m, idx) => (
                          <circle
                            key={`${m.state}-${m.district}`}
                            cx={m.x}
                            cy={m.y}
                            r={idx === 0 ? 4.2 : m.alerts >= 6 ? 3.2 : 2.3}
                            fill={idx === 0 ? '#E6A23C' : '#247C73'}
                            stroke="#FFFFFF"
                            strokeWidth="0.9"
                          />
                        ))}
                      </svg>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[12px] text-[var(--an-ink-muted)]">
                      <span>Verified boundaries</span>
                      <span className="font-display font-semibold text-[var(--an-brand)]">
                        Explore →
                      </span>
                    </div>
                  </Link>
                </ParallaxLayer>

                {/* Layer 3: Real HTML telemetry cards (strictly actual IDSP W1–8 values) */}
                <ParallaxLayer
                  offsetPx={-22}
                  className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:absolute lg:bottom-5 lg:right-5 lg:mt-0 lg:w-[258px] xl:w-[280px] lg:grid-cols-1"
                >
                  <div className="an-depth-3 px-4 py-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-sans text-[13px] font-semibold text-[var(--an-ink-muted)]">
                        Outbreak alerts
                      </span>
                      <span className="font-mono text-[11px] text-[var(--an-ink-subtle)]">
                        Wk 1–8 · 2026
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-[24px] font-bold tabular-nums leading-none text-[var(--an-brand)]">
                      {formatNumber(audit.recordsExtracted)}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:col-span-2 lg:col-span-1">
                    <div className="an-depth-3 px-3.5 py-2.5">
                      <div className="font-sans text-[12px] font-semibold text-[var(--an-ink-muted)]">
                        Cases
                      </div>
                      <div className="mt-1 font-mono text-[18px] font-bold tabular-nums text-[var(--an-teal-ink)]">
                        {formatNumber(audit.totalCases)}
                      </div>
                    </div>
                    <div className="an-depth-3 px-3.5 py-2.5">
                      <div className="font-sans text-[12px] font-semibold text-[var(--an-ink-muted)]">
                        Districts
                      </div>
                      <div className="mt-1 font-mono text-[18px] font-bold tabular-nums text-[var(--an-amber-ink)]">
                        {formatNumber(audit.uniqueDistricts)}
                      </div>
                    </div>
                  </div>
                </ParallaxLayer>
              </div>
            </DepthStage>
          </div>
        </div>
      </div>
    </section>
  );
}
