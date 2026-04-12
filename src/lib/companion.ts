import type {
  AnswerStyle,
  ChatCitation,
  CompanionHealth,
  GeneratedImportBundle,
  IngestionJob,
  RetrievalResult,
} from "@/types/models";

interface AssistantRequest {
  query: string;
  answerStyle: AnswerStyle;
  scopeLabel: string;
  searchedCorpora: string[];
  citations: ChatCitation[];
  passages: string[];
  groundingMode?: "grounded" | "general-fallback";
  sourcePriorityMode?: "explicit-source-order";
  sourcePrioritySummary?: string[];
}

interface PipelineRunResponse {
  payload: {
    articles?: unknown[];
    documents?: unknown[];
    transcripts?: unknown[];
    sourceCitations?: unknown[];
    sources?: unknown[];
    notes?: unknown[];
    favorites?: unknown[];
  };
  manifestEntry?: GeneratedImportBundle;
}

export interface StreamBotEventRecord {
  id: number;
  type: string;
  source: string;
  createdAt: string;
  payload: Record<string, unknown>;
}

export interface StreamBotCommandRecord {
  id: number;
  type: string;
  status: string;
  createdAt: string;
  claimedAt?: string | null;
  completedAt?: string | null;
  payload: Record<string, unknown>;
  result?: Record<string, unknown> | null;
}

export interface StreamBotDashboardState {
  runtime: Record<string, unknown>;
  supervisor: Record<string, unknown>;
  observability: Record<string, unknown>;
  show: Record<string, unknown>;
  providers: Record<string, unknown>;
  kick: Record<string, unknown>;
  stage: Record<string, unknown>;
  voice: Record<string, unknown>;
  memory: Record<string, unknown>;
  moderation: Record<string, unknown>;
  game: Record<string, unknown>;
  audience: Record<string, unknown>;
  commandStats: Record<string, unknown>;
  recentEvents: StreamBotEventRecord[];
  recentCommands: StreamBotCommandRecord[];
}

interface ReadJsonOptions {
  timeoutMs?: number;
  timeoutLabel?: string;
}

async function readJson<T>(input: RequestInfo | URL, init?: RequestInit, options?: ReadJsonOptions): Promise<T> {
  const timeoutMs = options?.timeoutMs;
  const controller = typeof AbortController !== "undefined" && timeoutMs ? new AbortController() : null;
  const timeoutId =
    controller && timeoutMs
      ? globalThis.setTimeout(() => {
          controller.abort();
        }, timeoutMs)
      : null;

  try {
    const response = await fetch(input, {
      ...init,
      signal: controller?.signal ?? init?.signal,
    });
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError" && timeoutMs) {
      throw new Error(`${options?.timeoutLabel ?? "Request"} timed out after ${timeoutMs} ms`);
    }
    throw error;
  } finally {
    if (timeoutId !== null) {
      globalThis.clearTimeout(timeoutId);
    }
  }
}

export async function getCompanionHealth() {
  return readJson<CompanionHealth>("/api/health", undefined, {
    timeoutMs: 5000,
    timeoutLabel: "Assistant health check",
  });
}

export async function runIngestionJob(job: Pick<IngestionJob, "adapter" | "name" | "query" | "target" | "sourceId" | "config">) {
  return readJson<PipelineRunResponse>("/api/pipeline/run", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      adapter: job.adapter,
      label: job.name,
      query: job.query,
      target: job.target,
      sourceId: job.sourceId,
      limit: job.config.limit,
    }),
  });
}

export async function synthesizeAssistantAnswer(payload: AssistantRequest) {
  return readJson<RetrievalResult>("/api/assistant/respond", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  }, {
    timeoutMs: 20000,
    timeoutLabel: "Assistant response",
  });
}

export async function getStreamBotHealth() {
  return readJson<Record<string, unknown>>("/api/stream-bot/health", undefined, {
    timeoutMs: 5000,
    timeoutLabel: "Stream bot health",
  });
}

export async function getStreamBotState() {
  return readJson<{ ok: boolean; state: StreamBotDashboardState; kick: Record<string, unknown> }>(
    "/api/stream-bot/state",
    undefined,
    {
      timeoutMs: 6000,
      timeoutLabel: "Stream bot state",
    },
  );
}

export async function getStreamBotEvents(limit = 80) {
  return readJson<{ ok: boolean; events: StreamBotEventRecord[] }>(`/api/stream-bot/events?limit=${limit}`);
}

export async function queueStreamBotCommand(type: string, payload: Record<string, unknown> = {}) {
  return readJson<{ ok: boolean; command: StreamBotCommandRecord }>("/api/stream-bot/commands", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({ type, payload }),
  });
}

export async function createKickOAuthUrl() {
  return readJson<{ ok: boolean; url: string; state: string }>("/api/stream-bot/kick/oauth/start");
}

export async function syncKickSubscriptions(payload: {
  broadcasterUserId: number;
  webhookUrl: string;
}) {
  return readJson<{ ok: boolean; result: unknown }>("/api/stream-bot/kick/subscriptions/sync", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export async function injectMockStreamBotMessage(payload: { user: string; message: string }) {
  return readJson<{ ok: boolean; command: StreamBotCommandRecord }>("/api/stream-bot/ingest/mock", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}
