import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Database,
  ExternalLink,
  FileSearch,
  Loader2,
  RotateCcw,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  getExtractionAudit,
  getOutbreakById,
  getOutbreakRecordsSync,
  getWeeklySummaries,
} from '../services/surveillanceApi';
import {
  getGovernmentGuidance,
  getResponseActionCatalog,
} from '../utils/evidenceEngine';
import {
  buildGroundingPacket,
  type CopilotGroundingPacket,
  type CopilotResponsePayload,
  type CopilotScope,
  type CopilotTurn,
} from '../utils/copilotContext';
import { askCopilot, CopilotApiError, fetchCopilotGrounding } from '../services/copilotApi';
import { formatNumber } from '../utils/format';

interface ConversationEntry {
  id: string;
  question: string;
  response?: CopilotResponsePayload;
  error?: { message: string; code: string };
  createdAtIso: string;
}

const GENERAL_STARTERS = [
  'Which fatal or high-consequence outbreaks in Weeks 1–8 require urgent RRT verification?',
  'Compare reporting lag and late-reported tables across IDSP Weeks 1–8.',
  'Summarize waterborne acute diarrheal disease and cholera alerts by state.',
  'Which districts show repeat disease co-occurrences across multiple weeks?',
];

function getRecordStarters(recordId: string, disease: string, district: string, state: string): string[] {
  return [
    `Draft a District RRT verification brief for ${recordId} (${disease} in ${district}, ${state}).`,
    `What related ${disease} or ${district} alerts occurred across Weeks 1–8?`,
    `Which MoHFW/IDSP/WHO guidance actions apply to ${disease} in this setting?`,
  ];
}

function renderAnswerWithCitations(
  text: string,
  validIds: Set<string>,
  onNavigate?: () => void
): ReactNode[] {
  const regex = /\b([A-Z]{2,3}\/[A-Z0-9]{2,6}\/2026\/\d+\/\d+)\b/g;
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const id = match[1];
    if (validIds.has(id)) {
      parts.push(
        <Link
          key={`${id}-${match.index}`}
          to={`/investigation/${encodeURIComponent(id)}`}
          onClick={onNavigate}
          className="mx-0.5 inline-flex items-center gap-0.5 rounded-[6px] border border-[var(--an-border-ink)] bg-[var(--an-brand-tint)] px-1.5 py-0.5 font-mono text-[12px] font-semibold text-[var(--an-brand)] underline-offset-2 hover:border-[var(--an-brand)] hover:underline"
        >
          {id}
        </Link>
      );
    } else {
      parts.push(
        <span key={`${id}-${match.index}`} className="font-mono text-[12px]">
          {id}
        </span>
      );
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export function CopilotWorkspace({
  initialScope,
  compact = false,
  onNavigate,
}: {
  initialScope?: CopilotScope;
  compact?: boolean;
  onNavigate?: () => void;
}) {
  const allRecords = useMemo(() => getOutbreakRecordsSync(), []);
  const weeklySummaries = useMemo(() => getWeeklySummaries(), []);
  const audit = useMemo(() => getExtractionAudit(), []);
  const guidance = useMemo(() => getGovernmentGuidance(), []);
  const actions = useMemo(() => getResponseActionCatalog(), []);
  const validIdsSet = useMemo(() => new Set(allRecords.map(r => r.id)), [allRecords]);

  const [scope, setScope] = useState<CopilotScope>(() => initialScope ?? { week: 'all', state: 'all', disease: 'all' });
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [entries, setEntries] = useState<ConversationEntry[]>([]);
  const [livePacket, setLivePacket] = useState<CopilotGroundingPacket | null>(null);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const latestEntryRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (entries.length > 0) {
      latestEntryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [entries.length]);

  // Sync when caller changes pinned record or initial filters
  useEffect(() => {
    if (initialScope) {
      setScope(initialScope);
    }
  }, [
    initialScope?.recordId,
    initialScope?.week,
    initialScope?.state,
    initialScope?.district,
    initialScope?.disease,
  ]);

  const pinnedRecord = useMemo(
    () => (scope.recordId ? getOutbreakById(scope.recordId) : undefined),
    [scope.recordId]
  );

  const stateOptions = useMemo(
    () => [...new Set(allRecords.map(r => r.state))].sort(),
    [allRecords]
  );
  const diseaseOptions = useMemo(
    () => [...new Set(allRecords.map(r => r.disease))].sort(),
    [allRecords]
  );

  const starterPrompts = useMemo(() => {
    if (pinnedRecord) {
      return getRecordStarters(
        pinnedRecord.id,
        pinnedRecord.disease,
        pinnedRecord.district,
        pinnedRecord.state
      );
    }
    return GENERAL_STARTERS;
  }, [pinnedRecord]);

  // Keep a deterministic Grounding Packet visible even before submitting a question
  useEffect(() => {
    let cancelled = false;
    const localPacket = buildGroundingPacket(
      allRecords,
      weeklySummaries,
      audit,
      question,
      scope,
      guidance,
      actions
    );
    setLivePacket(localPacket);

    fetchCopilotGrounding(question, scope)
      .then(serverPacket => {
        if (!cancelled) setLivePacket(serverPacket);
      })
      .catch(() => {
        // Offline or static preview fallback stays on localPacket
      });

    return () => {
      cancelled = true;
    };
  }, [scope, allRecords, weeklySummaries, audit, guidance, actions]);

  const latestGroundingPacket = useMemo(() => {
    const lastEntry = entries[entries.length - 1];
    if (lastEntry?.response?.groundingPacket) {
      return lastEntry.response.groundingPacket;
    }
    return livePacket;
  }, [entries, livePacket]);

  const submitQuestion = async (rawPrompt: string) => {
    const trimmed = rawPrompt.trim();
    if (!trimmed || loading) return;

    const entryId = `turn-${Date.now()}`;
    const history: CopilotTurn[] = entries
      .filter(e => e.response)
      .slice(-2)
      .flatMap(e => [
        { role: 'user' as const, text: e.question },
        { role: 'assistant' as const, text: `${e.response!.headline} ${e.response!.answer}` },
      ]);

    setQuestion('');
    setLoading(true);

    try {
      const result = await askCopilot({
        question: trimmed,
        scope,
        history,
      });
      setLivePacket(result.groundingPacket);
      setEntries(prev => [
        ...prev,
        {
          id: entryId,
          question: trimmed,
          response: result,
          createdAtIso: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      const apiErr = err instanceof CopilotApiError ? err : null;
      const fallbackPacket =
        apiErr?.groundingPacket ??
        buildGroundingPacket(
          allRecords,
          weeklySummaries,
          audit,
          trimmed,
          scope,
          guidance,
          actions
        );
      setLivePacket(fallbackPacket);
      setEntries(prev => [
        ...prev,
        {
          id: entryId,
          question: trimmed,
          error: {
            message:
              err instanceof Error
                ? err.message
                : 'Unable to complete the request.',
            code: apiErr?.code ?? 'REQUEST_ERROR',
          },
          createdAtIso: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitQuestion(question);
  };

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submitQuestion(question);
    }
  };

  const handleClearScopePin = () => {
    setScope({ week: 'all', state: 'all', disease: 'all' });
  };

  const inspectorNode = latestGroundingPacket && (
    <aside
      aria-label="Verified grounding evidence packet"
      className="an-depth-1 flex flex-col overflow-hidden"
    >
      <div className="border-b border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-editorial text-[15px] font-bold text-[var(--an-ink)]">
            <Database className="h-4 w-4 text-[var(--an-teal-ink)]" aria-hidden="true" />
            Verified grounding packet
          </h2>
          <span className="font-mono text-[11px] font-semibold text-[var(--an-teal-ink)]">
            100% IDSP Wk 1–8
          </span>
        </div>
        <p className="mt-1 text-[12px] text-[var(--an-ink-muted)]">
          Scope: <strong className="text-[var(--an-ink)]">{latestGroundingPacket.scopeLabel}</strong>
        </p>
      </div>

      {/* Exact Scoped Metrics */}
      <div className="grid grid-cols-3 divide-x divide-[var(--an-border-ink)] border-b border-[var(--an-border-ink)] bg-[var(--an-surface)]">
        <div className="px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-[var(--an-ink-muted)]">Alerts</div>
          <div className="mt-0.5 font-mono text-[18px] font-bold tabular-nums text-[var(--an-brand)]">
            {formatNumber(latestGroundingPacket.scopedMetrics.alertCount)}
          </div>
        </div>
        <div className="px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-[var(--an-ink-muted)]">Cases</div>
          <div className="mt-0.5 font-mono text-[18px] font-bold tabular-nums text-[var(--an-ink)]">
            {formatNumber(latestGroundingPacket.scopedMetrics.totalCases)}
          </div>
        </div>
        <div className="px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-[var(--an-ink-muted)]">Deaths</div>
          <div
            className={`mt-0.5 font-mono text-[18px] font-bold tabular-nums ${
              latestGroundingPacket.scopedMetrics.totalDeaths > 0
                ? 'text-[var(--an-crimson-ink)]'
                : 'text-[var(--an-ink)]'
            }`}
          >
            {formatNumber(latestGroundingPacket.scopedMetrics.totalDeaths)}
          </div>
        </div>
      </div>

      {/* Matched IDSP Outbreak Records */}
      <div className="p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-[13px] font-semibold text-[var(--an-ink)]">
            Matched IDSP records ({latestGroundingPacket.matchedRecords.length})
          </h3>
          <span className="font-mono text-[11px] text-[var(--an-ink-subtle)]">
            Click ID to inspect
          </span>
        </div>

        {latestGroundingPacket.matchedRecords.length === 0 ? (
          <p className="mt-2 rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3 text-xs text-[var(--an-ink-muted)]">
            No IDSP Weeks 1–8 records match the selected scope. Widen the week, state, or disease filter.
          </p>
        ) : (
          <ul className="mt-2.5 max-h-72 space-y-2 overflow-y-auto pr-1">
            {latestGroundingPacket.matchedRecords.map(rec => (
              <li key={rec.id}>
                <Link
                  to={`/investigation/${encodeURIComponent(rec.id)}`}
                  onClick={onNavigate}
                  className="block rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-3 py-2 text-xs transition-colors hover:border-[var(--an-brand)] hover:bg-[var(--an-brand-tint)]/55"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[var(--an-brand)]">
                      {rec.id}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--an-ink-subtle)]">
                      Wk {rec.weekNumber} · p.{rec.sourcePageStart}
                    </span>
                  </div>
                  <div className="mt-0.5 font-medium text-[var(--an-ink)]">
                    {rec.disease} — {rec.district}, {rec.state}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-[var(--an-ink-muted)] tabular-nums">
                    <span>
                      {formatNumber(rec.cases)} {rec.cases === 1 ? 'case' : 'cases'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={(rec.deaths ?? 0) > 0 ? 'font-semibold text-[var(--an-crimson-ink)]' : ''}>
                      {formatNumber(rec.deaths)} {rec.deaths === 1 ? 'death' : 'deaths'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{rec.isLateReported ? 'Late table (null date)' : rec.status}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {/* Official Guidance Sources */}
        {latestGroundingPacket.matchedGuidance.length > 0 && (
          <div className="mt-4 border-t border-[var(--an-border-ink)] pt-3.5">
            <h3 className="flex items-center gap-1.5 font-display text-[13px] font-semibold text-[var(--an-ink)]">
              <BookOpen className="h-3.5 w-3.5 text-[var(--an-research-ink)]" aria-hidden="true" />
              Matched official guidance ({latestGroundingPacket.matchedGuidance.length})
            </h3>
            <ul className="mt-2 space-y-1.5">
              {latestGroundingPacket.matchedGuidance.map(g => (
                <li
                  key={g.id}
                  className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[var(--an-research-ink)]">
                      {g.agency}
                    </span>
                    <a
                      href={g.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-display text-[11px] font-semibold text-[var(--an-brand)] hover:underline"
                    >
                      Source
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                  <div className="mt-0.5 font-medium text-[var(--an-ink)]">{g.title}</div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Explicit Data Caveats */}
        <div className="mt-4 rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3 text-[11px] leading-relaxed text-[var(--an-ink-muted)]">
          <div className="font-display font-semibold text-[var(--an-ink)]">
            Dataset guardrails
          </div>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {latestGroundingPacket.warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );

  return (
    <div className={compact ? 'space-y-4' : 'grid grid-cols-1 items-start gap-6 lg:grid-cols-12'}>
      {/* Primary Interactive Q&A Column */}
      <div className={compact ? 'space-y-4' : 'min-w-0 space-y-5 lg:col-span-7'}>
        {/* Grounding Scope Selector */}
        <section
          aria-label="Copilot dataset scope"
          className="an-depth-1 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-[13px] font-semibold text-[var(--an-ink)]">
              Grounding scope
            </span>
            {pinnedRecord ? (
              <button
                type="button"
                onClick={handleClearScopePin}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--an-brand)] hover:underline"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Switch to national scope
              </button>
            ) : (
              (scope.week !== 'all' ||
                (scope.state && scope.state !== 'all') ||
                (scope.disease && scope.disease !== 'all')) && (
                <button
                  type="button"
                  onClick={handleClearScopePin}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--an-brand)] hover:underline"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Reset scope
                </button>
              )
            )}
          </div>

          {pinnedRecord ? (
            <div className="mt-2.5 rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-brand-tint)]/65 px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-mono font-semibold text-[var(--an-brand)]">
                  {pinnedRecord.id}
                </span>
                <span aria-hidden="true" className="text-[var(--an-ink-subtle)]">·</span>
                <span className="font-semibold text-[var(--an-ink)]">
                  {pinnedRecord.disease} — {pinnedRecord.district}, {pinnedRecord.state}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-[var(--an-ink-muted)] tabular-nums">
                Week {pinnedRecord.weekNumber} · {formatNumber(pinnedRecord.cases)}{' '}
                {pinnedRecord.cases === 1 ? 'case' : 'cases'} · {formatNumber(pinnedRecord.deaths)}{' '}
                {pinnedRecord.deaths === 1 ? 'death' : 'deaths'} · {pinnedRecord.status}
              </div>
            </div>
          ) : (
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="copilot-scope-week"
                  className="block text-[11px] font-semibold text-[var(--an-ink-muted)]"
                >
                  IDSP Week
                </label>
                <select
                  id="copilot-scope-week"
                  value={scope.week ?? 'all'}
                  onChange={e =>
                    setScope(prev => ({
                      ...prev,
                      week: e.target.value === 'all' ? 'all' : Number(e.target.value),
                    }))
                  }
                  className="mt-1 w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-2.5 py-1.5 text-xs text-[var(--an-ink)]"
                >
                  <option value="all">All Weeks (Wk 1–8)</option>
                  {weeklySummaries.map(w => (
                    <option key={w.weekNumber} value={w.weekNumber}>
                      Week {w.weekNumber} ({w.extractedCount} alerts)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="copilot-scope-state"
                  className="block text-[11px] font-semibold text-[var(--an-ink-muted)]"
                >
                  State / UT
                </label>
                <select
                  id="copilot-scope-state"
                  value={scope.state ?? 'all'}
                  onChange={e => setScope(prev => ({ ...prev, state: e.target.value }))}
                  className="mt-1 w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-2.5 py-1.5 text-xs text-[var(--an-ink)]"
                >
                  <option value="all">All States/UTs ({stateOptions.length})</option>
                  {stateOptions.map(s => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="copilot-scope-disease"
                  className="block text-[11px] font-semibold text-[var(--an-ink-muted)]"
                >
                  Disease / Illness
                </label>
                <select
                  id="copilot-scope-disease"
                  value={scope.disease ?? 'all'}
                  onChange={e => setScope(prev => ({ ...prev, disease: e.target.value }))}
                  className="mt-1 w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-2.5 py-1.5 text-xs text-[var(--an-ink)]"
                >
                  <option value="all">All Diseases ({diseaseOptions.length})</option>
                  {diseaseOptions.map(d => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </section>

        {/* Prompt Input & Starters */}
        <section aria-label="Ask outbreak intelligence copilot" className="an-depth-1 p-4 sm:p-5">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="copilot-question-input"
                className="font-display text-sm font-semibold text-[var(--an-ink)]"
              >
                Ask a surveillance or response question
              </label>
              {entries.length > 0 && (
                <button
                  type="button"
                  onClick={() => setEntries([])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--an-ink-muted)] hover:text-[var(--an-ink)]"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Clear thread
                </button>
              )}
            </div>

            <textarea
              id="copilot-question-input"
              rows={2}
              value={question}
              onChange={e => setQuestion(e.target.value)}
              onKeyDown={handleTextareaKeyDown}
              placeholder="e.g., Which fatal outbreaks in Weeks 1–8 need urgent RRT verification, or summarize Acute Diarrheal Disease in Maharashtra..."
              className="w-full rounded-[12px] border border-[var(--an-control-border)] bg-[var(--an-canvas)] px-3.5 py-2.5 text-[14px] leading-relaxed text-[var(--an-ink)] placeholder:text-[var(--an-ink-subtle)] focus:bg-[var(--an-surface)]"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-[11px] text-[var(--an-ink-subtle)]">
                Every cited Outbreak ID is verified server-side against 302 IDSP records.
              </span>
              <button
                type="submit"
                disabled={loading || !question.trim()}
                className="an-btn-primary min-h-[40px] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Synthesizing...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Ask Copilot
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Suggested Prompt Starters */}
          <div className="mt-4 border-t border-[var(--an-border-ink)] pt-3.5">
            <div className="text-[12px] font-semibold text-[var(--an-ink-muted)]">
              Suggested field queries
            </div>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {starterPrompts.map(prompt => (
                <button
                  key={prompt}
                  type="button"
                  disabled={loading}
                  onClick={() => void submitQuestion(prompt)}
                  className="flex items-start justify-between gap-2 rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-3 py-2 text-left text-xs font-medium text-[var(--an-ink)] transition-colors hover:border-[var(--an-brand)] hover:bg-[var(--an-brand-tint)]/50 disabled:opacity-50"
                >
                  <span className="leading-snug">{prompt}</span>
                  <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--an-brand)]" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Conversation Thread */}
        {entries.length === 0 ? (
          <div className="an-depth-1 p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <FileSearch className="mt-0.5 h-5 w-5 shrink-0 text-[var(--an-brand)]" aria-hidden="true" />
              <div>
                <h3 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                  Ready for grounded epidemiological synthesis
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--an-ink-muted)]">
                  Select a suggested query or type a question above. The server builds a deterministic
                  evidence packet from the verified 302-record IDSP Weeks 1–8 dataset and official
                  MoHFW/WHO references before synthesizing an answer.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {entries
              .slice()
              .reverse()
              .map((entry, idx) => (
                <article
                  key={entry.id}
                  ref={idx === 0 ? latestEntryRef : undefined}
                  className="an-depth-1 overflow-hidden"
                >
                  {/* Question Header */}
                  <div className="border-b border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-5 py-3">
                    <div className="font-mono text-[11px] font-semibold text-[var(--an-ink-subtle)]">
                      Analyst query
                    </div>
                    <p className="mt-0.5 font-display text-[15px] font-semibold text-[var(--an-ink)]">
                      {entry.question}
                    </p>
                  </div>

                  {/* Error or Verified AI Response */}
                  {entry.error ? (
                    <div role="alert" className="p-5">
                      <div className="flex items-start gap-3 rounded-[12px] border border-[#E5CA99] bg-[var(--an-amber-tint)] p-4 text-xs text-[var(--an-amber-ink)]">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <div className="space-y-1">
                          <div className="font-display text-sm font-semibold">
                            Live AI response unavailable ({entry.error.code})
                          </div>
                          <p className="leading-relaxed">{entry.error.message}</p>
                          <p className="leading-relaxed text-[var(--an-ink-muted)]">
                            The verified Grounding Packet for your query has been retrieved and is visible in the evidence panel.
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    entry.response && (
                      <div className="space-y-4 p-5">
                        {/* Unboxed Metadata Bar */}
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                          <span className="inline-flex items-center gap-1 font-display font-semibold text-[var(--an-teal-ink)]">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {entry.response.evidenceClass}
                          </span>
                          <span aria-hidden="true" className="text-[var(--an-divider)]">·</span>
                          <span className="font-mono text-[var(--an-ink-muted)] tabular-nums">
                            {entry.response.verifiedCitations.length} verified IDSP{' '}
                            {entry.response.verifiedCitations.length === 1 ? 'citation' : 'citations'}
                          </span>
                          <span aria-hidden="true" className="text-[var(--an-divider)]">·</span>
                          <span className="font-mono text-[var(--an-ink-subtle)]">
                            {entry.response.modelUsed}
                          </span>
                          {entry.response.strippedCitationCount > 0 && (
                            <>
                              <span aria-hidden="true" className="text-[var(--an-divider)]">·</span>
                              <span className="font-mono text-[var(--an-amber-ink)]">
                                {entry.response.strippedCitationCount} unverified ID filtered
                              </span>
                            </>
                          )}
                        </div>

                        <h3 className="font-editorial text-[20px] font-bold leading-snug text-[var(--an-ink)]">
                          {entry.response.headline}
                        </h3>

                        <div className="whitespace-pre-line text-[15px] leading-relaxed text-[var(--an-ink)]">
                          {renderAnswerWithCitations(
                            entry.response.answer,
                            validIdsSet,
                            onNavigate
                          )}
                        </div>

                        {/* Verified Outbreak Citations */}
                        {entry.response.verifiedCitations.length > 0 && (
                          <div className="border-t border-[var(--an-border-ink)] pt-3.5">
                            <div className="font-display text-xs font-semibold text-[var(--an-ink-muted)]">
                              Cited IDSP records (click to open brief)
                            </div>
                            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {entry.response.verifiedCitations.map(cit => (
                                <Link
                                  key={cit.id}
                                  to={`/investigation/${encodeURIComponent(cit.id)}`}
                                  onClick={onNavigate}
                                  className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-3 py-2 text-xs transition-colors hover:border-[var(--an-brand)] hover:bg-[var(--an-brand-tint)]/55"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono font-semibold text-[var(--an-brand)]">
                                      {cit.id}
                                    </span>
                                    <span className="font-mono text-[11px] text-[var(--an-ink-subtle)]">
                                      Wk {cit.weekNumber} · p.{cit.sourcePageStart}
                                    </span>
                                  </div>
                                  <div className="mt-0.5 truncate font-medium text-[var(--an-ink)]">
                                    {cit.disease} · {cit.district}, {cit.state}
                                  </div>
                                  <div className="mt-0.5 font-mono text-[11px] text-[var(--an-ink-muted)] tabular-nums">
                                    {formatNumber(cit.cases)} {cit.cases === 1 ? 'case' : 'cases'} ·{' '}
                                    {formatNumber(cit.deaths)} {cit.deaths === 1 ? 'death' : 'deaths'}
                                  </div>
                                </Link>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Recommended RRT / Surveillance Actions */}
                        {entry.response.recommendedActions.length > 0 && (
                          <div className="border-t border-[var(--an-border-ink)] pt-3.5">
                            <div className="font-display text-xs font-semibold text-[var(--an-ink-muted)]">
                              Recommended surveillance &amp; RRT verification actions
                            </div>
                            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[13px] leading-relaxed text-[var(--an-ink)]">
                              {entry.response.recommendedActions.map((act, idx) => (
                                <li key={idx}>{act}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Explicit Limitations Notice */}
                        <div className="flex items-start gap-2 rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-3.5 py-2.5 text-xs text-[var(--an-ink-muted)]">
                          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--an-amber-ink)]" aria-hidden="true" />
                          <span>
                            <strong className="text-[var(--an-ink)]">Scope &amp; limitations:</strong>{' '}
                            {entry.response.limitations}
                          </span>
                        </div>

                        {/* Follow-Up Prompts */}
                        {entry.response.followUpPrompts.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <span className="text-[11px] font-semibold text-[var(--an-ink-muted)]">
                              Follow up:
                            </span>
                            {entry.response.followUpPrompts.map(fp => (
                              <button
                                key={fp}
                                type="button"
                                disabled={loading}
                                onClick={() => void submitQuestion(fp)}
                                className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] px-2.5 py-1 text-left text-xs font-medium text-[var(--an-brand)] transition-colors hover:border-[var(--an-brand)] hover:bg-[var(--an-brand-tint)] disabled:opacity-50"
                              >
                                {fp}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  )}
                </article>
              ))}
          </div>
        )}

        {/* Compact / Drawer toggleable Grounding Inspector */}
        {compact && latestGroundingPacket && (
          <div>
            <button
              type="button"
              onClick={() => setMobileInspectorOpen(v => !v)}
              aria-expanded={mobileInspectorOpen}
              className="an-btn-secondary w-full justify-between"
            >
              <span>
                {mobileInspectorOpen ? 'Hide' : 'Inspect'} verified grounding packet (
                {latestGroundingPacket.matchedRecords.length} matched records)
              </span>
              <Database className="h-4 w-4 text-[var(--an-teal-ink)]" aria-hidden="true" />
            </button>
            {mobileInspectorOpen && <div className="mt-3">{inspectorNode}</div>}
          </div>
        )}
      </div>

      {/* Right Column: Live Grounding Evidence Inspector on Full Page */}
      {!compact && <div className="min-w-0 lg:col-span-5">{inspectorNode}</div>}
    </div>
  );
}
