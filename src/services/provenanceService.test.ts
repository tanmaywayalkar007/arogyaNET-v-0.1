import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDistrictIntelligenceProfile,
  buildEcosystemHref,
  compareRegions,
  computePeriodComparison,
  getAllAtlasLayerProvenance,
  getLayerProvenance,
  parseEcosystemParams,
} from './provenanceService';
import type { EnrichedOutbreakRecord } from '../types/surveillance';

const MOCK_RECORDS: EnrichedOutbreakRecord[] = [
  {
    id: 'MH/NAG/2026/2/46',
    weekNumber: 2,
    weekLabel: 'Wk 2',
    state: 'Maharashtra',
    district: 'Nagpur',
    disease: 'Acute Diarrhoeal Disease',
    cases: 15,
    deaths: 0,
    startDate: '07-01-2026',
    reportingDate: '09-01-2026',
    startDateIso: '2026-01-07',
    reportingDateIso: '2026-01-09',
    reportingLagDays: 2,
    status: 'Under Surveillance',
    isLateReported: false,
    comments: 'Chlorination done',
    category: 'Waterborne',
    labSummary: 'Normal flora',
  } as unknown as EnrichedOutbreakRecord,
  {
    id: 'MH/NAG/2026/6/275',
    weekNumber: 6,
    weekLabel: 'Wk 6',
    state: 'Maharashtra',
    district: 'Nagpur',
    disease: 'Hepatitis A',
    cases: 5,
    deaths: 0,
    startDate: '18-02-2026',
    reportingDate: '18-02-2026',
    startDateIso: '2026-02-18',
    reportingDateIso: '2026-02-18',
    reportingLagDays: 0,
    status: 'Under Control',
    isLateReported: false,
    comments: 'Pipeline repaired',
    category: 'Waterborne',
    labSummary: 'IgM ELISA positive',
  } as unknown as EnrichedOutbreakRecord,
  {
    id: 'MH/SAT/2026/2/47',
    weekNumber: 2,
    weekLabel: 'Wk 2',
    state: 'Maharashtra',
    district: 'Satara',
    disease: 'Acute Diarrhoeal Disease',
    cases: 82,
    deaths: 0,
    startDate: '07-01-2026',
    reportingDate: null,
    startDateIso: '2026-01-07',
    reportingDateIso: null,
    reportingLagDays: null,
    status: 'Under Surveillance',
    isLateReported: true,
    comments: 'ORS distributed',
    category: 'Waterborne',
    labSummary: null,
  } as unknown as EnrichedOutbreakRecord,
];

describe('provenanceService', () => {
  it('returns atlas layer provenance with unavailable layers explicitly flagged', () => {
    const layers = getAllAtlasLayerProvenance();
    assert.ok(layers.length >= 8);
    const ihip = getLayerProvenance('ihip-live');
    assert.ok(ihip);
    assert.equal(ihip.isAvailable, false);
    assert.equal(ihip.dataStatus, 'Data unavailable');
    const idsp = getLayerProvenance('surveillance-w1-w8');
    assert.ok(idsp);
    assert.equal(idsp.isAvailable, true);
  });

  it('builds and parses cross-flagship URLs accurately', () => {
    const href = buildEcosystemHref('evidence', {
      state: 'Maharashtra',
      district: 'Nagpur',
      disease: 'Hepatitis A',
      period: 'w1-w8',
      question: 'Why did Nagpur report waterborne alerts?',
    });
    assert.ok(href.startsWith('/evidence?'));
    const qs = href.split('?')[1];
    const parsed = parseEcosystemParams(qs);
    assert.equal(parsed.state, 'Maharashtra');
    assert.equal(parsed.district, 'Nagpur');
    assert.equal(parsed.disease, 'Hepatitis A');
    assert.equal(parsed.period, 'w1-w8');
    assert.equal(parsed.question, 'Why did Nagpur report waterborne alerts?');

    const storyHref = buildEcosystemHref('stories', {
      state: 'Maharashtra',
      district: 'Nagpur',
      edition: 'research',
    });
    assert.ok(storyHref.startsWith('/stories?'));
    assert.ok(storyHref.includes('scope=mh-w1-w8'));
    assert.ok(storyHref.includes('edition=research'));
  });

  it('computes W1-W4 vs W5-W8 period comparisons without turning nulls to zero lag', () => {
    const cmp = computePeriodComparison(MOCK_RECORDS, 'Maharashtra');
    assert.equal(cmp.early.alerts, 2);
    assert.equal(cmp.early.cases, 97);
    assert.equal(cmp.early.lateReported, 1);
    assert.equal(cmp.early.medianLagDays, 2); // excludes null lag from Satara
    assert.equal(cmp.late.alerts, 1);
    assert.equal(cmp.late.cases, 5);
    assert.equal(cmp.alertsDelta, -1);
    assert.equal(cmp.casesDelta, -92);
  });

  it('compares regions side-by-side and flags zero-alert missingness honestly', () => {
    const cmp = compareRegions(
      MOCK_RECORDS,
      { state: 'Maharashtra', district: 'Nagpur' },
      { state: 'Maharashtra', district: 'Pune' }
    );
    assert.equal(cmp.a.alerts, 2);
    assert.equal(cmp.a.cases, 20);
    assert.equal(cmp.b.alerts, 0);
    assert.equal(cmp.b.hasObservedData, false);
    assert.ok(cmp.note.includes('do not confirm zero disease risk'));

    const profile = buildDistrictIntelligenceProfile({
      records: MOCK_RECORDS,
      state: 'Maharashtra',
      district: 'Pune',
    });
    assert.ok(profile.missingDataCaveat);
    assert.ok(profile.provenance.some(p => p.layerId === 'mh-w26-pilot'));
  });
});
