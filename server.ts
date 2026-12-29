import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { enrichRecords } from './src/utils/analytics.ts';
import {
  buildGroundingPacket,
  COPILOT_SYSTEM_INSTRUCTION,
  formatGroundingPrompt,
  verifyAndNormalizeCopilotOutput,
  type CopilotScope,
  type CopilotTurn,
} from './src/utils/copilotContext.ts';
import type {
  DistrictCentroid,
  ExtractionAudit,
  OutbreakRecord,
  WeeklySummary,
} from './src/types/surveillance.ts';
import type {
  GovernmentGuidanceItem,
  ResponseActionItem,
} from './src/utils/evidenceEngine.ts';

const PORT = Number(process.env.PORT) || 3000;
const COPILOT_MODEL = 'gemini-helium';

function readJsonFile<T>(relPath: string): T {
  const fullPath = path.resolve(process.cwd(), relPath);
  return JSON.parse(fs.readFileSync(fullPath, 'utf-8')) as T;
}

// Authoritative server-side IDSP Weeks 1–8 surveillance & guidance data
const rawOutbreaks = readJsonFile<OutbreakRecord[]>('src/data/processed/outbreaks.json');
const weeklySummaries = readJsonFile<WeeklySummary[]>('src/data/processed/weekly-summaries.json');
const extractionAudit = readJsonFile<ExtractionAudit>('src/data/processed/extraction-audit.json');
const districtCentroids = readJsonFile<Record<string, DistrictCentroid>>(
  'src/data/processed/district-centroids.json'
);
const evidenceData = readJsonFile<{
  governmentGuidance: GovernmentGuidanceItem[];
  responseActionCatalog: ResponseActionItem[];
}>('src/data/standardized/evidence-guidance.json');

const enrichedRecords = enrichRecords(rawOutbreaks, districtCentroids);
const recordsById = new Map(enrichedRecords.map(r => [r.id, r]));

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    headline: {
      type: 'string',
      description: 'Crisp one-sentence summary of the verified surveillance finding.',
    },
    answer: {
      type: 'string',
      description:
        'Grounded epidemiological answer citing specific Outbreak IDs from matchedRecords and exact metrics from scopedMetrics or datasetTotals.',
    },
    evidenceClass: {
      type: 'string',
      enum: [
        'Observed IDSP Data',
        'Derived Triage Signal',
        'Mixed (Observed + Guidance)',
        'Insufficient Data in Scope',
      ],
    },
    citedOutbreakIds: {
      type: 'array',
      items: { type: 'string' },
      description: 'Exact Outbreak IDs from matchedRecords supporting the answer.',
    },
    recommendedActions: {
      type: 'array',
      items: { type: 'string' },
      description:
        'Concrete district Rapid Response Team (RRT) or surveillance verification actions aligned with IDSP/MoHFW/WHO guidance.',
    },
    limitations: {
      type: 'string',
      description:
        'Explicit data limitations such as missing population denominators, null reporting dates on late tables, or Weeks 9-13 gap.',
    },
    followUpPrompts: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 3 concise follow-up questions grounded in this dataset.',
    },
  },
  required: [
    'headline',
    'answer',
    'evidenceClass',
    'citedOutbreakIds',
    'recommendedActions',
    'limitations',
    'followUpPrompts',
  ],
};

function getConfiguredApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return key;
}

function sanitizeString(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

function sanitizeScope(raw: unknown): CopilotScope | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const scope: CopilotScope = {};

  if (obj.week === 'all') {
    scope.week = 'all';
  } else if (typeof obj.week === 'number' || typeof obj.week === 'string') {
    const wk = Number(obj.week);
    if (Number.isInteger(wk) && wk >= 1 && wk <= 8) {
      scope.week = wk;
    }
  }

  const state = sanitizeString(obj.state, 100);
  if (state) scope.state = state;
  const district = sanitizeString(obj.district, 100);
  if (district) scope.district = district;
  const disease = sanitizeString(obj.disease, 120);
  if (disease) scope.disease = disease;
  const recordId = sanitizeString(obj.recordId, 64);
  if (recordId) scope.recordId = recordId;

  return scope;
}

function sanitizeHistory(raw: unknown): CopilotTurn[] {
  if (!Array.isArray(raw)) return [];
  const turns: CopilotTurn[] = [];
  for (const item of raw.slice(-4)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const role = rec.role === 'user' || rec.role === 'assistant' ? rec.role : null;
    const text = sanitizeString(rec.text, 1500);
    if (role && text) {
      turns.push({ role, text });
    }
  }
  return turns;
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function extractErrorDetails(err: unknown): {
  status: number;
  code: string;
  message: string;
  retryable: boolean;
} {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const statusMatch =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;

  if (statusMatch === 403 || /PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message:
        'Gemini API permission was denied. Verify GEMINI_API_KEY in Settings > Secrets.',
      retryable: false,
    };
  }
  if (statusMatch === 400 || /API_KEY_INVALID/i.test(rawMessage)) {
    return {
      status: 400,
      code: 'API_KEY_INVALID',
      message:
        'Gemini API rejected the request or key configuration. Check GEMINI_API_KEY in Settings > Secrets.',
      retryable: false,
    };
  }
  if (statusMatch === 429 || /RESOURCE_EXHAUSTED/i.test(rawMessage)) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message:
        'Gemini API rate limit reached. Wait a moment and retry, or verify your quota in Settings > Secrets.',
      retryable: false,
    };
  }
  if (statusMatch === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return {
      status: 502,
      code: 'MODEL_NOT_FOUND',
      message: `Model "${COPILOT_MODEL}" was unavailable at the Gemini endpoint.`,
      retryable: false,
    };
  }

  return {
    status: 502,
    code: 'UPSTREAM_ERROR',
    message: 'Unable to reach Gemini API right now. Please try again shortly.',
    retryable: true,
  };
}

async function createGroundedInteraction(prompt: string) {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) {
    throw Object.assign(new Error('Missing GEMINI_API_KEY'), {
      status: 503,
      code: 'GEMINI_NOT_CONFIGURED',
    });
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await ai.interactions.create({
        model: COPILOT_MODEL,
        input: prompt,
        system_instruction: COPILOT_SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA,
        },
        store: false,
      });
    } catch (err) {
      lastError = err;
      const info = extractErrorDetails(err);
      if (!info.retryable || attempt === 1) throw err;
      await sleep(750 * (attempt + 1));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      datasetWeeks: '1-8',
      recordsCount: enrichedRecords.length,
      copilotConfigured: Boolean(getConfiguredApiKey()),
      model: COPILOT_MODEL,
    });
  });

  app.post('/api/copilot/grounding', (req: Request, res: Response) => {
    const question = sanitizeString(req.body?.question, 1200) ?? '';
    const scope = sanitizeScope(req.body?.scope);

    const packet = buildGroundingPacket(
      enrichedRecords,
      weeklySummaries,
      extractionAudit,
      question,
      scope,
      evidenceData.governmentGuidance,
      evidenceData.responseActionCatalog
    );

    res.json({ groundingPacket: packet });
  });

  app.post('/api/copilot/ask', async (req: Request, res: Response) => {
    const question = sanitizeString(req.body?.question, 1200);
    if (!question) {
      res.status(400).json({
        error: 'Please enter an outbreak question before submitting.',
        code: 'INVALID_QUESTION',
      });
      return;
    }

    const scope = sanitizeScope(req.body?.scope);
    const history = sanitizeHistory(req.body?.history);

    const packet = buildGroundingPacket(
      enrichedRecords,
      weeklySummaries,
      extractionAudit,
      question,
      scope,
      evidenceData.governmentGuidance,
      evidenceData.responseActionCatalog
    );

    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
      res.status(503).json({
        error:
          'Live AI synthesis requires GEMINI_API_KEY in Settings > Secrets. The deterministic IDSP Grounding Packet for your query is shown below.',
        code: 'GEMINI_NOT_CONFIGURED',
        groundingPacket: packet,
      });
      return;
    }

    try {
      const prompt = formatGroundingPrompt(question, packet, history);
      const interaction = await createGroundedInteraction(prompt);
      const payload = verifyAndNormalizeCopilotOutput(
        interaction.output_text,
        recordsById,
        packet,
        COPILOT_MODEL
      );
      res.json(payload);
    } catch (err) {
      const info = extractErrorDetails(err);
      res.status(info.status).json({
        error: info.message,
        code: info.code,
        groundingPacket: packet,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AarogyNet server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start AarogyNet server:', err);
  process.exit(1);
});
