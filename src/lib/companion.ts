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
