import { generateAssistantAnswer } from "../../server/assistant-provider.mjs";

function localConfidence(citations) {
  if (!citations?.length) return 0.12;
  return Math.max(0.22, Math.min(0.88, 0.22 + citations.length * 0.12));
}

function buildRequestId() {
  return `assistant-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function parseBody(body) {
  if (!body) return {};
  if (typeof body === "string") {
    try {
      return JSON.parse(body);
    } catch {
      return {};
    }
  }
  return body;
}

function summarizeBody(body) {
  return {
    answerStyle: body.answerStyle ?? "unknown",
    groundingMode: body.groundingMode ?? "grounded",
    scopeLabel: body.scopeLabel ?? "Site scope",
    searchedCorporaCount: Array.isArray(body.searchedCorpora) ? body.searchedCorpora.length : 0,
    searchedCorpora: Array.isArray(body.searchedCorpora) ? body.searchedCorpora : [],
    citationsCount: Array.isArray(body.citations) ? body.citations.length : 0,
    passagesCount: Array.isArray(body.passages) ? body.passages.length : 0,
    queryLength: typeof body.query === "string" ? body.query.trim().length : 0,
  };
}

function summarizeResponseQuality({ body, providerResult, confidence, usedFallback }) {
  const answer = typeof providerResult.answer === "string" ? providerResult.answer.trim() : "";
  const answerWordCount = answer ? answer.split(/\s+/).filter(Boolean).length : 0;
  const answerSentenceCount = answer ? answer.split(/[.!?]+/).filter((part) => part.trim().length > 0).length : 0;
  const citationsCount = Array.isArray(body.citations) ? body.citations.length : 0;
  const passagesCount = Array.isArray(body.passages) ? body.passages.length : 0;
  const groundingMode = body.groundingMode ?? "grounded";

  let qualityBand = "weak";
  if (!answer.length) {
    qualityBand = "empty";
  } else if (usedFallback) {
    qualityBand = "provider-fallback";
  } else if (groundingMode === "general-fallback") {
    qualityBand = "general-model";
  } else if (citationsCount > 0 && passagesCount > 0 && confidence >= 0.34) {
    qualityBand = "grounded-strong";
  } else if (citationsCount > 0 || passagesCount > 0) {
    qualityBand = "grounded-light";
  }

  return {
    qualityBand,
    answerLength: answer.length,
    answerWordCount,
    answerSentenceCount,
    citationsCount,
    passagesCount,
    hasProviderError: Boolean(providerResult.error),
    usedFallback,
    groundingMode,
  };
}

function logAssistantEvent(level, event, payload) {
  const line = JSON.stringify({
    event,
    ...payload,
  });

  if (level === "error") {
    console.error(line);
    return;
  }

  console.info(line);
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const requestId = buildRequestId();
  const startedAt = Date.now();

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    logAssistantEvent("info", "assistant.respond.method_not_allowed", {
      requestId,
      method: req.method ?? "unknown",
      statusCode: 405,
      durationMs: Date.now() - startedAt,
    });
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = parseBody(req.body);
    const requestSummary = summarizeBody(body);
    logAssistantEvent("info", "assistant.respond.received", {
      requestId,
      method: req.method,
      ...requestSummary,
    });

    const providerResult = await generateAssistantAnswer(body);
    const durationMs = Date.now() - startedAt;
    const usedFallback = typeof providerResult.provider === "string" && providerResult.provider.endsWith("-fallback");
    const responseConfidence = localConfidence(body.citations);
    const responseQuality = summarizeResponseQuality({
      body,
      providerResult,
      confidence: responseConfidence,
      usedFallback,
    });

    logAssistantEvent("info", "assistant.respond.completed", {
      requestId,
      method: req.method,
      statusCode: 200,
      durationMs,
      provider: providerResult.provider ?? "unknown",
      providerError: providerResult.error ?? null,
      usedFallback,
      confidence: responseConfidence,
      ...requestSummary,
    });
    logAssistantEvent("info", "assistant.respond.quality", {
      requestId,
      method: req.method,
      provider: providerResult.provider ?? "unknown",
      confidence: responseConfidence,
      durationMs,
      ...responseQuality,
    });

    return res.status(200).json({
      answer: providerResult.answer,
      citations: body.citations ?? [],
      confidence: responseConfidence,
      scopeLabel: body.scopeLabel || "Site scope",
      searchedCorpora: body.searchedCorpora ?? [],
      passages: body.passages ?? [],
      provider: providerResult.provider,
      providerError: providerResult.error,
    });
  } catch (error) {
    logAssistantEvent("error", "assistant.respond.failed", {
      requestId,
      method: req.method,
      statusCode: 500,
      durationMs: Date.now() - startedAt,
      error: error instanceof Error ? error.message : "Unexpected server error.",
    });
    return res.status(500).json({
      error: error instanceof Error ? error.message : "Unexpected server error.",
    });
  }
}
