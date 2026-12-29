import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  History,
  Landmark,
  Loader2,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { getOutbreakRecordsSync } from '../services/surveillanceApi';
import { week26MhPilot } from '../services/researchDataService';
import {
  buildEcosystemHref,
  parseEcosystemParams,
  type EcosystemPeriod,
} from '../services/provenanceService';
import {
  ALL_REVIEW_STATUSES,
  REVIEW_STATUS_META,
  buildHistoricalPatternSummary,
  computeSolutionWorkflowSteps,
  createUpdatedReview,
  getGovernmentGuidance,
  getResponseActionCatalog,
  getScientificLiteraturePolicy,
  loadEvidenceReviews,
  saveEvidenceReviews,
  searchPubMedVerified,
  selectActionsForDiseases,
  selectGuidanceForDisease,
  type PubMedArticle,
  type ReviewRecord,
  type ReviewStatus,
} from '../utils/evidenceEngine';
import { formatNumber, formatTimestampIST } from '../utils/format';
import { EditorialPageHeader } from '../components/EditorialPrimitives';
import { DepthStage, ScrollReveal } from '../components/MotionPrimitives';

type PillarTab = 'government' | 'scientific' | 'historical' | 'actions';

export function EvidenceSolutionsPage() {
  const records = getOutbreakRecordsSync();
  const [searchParams] = useSearchParams();
  const initialCtx = useMemo(() => parseEcosystemParams(searchParams), [searchParams]);

  const [tab, setTab] = useState<PillarTab>('government');
  const [stateFilter, setStateFilter] = useState<string>(initialCtx.state || 'ALL');
  const [districtFilter, setDistrictFilter] = useState<string>(initialCtx.district || 'ALL');
  const [diseaseFilter, setDiseaseFilter] = useState<string>(initialCtx.disease || 'ALL');
  const [periodFilter, setPeriodFilter] = useState<EcosystemPeriod>(initialCtx.period || 'w1-w8');
  const [researchQuestion, setResearchQuestion] = useState<string>(
    initialCtx.question ||
      'What verified evidence, official guidance, and field validation steps apply to the selected surveillance alerts?'
  );
  const [reviews, setReviews] = useState<Record<string, ReviewRecord>>(() => loadEvidenceReviews());
  const [reviewerName, setReviewerName] = useState<string>('Local Analyst');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Optional user-triggered PubMed search state
  const [pubmedQuery, setPubmedQuery] = useState(() => {
    const parts = [
      'India',
      initialCtx.state || '',
      initialCtx.disease || 'outbreak surveillance',
    ].filter(Boolean);
    return parts.join(' ');
  });
  const [pubmedLoading, setPubmedLoading] = useState(false);
  const [pubmedError, setPubmedError] = useState<string | null>(null);
  const [pubmedResults, setPubmedResults] = useState<PubMedArticle[] | null>(null);

  useEffect(() => {
    saveEvidenceReviews(reviews);
  }, [reviews]);

  const stateList = useMemo(
    () => Array.from(new Set(records.map(r => r.state))).sort(),
    [records]
  );

  const districtList = useMemo(() => {
    const base =
      stateFilter === 'ALL' ? records : records.filter(r => r.state === stateFilter);
    const set = new Set(base.map(r => r.district));
    if (stateFilter === 'Maharashtra' || periodFilter === 'w26-pilot') {
      week26MhPilot.records.forEach(r => set.add(r.district_name));
    }
    return Array.from(set).sort();
  }, [records, stateFilter, periodFilter]);

  const diseaseList = useMemo(() => {
    const s = new Set<string>(records.map(r => r.disease));
    s.add('Dengue');
    s.add('Japanese Encephalitis');
    return Array.from(s).sort();
  }, [records]);

  const guidanceList = useMemo(
    () => (diseaseFilter === 'ALL' ? getGovernmentGuidance() : selectGuidanceForDisease(diseaseFilter)),
    [diseaseFilter]
  );

  const actionList = useMemo(
    () =>
      diseaseFilter === 'ALL'
        ? getResponseActionCatalog()
        : selectActionsForDiseases([diseaseFilter]),
    [diseaseFilter]
  );

  const historicalSummary = useMemo(
    () => buildHistoricalPatternSummary(records, diseaseFilter, stateFilter, districtFilter),
    [records, diseaseFilter, stateFilter, districtFilter]
  );

  const w26Matches = useMemo(() => {
    if (periodFilter !== 'w26-pilot') return [];
    return week26MhPilot.records.filter(r => {
      if (districtFilter !== 'ALL' && r.district_name.toLowerCase() !== districtFilter.toLowerCase()) return false;
      if (diseaseFilter !== 'ALL' && !r.disease_name.toLowerCase().includes(diseaseFilter.toLowerCase())) return false;
      return true;
    });
  }, [periodFilter, districtFilter, diseaseFilter]);

  const reviewStats = useMemo(() => {
    const vals = Object.values(reviews);
    return {
      reviewed: vals.filter(r => r.status !== 'Draft').length,
      approved: vals.filter(r => r.status === 'Approved for publication').length,
    };
  }, [reviews]);

  const workflowSteps = useMemo(
    () =>
      computeSolutionWorkflowSteps({
        hasQuestion: researchQuestion.trim().length > 8,
        hasGeoScope: stateFilter !== 'ALL' || districtFilter !== 'ALL' || periodFilter === 'w26-pilot',
        observedAlerts: periodFilter === 'w26-pilot' ? w26Matches.length : historicalSummary.totalAlerts,
        guidanceCount: guidanceList.length,
        pubmedSearched: pubmedResults !== null || Boolean(pubmedError),
        pubmedCount: pubmedResults?.length ?? 0,
        proposedCount: actionList.length,
        reviewedCount: reviewStats.reviewed,
        approvedCount: reviewStats.approved,
      }),
    [
      researchQuestion,
      stateFilter,
      districtFilter,
      periodFilter,
      w26Matches.length,
      historicalSummary.totalAlerts,
      guidanceList.length,
      pubmedResults,
      pubmedError,
      actionList.length,
      reviewStats,
    ]
  );

  const policy = getScientificLiteraturePolicy();

  const presetQuestions = [
    'What immediate WASH & RRT checks are supported for diarrhoeal clusters?',
    'How should measles/rash alerts be investigated without assuming vaccine failure?',
    'Why do NCVBDC and MCCD dengue death counts diverge and how should we report them?',
  ];

  const handleReviewChange = (itemId: string, status: ReviewStatus) => {
    const note = noteDrafts[itemId] ?? reviews[itemId]?.reviewerNote ?? '';
    const next = createUpdatedReview(reviews, itemId, status, note, reviewerName);
    setReviews(next);
    setSaveToast(`Saved "${status}" for ${itemId}`);
    setTimeout(() => setSaveToast(prev => (prev && prev.includes(itemId) ? null : prev)), 2500);
  };

  const handlePubMedSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pubmedQuery.trim()) return;
    setPubmedLoading(true);
    setPubmedError(null);
    try {
      const items = await searchPubMedVerified(pubmedQuery, 6);
      setPubmedResults(items);
    } catch (err) {
      setPubmedResults(null);
      setPubmedError(
        err instanceof Error
          ? `${err.message} Live PubMed search requires internet connectivity or a server-side proxy.`
          : 'Unable to reach NCBI PubMed API. No synthetic references are shown.'
      );
    } finally {
      setPubmedLoading(false);
    }
  };

  const renderReviewControls = (itemId: string) => {
    const current = reviews[itemId];
    const activeStatus: ReviewStatus = current?.status ?? 'Draft';
    const meta = REVIEW_STATUS_META[activeStatus];
    const noteVal = noteDrafts[itemId] ?? current?.reviewerNote ?? '';

    return (
      <div className="mt-4 border-t border-[var(--an-border-ink)] pt-4">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className="inline-flex items-center rounded-[8px] border px-2.5 py-1 text-[11.5px] font-semibold"
              style={{ color: meta.color, backgroundColor: meta.bg, borderColor: meta.border }}
            >
              {activeStatus}
            </span>
            <span className="text-[12.5px] text-[var(--an-ink-muted)]">{meta.note}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label={`Set review status for ${itemId}`}
              value={activeStatus}
              onChange={e => handleReviewChange(itemId, e.target.value as ReviewStatus)}
              className="min-h-[44px] rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--an-ink)]"
            >
              {ALL_REVIEW_STATUSES.map(st => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={noteVal}
            onChange={e => setNoteDrafts(prev => ({ ...prev, [itemId]: e.target.value }))}
            placeholder="Add reviewer note or verification source..."
            aria-label={`Reviewer note for ${itemId}`}
            className="min-h-[44px] flex-1 rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-canvas)] px-3 py-1.5 text-[13px] text-[var(--an-ink)] focus:bg-[var(--an-surface)]"
          />
          <button
            type="button"
            onClick={() => handleReviewChange(itemId, activeStatus)}
            className="an-btn-secondary min-h-[44px] shrink-0"
          >
            Save note
          </button>
        </div>
        {current && (
          <div className="mt-2 font-mono text-[11.5px] text-[var(--an-ink-subtle)]">
            Updated by {current.reviewerName} · {formatTimestampIST(current.updatedAtIso)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 lg:px-6 lg:py-8">
      <EditorialPageHeader
        index="02"
        kicker="Evidence engine"
        accent="research"
        meta="Three-pillar synthesis · 11-step workflow"
        title="Evidence-based solution engine"
        description="Connect observed surveillance context directly to official government guidance, live peer-reviewed PubMed research, historical IDSP patterns, explainable options, and human-review sign-off."
        actions={
          <>
            <Link
              to={buildEcosystemHref('atlas', {
                state: stateFilter !== 'ALL' ? stateFilter : null,
                district: districtFilter !== 'ALL' ? districtFilter : null,
                disease: diseaseFilter !== 'ALL' ? diseaseFilter : null,
              })}
              className="an-btn-secondary min-h-[44px]"
            >
              View on Digital Atlas
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              to={buildEcosystemHref('stories', {
                state: stateFilter !== 'ALL' ? stateFilter : null,
                district: districtFilter !== 'ALL' ? districtFilter : null,
                disease: diseaseFilter !== 'ALL' ? diseaseFilter : null,
                period: periodFilter,
              })}
              className="an-btn-primary min-h-[44px]"
            >
              Create public health story
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </>
        }
      />

      {/* Research Input Panel */}
      <section aria-label="Research context inputs" className="an-depth-1 mt-5 p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-[12px] font-semibold text-[var(--an-ink-muted)]">
            Disease / Topic
            <select
              value={diseaseFilter}
              onChange={e => setDiseaseFilter(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-1.5 text-[13px] font-normal text-[var(--an-ink)]"
            >
              <option value="ALL">All Diseases</option>
              {diseaseList.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </label>
          <label className="text-[12px] font-semibold text-[var(--an-ink-muted)]">
            State / UT
            <select
              value={stateFilter}
              onChange={e => {
                setStateFilter(e.target.value);
                setDistrictFilter('ALL');
              }}
              className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-1.5 text-[13px] font-normal text-[var(--an-ink)]"
            >
              <option value="ALL">All States &amp; UTs</option>
              {stateList.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="text-[12px] font-semibold text-[var(--an-ink-muted)]">
            District
            <select
              value={districtFilter}
              onChange={e => setDistrictFilter(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-1.5 text-[13px] font-normal text-[var(--an-ink)]"
            >
              <option value="ALL">All Districts</option>
              {districtList.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </label>
          <label className="text-[12px] font-semibold text-[var(--an-ink-muted)]">
            Reporting Period
            <select
              value={periodFilter}
              onChange={e => setPeriodFilter(e.target.value as EcosystemPeriod)}
              className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-1.5 text-[13px] font-normal text-[var(--an-ink)]"
            >
              <option value="w1-w8">IDSP 2026 Wk 1–8 (N=302)</option>
              <option value="w26-pilot">MH Week 26 Pilot (Separate, N=6)</option>
            </select>
          </label>
          <label className="text-[12px] font-semibold text-[var(--an-ink-muted)]">
            Reviewer Name
            <input
              type="text"
              value={reviewerName}
              onChange={e => setReviewerName(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-1.5 text-[13px] font-normal text-[var(--an-ink)]"
            />
          </label>
        </div>

        <div className="mt-4">
          <label className="block text-[12px] font-semibold text-[var(--an-ink-muted)]">
            Research Question &amp; Surveillance Context
            <input
              type="text"
              value={researchQuestion}
              onChange={e => setResearchQuestion(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-canvas)] px-3.5 py-2 text-[13.5px] font-normal text-[var(--an-ink)] focus:bg-[var(--an-surface)]"
            />
          </label>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {presetQuestions.map(q => (
              <button
                key={q}
                type="button"
                onClick={() => setResearchQuestion(q)}
                className="min-h-[38px] rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-3 py-1.5 text-left text-[12px] text-[var(--an-ink-muted)] transition-colors hover:border-[var(--an-brand)] hover:bg-[var(--an-brand-tint)]/50 hover:text-[var(--an-brand)]"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </section>

      {saveToast && (
        <div
          role="status"
          className="mt-4 rounded-[12px] border border-[var(--an-teal)]/45 bg-[var(--an-teal-tint)] px-4 py-2.5 text-[13px] font-medium text-[var(--an-teal-ink)]"
        >
          {saveToast}
        </div>
      )}

      {/* 11-Step Solution Workflow Tracker */}
      <section aria-label="11-step solution workflow" className="an-depth-1 mt-5 p-4 sm:p-5">
        <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-editorial text-base font-bold text-[var(--an-ink)]">
            11-step solution workflow
          </h2>
          <span className="font-mono text-[12px] tabular-nums text-[var(--an-ink-muted)]">
            {workflowSteps.filter(s => s.state === 'complete').length}/11 complete ·{' '}
            {districtFilter !== 'ALL' ? `${districtFilter}, ` : ''}
            {stateFilter !== 'ALL' ? stateFilter : 'All India'} ·{' '}
            {periodFilter === 'w26-pilot' ? 'MH Wk 26 Pilot (isolated)' : 'IDSP Wk 1–8'}
          </span>
        </div>
        <ol className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {workflowSteps.map(step => (
            <li
              key={step.step}
              className={`rounded-[12px] border p-3 text-[11.5px] transition-colors ${
                step.state === 'complete'
                  ? 'border-[var(--an-teal)]/45 bg-[var(--an-teal-tint)]/75 text-[var(--an-teal-ink)]'
                  : step.state === 'blocked'
                    ? 'border-[var(--an-amber)]/50 bg-[var(--an-amber-tint)]/80 text-[var(--an-amber-ink)]'
                    : step.state === 'active'
                      ? 'border-[var(--an-research-border)] bg-[var(--an-research-tint)]/85 text-[var(--an-research-ink)]'
                      : 'border-[var(--an-border-ink)] bg-[var(--an-canvas)] text-[var(--an-ink-muted)]'
              }`}
            >
              <div className="flex items-start gap-1.5 font-semibold leading-snug">
                {step.state === 'complete' ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--an-teal)]" aria-hidden="true" />
                ) : step.state === 'active' ? (
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--an-research-ink)]" aria-hidden="true" />
                ) : (
                  <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
                )}
                <span>{step.step}. {step.title}</span>
              </div>
              <div className="mt-1 text-[11px] leading-snug opacity-90">{step.detail}</div>
            </li>
          ))}
        </ol>
      </section>

      {/* Zero-Fabrication Transparency & Role C Paper-Cut Synthesis Visual */}
      <ScrollReveal className="mt-5">
        <section
          aria-label="Evidence synthesis policy and methodology"
          className="an-panel-research overflow-hidden p-5"
        >
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--an-research-ink)]" aria-hidden="true" />
                <div>
                  <span className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[var(--an-research-ink)]">
                    Zero-fabrication evidence policy
                  </span>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--an-ink)]">
                    No synthetic papers, invented DOIs, or fake numeric evidence grades are bundled. Observed surveillance counts, official government guidance, and peer-reviewed research remain strictly separated. Review states persist locally in your browser and do not represent statutory approval.
                  </p>
                </div>
              </div>
            </div>
            <div className="lg:col-span-4">
              <DepthStage enableTilt maxTiltDeg={4}>
                <div className="an-depth-2 mx-auto max-w-[320px] overflow-hidden rounded-[12px] border border-[var(--an-research-border)] bg-[var(--an-canvas)] p-2 lg:ml-auto lg:mr-0">
                  <img
                    src="/assets/aistudio/Connected_Data_Analysis_Illustration_pg_4_7c3e5516.png"
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    width={1408}
                    height={768}
                    className="an-scroll-float aspect-[16/9] h-auto w-full rounded-[8px] object-cover"
                  />
                </div>
              </DepthStage>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* Pillar Tabs */}
      <div
        className="mt-6 flex flex-wrap gap-1.5 border-b border-[var(--an-border-ink)]"
        role="tablist"
        aria-label="Evidence pillars"
      >
        {([
          { id: 'government', label: `Government guidance (${guidanceList.length})`, icon: Landmark, tone: 'brand' },
          { id: 'scientific', label: 'Scientific research (PubMed)', icon: BookOpen, tone: 'research' },
          { id: 'historical', label: 'Historical patterns (IDSP)', icon: History, tone: 'teal' },
          { id: 'actions', label: `Response options (${actionList.length})`, icon: ShieldCheck, tone: 'brand' },
        ] as const).map(item => {
          const Icon = item.icon;
          const active = tab === item.id;
          const activeStyle =
            item.tone === 'research'
              ? 'border-[var(--an-research)] bg-[var(--an-research-tint)]/75 text-[var(--an-research-ink)]'
              : item.tone === 'teal'
                ? 'border-[var(--an-teal)] bg-[var(--an-teal-tint)]/75 text-[var(--an-teal-ink)]'
                : 'border-[var(--an-brand)] bg-[var(--an-brand-tint)]/75 text-[var(--an-brand)]';
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-t-[10px] border-b-2 px-4 py-2.5 text-[13px] font-semibold transition-colors ${
                active
                  ? activeStyle
                  : 'border-transparent text-[var(--an-ink-muted)] hover:bg-[var(--an-sidebar)]/50 hover:text-[var(--an-ink)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* PILLAR 1: GOVERNMENT GUIDANCE */}
      {tab === 'government' && (
        <div className="mt-5 grid grid-cols-1 gap-4">
          {guidanceList.map(item => (
            <article key={item.id} className="an-depth-1 p-5 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="font-mono text-[11.5px] font-medium text-[var(--an-brand)]">
                    Official guidance · {item.agency} · {item.domain} · Verified {item.lastVerified}
                  </div>
                  <h2 className="mt-1 font-editorial text-xl font-bold leading-snug text-[var(--an-ink)]">
                    {item.title}
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[var(--an-ink-muted)]">{item.agencyFull}</p>
                </div>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="an-btn-secondary min-h-[44px] shrink-0 border-[var(--an-brand)] text-[var(--an-brand)] hover:bg-[var(--an-brand)] hover:text-white"
                >
                  Open official portal
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>

              {/* Visually separated Finding/Guidance vs Uncertainty Note */}
              <div className="mt-4 rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-4">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--an-brand)]">
                  Official agency guidance
                </div>
                <p className="mt-1.5 max-w-4xl text-[14.5px] leading-relaxed text-[var(--an-ink)]">
                  {item.evidenceDescription}
                </p>
              </div>

              <div className="mt-3 flex items-start gap-2 rounded-[12px] border border-[var(--an-amber)]/45 bg-[var(--an-amber-tint)]/75 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[var(--an-amber-ink)]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span><strong>Uncertainty &amp; scope note:</strong> {item.uncertaintyNote}</span>
              </div>

              {renderReviewControls(item.id)}
            </article>
          ))}
        </div>
      )}

      {/* PILLAR 2: SCIENTIFIC RESEARCH (LIVE OPTIONAL PUBMED — RESEARCH VIOLET) */}
      {tab === 'scientific' && (
        <div className="mt-5 space-y-4">
          <section className="an-depth-1 p-5 sm:p-6">
            <div className="font-mono text-[11.5px] font-medium text-[var(--an-research-ink)]">
              Peer-reviewed literature · NCBI PubMed E-utilities
            </div>
            <h2 className="mt-1 font-editorial text-xl font-bold text-[var(--an-ink)]">
              Verified literature lookup
            </h2>
            <p className="mt-1.5 max-w-3xl text-[14.5px] leading-relaxed text-[var(--an-ink-muted)]">
              {policy.reason}
            </p>

            <form onSubmit={handlePubMedSearch} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--an-research-ink)]" aria-hidden="true" />
                <input
                  type="search"
                  value={pubmedQuery}
                  onChange={e => setPubmedQuery(e.target.value)}
                  placeholder="e.g., Maharashtra dengue surveillance 2024"
                  aria-label="PubMed search query"
                  className="min-h-[44px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] py-2 pl-10 pr-3.5 text-[14px] text-[var(--an-ink)]"
                />
              </div>
              <button
                type="submit"
                disabled={pubmedLoading}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[12px] bg-[var(--an-research)] px-5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--an-research-ink)] disabled:opacity-60"
              >
                {pubmedLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Search PubMed live
              </button>
            </form>

            {pubmedError && (
              <div className="mt-4 rounded-[12px] border border-[var(--an-amber)]/50 bg-[var(--an-amber-tint)] p-3.5 text-[13px] text-[var(--an-amber-ink)]">
                {pubmedError}
              </div>
            )}

            {pubmedResults === null && !pubmedLoading && !pubmedError && (
              <div className="an-panel-research mt-4 p-4 text-[13px] leading-relaxed text-[var(--an-ink)]">
                No offline papers are bundled. Click <strong>Search PubMed live</strong> above to retrieve verified peer-reviewed articles with real PMIDs and DOIs directly from <span className="font-mono text-[var(--an-research-ink)]">eutils.ncbi.nlm.nih.gov</span>.
              </div>
            )}

            {pubmedResults && pubmedResults.length === 0 && (
              <p className="mt-4 text-[13px] text-[var(--an-ink-muted)]">
                No matching PubMed articles were returned for this query.
              </p>
            )}

            {pubmedResults && pubmedResults.length > 0 && (
              <div className="mt-4 space-y-3">
                {pubmedResults.map(art => (
                  <article key={art.pmid} className="an-panel-research p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="font-mono text-[11.5px] font-medium text-[var(--an-research-ink)]">
                          PMID: {art.pmid} {art.doi ? `· DOI: ${art.doi}` : '· DOI not listed'} · {art.pubDate}
                        </div>
                        <h3 className="mt-1 font-editorial text-base font-bold text-[var(--an-ink)]">
                          {art.title}
                        </h3>
                        <p className="mt-0.5 text-[13px] text-[var(--an-ink-muted)]">
                          {art.authors} — <em>{art.journal}</em>
                        </p>
                      </div>
                      <a
                        href={art.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="an-btn-secondary min-h-[44px] shrink-0 text-[var(--an-research-ink)] hover:border-[var(--an-research)]"
                      >
                        PubMed <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* PILLAR 3: HISTORICAL INTELLIGENCE (IDSP OBSERVED PATTERNS) */}
      {tab === 'historical' && (
        <div className="mt-5 space-y-4">
          <section className="an-depth-1 p-5 sm:p-6">
            <div className="font-mono text-[11.5px] font-medium text-[var(--an-teal-ink)]">
              Observed surveillance evidence · IDSP 2026
            </div>
            <h2 className="mt-1 font-editorial text-xl font-bold text-[var(--an-ink)]">
              Observed pattern summary — {diseaseFilter === 'ALL' ? 'All diseases' : diseaseFilter} ·{' '}
              {districtFilter !== 'ALL' ? `${districtFilter}, ` : ''}
              {stateFilter === 'ALL' ? 'All India' : stateFilter}
            </h2>
            <p className="mt-1 text-[14.5px] text-[var(--an-ink-muted)]">
              {periodFilter === 'w26-pilot'
                ? 'Showing isolated Maharashtra Week 26 pilot records below (strictly separate from Wk 1–8).'
                : 'Derived directly from the 302 verified IDSP 2026 Weeks 1–8 outbreak records. Never includes Week 26 Maharashtra pilot counts.'}
            </p>
            {periodFilter === 'w26-pilot' && (
              <div className="mt-3 rounded-[12px] border border-[var(--an-amber)]/50 bg-[var(--an-amber-tint)] p-3.5 text-[13px] text-[var(--an-amber-ink)]">
                <strong>MH Week 26 pilot match:</strong> {w26Matches.length} alert(s) matched. Cover headline (43) differs from chart bar sum (58), and ID 1042 is absent in the PDF.
              </div>
            )}
            <div className="mt-5 overflow-hidden rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)]">
              <div className="grid grid-cols-2 divide-x divide-y divide-[var(--an-border-ink)] sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
                {[
                  { label: 'Alerts (N)', val: formatNumber(historicalSummary.totalAlerts), color: 'text-[var(--an-brand)]' },
                  { label: 'Cases', val: formatNumber(historicalSummary.totalCases), color: 'text-[var(--an-ink)]' },
                  { label: 'Deaths', val: formatNumber(historicalSummary.totalDeaths), color: 'text-[var(--an-crimson-ink)]' },
                  { label: 'Late / null date', val: historicalSummary.latePct !== null ? `${historicalSummary.latePct}%` : 'N/A', color: 'text-[var(--an-amber-ink)]' },
                  { label: 'Lab mentioned', val: formatNumber(historicalSummary.labsMentioned), color: 'text-[var(--an-teal-ink)]' },
                  { label: 'WASH mentioned', val: formatNumber(historicalSummary.waterMentioned), color: 'text-[var(--an-research-ink)]' },
                ].map(m => (
                  <div key={m.label} className="p-4">
                    <div className="text-[12px] font-medium text-[var(--an-ink-muted)]">{m.label}</div>
                    <div className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${m.color}`}>{m.val}</div>
                  </div>
                ))}
              </div>
            </div>

            <h3 className="mt-6 font-editorial text-base font-bold text-[var(--an-ink)]">
              Top reporting states in selection
            </h3>
            <div className="mt-2.5 overflow-x-auto rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-surface)]">
              <table className="w-full min-w-[460px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--an-border-ink)] bg-[var(--an-sidebar)]/70 text-[11.5px] font-semibold text-[var(--an-ink-muted)]">
                    <th className="px-3.5 py-2.5">State / UT</th>
                    <th className="px-3.5 py-2.5 text-right">Alerts</th>
                    <th className="px-3.5 py-2.5 text-right">Cases</th>
                    <th className="px-3.5 py-2.5 text-right">Deaths</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--an-border-ink)]">
                  {historicalSummary.topStates.map(s => (
                    <tr key={s.state} className="hover:bg-[var(--an-canvas)]">
                      <td className="px-3.5 py-2.5 font-semibold text-[var(--an-ink)]">{s.state}</td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">{formatNumber(s.alerts)}</td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">{formatNumber(s.cases)}</td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">{formatNumber(s.deaths)}</td>
                    </tr>
                  ))}
                  {historicalSummary.topStates.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-3.5 py-6 text-center text-[var(--an-ink-muted)]">
                        No IDSP Week 1–8 records match this disease filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* RESPONSE OPTIONS CATALOG */}
      {tab === 'actions' && (
        <div className="mt-5 grid grid-cols-1 gap-4">
          {actionList.map(act => (
            <article key={act.id} className="an-depth-1 p-5 sm:p-6">
              <div className="font-mono text-[11.5px] font-medium text-[var(--an-brand)]">
                {act.id} · Operational response option
              </div>
              <h2 className="mt-1 font-editorial text-xl font-bold text-[var(--an-ink)]">
                {act.category}
              </h2>

              {/* Separated Recommended Option Framing across Three Reading Tiers */}
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="rounded-[12px] border border-[var(--an-teal)]/35 bg-[var(--an-teal-tint)]/45 p-4">
                  <div className="text-[12px] font-semibold text-[var(--an-teal-ink)]">Simple (Ages 10–13)</div>
                  <p className="font-simple-prose mt-1.5 text-[13px] leading-relaxed text-[var(--an-ink)]">
                    {act.simpleAction}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[var(--an-brand)]/35 bg-[var(--an-brand-tint)]/45 p-4">
                  <div className="text-[12px] font-semibold text-[var(--an-brand)]">Student (Ages 14–16)</div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--an-ink)]">
                    {act.studentAction}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[var(--an-research-border)] bg-[var(--an-research-tint)]/65 p-4">
                  <div className="text-[12px] font-semibold text-[var(--an-research-ink)]">Research (Ages 17–19+)</div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--an-ink)]">
                    {act.researchAction}
                  </p>
                </div>
              </div>

              {/* Visually Separated Evidence Basis & Field Validation Requirements */}
              <div className="mt-4 grid grid-cols-1 gap-3 rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-4 text-[12.5px] leading-relaxed md:grid-cols-2">
                <div>
                  <strong className="text-[var(--an-ink)]">Why relevant:</strong>{' '}
                  <span className="text-[var(--an-ink-muted)]">
                    Matches {diseaseFilter === 'ALL' ? 'broad IDSP outbreak profiles' : diseaseFilter} in{' '}
                    {districtFilter !== 'ALL' ? `${districtFilter}, ` : ''}
                    {stateFilter === 'ALL' ? 'India' : stateFilter} ({historicalSummary.totalAlerts} observed Wk 1–8 alerts).
                  </span>
                </div>
                <div>
                  <strong className="text-[var(--an-ink)]">Additional validation needed:</strong>{' '}
                  <span className="text-[var(--an-ink-muted)]">
                    Local RRT field verification, laboratory confirmation (culture/ELISA/PCR), and authorized epidemiologist review prior to action.
                  </span>
                </div>
                <div>
                  <strong className="text-[var(--an-ink)]">Evidence basis:</strong>{' '}
                  <span className="text-[var(--an-ink-muted)]">{act.evidenceBasis}</span>
                </div>
                <div>
                  <strong className="text-[var(--an-ink)]">Known limitation:</strong>{' '}
                  <span className="text-[var(--an-ink-muted)]">{act.limitation}</span>
                </div>
              </div>
              {renderReviewControls(act.id)}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
