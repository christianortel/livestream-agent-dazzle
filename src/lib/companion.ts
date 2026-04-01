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

async function readJson<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  const response = await fetch(input, init);
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
  return (await response.json()) as T;
}

export async function getCompanionHealth() {
  return readJson<CompanionHealth>("/api/health");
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
  });
}
