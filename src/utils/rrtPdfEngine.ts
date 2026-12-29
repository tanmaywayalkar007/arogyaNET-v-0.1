import { jsPDF } from 'jspdf';
import type { RrtActionPack } from './rrtActionPack';

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0 || (words.length === 1 && words[0] === '')) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Renders an A4-proportioned (200 DPI) Multilingual Action Card to Canvas
 * using Noto Sans Devanagari + Manrope + IBM Plex Mono so Hindi and Marathi
 * Devanagari scripts render cleanly inside the exported PDF without glyph loss.
 */
function renderActionCardCanvasDataUrl(
  pack: RrtActionPack,
  completedStepIds: string[],
  officerNote: string
): string | null {
  if (typeof document === 'undefined') return null;

  const W = 1654; // A4 portrait at ~200 DPI (210mm)
  const H = 2339; // A4 portrait at ~200 DPI (297mm)
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const sansFont = '"Manrope", "Noto Sans Devanagari", system-ui, sans-serif';
  const monoFont = '"IBM Plex Mono", "Noto Sans Devanagari", monospace';
  const marginX = 88;
  const contentW = W - marginX * 2;
  const completedSet = new Set(completedStepIds);

  // Page ivory canvas
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  // Top Institutional Civic Blue Header Band
  const headerH = 290;
  ctx.fillStyle = '#1E4D6B';
  ctx.fillRect(0, 0, W, headerH);

  // Accent bar below header
  ctx.fillStyle = (pack.record.deaths ?? 0) > 0 ? '#881C24' : '#1C635C';
  ctx.fillRect(0, headerH, W, 10);

  // Header metadata kicker
  ctx.fillStyle = '#CFE0EB';
  ctx.font = `600 23px ${monoFont}`;
  ctx.fillText(
    `AAROGYNET  ·  ${pack.languageLabel.toUpperCase()}  ·  IDSP WEEK ${pack.record.weekNumber}  ·  PDF P.${pack.record.sourcePageStart}`,
    marginX,
    72
  );

  // Card Title (supports Devanagari cleanly)
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 42px ${sansFont}`;
  const titleLines = wrapCanvasLines(ctx, pack.cardTitle, contentW).slice(0, 2);
  let y = 128;
  for (const line of titleLines) {
    ctx.fillText(line, marginX, y);
    y += 52;
  }

  // Record headline subtitle
  ctx.fillStyle = '#F7F6F2';
  ctx.font = `600 28px ${sansFont}`;
  const subTitle = `${pack.diseaseLocalized} — ${pack.record.district}, ${pack.record.state}`;
  const subLines = wrapCanvasLines(ctx, subTitle, contentW).slice(0, 2);
  y += 4;
  for (const line of subLines) {
    ctx.fillText(line, marginX, y);
    y += 38;
  }

  // Priority & Official Status Bar
  y = headerH + 46;
  ctx.fillStyle = (pack.record.deaths ?? 0) > 0 ? '#F9E7E9' : '#E6EFF4';
  drawRoundedRect(ctx, marginX, y, contentW, 64, 14);
  ctx.fill();
  ctx.strokeStyle = (pack.record.deaths ?? 0) > 0 ? '#D9AEB2' : '#B8CDD9';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = (pack.record.deaths ?? 0) > 0 ? '#881C24' : '#1E4D6B';
  ctx.font = `700 24px ${sansFont}`;
  ctx.fillText(pack.priorityBanner, marginX + 24, y + 40);

  // 4-Column Metadata Strip (ID, Burden, Onset Date, Reporting Date)
  y += 88;
  const colGap = 18;
  const colW = (contentW - colGap * 3) / 4;
  const boxH = 124;

  const metaCards = [
    {
      label: pack.language === 'hi' ? 'प्रकोप आईडी' : pack.language === 'mr' ? 'उद्रेक आयडी' : 'OUTBREAK ID',
      value: pack.record.id,
      sub: pack.record.isLateReported ? 'Late table' : 'Current week',
      critical: false,
    },
    {
      label: pack.language === 'hi' ? 'मामले / मृत्यु' : pack.language === 'mr' ? 'रुग्ण / मृत्यू' : 'CASES / DEATHS',
      value: `${pack.record.cases ?? 'N/A'} / ${pack.record.deaths ?? 'N/A'}`,
      sub: pack.record.cfrPercent !== null ? `CFR ${pack.record.cfrPercent.toFixed(1)}%` : 'CFR N/A',
      critical: (pack.record.deaths ?? 0) > 0,
    },
    {
      label: pack.language === 'hi' ? 'प्रारंभ तिथि' : pack.language === 'mr' ? 'सुरुवात दिनांक' : 'ONSET DATE',
      value: pack.onsetDateDisplay,
      sub: pack.record.setting,
      critical: false,
    },
    {
      label: pack.language === 'hi' ? 'रिपोर्ट तिथि' : pack.language === 'mr' ? 'अहवाल दिनांक' : 'REPORTING DATE',
      value: pack.record.reportingDateIso ? pack.reportingDateDisplay : 'NULL / OMITTED',
      sub: pack.record.reportingLagDays !== null ? `Lag ${pack.record.reportingLagDays}d` : 'Late PDF row',
      critical: false,
    },
  ];

  metaCards.forEach((m, idx) => {
    const x = marginX + idx * (colW + colGap);
    ctx.fillStyle = '#F7F6F2';
    drawRoundedRect(ctx, x, y, colW, boxH, 14);
    ctx.fill();
    ctx.strokeStyle = '#D5D0C5';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#4A5560';
    ctx.font = `700 18px ${sansFont}`;
    ctx.fillText(m.label, x + 20, y + 34);

    ctx.fillStyle = m.critical ? '#881C24' : '#1C242B';
    ctx.font = `700 26px ${monoFont}`;
    const valLines = wrapCanvasLines(ctx, m.value, colW - 36);
    ctx.fillText(valLines[0] ?? m.value, x + 20, y + 74);

    ctx.fillStyle = '#586979';
    ctx.font = `500 18px ${sansFont}`;
    ctx.fillText((m.sub ?? '').slice(0, 28), x + 20, y + 104);
  });

  // Suspected Pathogen & Lab Referral Box
  y += boxH + 34;
  ctx.fillStyle = '#F8FAFB';
  ctx.font = `700 24px ${sansFont}`;
  const pathLines = wrapCanvasLines(ctx, pack.suspectedPathogen, contentW - 48);
  const labLines = wrapCanvasLines(ctx, pack.labPathway, contentW - 48);
  const pathBoxH = 92 + pathLines.length * 34 + labLines.length * 34 + 34;

  drawRoundedRect(ctx, marginX, y, contentW, pathBoxH, 16);
  ctx.fill();
  ctx.strokeStyle = '#CBD6DF';
  ctx.lineWidth = 2;
  ctx.stroke();

  let py = y + 40;
  ctx.fillStyle = '#1E4D6B';
  ctx.font = `700 23px ${sansFont}`;
  const pathHeading =
    pack.language === 'hi'
      ? `संभावित रोगजनक एवं सिंड्रोम (${pack.syndromeLabel})`
      : pack.language === 'mr'
        ? `संभाव्य रोगजनक व सिंड्रोम (${pack.syndromeLabel})`
        : `SUSPECTED PATHOGEN & SYNDROME (${pack.syndromeLabel})`;
  ctx.fillText(pathHeading, marginX + 24, py);
  py += 38;

  ctx.fillStyle = '#1C242B';
  ctx.font = `500 22px ${sansFont}`;
  for (const line of pathLines) {
    ctx.fillText(line, marginX + 24, py);
    py += 33;
  }

  py += 10;
  ctx.fillStyle = '#1C635C';
  ctx.font = `700 20px ${sansFont}`;
  const labHeading =
    pack.language === 'hi'
      ? 'प्रयोगशाला रेफरल मार्ग:'
      : pack.language === 'mr'
        ? 'प्रयोगशाळा तपासणी मार्ग:'
        : 'LABORATORY REFERRAL PATHWAY:';
  ctx.fillText(labHeading, marginX + 24, py);
  py += 30;
  ctx.fillStyle = '#1C242B';
  ctx.font = `500 21px ${sansFont}`;
  for (const line of labLines) {
    ctx.fillText(line, marginX + 24, py);
    py += 32;
  }

  // Immediate RRT Verification SOP Checklist
  y += pathBoxH + 38;
  ctx.fillStyle = '#1E4D6B';
  ctx.font = `700 28px ${sansFont}`;
  const sopHeading =
    pack.language === 'hi'
      ? 'तत्काल RRT फील्ड जांच चेकलिस्ट'
      : pack.language === 'mr'
        ? 'तात्कालिक RRT फील्ड तपासणी चेकलिस्ट'
        : 'IMMEDIATE RRT FIELD VERIFICATION CHECKLIST';
  ctx.fillText(sopHeading, marginX, y);
  y += 22;

  ctx.strokeStyle = '#D5D0C5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(marginX, y);
  ctx.lineTo(W - marginX, y);
  ctx.stroke();
  y += 28;

  for (let i = 0; i < pack.checklist.length; i++) {
    const step = pack.checklist[i];
    const isDone = completedSet.has(step.id);
    if (y > H - 460) break;

    // Checkbox / Number badge
    ctx.fillStyle = isDone ? '#1C635C' : '#1E4D6B';
    drawRoundedRect(ctx, marginX, y, 42, 42, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 22px ${sansFont}`;
    ctx.textAlign = 'center';
    ctx.fillText(isDone ? '✓' : String(i + 1), marginX + 21, y + 29);
    ctx.textAlign = 'left';

    // Step Title + Role
    ctx.fillStyle = '#1C242B';
    ctx.font = `700 24px ${sansFont}`;
    const stepHead = `${step.title}  [${step.roleTag}]`;
    const headLines = wrapCanvasLines(ctx, stepHead, contentW - 64);
    let sy = y + 28;
    for (const hl of headLines) {
      ctx.fillText(hl, marginX + 60, sy);
      sy += 32;
    }

    ctx.fillStyle = '#415263';
    ctx.font = `400 21px ${sansFont}`;
    const detLines = wrapCanvasLines(ctx, step.detail, contentW - 64);
    for (const dl of detLines) {
      ctx.fillText(dl, marginX + 60, sy);
      sy += 29;
    }
    y = sy + 16;
  }

  // Optional Officer Note
  if (officerNote && y < H - 360) {
    y += 6;
    ctx.fillStyle = '#F7F6F2';
    ctx.font = `500 21px ${sansFont}`;
    const noteLines = wrapCanvasLines(ctx, officerNote, contentW - 48).slice(0, 3);
    const noteH = 54 + noteLines.length * 30;
    drawRoundedRect(ctx, marginX, y, contentW, noteH, 12);
    ctx.fill();
    ctx.strokeStyle = '#C9C3B6';
    ctx.stroke();

    ctx.fillStyle = '#1E4D6B';
    ctx.font = `700 20px ${sansFont}`;
    const nLabel =
      pack.language === 'hi'
        ? 'जिला / PHC अधिकारी टिप्पणी:'
        : pack.language === 'mr'
          ? 'जिल्हा / PHC अधिकारी टीप:'
          : 'DISTRICT / PHC COORDINATOR NOTE:';
    ctx.fillText(nLabel, marginX + 20, y + 34);
    ctx.fillStyle = '#1C242B';
    ctx.font = `500 21px ${sansFont}`;
    let ny = y + 66;
    for (const nl of noteLines) {
      ctx.fillText(nl, marginX + 20, ny);
      ny += 30;
    }
    y += noteH + 22;
  }

  // Community / ASHA Advisory Box near bottom
  const bottomLimit = H - 185;
  const advY = Math.min(Math.max(y + 10, H - 415), bottomLimit - 175);
  ctx.font = `500 21px ${sansFont}`;
  const advLines = wrapCanvasLines(ctx, pack.communityAdvisory, contentW - 48).slice(0, 4);
  const advH = 60 + advLines.length * 30;
  ctx.fillStyle = '#ECF4F1';
  drawRoundedRect(ctx, marginX, advY, contentW, advH, 14);
  ctx.fill();
  ctx.strokeStyle = '#B5D4CE';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#1C635C';
  ctx.font = `700 21px ${sansFont}`;
  const advTitle =
    pack.language === 'hi'
      ? 'समुदाय एवं आशा (ASHA / ANM) स्वास्थ्य सलाह'
      : pack.language === 'mr'
        ? 'समुदाय व आशा (ASHA / ANM) आरोग्य सूचना'
        : 'COMMUNITY & ASHA / ANM FIELD ADVISORY';
  ctx.fillText(advTitle, marginX + 24, advY + 36);
  ctx.fillStyle = '#1C242B';
  ctx.font = `500 21px ${sansFont}`;
  let ay = advY + 70;
  for (const al of advLines) {
    ctx.fillText(al, marginX + 24, ay);
    ay += 30;
  }

  // Footer Disclaimer Band
  const footY = H - 165;
  ctx.fillStyle = '#FCF4E5';
  drawRoundedRect(ctx, marginX, footY, contentW, 112, 12);
  ctx.fill();
  ctx.strokeStyle = '#E5CA99';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#8A5300';
  ctx.font = `500 18px ${sansFont}`;
  const discLines = wrapCanvasLines(ctx, pack.limitationsNotice, contentW - 44).slice(0, 3);
  let dy = footY + 34;
  for (const dl of discLines) {
    ctx.fillText(dl, marginX + 22, dy);
    dy += 26;
  }

  ctx.fillStyle = '#586979';
  ctx.font = `500 17px ${monoFont}`;
  ctx.fillText(
    `Ref: ${pack.officialPortalRef.agency} (${pack.officialPortalRef.url}) · AarogyNet IDSP 2026`,
    marginX,
    H - 26
  );

  return canvas.toDataURL('image/png', 1.0);
}

/**
 * Builds an A4 single-page RRT Action Card PDF.
 * Uses Noto Sans Devanagari Canvas rendering in browser environments so Hindi/Marathi
 * glyphs are crisp and intact, and falls back to structured jsPDF text in headless Node tests.
 */
export async function buildRrtActionPackPdf(
  pack: RrtActionPack,
  completedStepIds: string[] = [],
  officerNote = ''
): Promise<jsPDF> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if webfont promise settles unexpectedly
    }
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const canvasUrl = renderActionCardCanvasDataUrl(pack, completedStepIds, officerNote);
  if (canvasUrl) {
    const pw = doc.internal.pageSize.getWidth();
    const ph = doc.internal.pageSize.getHeight();
    doc.addImage(canvasUrl, 'PNG', 0, 0, pw, ph, undefined, 'FAST');
    return doc;
  }

  // Headless Node fallback for unit tests
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(`AarogyNet RRT Action Pack (${pack.language.toUpperCase()})`, 15, 20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`ID: ${pack.record.id} | ${pack.record.disease} | ${pack.record.district}, ${pack.record.state}`, 15, 30);
  doc.text(`Cases: ${pack.record.cases ?? 'N/A'} | Deaths: ${pack.record.deaths ?? 'N/A'}`, 15, 38);
  let y = 50;
  pack.checklist.forEach((step, idx) => {
    doc.text(`${idx + 1}. ${step.id} (${step.roleTag})`, 15, y);
    y += 8;
  });
  return doc;
}

export async function downloadRrtActionPackPdf(
  pack: RrtActionPack,
  completedStepIds: string[] = [],
  officerNote = ''
): Promise<{ filename: string }> {
  const doc = await buildRrtActionPackPdf(pack, completedStepIds, officerNote);
  const safeId = pack.record.id.replace(/[^a-z0-9-]+/gi, '-').toLowerCase();
  const filename = `aarogynet-rrt-${safeId}-${pack.language}.pdf`;
  doc.save(filename);
  return { filename };
}
