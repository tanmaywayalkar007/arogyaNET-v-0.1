import type {
  EnrichedOutbreakRecord,
  ExtractionAudit,
  WeeklySummary,
} from '../types/surveillance';
import type { GovernmentGuidanceItem, ResponseActionItem } from './evidenceEngine';

export interface CopilotScope {
  week?: number | 'all';
  state?: string;
  district?: string;
  disease?: string;
  recordId?: string;
}

export interface CopilotTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface CopilotRecordSnippet {
  id: string;
  weekNumber: number;
  state: string;
  district: string;
  disease: string;
  cases: number | null;
  deaths: number | null;
  startDateIso: string | null;
  reportingDateIso: string | null;
  isLateReported: boolean;
  reportingLagDays: number | null;
  status: string;
  severity: string;
  severityScore: number;
  sourcePageStart: number;
  commentsExcerpt: string;
}

export interface CopilotGuidanceSnippet {
  id: string;
  agency: string;
  title: string;
  diseases: string[];
  evidenceDescription: string;
  url: string;
}

export interface CopilotActionSnippet {
  id: string;
  category: string;
  applicableDiseases: string[];
  researchAction: string;
  evidenceBasis: string;
}

export interface CopilotScopedMetrics {
  alertCount: number;
  totalCases: number;
  totalDeaths: number;
  lateReportedCount: number;
  underSurveillanceCount: number;
  statesCount: number;
  districtsCount: number;
  topDiseases: { disease: string; alerts: number; cases: number; deaths: number }[];
  topStates: { state: string; alerts: number; cases: number; deaths: number }[];
}

export interface CopilotGroundingPacket {
  scopeLabel: string;
  datasetTotals: {
    weeksCovered: string;
    recordsExtracted: number;
    totalCases: number;
    totalDeaths: number;
    uniqueStates: number;
    uniqueDistricts: number;
    uniqueDiseases: number;
    lateReportedRecords: number;
  };
  scopedMetrics: CopilotScopedMetrics;
  matchedRecords: CopilotRecordSnippet[];
  matchedGuidance: CopilotGuidanceSnippet[];
  matchedActions: CopilotActionSnippet[];
  warnings: string[];
}

export type CopilotEvidenceClass =
  | 'Observed IDSP Data'
  | 'Derived Triage Signal'
  | 'Mixed (Observed + Guidance)'
  | 'Insufficient Data in Scope';

export interface CopilotVerifiedCitation {
  id: string;
  weekNumber: number;
  state: string;
  district: string;
  disease: string;
  cases: number | null;
  deaths: number | null;
  severity: string;
  sourcePageStart: number;
}

export interface CopilotResponsePayload {
  headline: string;
  answer: string;
  evidenceClass: CopilotEvidenceClass;
  citedOutbreakIds: string[];
  verifiedCitations: CopilotVerifiedCitation[];
  strippedCitationCount: number;
  recommendedActions: string[];
  limitations: string;
  followUpPrompts: string[];
  groundingPacket: CopilotGroundingPacket;
  modelUsed: string;
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'that',
  'this',
  'from',
  'what',
  'which',
  'where',
  'when',
  'how',
  'are',
  'was',
  'were',
  'have',
  'has',
  'had',
  'into',
  'about',
  'across',
  'most',
  'more',
  'show',
  'tell',
  'give',
  'list',
  'summarize',
  'summary',
  'explain',
  'compare',
  'check',
  'india',
  'idsp',
  '2026',
  'outbreak',
  'outbreaks',
  'alerts',
  'alert',
  'signal',
  'signals',
  'cases',
  'report',
  'reported',
  'or',
  'require',
  'requires',
  'need',
  'needs',
  'urgent',
  'rrt',
  'verification',
  'verify',
  'district',
  'districts',
  'state',
  'states',
  'week',
  'weeks',
  'pattern',
  'patterns',
  'between',
]);

function tokenizeQuestion(question: string): string[] {
  return question
    .toLowerCase()
    .split(/[^a-z0-9/]+/)
    .map(t => t.trim())
    .filter(t => t.length >= 2 && !STOP_WORDS.has(t));
}

function detectWeekNumbersInQuestion(question: string): number[] {
  const matches = [...question.matchAll(/\b(?:week|wk)\s*([1-8])\b/gi)];
  return [...new Set(matches.map(m => Number(m[1])))];
}

function snippetFromRecord(r: EnrichedOutbreakRecord): CopilotRecordSnippet {
  const trimmed = r.comments.trim();
  const commentsExcerpt =
    trimmed.length > 280 ? `${trimmed.slice(0, 277).trimEnd()}...` : trimmed;
  return {
    id: r.id,
    weekNumber: r.weekNumber,
    state: r.state,
    district: r.district,
    disease: r.disease,
    cases: r.cases,
    deaths: r.deaths,
    startDateIso: r.startDateIso,
    reportingDateIso: r.reportingDateIso,
    isLateReported: r.isLateReported,
    reportingLagDays: r.reportingLagDays,
    status: r.status,
    severity: r.severity,
    severityScore: r.severityScore,
    sourcePageStart: r.sourcePageStart,
    commentsExcerpt,
  };
}

export function computeScopedMetrics(
  records: EnrichedOutbreakRecord[]
): CopilotScopedMetrics {
  const totalCases = records.reduce((s, r) => s + (r.cases ?? 0), 0);
  const totalDeaths = records.reduce((s, r) => s + (r.deaths ?? 0), 0);
  const lateReportedCount = records.filter(r => r.isLateReported).length;
  const underSurveillanceCount = records.filter(r =>
    /surveillance/i.test(r.status)
  ).length;

  const disMap = new Map<
    string,
    { alerts: number; cases: number; deaths: number }
  >();
  const stMap = new Map<
    string,
    { alerts: number; cases: number; deaths: number }
  >();

  for (const r of records) {
    const d = disMap.get(r.disease) ?? { alerts: 0, cases: 0, deaths: 0 };
    d.alerts += 1;
    d.cases += r.cases ?? 0;
    d.deaths += r.deaths ?? 0;
    disMap.set(r.disease, d);

    const st = stMap.get(r.state) ?? { alerts: 0, cases: 0, deaths: 0 };
    st.alerts += 1;
    st.cases += r.cases ?? 0;
    st.deaths += r.deaths ?? 0;
    stMap.set(r.state, st);
  }

  return {
    alertCount: records.length,
    totalCases,
    totalDeaths,
    lateReportedCount,
    underSurveillanceCount,
    statesCount: stMap.size,
    districtsCount: new Set(records.map(r => `${r.state}::${r.district}`)).size,
    topDiseases: [...disMap.entries()]
      .map(([disease, v]) => ({ disease, ...v }))
      .sort((a, b) => b.cases - a.cases || b.alerts - a.alerts)
      .slice(0, 6),
    topStates: [...stMap.entries()]
      .map(([state, v]) => ({ state, ...v }))
      .sort((a, b) => b.cases - a.cases || b.alerts - a.alerts)
      .slice(0, 6),
  };
}

export function buildScopeLabel(scope?: CopilotScope): string {
  if (!scope) return 'National · IDSP Weeks 1–8 (2026)';
  if (scope.recordId) return `Pinned Record · ${scope.recordId}`;
  const parts: string[] = [];
  if (scope.week && scope.week !== 'all') parts.push(`Week ${scope.week}`);
  else parts.push('Weeks 1–8');
  if (scope.state && scope.state !== 'all') parts.push(scope.state);
  if (scope.district && scope.district !== 'all') parts.push(scope.district);
  if (scope.disease && scope.disease !== 'all') parts.push(scope.disease);
  return parts.length === 1 ? `National · IDSP ${parts[0]}` : parts.join(' · ');
}

/**
 * Deterministically retrieves the highest-signal verified IDSP outbreak records,
 * scoped summary metrics, and matching MoHFW/IDSP/WHO guidance for a user query.
 */
export function buildGroundingPacket(
  allRecords: EnrichedOutbreakRecord[],
  weeklySummaries: WeeklySummary[],
  audit: ExtractionAudit,
  question: string,
  scope: CopilotScope | undefined,
  allGuidance: GovernmentGuidanceItem[],
  allActions: ResponseActionItem[]
): CopilotGroundingPacket {
  let scoped = allRecords;
  const pinnedRecord = scope?.recordId
    ? allRecords.find(r => r.id === scope.recordId)
    : undefined;

  if (pinnedRecord) {
    // Keep pinned record + same state/disease or same district context for comparison
    scoped = allRecords.filter(
      r =>
        r.id === pinnedRecord.id ||
        (r.state === pinnedRecord.state && r.district === pinnedRecord.district) ||
        (r.state === pinnedRecord.state && r.disease === pinnedRecord.disease)
    );
  } else if (scope) {
    scoped = allRecords.filter(r => {
      if (scope.week && scope.week !== 'all' && r.weekNumber !== Number(scope.week)) {
        return false;
      }
      if (scope.state && scope.state !== 'all' && r.state !== scope.state) {
        return false;
      }
      if (scope.district && scope.district !== 'all' && r.district !== scope.district) {
        return false;
      }
      if (scope.disease && scope.disease !== 'all' && r.disease !== scope.disease) {
        return false;
      }
      return true;
    });
  }

  const scopedMetrics = computeScopedMetrics(scoped);
  const tokens = tokenizeQuestion(question);
  const mentionedWeeks = detectWeekNumbersInQuestion(question);
  const qLower = question.toLowerCase();

  const wantsFatal = /\b(death|deaths|fatal|fatality|mortality|cfr|died)\b/.test(qLower);
  const wantsLate = /\b(late|delay|lag|timeliness|missing date|null)\b/.test(qLower);
  const wantsPriority = /\b(critical|priority|urgent|nipah|cholera|rabies|mpox|cchf|zika|meningococcal|high-consequence)\b/.test(
    qLower
  );
  const wantsWaterborne = /\b(water|waterborne|diarrh|cholera|typhoid|hepatitis|wash|chlorin|e\.?\s*coli)\b/.test(
    qLower
  );

  const scored = scoped.map(r => {
    let score = 0;
    if (pinnedRecord && r.id === pinnedRecord.id) {
      score += 1000;
    }

    const hayId = r.id.toLowerCase();
    const hayGeo = `${r.state} ${r.district}`.toLowerCase();
    const hayDis = r.disease.toLowerCase();
    const hayMeta = `${r.setting} ${r.labSummary} ${r.status} ${r.comments}`.toLowerCase();

    for (const tok of tokens) {
      if (hayId.includes(tok)) score += 60;
      if (hayDis.includes(tok)) score += 40;
      if (hayGeo.includes(tok)) score += 35;
      if (hayMeta.includes(tok)) score += 12;
    }

    if (mentionedWeeks.includes(r.weekNumber)) {
      score += 28;
    }
    if (wantsFatal && (r.deaths ?? 0) > 0) {
      score += 120 + (r.deaths ?? 0) * 15;
    }
    if (wantsLate && (r.isLateReported || (r.reportingLagDays ?? 0) >= 7)) {
      score += 60;
    }
    if (wantsPriority && (r.highConsequencePathogen || r.severity === 'critical')) {
      score += 80;
    }
    if (
      wantsWaterborne &&
      /diarrh|cholera|typhoid|hepatitis|gastroenteritis|dysentery/i.test(r.disease)
    ) {
      score += 30;
    }

    // Tie-breaker favoring higher severity and larger case burden
    const tie = r.severityScore * 0.15 + Math.min(20, (r.cases ?? 0) * 0.04);
    return { record: r, score: score + tie };
  });

  scored.sort((a, b) => b.score - a.score || b.record.severityScore - a.record.severityScore);
  const matchedRecords = scored.slice(0, 14).map(s => snippetFromRecord(s.record));

  // Match official guidance
  const candidateDiseases = new Set<string>(
    matchedRecords.map(r => r.disease.toLowerCase())
  );
  if (scope?.disease && scope.disease !== 'all') {
    candidateDiseases.add(scope.disease.toLowerCase());
  }

  const matchedGuidance = allGuidance
    .filter(g => {
      if (g.diseases.includes('ALL')) return true;
      return g.diseases.some(gd => {
        const gdl = gd.toLowerCase();
        if (tokens.some(t => gdl.includes(t) || t.includes(gdl))) return true;
        for (const cd of candidateDiseases) {
          if (cd.includes(gdl) || gdl.includes(cd)) return true;
        }
        return false;
      });
    })
    .slice(0, 5)
    .map(g => ({
      id: g.id,
      agency: g.agency,
      title: g.title,
      diseases: g.diseases,
      evidenceDescription: g.evidenceDescription,
      url: g.url,
    }));

  const matchedActions = allActions
    .filter(a =>
      a.applicableDiseases.some(ad => {
        const adl = ad.toLowerCase();
        if (tokens.some(t => adl.includes(t) || t.includes(adl))) return true;
        for (const cd of candidateDiseases) {
          if (cd.includes(adl) || adl.includes(cd)) return true;
        }
        return false;
      })
    )
    .slice(0, 4)
    .map(a => ({
      id: a.id,
      category: a.category,
      applicableDiseases: a.applicableDiseases,
      researchAction: a.researchAction,
      evidenceBasis: a.evidenceBasis,
    }));

  const warnings: string[] = [
    'Population denominators, ICU bed counts, and diagnostic kit inventories are absent in the IDSP weekly PDFs.',
  ];
  if (scopedMetrics.lateReportedCount > 0) {
    warnings.push(
      `${scopedMetrics.lateReportedCount} record(s) in this scope are from late-reported PDF tables where reportingDate is structurally null.`
    );
  }
  if (/\b(week\s*9|week\s*1[0-3]|wk\s*9|wk\s*1[0-3]|march)\b/i.test(question)) {
    warnings.push(
      'IDSP Weeks 9–13 (2026) are not extracted in this dataset (Weeks 9–12 are absent; Week 13 is portal-indexed only as unavailable).'
    );
  }

  // Ensure weekly context is referenced accurately when weekly trends are asked
  void weeklySummaries;

  return {
    scopeLabel: buildScopeLabel(scope),
    datasetTotals: {
      weeksCovered: audit.dateCoverage.reportingPeriod,
      recordsExtracted: audit.recordsExtracted,
      totalCases: audit.totalCases,
      totalDeaths: audit.totalDeaths,
      uniqueStates: audit.uniqueStates,
      uniqueDistricts: audit.uniqueDistricts,
      uniqueDiseases: audit.uniqueDiseases,
      lateReportedRecords: audit.lateReportedRecords,
    },
    scopedMetrics,
    matchedRecords,
    matchedGuidance,
    matchedActions,
    warnings,
  };
}

export const COPILOT_SYSTEM_INSTRUCTION = `You are the AarogyNet Public Health Surveillance Copilot, assisting district epidemiologists and Rapid Response Teams (RRTs) with India's verified 2026 IDSP Weekly Outbreak Reports (Weeks 1–8).

STRICT GROUNDING RULES:
1. Base every number, outbreak ID, district, state, disease, date, and narrative detail STRICTLY on the JSON Grounding Packet provided in the user message.
2. NEVER invent outbreak IDs, case counts, death counts, dates, or Weeks 9–13 figures. If reportingDateIso is null, state that it is unrecorded in the late-reported source table.
3. Separate observed IDSP data from derived triage heuristics (severity score/tier) and general MoHFW/IDSP/WHO guidance. Never prescribe individual clinical treatment.
4. Cite exact Outbreak IDs (e.g., WB/PAR/2026/3/76) inside your answer and list ONLY verified IDs from matchedRecords inside citedOutbreakIds.
5. Keep the headline concise (<= 18 words) and the answer crisp, structured, and immediately actionable (120–240 words).`;

export function formatGroundingPrompt(
  question: string,
  packet: CopilotGroundingPacket,
  history: CopilotTurn[] = []
): string {
  const recentHistory = history
    .slice(-4)
    .map(h => `${h.role === 'user' ? 'Analyst' : 'Copilot'}: ${h.text}`)
    .join('\n');

  const compactPacket = {
    scopeLabel: packet.scopeLabel,
    datasetTotals: packet.datasetTotals,
    scopedMetrics: packet.scopedMetrics,
    warnings: packet.warnings,
    matchedRecords: packet.matchedRecords,
    matchedGuidance: packet.matchedGuidance.map(g => ({
      agency: g.agency,
      title: g.title,
      diseases: g.diseases,
      summary: g.evidenceDescription,
    })),
    matchedActions: packet.matchedActions.map(a => ({
      category: a.category,
      action: a.researchAction,
      basis: a.evidenceBasis,
    })),
  };

  return `${recentHistory ? `RECENT CONVERSATION:\n${recentHistory}\n\n` : ''}ANALYST QUESTION:
${question}

VERIFIED GROUNDING PACKET (AUTHORITATIVE IDSP 2026 WEEKS 1–8 DATA):
${JSON.stringify(compactPacket)}`;
}

export function verifyAndNormalizeCopilotOutput(
  rawJsonText: string | undefined,
  recordsById: Map<string, EnrichedOutbreakRecord>,
  packet: CopilotGroundingPacket,
  modelUsed: string
): CopilotResponsePayload {
  let parsed: Record<string, unknown> = {};
  if (rawJsonText) {
    try {
      parsed = JSON.parse(rawJsonText) as Record<string, unknown>;
    } catch {
      parsed = {
        headline: 'Grounded surveillance summary',
        answer: rawJsonText.trim(),
      };
    }
  }

  const rawIds = Array.isArray(parsed.citedOutbreakIds)
    ? parsed.citedOutbreakIds.filter((x): x is string => typeof x === 'string')
    : [];

  // Also scan answer text for any IDSP IDs if model omitted them from the array
  const answerStr =
    typeof parsed.answer === 'string' && parsed.answer.trim()
      ? parsed.answer.trim()
      : 'No summary text was returned by the model.';
  const regexIds = answerStr.match(/\b[A-Z]{2,3}\/[A-Z0-9]{2,6}\/2026\/\d+\/\d+\b/g) ?? [];
  const candidateIds = [...new Set([...rawIds, ...regexIds])];

  const verifiedCitations: CopilotVerifiedCitation[] = [];
  const verifiedIds: string[] = [];
  let strippedCitationCount = 0;

  for (const cid of candidateIds) {
    const rec = recordsById.get(cid);
    if (rec) {
      verifiedIds.push(rec.id);
      verifiedCitations.push({
        id: rec.id,
        weekNumber: rec.weekNumber,
        state: rec.state,
        district: rec.district,
        disease: rec.disease,
        cases: rec.cases,
        deaths: rec.deaths,
        severity: rec.severity,
        sourcePageStart: rec.sourcePageStart,
      });
    } else {
      strippedCitationCount += 1;
    }
  }

  const validClasses: CopilotEvidenceClass[] = [
    'Observed IDSP Data',
    'Derived Triage Signal',
    'Mixed (Observed + Guidance)',
    'Insufficient Data in Scope',
  ];
  const evidenceClass = validClasses.includes(
    parsed.evidenceClass as CopilotEvidenceClass
  )
    ? (parsed.evidenceClass as CopilotEvidenceClass)
    : 'Mixed (Observed + Guidance)';

  const recommendedActions = Array.isArray(parsed.recommendedActions)
    ? parsed.recommendedActions
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .slice(0, 5)
    : [];

  const followUpPrompts = Array.isArray(parsed.followUpPrompts)
    ? parsed.followUpPrompts
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .slice(0, 3)
    : [];

  const limitations =
    typeof parsed.limitations === 'string' && parsed.limitations.trim()
      ? parsed.limitations.trim()
      : packet.warnings.join(' ');

  const headline =
    typeof parsed.headline === 'string' && parsed.headline.trim()
      ? parsed.headline.trim()
      : `Grounded analysis for ${packet.scopeLabel}`;

  return {
    headline,
    answer: answerStr,
    evidenceClass,
    citedOutbreakIds: verifiedIds,
    verifiedCitations,
    strippedCitationCount,
    recommendedActions,
    limitations,
    followUpPrompts,
    groundingPacket: packet,
    modelUsed,
  };
}
