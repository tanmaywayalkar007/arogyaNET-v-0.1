import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getExtractionAudit,
  getOutbreakRecordsSync,
  getWeeklySummaries,
} from '../services/surveillanceApi';
import {
  getGovernmentGuidance,
  getResponseActionCatalog,
} from './evidenceEngine';
import {
  buildGroundingPacket,
  verifyAndNormalizeCopilotOutput,
} from './copilotContext';

const allRecords = getOutbreakRecordsSync();
const summaries = getWeeklySummaries();
const audit = getExtractionAudit();
const guidance = getGovernmentGuidance();
const actions = getResponseActionCatalog();
const recordsById = new Map(allRecords.map(r => [r.id, r]));

test('buildGroundingPacket ranks fatal and pathogen-matching IDSP records accurately', () => {
  const packet = buildGroundingPacket(
    allRecords,
    summaries,
    audit,
    'Which Nipah or fatal outbreaks require urgent verification?',
    undefined,
    guidance,
    actions
  );

  assert.equal(packet.datasetTotals.recordsExtracted, 302);
  assert.equal(packet.scopedMetrics.alertCount, 302);
  assert.ok(packet.matchedRecords.length > 0 && packet.matchedRecords.length <= 14);
  assert.ok(
    packet.matchedRecords.some(r => /nipah/i.test(r.disease) || (r.deaths ?? 0) > 0),
    'Expected Nipah or fatal record in top matched records'
  );
  assert.ok(packet.matchedGuidance.length > 0, 'Expected matching government guidance');
});

test('buildGroundingPacket respects state scope and preserves null reportingDate for late rows', () => {
  const packet = buildGroundingPacket(
    allRecords,
    summaries,
    audit,
    'Summarize late-reported alerts and delays',
    { state: 'Maharashtra', week: 'all' },
    guidance,
    actions
  );

  assert.ok(packet.scopedMetrics.alertCount > 0 && packet.scopedMetrics.alertCount < 302);
  assert.ok(packet.matchedRecords.every(r => r.state === 'Maharashtra'));
  const lateRows = packet.matchedRecords.filter(r => r.isLateReported);
  for (const row of lateRows) {
    assert.equal(row.reportingDateIso, null, 'Late-reported rows must keep reportingDateIso null');
  }
});

test('buildGroundingPacket flags unextracted Weeks 9-13 queries explicitly', () => {
  const packet = buildGroundingPacket(
    allRecords,
    summaries,
    audit,
    'What happened in Week 10 and Week 13?',
    undefined,
    guidance,
    actions
  );

  assert.ok(
    packet.warnings.some(w => /Weeks 9–13/i.test(w)),
    'Expected explicit disclosure warning when Weeks 9-13 are queried'
  );
});

test('verifyAndNormalizeCopilotOutput strips hallucinated outbreak IDs and retains verified ones', () => {
  const sampleRealId = allRecords[0].id;
  const packet = buildGroundingPacket(
    allRecords,
    summaries,
    audit,
    'Summarize top alert',
    { recordId: sampleRealId },
    guidance,
    actions
  );

  const rawOutput = JSON.stringify({
    headline: 'Verified citation check',
    answer: `Signal ${sampleRealId} is real while XX/FAKE/2026/9/999 is fabricated.`,
    evidenceClass: 'Observed IDSP Data',
    citedOutbreakIds: [sampleRealId, 'XX/FAKE/2026/9/999'],
    recommendedActions: ['Verify laboratory results with district RRT'],
    limitations: 'Population denominators unavailable.',
    followUpPrompts: ['Compare with neighboring districts'],
  });

  const verified = verifyAndNormalizeCopilotOutput(
    rawOutput,
    recordsById,
    packet,
    'gemini-helium'
  );

  assert.deepEqual(verified.citedOutbreakIds, [sampleRealId]);
  assert.equal(verified.verifiedCitations.length, 1);
  assert.equal(verified.strippedCitationCount, 1);
  assert.equal(verified.evidenceClass, 'Observed IDSP Data');
});
