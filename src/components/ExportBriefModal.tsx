import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, FileText, Languages, Printer, X } from 'lucide-react';
import {
  getExtractionAudit,
  getOutbreakRecordsSync,
  getWeeklySummaries,
} from '../services/surveillanceApi';
import { buildInvestigationBriefMarkdown, exportRecordsToCsv } from '../utils/analytics';
import { useAnalystState } from '../hooks/useAnalystState';
import { DISPOSITION_META } from '../utils/format';
import type { EnrichedOutbreakRecord } from '../types/surveillance';

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function ExportBriefModal({
  open,
  onClose,
  activeRecord,
}: {
  open: boolean;
  onClose: () => void;
  activeRecord?: EnrichedOutbreakRecord;
}) {
  const { state, logExport } = useAnalystState();
  const records = getOutbreakRecordsSync();
  const summaries = getWeeklySummaries();
  const audit = getExtractionAudit();
  const navigate = useNavigate();

  const [scopeState, setScopeState] = useState<string>('all');
  const [scopeDistrict, setScopeDistrict] = useState<string>('all');
  const [scopeWeek, setScopeWeek] = useState<string>('all');
  const [scopeDisease, setScopeDisease] = useState<string>('all');

  useEffect(() => {
    if (!open) return;
    if (activeRecord) {
      setScopeState(activeRecord.state);
      setScopeDistrict(activeRecord.district);
      setScopeWeek(String(activeRecord.weekNumber));
      setScopeDisease('all');
    } else {
      setScopeState('all');
      setScopeDistrict('all');
      setScopeWeek('all');
      setScopeDisease('all');
    }
  }, [open, activeRecord]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const stateOptions = useMemo(() => [...new Set(records.map(r => r.state))].sort(), [records]);
  const districtOptions = useMemo(() => {
    const base = scopeState === 'all' ? records : records.filter(r => r.state === scopeState);
    return [...new Set(base.map(r => r.district))].sort();
  }, [records, scopeState]);
  const diseaseOptions = useMemo(() => [...new Set(records.map(r => r.disease))].sort(), [records]);

  const scopedRecords = useMemo(
    () =>
      records
        .filter(r => (scopeState === 'all' ? true : r.state === scopeState))
        .filter(r => (scopeDistrict === 'all' ? true : r.district === scopeDistrict))
        .filter(r => (scopeWeek === 'all' ? true : String(r.weekNumber) === scopeWeek))
        .filter(r => (scopeDisease === 'all' ? true : r.disease === scopeDisease)),
    [records, scopeState, scopeDistrict, scopeWeek, scopeDisease]
  );

  if (!open) return null;

  const target = activeRecord ?? scopedRecords[0] ?? records[0];
  const recState = state.records[target.id];
  const dispositionLabel = DISPOSITION_META[recState?.disposition ?? 'unreviewed'].label;

  const handleOpenPrintableBrief = () => {
    const qs = new URLSearchParams();
    if (scopeState !== 'all') qs.set('state', scopeState);
    if (scopeDistrict !== 'all') qs.set('district', scopeDistrict);
    if (scopeWeek !== 'all') qs.set('week', scopeWeek);
    if (scopeDisease !== 'all') qs.set('disease', scopeDisease);
    logExport(`Opened printable PDF brief builder (${scopedRecords.length} records).`);
    onClose();
    navigate(`/print-brief?${qs.toString()}`);
  };

  const handleExportScopedCsv = () => {
    const csv = exportRecordsToCsv(scopedRecords);
    const label = scopeState !== 'all' ? scopeState.toLowerCase().replace(/\s+/g, '-') : 'all-india';
    triggerDownload(
      `aarogynet-idsp-2026-${label}-${scopedRecords.length}rows.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
    logExport(`Exported scoped dataset (${scopedRecords.length} records) as CSV.`);
    onClose();
  };

  const handleExportMd = () => {
    const md = buildInvestigationBriefMarkdown(
      target,
      recState?.notes ?? [],
      dispositionLabel,
      recState?.rationale
    );
    triggerDownload(`aarogynet-brief-${target.id.replace(/\//g, '_')}.md`, md, 'text/markdown;charset=utf-8');
    logExport(`Exported draft brief (${target.id}) as Markdown.`, target.id);
    onClose();
  };

  const handleExportJson = () => {
    const payload = {
      disclaimer:
        'Decision-support prototype export. Contains reported IDSP 2026 surveillance data (Weeks 1–8) and frontend-only analyst state. Not reviewed or certified by a qualified healthcare professional.',
      audit,
      scope: { scopeState, scopeDistrict, scopeWeek, scopeDisease },
      records: scopedRecords,
      analystAnnotations: state.records,
    };
    triggerDownload(`aarogynet-idsp-2026-bundle-${scopedRecords.length}rows.json`, JSON.stringify(payload, null, 2), 'application/json');
    logExport(`Exported JSON surveillance bundle (${scopedRecords.length} records).`);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-[#14283A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-brief-title"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="an-depth-3 w-full max-w-xl overflow-hidden"
      >
        <div className="flex items-start justify-between border-b border-[var(--an-border-ink)] bg-[var(--an-sidebar)] px-6 py-4">
          <div>
            <h2 id="export-brief-title" className="font-editorial text-[20px] font-bold text-[var(--an-ink)]">
              One-Click Intelligence Brief &amp; Export
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--an-ink-muted)]">
              Scope your report by state, district, week, or disease. All drafts include IDSP provenance and review disclaimers.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="rounded-[10px] p-1.5 text-[var(--an-ink-muted)] transition-colors hover:bg-[var(--an-stone)] hover:text-[var(--an-ink)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          {/* Scope Selector */}
          <div className="rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] p-4">
            <div className="flex items-center justify-between">
              <span className="font-display text-[13px] font-bold text-[var(--an-ink)]">
                Report scope filter
              </span>
              <span className="font-mono text-[12px] font-semibold tabular-nums text-[var(--an-brand)]">
                {scopedRecords.length} matching records
              </span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                aria-label="Filter export by state"
                value={scopeState}
                onChange={e => {
                  setScopeState(e.target.value);
                  setScopeDistrict('all');
                }}
                className="rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-2 text-[13px] text-[var(--an-ink)]"
              >
                <option value="all">All States/UTs</option>
                {stateOptions.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <select
                aria-label="Filter export by district"
                value={scopeDistrict}
                onChange={e => setScopeDistrict(e.target.value)}
                className="rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-2 text-[13px] text-[var(--an-ink)]"
              >
                <option value="all">All Districts</option>
                {districtOptions.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              <select
                aria-label="Filter export by week"
                value={scopeWeek}
                onChange={e => setScopeWeek(e.target.value)}
                className="rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-2 text-[13px] text-[var(--an-ink)]"
              >
                <option value="all">All Weeks (Wk 1–8)</option>
                {summaries.map(w => <option key={w.weekNumber} value={String(w.weekNumber)}>Week {w.weekNumber}</option>)}
              </select>
              <select
                aria-label="Filter export by disease"
                value={scopeDisease}
                onChange={e => setScopeDisease(e.target.value)}
                className="rounded-[10px] border border-[var(--an-control-border)] bg-[var(--an-surface)] px-3 py-2 text-[13px] text-[var(--an-ink)]"
              >
                <option value="all">All Diseases</option>
                {diseaseOptions.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>

          <div className="rounded-[12px] border border-[#E5CA99] bg-[var(--an-amber-tint)] px-3.5 py-2.5 text-[13px] leading-relaxed text-[var(--an-amber-ink)]">
            Generated reports carry the status <strong>Draft — Awaiting analyst review</strong> and do not represent official public-health certification.
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={scopedRecords.length === 0}
              onClick={handleOpenPrintableBrief}
              className="flex w-full items-center justify-between rounded-[12px] border border-[var(--an-brand)] bg-[var(--an-brand-tint)] px-4 py-3 text-left text-[var(--an-brand)] transition-colors hover:bg-[var(--an-brand)] hover:text-white disabled:opacity-40"
            >
              <div>
                <div className="font-display text-[15px] font-semibold">Generate Printable PDF Brief</div>
                <div className="text-[13px] opacity-85">
                  Formatted multi-section report with SVG chart, observations, table &amp; provenance
                </div>
              </div>
              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                navigate(`/rrt-pack/${encodeURIComponent(target.id)}`);
              }}
              className="flex w-full items-center justify-between rounded-[12px] border border-[var(--an-teal)] bg-[var(--an-teal-tint)] px-4 py-3 text-left text-[var(--an-teal-ink)] transition-colors hover:bg-[var(--an-teal)] hover:text-white"
            >
              <div>
                <div className="font-display text-[14px] font-semibold">
                  Multilingual RRT Action Pack (EN / HI / MR)
                </div>
                <div className="text-[13px] opacity-85">
                  WhatsApp, compact SMS &amp; Devanagari Field Card PDF for {target.id}
                </div>
              </div>
              <Languages className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              disabled={scopedRecords.length === 0}
              onClick={handleExportScopedCsv}
              className="flex w-full items-center justify-between rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-4 py-3 text-left transition-colors hover:border-[var(--an-brand)] disabled:opacity-40"
            >
              <div>
                <div className="font-display text-[14px] font-semibold text-[var(--an-ink)]">Scoped Dataset (.csv)</div>
                <div className="text-[13px] text-[var(--an-ink-muted)]">
                  Download {scopedRecords.length} filtered IDSP records with PDF page references
                </div>
              </div>
              <Download className="h-4 w-4 text-[var(--an-brand)]" aria-hidden="true" />
            </button>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleExportMd}
                className="flex items-center justify-between rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] px-3.5 py-2.5 text-left text-[13px] transition-colors hover:border-[var(--an-brand)]"
              >
                <div>
                  <div className="font-semibold text-[var(--an-ink)]">Single Record (.md)</div>
                  <div className="font-mono text-[11px] text-[var(--an-ink-muted)]">{target.id}</div>
                </div>
                <Download className="h-3.5 w-3.5 text-[var(--an-ink-muted)]" aria-hidden="true" />
              </button>

              <button
                type="button"
                disabled={scopedRecords.length === 0}
                onClick={handleExportJson}
                className="flex items-center justify-between rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] px-3.5 py-2.5 text-left text-[13px] transition-colors hover:border-[var(--an-brand)] disabled:opacity-40"
              >
                <div>
                  <div className="font-semibold text-[var(--an-ink)]">Audit Bundle (.json)</div>
                  <div className="text-[11px] text-[var(--an-ink-muted)]">{scopedRecords.length} rows + notes</div>
                </div>
                <Download className="h-3.5 w-3.5 text-[var(--an-ink-muted)]" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                window.setTimeout(() => window.print(), 120);
              }}
              className="flex w-full items-center justify-between rounded-[12px] border border-[var(--an-border-ink)] bg-[var(--an-surface)] px-4 py-2.5 text-left text-[13px] text-[var(--an-ink-muted)] hover:border-[var(--an-brand)] hover:text-[var(--an-ink)]"
            >
              <span>Quick-print current screen</span>
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
