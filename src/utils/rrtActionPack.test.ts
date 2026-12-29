import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildRrtActionPack,
  calculateSmsSegments,
  getAllCoveredIdspDiseases,
} from './rrtActionPack';
import { buildRrtActionPackPdf } from './rrtPdfEngine';
import type { EnrichedOutbreakRecord } from '../types/surveillance';

const outbreaksRaw = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'src/data/processed/outbreaks.json'), 'utf8')
) as Array<
  EnrichedOutbreakRecord & {
    severity?: EnrichedOutbreakRecord['severity'];
  }
>;

function toEnriched(raw: (typeof outbreaksRaw)[number]): EnrichedOutbreakRecord {
  return {
    ...raw,
    severity: raw.severity ?? 'critical',
    severityScore: raw.severityScore ?? 85,
    severityReasons: raw.severityReasons ?? ['Test fixture'],
    highConsequencePathogen: raw.highConsequencePathogen ?? false,
    cfrPercent:
      raw.cases && raw.cases > 0 && raw.deaths !== null ? (raw.deaths / raw.cases) * 100 : null,
    lat: raw.lat ?? null,
    lng: raw.lng ?? null,
    geoResolution: raw.geoResolution ?? null,
  };
}

test('all 29 IDSP Weeks 1-8 diseases map cleanly across EN, HI, and MR', () => {
  const uniqueDiseases = [...new Set(outbreaksRaw.map(r => r.disease))].sort();
  const covered = new Set(getAllCoveredIdspDiseases());
  for (const d of uniqueDiseases) {
    assert.equal(covered.has(d), true, `Missing multilingual profile for disease: ${d}`);
  }

  const sample = toEnriched(outbreaksRaw.find(r => r.id === 'GJ/ARV/2026/01/06')!);
  for (const lang of ['en', 'hi', 'mr'] as const) {
    const pack = buildRrtActionPack(sample, lang);
    assert.ok(pack.suspectedPathogen.length > 20);
    assert.ok(pack.checklist.length >= 4);
    assert.ok(pack.communityAdvisory.length > 40);
    assert.ok(pack.whatsappText.includes('GJ/ARV/2026/01/06'));
  }
});

test('preserves null reportingDateIso honestly without fabricating dates', () => {
  const lateRecord = outbreaksRaw.find(r => r.isLateReported && r.reportingDateIso === null);
  assert.ok(lateRecord, 'Expected a late-reported record with null reportingDateIso');

  const enriched = toEnriched(lateRecord);
  const enPack = buildRrtActionPack(enriched, 'en');
  const hiPack = buildRrtActionPack(enriched, 'hi');
  const mrPack = buildRrtActionPack(enriched, 'mr');

  assert.match(enPack.reportingDateDisplay, /Not recorded/i);
  assert.match(hiPack.reportingDateDisplay, /दर्ज नहीं/);
  assert.match(mrPack.reportingDateDisplay, /नोंद नाही/);
});

test('calculates SMS segments properly for GSM-7 vs Unicode Devanagari and includes completed step markers', () => {
  const gsm = calculateSmsSegments('A'.repeat(160));
  assert.equal(gsm.encoding, 'GSM-7');
  assert.equal(gsm.segments, 1);

  const ucs = calculateSmsSegments('क'.repeat(71));
  assert.equal(ucs.encoding, 'UCS-2');
  assert.equal(ucs.segments, 2);

  const sample = toEnriched(outbreaksRaw.find(r => r.id === 'KL/ERN/2026/01/12')!);
  const pack = buildRrtActionPack(sample, 'hi', {
    completedStepIds: ['line-list'],
    officerNote: 'CHCs alerted',
  });
  assert.ok(pack.whatsappText.includes('[✓]'));
  assert.ok(pack.whatsappText.includes('CHCs alerted'));
  assert.equal(pack.smsStats.encoding, 'UCS-2');
});

test('buildRrtActionPackPdf emits valid PDF bytes for multilingual action card', async () => {
  const sample = toEnriched(outbreaksRaw.find(r => r.id === 'GJ/ARV/2026/01/06')!);
  const pack = buildRrtActionPack(sample, 'mr');
  const doc = await buildRrtActionPackPdf(pack, ['statutory-alert'], 'Verify NIV report');
  const pdfOutput = doc.output('arraybuffer');
  const bytes = Buffer.from(pdfOutput);
  assert.ok(bytes.byteLength > 500);
  assert.equal(bytes.subarray(0, 5).toString('ascii'), '%PDF-');
});
