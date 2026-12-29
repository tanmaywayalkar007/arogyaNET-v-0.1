import type {
  CopilotGroundingPacket,
  CopilotResponsePayload,
  CopilotScope,
  CopilotTurn,
} from '../utils/copilotContext';

export class CopilotApiError extends Error {
  status: number;
  code: string;
  groundingPacket?: CopilotGroundingPacket;

  constructor(
    message: string,
    status: number,
    code: string,
    groundingPacket?: CopilotGroundingPacket
  ) {
    super(message);
    this.name = 'CopilotApiError';
    this.status = status;
    this.code = code;
    this.groundingPacket = groundingPacket;
  }
}

export async function fetchCopilotHealth(): Promise<{
  ok: boolean;
  copilotConfigured: boolean;
  recordsCount: number;
  model: string;
}> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    throw new Error(`Health check failed (HTTP ${res.status})`);
  }
  return res.json();
}

export async function fetchCopilotGrounding(
  question: string,
  scope?: CopilotScope
): Promise<CopilotGroundingPacket> {
  const res = await fetch('/api/copilot/grounding', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, scope }),
  });
  const data = (await res.json()) as {
    groundingPacket?: CopilotGroundingPacket;
    error?: string;
  };
  if (!res.ok || !data.groundingPacket) {
    throw new Error(data.error ?? `Failed to retrieve grounding packet (HTTP ${res.status})`);
  }
  return data.groundingPacket;
}

export async function askCopilot(params: {
  question: string;
  scope?: CopilotScope;
  history?: CopilotTurn[];
}): Promise<CopilotResponsePayload> {
  const res = await fetch('/api/copilot/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await res.json().catch(() => ({}))) as Partial<CopilotResponsePayload> & {
    error?: string;
    code?: string;
    groundingPacket?: CopilotGroundingPacket;
  };

  if (!res.ok) {
    throw new CopilotApiError(
      data.error || `Copilot request failed (HTTP ${res.status})`,
      res.status,
      data.code || 'REQUEST_FAILED',
      data.groundingPacket
    );
  }

  return data as CopilotResponsePayload;
}
