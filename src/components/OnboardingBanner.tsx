import { useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { useAnalystState } from '../hooks/useAnalystState';
import { useNavigate } from 'react-router-dom';

const TOUR_STEPS = [
  {
    title: 'Real 2026 IDSP Surveillance Foundation',
    body: 'All 302 outbreak records across Weeks 1–8 (29 Dec 2025 – 22 Feb 2026) were extracted directly from the attached 176-page NCDC/IDSP Weekly Outbreak Report PDF. Zero records are fabricated.',
    route: '/',
    cta: 'View Triage Queue',
  },
  {
    title: 'Interactive State & District Risk Map',
    body: 'Explore OpenStreetMap boundaries with real 37-state and 760-district GeoJSON polygons. Regions with zero reports use a neutral hatched stone pattern — never interpreted as low risk.',
    route: '/map',
    cta: 'Open Risk Map',
  },
  {
    title: 'Evidence-First Graph, Forecasts & Briefs',
    body: 'Inspect confirmed source links vs derived associations in the Cluster Graph, test illustrative counterfactual scenarios, and export unreviewed draft briefs with analyst notes saved locally.',
    route: '/graph',
    cta: 'Explore Graph',
  },
];

export function OnboardingBanner() {
  const { state, dismissOnboarding } = useAnalystState();
  const [step, setStep] = useState(0);
  const navigate = useNavigate();

  // Respect ?autostart=1 to skip onboarding cleanly
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  if (state.onboardingDismissed || autostart) return null;

  const current = TOUR_STEPS[step];

  return (
    <section
      aria-label="Guided platform orientation"
      className="no-print border-b border-[var(--an-border-ink)] bg-[var(--an-brand-tint)] px-4 py-2.5 lg:px-6"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 flex-1 text-[13px] leading-relaxed text-[var(--an-ink)]">
          <span className="font-mono text-[12px] font-semibold text-[var(--an-brand)]">
            Orientation {step + 1}/{TOUR_STEPS.length}
          </span>
          <span aria-hidden="true" className="mx-2 text-[var(--an-ink-subtle)]">·</span>
          <strong className="font-semibold">{current.title}:</strong>{' '}
          <span className="text-[var(--an-ink-muted)]">{current.body}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(current.route)}
            className="whitespace-nowrap text-[13px] font-semibold text-[var(--an-brand)] underline underline-offset-2 hover:text-[var(--an-brand-hover)]"
          >
            {current.cta}
          </button>
          {step < TOUR_STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep(s => s + 1)}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-[10px] border border-[var(--an-brand)] bg-[var(--an-surface)] px-3 py-1 text-[12px] font-semibold text-[var(--an-brand)] transition-colors hover:bg-[var(--an-brand)] hover:text-white"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={dismissOnboarding}
              className="whitespace-nowrap rounded-[10px] bg-[var(--an-brand)] px-3 py-1 text-[12px] font-semibold text-white transition-colors hover:bg-[var(--an-brand-hover)]"
            >
              Done
            </button>
          )}
          <button
            type="button"
            onClick={dismissOnboarding}
            aria-label="Dismiss guided orientation"
            className="rounded-[8px] p-1 text-[var(--an-ink-muted)] hover:bg-white/70 hover:text-[var(--an-ink)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
