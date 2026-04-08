import { generateAssistantAnswer } from "../../server/assistant-provider.mjs";

const DEFAULT_ASSISTANT_RATE_LIMIT_WINDOW_MS = 60_000;
const DEFAULT_ASSISTANT_RATE_LIMIT_MAX_REQUESTS = 8;
const assistantRateLimitStore = new Map();
const MEDICAL_GUARDRAIL_PATTERNS = [
  /\bshould i\b/i,
  /\bwhat should i do\b/i,
  /\bdiagnos(?:e|is|ing)\b/i,
  /\btreat(?:ment|ing)?\b/i,
  /\bcure\b/i,
  /\bprescrib(?:e|ing)\b/i,
  /\bdose|dosage|protocol|cycle|stack|pct\b/i,
  /\binject|injection|mg\b|mcg\b|\biu\b/i,
  /\bbloodwork|labs?|estradiol|estrogen|fertility|thyroid|insulin|glucose\b/i,
  /\bside effect|gyno|blood pressure|cholesterol|liver|kidney\b/i,
];

function localConfidence(citations) {
  if (!citations?.length) return 0.12;
  return Math.max(0.22, Math.min(0.88, 0.22 + citations.length * 0.12));
}

function buildRequestId() {
  return `assistant-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function getAssistantRateLimitWindowMs() {
  const parsed = Number(process.env.RV_ASSISTANT_RATE_LIMIT_WINDOW_MS);
  if (Number.isFinite(parsed) && parsed >= 1000) {
    return Math.round(parsed);
  }
  return DEFAULT_ASSISTANT_RATE_LIMIT_WINDOW_MS;
}

function getAssistantRateLimitMaxRequests() {
  const parsed = Number(process.env.RV_ASSISTANT_RATE_LIMIT_MAX_REQUESTS);
  if (Number.isFinite(parsed) && parsed >= 1) {
    return Math.round(parsed);
  }
  return DEFAULT_ASSISTANT_RATE_LIMIT_MAX_REQUESTS;
}

function getClientKey(req) {
  const forwardedFor = req.headers?.["x-forwarded-for"];
  if (typeof forwardedFor === "string" && forwardedFor.trim()) {
    return forwardedFor.split(",")[0].trim();
  }

  const realIp = req.headers?.["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) {
    return realIp.trim();
  }

  const socketAddress = req.socket?.remoteAddress;
  if (typeof socketAddress === "string" && socketAddress.trim()) {
    return socketAddress.trim();
  }

  return "unknown-client";
}

function consumeAssistantRateLimit(key, now = Date.now()) {
  const windowMs = getAssistantRateLimitWindowMs();
  const maxRequests = getAssistantRateLimitMaxRequests();
  const windowStart = now - windowMs;
  const current = assistantRateLimitStore.get(key);
  const recentTimestamps = (current?.timestamps ?? []).filter((timestamp) => timestamp > windowStart);
  const remainingBeforeConsume = Math.max(0, maxRequests - recentTimestamps.length);

  if (recentTimestamps.length >= maxRequests) {
    const retryAfterMs = Math.max(0, windowMs - (now - recentTimestamps[0]));
    return {
      allowed: false,
      limit: maxRequests,
      remaining: 0,
      resetAt: recentTimestamps[0] + windowMs,
      retryAfterMs,
      windowMs,
    };
  }

  recentTimestamps.push(now);
  assistantRateLimitStore.set(key, { timestamps: recentTimestamps });

  if (assistantRateLimitStore.size > 5000) {
    for (const [entryKey, entryValue] of assistantRateLimitStore.entries()) {
      const nextTimestamps = entryValue.timestamps.filter((timestamp) => timestamp > windowStart);
      if (!nextTimestamps.length) {
        assistantRateLimitStore.delete(entryKey);
      } else if (nextTimestamps.length !== entryValue.timestamps.length) {
        assistantRateLimitStore.set(entryKey, { timestamps: nextTimestamps });
      }
    }
  }

  return {
    allowed: true,
    limit: maxRequests,
    remaining: Math.max(0, remainingBeforeConsume - 1),
    resetAt: now + windowMs,
    retryAfterMs: 0,
    windowMs,
  };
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
    sourcePriorityMode: body.sourcePriorityMode ?? "none",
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

function getCitationOriginLabel(entityType) {
  if (entityType === "article") return "Article";
  if (entityType === "document") return "Guide";
  if (entityType === "transcript") return "Transcript";
  if (entityType === "peptide") return "Compound";
  if (entityType === "note") return "Note";
  return entityType;
}

function getCitationConfidenceTier(citation, hitCount) {
  let score = 0;

  if (citation.provenance === "citation") score += 2;
  if (citation.sourceId) score += 1;
  if (citation.section || citation.page || citation.timestamp) score += 1;
  if (hitCount >= 2) score += 1;

  if (score >= 4) {
    return {
      tier: "high",
      label: "High confidence citation",
    };
  }

  if (score >= 2) {
    return {
      tier: "medium",
      label: "Moderate confidence citation",
    };
  }

  return {
    tier: "low",
    label: "Low confidence citation",
  };
}

function buildCitationGroups(citations) {
  const grouped = new Map();

  for (const citation of Array.isArray(citations) ? citations : []) {
    const key = [
      citation.entityType,
      citation.entityId,
      citation.label,
      citation.section ?? "",
      citation.page ?? "",
      citation.pageEnd ?? "",
      citation.timestamp ?? "",
      citation.provenance ?? "",
      citation.excerpt,
    ].join("|");
    const existing = grouped.get(key);
    if (existing) {
      existing.hitCount += 1;
      const confidence = getCitationConfidenceTier(citation, existing.hitCount);
      existing.confidenceTier = confidence.tier;
      existing.confidenceLabel = confidence.label;
      continue;
    }

    const confidence = getCitationConfidenceTier(citation, 1);
    grouped.set(key, {
      id: key,
      entityType: citation.entityType,
      entityId: citation.entityId,
      sourceId: citation.sourceId,
      label: citation.label,
      excerpt: citation.excerpt,
      url: citation.url,
      section: citation.section,
      page: citation.page,
      pageEnd: citation.pageEnd,
      timestamp: citation.timestamp,
      provenance: citation.provenance ?? "fallback-chunk",
      hitCount: 1,
      originLabel: getCitationOriginLabel(citation.entityType),
      confidenceTier: confidence.tier,
      confidenceLabel: confidence.label,
    });
  }

  return [...grouped.values()];
}

function uniqueStrings(values) {
  return [...new Set(values.filter((value) => typeof value === "string" && value.trim().length > 0))];
}

function buildFallbackWarning(providerResult, groundingMode) {
  if (!providerResult.fallbackActive) {
    if (groundingMode === "general-fallback") {
      return "No matching site evidence was found. This answer comes from the configured model's general knowledge.";
    }
    return null;
  }

  if (providerResult.fallbackKind === "mock-only") {
    return "Hosted AI provider is not active. Returned a local fallback answer only.";
  }

  if (groundingMode === "general-fallback") {
    return "AI provider failed. Returned a local fallback answer instead of a hosted model answer.";
  }

  return "AI provider failed. Returned a local fallback answer built from retrieved passages.";
}

function getResponseConfidence(body, providerResult) {
  const baseConfidence = localConfidence(body.citations);
  if (providerResult.fallbackActive) {
    if ((body.groundingMode ?? "grounded") === "general-fallback") {
      return 0.08;
    }
    return Math.min(baseConfidence, 0.18);
  }
  return baseConfidence;
}

function getMedicalGuardrailState(query) {
  const normalizedQuery = typeof query === "string" ? query : "";
  const active = MEDICAL_GUARDRAIL_PATTERNS.some((pattern) => pattern.test(normalizedQuery));
  if (!active) {
    return {
      active: false,
      mode: "standard",
      warning: null,
      suffix: null,
    };
  }

  return {
    active: true,
    mode: "medical-educational",
    warning:
      "Educational only, not medical advice or a personal dosing, treatment, or diagnostic recommendation.",
    suffix:
      " Guardrail: Educational only, not medical advice or a personal dosing, treatment, or diagnostic recommendation.",
  };
}

function appendGuardrailSuffix(answer, guardrailState) {
  const normalized = typeof answer === "string" ? answer.trim() : "";
  if (!guardrailState.active) {
    return normalized;
  }
  if (!normalized) {
    return guardrailState.warning;
  }
  if (normalized.includes("Guardrail:")) {
    return normalized;
  }
  return `${normalized}${guardrailState.suffix}`;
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
    const clientKey = getClientKey(req);
    const rateLimit = consumeAssistantRateLimit(clientKey, startedAt);
    res.setHeader("X-RateLimit-Limit", String(rateLimit.limit));
    res.setHeader("X-RateLimit-Remaining", String(rateLimit.remaining));
    res.setHeader("X-RateLimit-Reset", String(Math.ceil(rateLimit.resetAt / 1000)));

    if (!rateLimit.allowed) {
      const retryAfterSeconds = Math.max(1, Math.ceil(rateLimit.retryAfterMs / 1000));
      res.setHeader("Retry-After", String(retryAfterSeconds));
      logAssistantEvent("info", "assistant.respond.rate_limited", {
        requestId,
        method: req.method,
        statusCode: 429,
        durationMs: Date.now() - startedAt,
        clientKey,
        limit: rateLimit.limit,
        windowMs: rateLimit.windowMs,
        retryAfterMs: rateLimit.retryAfterMs,
      });
      return res.status(429).json({
        error: "Too many assistant requests. Please wait and try again.",
      });
    }

    const body = parseBody(req.body);
    const guardrailState = getMedicalGuardrailState(body.query);
    const requestSummary = summarizeBody(body);
    logAssistantEvent("info", "assistant.respond.received", {
      requestId,
      method: req.method,
      clientKey,
      guardrailMode: guardrailState.mode,
      ...requestSummary,
    });

    const providerResult = await generateAssistantAnswer(body);
    const durationMs = Date.now() - startedAt;
    const usedFallback = Boolean(providerResult.fallbackActive);
    const responseConfidence = guardrailState.active
      ? Math.min(getResponseConfidence(body, providerResult), 0.62)
      : getResponseConfidence(body, providerResult);
    const fallbackWarning = buildFallbackWarning(providerResult, body.groundingMode ?? "grounded");
    const retrievalWarnings = uniqueStrings([
      guardrailState.warning,
      fallbackWarning,
      ...(Array.isArray(body.retrievalWarnings) ? body.retrievalWarnings : []),
    ]);
    const citationGroups = buildCitationGroups(body.citations ?? []);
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
      clientKey,
      provider: providerResult.provider ?? "unknown",
      providerError: providerResult.error ?? null,
      usedFallback,
      fallbackKind: providerResult.fallbackKind ?? null,
      fallbackWarning,
      guardrailMode: guardrailState.mode,
      confidence: responseConfidence,
      ...requestSummary,
    });
    logAssistantEvent("info", "assistant.respond.quality", {
      requestId,
      method: req.method,
      clientKey,
      provider: providerResult.provider ?? "unknown",
      confidence: responseConfidence,
      durationMs,
      fallbackKind: providerResult.fallbackKind ?? null,
      citationGroupCount: citationGroups.length,
      guardrailMode: guardrailState.mode,
      ...responseQuality,
    });

    res.setHeader("X-Assistant-Fallback", usedFallback ? "1" : "0");
    if (providerResult.fallbackKind) {
      res.setHeader("X-Assistant-Fallback-Kind", providerResult.fallbackKind);
    }
    if (guardrailState.active) {
      res.setHeader("X-Assistant-Guardrail", guardrailState.mode);
    }

    return res.status(200).json({
      answer: appendGuardrailSuffix(providerResult.answer, guardrailState),
      citations: body.citations ?? [],
      confidence: responseConfidence,
      scopeLabel: body.scopeLabel || "Site scope",
      searchedCorpora: body.searchedCorpora ?? [],
      passages: body.passages ?? [],
      retrievalWarnings,
      citationGroups,
      sourcePriorityMode: body.sourcePriorityMode,
      sourcePrioritySummary: Array.isArray(body.sourcePrioritySummary) ? body.sourcePrioritySummary : [],
      provider: providerResult.provider,
      providerError: providerResult.error,
      fallbackActive: usedFallback,
      fallbackKind: providerResult.fallbackKind,
      guardrailMode: guardrailState.mode,
    });
  } catch (error) {
    logAssistantEvent("error", "assistant.respond.failed", {
      requestId,
      method: req.method,
      statusCode: 500,
      durationMs: Date.now() - startedAt,
      clientKey: getClientKey(req),
      error: error instanceof Error ? error.message : "Unexpected server error.",
    });
    return res.status(500).json({
      error: error instanceof Error ? error.message : "Unexpected server error.",
    });
  }
}
