import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Languages,
  Loader2,
  MessageSquare,
  ShieldAlert,
  Smartphone,
  Square,
} from 'lucide-react';
import { getOutbreakById, getOutbreakRecordsSync } from '../services/surveillanceApi';
import { useAnalystState } from '../hooks/useAnalystState';
import {
  buildRrtActionPack,
  type RrtLanguage,
} from '../utils/rrtActionPack';
import { downloadRrtActionPackPdf } from '../utils/rrtPdfEngine';
import { formatNumber } from '../utils/format';
import type { EnrichedOutbreakRecord } from '../types/surveillance';

type PreviewTab = 'card' | 'whatsapp' | 'sms';

const LANGUAGES: Array<{ id: RrtLanguage; label: string; nativeSub: string }> = [
  { id: 'en', label: 'English (EN)', nativeSub: 'English' },
  { id: 'hi', label: 'हिन्दी (HI)', nativeSub: 'Hindi' },
  { id: 'mr', label: 'मराठी (MR)', nativeSub: 'Marathi' },
];

async function copyTextReliably(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function RrtActionPackPanel({
  initialRecordId,
  compact = false,
  onNavigate,
}: {
  initialRecordId?: string;
  compact?: boolean;
  onNavigate?: () => void;
}) {
  const allRecords = useMemo(
    () =>
      getOutbreakRecordsSync()
        .slice()
        .sort(
          (a, b) =>
            b.severityScore - a.severityScore ||
            (b.deaths ?? 0) - (a.deaths ?? 0) ||
            (b.cases ?? 0) - (a.cases ?? 0)
        ),
    []
  );

  const { logExport } = useAnalystState();

  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialRecordId && getOutbreakById(initialRecordId)) return initialRecordId;
    return allRecords[0]?.id ?? '';
  });
  const [language, setLanguage] = useState<RrtLanguage>('en');
  const [completedStepIds, setCompletedStepIds] = useState<string[]>([]);
  const [officerNote, setOfficerNote] = useState('');
  const [activeTab, setActiveTab] = useState<PreviewTab>('card');
  const [copiedChannel, setCopiedChannel] = useState<'whatsapp' | 'sms' | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    if (initialRecordId && getOutbreakById(initialRecordId)) {
      setSelectedId(initialRecordId);
      setCompletedStepIds([]);
    }
  }, [initialRecordId]);

  const record: EnrichedOutbreakRecord | undefined = useMemo(
    () => allRecords.find(r => r.id === selectedId) ?? allRecords[0],
    [allRecords, selectedId]
  );

  const pack = useMemo(() => {
    if (!record) return null;
    return buildRrtActionPack(record, language, {
      completedStepIds,
      officerNote,
    });
  }, [record, language, completedStepIds, officerNote]);

  if (!record || !pack) {
    return (
      <div className="an-depth-1 p-6 text-sm text-[var(--an-ink-muted)]">
        No outbreak records available to generate an RRT Action Pack.
      </div>
    );
  }

  const toggleStep = (stepId: string) => {
    setCompletedStepIds(prev =>
      prev.includes(stepId) ? prev.filter(id => id !== stepId) : [...prev, stepId]
    );
  };

  const handleCopy = async (channel: 'whatsapp' | 'sms') => {
    setCopyError(null);
    const payload = channel === 'whatsapp' ? pack.whatsappText : pack.smsText;
    const ok = await copyTextReliably(payload);
    if (ok) {
      setCopiedChannel(channel);
      logExport(
        `Copied ${language.toUpperCase()} ${channel === 'whatsapp' ? 'WhatsApp' : 'SMS'} RRT Action Pack for ${record.id}.`,
        record.id
      );
      window.setTimeout(() => {
        setCopiedChannel(curr => (curr === channel ? null : curr));
      }, 2400);
    } else {
      setCopyError('Clipboard access was blocked by the browser. Select and copy the text preview below.');
      setActiveTab(channel);
    }
  };

  const handleDownloadPdf = async () => {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      const { filename } = await downloadRrtActionPackPdf(pack, completedStepIds, officerNote);
      logExport(
        `Downloaded ${language.toUpperCase()} RRT Action Card PDF (${filename}) for ${record.id}.`,
        record.id
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  const hasDeaths = (record.deaths ?? 0) > 0;

  return (
    <div className={compact ? 'space-y-4' : 'grid grid-cols-1 items-start gap-6 lg:grid-cols-12'}>
      {/* Left / Main Configuration & Action Card Column */}
      <div className={compact ? 'space-y-4' : 'min-w-0 space-y-5 lg:col-span-7'}>
        {/* Signal & Language Toolbar */}
        <section
          aria-label="RRT Action Pack signal and language selector"
          className="an-depth-1 p-4 sm:p-5"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-7">
              <label
                htmlFor="rrt-record-select"
                className="block font-display text-xs font-semibold text-[var(--an-ink-muted)]"
              >
                Target IDSP outbreak alert (302 verified records)
              </label>
              <select
                id="rrt-record-select"
                value={record.id}
                onChange={e => {
                  setSelectedId(e.target.value);
                  setCompletedStepIds([]);
                }}
                className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-2 font-mono text-xs text-[var(--an-ink)]"
              >
                {allRecords.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.id} — {r.disease} ({r.district}, {r.state} · {r.cases ?? 0}c/{r.deaths ?? 0}d)
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-5">
              <span className="flex items-center gap-1.5 font-display text-xs font-semibold text-[var(--an-ink-muted)]">
                <Languages className="h-3.5 w-3.5 text-[var(--an-brand)]" aria-hidden="true" />
                Dispatch language
              </span>
              <div
                role="group"
                aria-label="Select RRT Action Pack language"
                className="mt-1.5 grid grid-cols-3 gap-1 rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-1"
              >
                {LANGUAGES.map(lang => {
                  const active = language === lang.id;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setLanguage(lang.id)}
                      className={`min-h-[36px] whitespace-nowrap rounded-[8px] px-2 py-1 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[var(--an-brand)] text-white'
                          : 'text-[var(--an-ink-muted)] hover:bg-[var(--an-surface)] hover:text-[var(--an-ink)]'
                      }`}
                    >
                      {lang.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* One-Click Export Action Bar */}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--an-border-ink)] pt-4">
            <button
              type="button"
              onClick={() => void handleDownloadPdf()}
              disabled={downloadingPdf}
              className="an-btn-primary min-h-[42px] whitespace-nowrap px-3.5 text-xs"
            >
              {downloadingPdf ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Rendering PDF...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Action PDF ({language.toUpperCase()})
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleCopy('whatsapp')}
              className="an-btn-secondary min-h-[42px] whitespace-nowrap px-3.5 text-xs"
            >
              {copiedChannel === 'whatsapp' ? (
                <>
                  <Check className="h-4 w-4 text-[var(--an-teal-ink)]" aria-hidden="true" />
                  Copied for WhatsApp
                </>
              ) : (
                <>
                  <MessageSquare className="h-4 w-4 text-[var(--an-teal-ink)]" aria-hidden="true" />
                  Copy for WhatsApp
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleCopy('sms')}
              className="an-btn-secondary min-h-[42px] whitespace-nowrap px-3.5 text-xs"
            >
              {copiedChannel === 'sms' ? (
                <>
                  <Check className="h-4 w-4 text-[var(--an-teal-ink)]" aria-hidden="true" />
                  Copied SMS
                </>
              ) : (
                <>
                  <Smartphone className="h-4 w-4 text-[var(--an-brand)]" aria-hidden="true" />
                  Copy for SMS ({pack.smsStats.segments} seg)
                </>
              )}
            </button>
          </div>

          {copyError && (
            <p role="alert" className="mt-2 text-xs text-[var(--an-crimson-ink)]">
              {copyError}
            </p>
          )}
        </section>

        {/* Localized Field Action Card + Interactive SOP Checklist */}
        <section
          aria-label="Localized RRT Field Action Card"
          className="an-depth-1 overflow-hidden"
        >
          {/* Card Editorial Header */}
          <div className="border-b border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--an-ink-muted)]">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
                <span className="font-semibold text-[var(--an-brand)]">
                  {record.id}
                </span>
                <span aria-hidden="true">·</span>
                <span>Week {record.weekNumber}</span>
                <span aria-hidden="true">·</span>
                <span>PDF p.{record.sourcePageStart}</span>
                <span aria-hidden="true">·</span>
                <span className={hasDeaths ? 'font-semibold text-[var(--an-crimson-ink)]' : ''}>
                  {pack.syndromeLabel}
                </span>
              </div>
              <Link
                to={`/investigation/${encodeURIComponent(record.id)}`}
                onClick={onNavigate}
                className="inline-flex items-center gap-1 whitespace-nowrap font-display text-xs font-semibold text-[var(--an-brand)] hover:underline"
              >
                Open dossier
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            <h2 className="mt-1.5 font-editorial text-xl font-bold leading-snug text-[var(--an-ink)]">
              {pack.cardTitle}
            </h2>
            <p className="mt-1 font-display text-[15px] font-semibold text-[var(--an-brand)]">
              {pack.diseaseLocalized} — {record.district}, {record.state}
            </p>
            <p
              className={`mt-1.5 text-xs font-medium ${
                hasDeaths ? 'text-[var(--an-crimson-ink)]' : 'text-[var(--an-ink-muted)]'
              }`}
            >
              {pack.priorityBanner}
            </p>
          </div>

          {/* Structured Burden & Dates Row */}
          <div className="grid grid-cols-2 divide-x divide-y divide-[var(--an-border-ink)] border-b border-[var(--an-border-ink)] bg-[var(--an-surface)] sm:grid-cols-4 sm:divide-y-0">
            <div className="px-4 py-3">
              <div className="text-[11px] font-medium text-[var(--an-ink-muted)]">
                {language === 'hi' ? 'मामले' : language === 'mr' ? 'रुग्णसंख्या' : 'Reported cases'}
              </div>
              <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[var(--an-ink)]">
                {record.cases !== null ? formatNumber(record.cases) : 'Not recorded'}
              </div>
            </div>

            <div className="px-4 py-3">
              <div className="text-[11px] font-medium text-[var(--an-ink-muted)]">
                {language === 'hi' ? 'मृत्यु' : language === 'mr' ? 'मृत्यू' : 'Reported deaths'}
              </div>
              <div
                className={`mt-0.5 font-mono text-lg font-bold tabular-nums ${
                  hasDeaths ? 'text-[var(--an-crimson-ink)]' : 'text-[var(--an-ink)]'
                }`}
              >
                {record.deaths !== null ? formatNumber(record.deaths) : 'Not recorded'}
              </div>
            </div>

            <div className="px-4 py-3">
              <div className="text-[11px] font-medium text-[var(--an-ink-muted)]">
                {language === 'hi' ? 'प्रारंभ तिथि' : language === 'mr' ? 'सुरुवात दिनांक' : 'Onset date'}
              </div>
              <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[var(--an-ink)]">
                {pack.onsetDateDisplay}
              </div>
            </div>

            <div className="px-4 py-3">
              <div className="text-[11px] font-medium text-[var(--an-ink-muted)]">
                {language === 'hi' ? 'रिपोर्ट तिथि' : language === 'mr' ? 'अहवाल दिनांक' : 'Reporting date'}
              </div>
              <div
                className={`mt-0.5 font-mono text-xs font-semibold tabular-nums ${
                  record.reportingDateIso ? 'text-[var(--an-ink)]' : 'text-[var(--an-amber-ink)]'
                }`}
              >
                {record.reportingDateIso ? pack.reportingDateDisplay : 'Null (late table)'}
              </div>
            </div>
          </div>

          {/* Suspected Pathogen, Lab Pathway & Interactive SOP Checklist */}
          <div className="space-y-5 p-5">
            <div className="space-y-2 border-b border-[var(--an-border-ink)] pb-4">
              <h3 className="font-display text-xs font-semibold text-[var(--an-ink-muted)]">
                {language === 'hi'
                  ? 'संभावित रोगजनक एवं प्रयोगशाला मार्ग'
                  : language === 'mr'
                    ? 'संभाव्य रोगजनक व प्रयोगशाळा तपासणी मार्ग'
                    : 'Suspected pathogen & confirmatory lab pathway'}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--an-ink)]">
                {pack.suspectedPathogen}
              </p>
              <p className="text-xs leading-relaxed text-[var(--an-teal-ink)]">
                <strong>
                  {language === 'hi'
                    ? 'प्रयोगशाला रेफरल:'
                    : language === 'mr'
                      ? 'प्रयोगशाळा मार्ग:'
                      : 'Lab pathway:'}
                </strong>{' '}
                {pack.labPathway}
              </p>
              <p className="text-xs leading-relaxed text-[var(--an-ink-muted)]">
                <strong>IDSP extract:</strong> {record.labSummary} · {record.setting}
              </p>
            </div>

            {/* Interactive SOP Checklist */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-editorial text-base font-bold text-[var(--an-ink)]">
                  {language === 'hi'
                    ? 'तत्काल RRT फील्ड जांच चेकलिस्ट'
                    : language === 'mr'
                      ? 'तात्कालिक RRT फील्ड तपासणी चेकलिस्ट'
                      : 'Immediate RRT verification SOP checklist'}
                </h3>
                <span className="font-mono text-[11px] text-[var(--an-ink-muted)] tabular-nums">
                  {completedStepIds.length} / {pack.checklist.length} checked for dispatch
                </span>
              </div>

              <ul className="mt-3 divide-y divide-[var(--an-border-ink)] border-t border-b border-[var(--an-border-ink)]">
                {pack.checklist.map((step, idx) => {
                  const checked = completedStepIds.includes(step.id);
                  return (
                    <li key={step.id}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => toggleStep(step.id)}
                        className="flex w-full items-start gap-3 px-1 py-3 text-left transition-colors hover:bg-[var(--an-canvas)]"
                      >
                        <span className="mt-0.5 shrink-0 text-[var(--an-brand)]">
                          {checked ? (
                            <CheckSquare className="h-4 w-4 text-[var(--an-teal-ink)]" aria-hidden="true" />
                          ) : (
                            <Square className="h-4 w-4 text-[var(--an-ink-subtle)]" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span
                              className={`font-display text-sm font-semibold ${
                                checked ? 'text-[var(--an-teal-ink)] line-through' : 'text-[var(--an-ink)]'
                              }`}
                            >
                              {idx + 1}. {step.title}
                            </span>
                            <span className="font-mono text-[11px] text-[var(--an-ink-subtle)]">
                              {step.roleTag}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-[var(--an-ink-muted)]">
                            {step.detail}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Optional Coordinator Dispatch Note */}
            <div>
              <label
                htmlFor="rrt-officer-note"
                className="block font-display text-xs font-semibold text-[var(--an-ink)]"
              >
                Optional PHC / District RRT contact or instruction (appended to WhatsApp, SMS &amp; PDF)
              </label>
              <input
                id="rrt-officer-note"
                type="text"
                maxLength={180}
                value={officerNote}
                onChange={e => setOfficerNote(e.target.value)}
                placeholder="e.g., Report stool samples to DPHL by 16:00 IST · Contact Block MO"
                className="mt-1.5 min-h-[40px] w-full rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-canvas)] px-3 py-2 text-xs text-[var(--an-ink)] placeholder:text-[var(--an-ink-subtle)]"
              />
            </div>

            {/* ASHA / Community Advisory */}
            <div className="rounded-[12px] border border-[#B5D4CE] bg-[var(--an-teal-tint)] p-4">
              <div className="font-display text-xs font-semibold text-[var(--an-teal-ink)]">
                {language === 'hi'
                  ? 'समुदाय एवं आशा (ASHA / ANM) स्वास्थ्य सलाह'
                  : language === 'mr'
                    ? 'समुदाय व आशा (ASHA / ANM) आरोग्य सूचना'
                    : 'Community & ASHA / ANM field advisory'}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--an-ink)]">
                {pack.communityAdvisory}
              </p>
            </div>

            {/* Guardrails */}
            <div className="flex items-start gap-2 rounded-[10px] border border-[#E5CA99] bg-[var(--an-amber-tint)] px-3.5 py-2.5 text-xs text-[var(--an-amber-ink)]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="leading-relaxed">{pack.limitationsNotice}</p>
                <p className="mt-1 font-mono text-[11px]">
                  Guidance ref: {pack.officialPortalRef.agency} —{' '}
                  <a
                    href={pack.officialPortalRef.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    {pack.officialPortalRef.title}
                  </a>
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Right Column: Channel Dispatch Preview Studio (WhatsApp / SMS / PDF Summary) */}
      <div className={compact ? 'space-y-4' : 'min-w-0 space-y-4 lg:col-span-5'}>
        <section
          aria-label="Dispatch preview channels"
          className="an-depth-1 overflow-hidden"
        >
          <div className="border-b border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-editorial text-[15px] font-bold text-[var(--an-ink)]">
                Last-mile dispatch preview
              </h2>
              <span className="font-mono text-[11px] font-semibold text-[var(--an-brand)]">
                {pack.languageLabel}
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Dispatch format tabs"
              className="mt-2.5 grid grid-cols-3 gap-1 rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] p-1"
            >
              {[
                { id: 'card' as const, label: 'PDF Summary', icon: FileText },
                { id: 'whatsapp' as const, label: 'WhatsApp', icon: MessageSquare },
                { id: 'sms' as const, label: 'SMS Text', icon: Smartphone },
              ].map(tab => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex min-h-[34px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[8px] px-2 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[var(--an-brand)] text-white'
                        : 'text-[var(--an-ink-muted)] hover:bg-[var(--an-canvas)] hover:text-[var(--an-ink)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4">
            {activeTab === 'card' && (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed text-[var(--an-ink-muted)]">
                  Generates a single-page A4 Field Action Card PDF using{' '}
                  <span className="font-mono font-medium text-[var(--an-ink)]">
                    Noto Sans Devanagari
                  </span>{' '}
                  so Hindi and Marathi scripts remain crisp for WhatsApp document sharing or clinic printing.
                </p>

                <dl className="divide-y divide-[var(--an-border-ink)] border-t border-b border-[var(--an-border-ink)] text-xs">
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-[var(--an-ink-muted)]">PDF target</dt>
                    <dd className="font-mono font-medium text-[var(--an-ink)]">
                      A4 Portrait · {pack.language.toUpperCase()}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-[var(--an-ink-muted)]">Checked SOP steps</dt>
                    <dd className="font-mono font-medium tabular-nums text-[var(--an-ink)]">
                      {completedStepIds.length} of {pack.checklist.length}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-[var(--an-ink-muted)]">Verbatim source note</dt>
                    <dd className="font-mono text-[var(--an-ink)]">
                      Wk {record.weekNumber} · p.{record.sourcePageStart}
                    </dd>
                  </div>
                </dl>

                <div className="rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3 text-xs leading-relaxed text-[var(--an-ink-muted)]">
                  <strong className="text-[var(--an-ink)]">Observed IDSP narrative:</strong>{' '}
                  {record.comments}
                </div>

                <button
                  type="button"
                  onClick={() => void handleDownloadPdf()}
                  disabled={downloadingPdf}
                  className="an-btn-primary w-full min-h-[42px]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download A4 Action PDF ({language.toUpperCase()})
                </button>
              </div>
            )}

            {activeTab === 'whatsapp' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[var(--an-ink-muted)]">
                  <span>Ready for District RRT / ASHA WhatsApp groups</span>
                  <span className="font-mono text-[11px] tabular-nums">
                    {pack.whatsappText.length} chars
                  </span>
                </div>
                <pre className="max-h-96 overflow-y-auto whitespace-pre-wrap rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3.5 font-sans text-xs leading-relaxed text-[var(--an-ink)]">
                  {pack.whatsappText}
                </pre>
                <button
                  type="button"
                  onClick={() => void handleCopy('whatsapp')}
                  className="an-btn-primary w-full min-h-[42px]"
                >
                  {copiedChannel === 'whatsapp' ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Copied WhatsApp Dispatch
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      Copy WhatsApp Message
                    </>
                  )}
                </button>
              </div>
            )}

            {activeTab === 'sms' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--an-ink-muted)]">
                  <span>Compact low-connectivity SMS dispatch</span>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--an-brand)]">
                    {pack.smsStats.characters} chars · {pack.smsStats.segments}{' '}
                    {pack.smsStats.encoding} {pack.smsStats.segments === 1 ? 'segment' : 'segments'}
                  </span>
                </div>
                <pre className="whitespace-pre-wrap rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-3.5 font-mono text-xs leading-relaxed text-[var(--an-ink)]">
                  {pack.smsText}
                </pre>
                <p className="text-[11px] text-[var(--an-ink-muted)]">
                  {pack.smsStats.encoding === 'UCS-2'
                    ? 'Devanagari Hindi/Marathi messages encode via UCS-2 (67 chars per concatenated segment).'
                    : 'English ASCII messages encode via GSM-7 (153 chars per concatenated segment).'}
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopy('sms')}
                  className="an-btn-primary w-full min-h-[42px]"
                >
                  {copiedChannel === 'sms' ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Copied SMS Text
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      Copy SMS Text
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
