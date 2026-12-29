import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Compass, RotateCcw, X } from 'lucide-react';

interface TourStep {
  title: string;
  route: string;
  description: string;
  evidenceNote: string;
}

const DEMO_STEPS: TourStep[] = [
  {
    title: 'Overview & Signal Triage',
    route: '/',
    description:
      'Start with all 302 real 2026 IDSP outbreak alerts (Weeks 1–8), separated transparently into Observed, Derived, and Unavailable metrics.',
    evidenceNote: '10,089 cases · 10 deaths · 27 States/UTs',
  },
  {
    title: 'Explainable Intelligence Findings',
    route: '/',
    description:
      'Every analytical summary expands to show exact calculation rules, cited IDSP outbreak IDs, missing fields, and recommended verification steps.',
    evidenceNote: 'Zero unverified causal claims',
  },
  {
    title: 'Outbreak Timeline Explorer (Wk 8)',
    route: '/timeline?week=8',
    description:
      'Step across Weeks 1–8 or switch to custom onset date ranges to examine week-over-week shifts and late-reported tables.',
    evidenceNote: 'Week 8: 58 alerts · 2,149 reported cases',
  },
  {
    title: 'India Risk Map (State Level)',
    route: '/map',
    description:
      'Choropleth fills use square-root scaling across 27 reporting states; hatched stone regions mean zero reported alerts, never “low risk”.',
    evidenceNote: '37 State/UT & 760 District GeoJSON polygons',
  },
  {
    title: 'State Drill-Down: Kerala',
    route: '/map?state=Kerala',
    description:
      'Geographic search or clicking a state zooms smoothly via fitBounds and updates the India → State → District breadcrumb.',
    evidenceNote: 'Deep link: /map?state=Kerala',
  },
  {
    title: 'District Drill-Down: Ernakulam',
    route: '/map?state=Kerala&district=Ernakulam',
    description:
      'Inspect district-level alerts, weekly trend bars, and centroid markers guaranteed to stay crisp above polygon fills.',
    evidenceNote: 'District centroids — never patient addresses',
  },
  {
    title: 'Case Study Brief: Nipah Virus',
    route: '/investigation/WB%2FPAR%2F2026%2F3%2F76',
    description:
      'Examine full source provenance (PDF p.49–50), official status separate from local analyst review, and field lab details.',
    evidenceNote: 'Record WB/PAR/2026/3/76 · West Bengal',
  },
  {
    title: 'Case Study Brief: Fatal AGE Cluster',
    route: '/investigation/KL%2FERN%2F2026%2F01%2F12',
    description:
      'Trace how fatal institutional clusters preserve verbatim IDSP field notes alongside derived severity scoring and local analyst annotations.',
    evidenceNote: 'Record KL/ERN/2026/01/12 · 28 cases, 3 deaths',
  },
  {
    title: 'One-Click Printable PDF Brief',
    route: '/print-brief?state=West%20Bengal',
    description:
      'Compile a formatted, print-ready draft brief scoped by geography, week, or disease — with vector chart, evidence table, and disclaimers.',
    evidenceNote: 'Status: Draft — Awaiting analyst review',
  },
  {
    title: 'Data Quality & Trust Centre',
    route: '/data-quality',
    description:
      'Audit 0 duplicate IDs, 26 honest null reporting dates, the searchable Data Dictionary, analytical formulas, and future backend architecture.',
    evidenceNote: '302 / 302 records cross-validated vs PDF',
  },
];

export function DemoTourController({
  active,
  onClose,
}: {
  active: boolean;
  onClose: () => void;
}) {
  const [stepIdx, setStepIdx] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (active) {
      setStepIdx(0);
      navigate(DEMO_STEPS[0].route);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  if (!active) return null;

  const step = DEMO_STEPS[stepIdx];
  const goTo = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(DEMO_STEPS.length - 1, nextIdx));
    setStepIdx(clamped);
    navigate(DEMO_STEPS[clamped].route);
  };

  return (
    <aside
      aria-label="Guided demonstration walkthrough"
      className="an-depth-3 no-print fixed bottom-4 left-4 z-[900] w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden"
    >
      <div className="flex items-center justify-between border-b border-[var(--an-border-ink)] bg-[var(--an-brand)] px-4 py-2.5 text-white">
        <div className="flex items-center gap-2 font-display text-[13px] font-semibold">
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          Guided Demo · Step {stepIdx + 1} of {DEMO_STEPS.length}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Exit guided demonstration"
          className="rounded-[8px] p-1 text-white/85 transition-colors hover:bg-white/15 hover:text-white"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="p-4">
        <h2 className="font-editorial text-[16px] font-bold text-[var(--an-ink)]">{step.title}</h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--an-ink-muted)]">{step.description}</p>
        <div className="mt-2.5 rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-3 py-1.5 font-mono text-[11px] text-[var(--an-brand)]">
          {step.evidenceNote}
        </div>

        {/* Progress bar */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--an-sidebar)]">
          <div
            className="h-full bg-[var(--an-brand)] transition-all"
            style={{ width: `${((stepIdx + 1) / DEMO_STEPS.length) * 100}%` }}
          />
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => goTo(stepIdx - 1)}
              className="inline-flex items-center gap-1 rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--an-ink)] hover:bg-[var(--an-sidebar)] disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back
            </button>
            <button
              type="button"
              onClick={() => goTo(0)}
              aria-label="Restart demo tour"
              className="inline-flex items-center gap-1 rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] px-2 py-1.5 text-[12px] text-[var(--an-ink-muted)] hover:bg-[var(--an-sidebar)]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
          {stepIdx < DEMO_STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => goTo(stepIdx + 1)}
              className="inline-flex items-center gap-1 rounded-[10px] bg-[var(--an-brand)] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[var(--an-brand-hover)]"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="rounded-[10px] bg-[var(--an-teal)] px-3 py-1.5 text-[12px] font-semibold text-white hover:opacity-90"
            >
              Finish Demo
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
