const DEFAULT_ASSISTANT_TIMEOUT_MS = 15000;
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

function getProviderMode() {
  const mode = process.env.RV_ASSISTANT_PROVIDER || "ollama";
  if (mode === "ollama" || mode === "openai-compatible") {
    return mode;
  }
  return "mock";
}

export function getAssistantTimeoutMs() {
  const parsed = Number(process.env.RV_ASSISTANT_TIMEOUT_MS);
  if (Number.isFinite(parsed) && parsed >= 1000) {
    return Math.round(parsed);
  }
  return DEFAULT_ASSISTANT_TIMEOUT_MS;
}

function createTimeoutError(timeoutMs) {
  const error = new Error(`Provider request timed out after ${timeoutMs} ms.`);
  error.name = "TimeoutError";
  return error;
}

function normalizeProviderError(error, timeoutMs) {
  if (error instanceof Error) {
    if (error.name === "TimeoutError") {
      return error;
    }

    if (error.name === "AbortError") {
      return createTimeoutError(timeoutMs);
    }
  }

  return error instanceof Error ? error : new Error("Provider request failed.");
}

async function fetchWithTimeout(url, init, timeoutMs = getAssistantTimeoutMs()) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } catch (error) {
    throw normalizeProviderError(error, timeoutMs);
  } finally {
    clearTimeout(timeoutId);
  }
}

export function getProviderHealth() {
  const mode = getProviderMode();
  const timeoutMs = getAssistantTimeoutMs();
  if (mode === "ollama") {
    return {
      mode,
      configured: Boolean(process.env.OLLAMA_MODEL),
      model: process.env.OLLAMA_MODEL,
      timeoutMs,
    };
  }

  if (mode === "openai-compatible") {
    return {
      mode,
      configured: Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL),
      model: process.env.OPENAI_MODEL,
      timeoutMs,
    };
  }

  return {
    mode: "mock",
    configured: true,
    model: "mock",
    timeoutMs,
  };
}

function buildPrompt(input) {
  const citationLabels = input.citations.map((citation, index) => `${index + 1}. ${citation.label}`);
  const medicalGuardrailActive = MEDICAL_GUARDRAIL_PATTERNS.some((pattern) => pattern.test(input.query ?? ""));
  const medicalInstruction = medicalGuardrailActive
    ? "The user appears to be asking for medical, diagnostic, dosing, or treatment-style guidance. Do not tell them what they personally should take or do. Reframe educationally and end with a short 'Guardrail:' sentence."
    : "Keep the answer educational only and avoid personal dosing, treatment, or diagnostic instructions.";

  if (input.groundingMode === "general-fallback") {
    return [
      "You are the Peptipedia assistant.",
      "This is a public peptide, PED, bodybuilding, bloodwork, and performance research site.",
      "You may answer broad general questions when the local site corpus does not contain enough matching passages.",
      "Be concise, direct, practical, and clear about uncertainty.",
      "Do not provide medical advice, diagnosis, prescribing, or procurement guidance.",
      "Never provide personal dosing, treatment, or start/stop instructions.",
      medicalInstruction,
      "State clearly that this answer is general model knowledge rather than grounded in the current site corpus.",
      `User question: ${input.query}`,
      "Write a direct answer, then end with a short 'Grounding:' sentence and, when health-related, a short 'Guardrail:' sentence.",
    ].join("\n");
  }

  return [
    "You are the Peptipedia assistant.",
    "Answer from the provided grounded passages first.",
    "Be concise, structured, and explicit about uncertainty.",
    "Do not provide medical advice, diagnosis, prescribing, or procurement guidance.",
    "Never provide personal dosing, treatment, or start/stop instructions.",
    medicalInstruction,
    `Active answer style: ${input.answerStyle}.`,
    `Scope: ${input.scopeLabel}.`,
    `Searched corpora: ${input.searchedCorpora.join(", ")}.`,
    citationLabels.length ? `Citation labels: ${citationLabels.join(" | ")}.` : "No citations available.",
    "Grounded passages:",
    ...input.passages.map((passage, index) => `[${index + 1}] ${passage}`),
    `User question: ${input.query}`,
    "Write a direct answer, then end with a short 'Uncertainty:' sentence and, when health-related, a short 'Guardrail:' sentence.",
  ].join("\n");
}

function buildMockAnswer(input) {
  const body = input.passages.length
    ? input.passages.join(" ")
    : "No grounded passages were available from the selected local scope.";

  return {
    answer: `${body} Uncertainty: This answer is limited to the retrieved local material and may miss better evidence outside the active scope.`,
    provider: "mock",
  };
}

function buildFallbackResult(input, mode, kind, errorMessage) {
  return {
    ...buildMockAnswer(input),
    provider: mode === "mock" ? "mock" : `${mode}-fallback`,
    error: errorMessage,
    fallbackActive: true,
    fallbackKind: kind,
  };
}

async function callOllama(input) {
  const baseUrl = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";
  const model = process.env.OLLAMA_MODEL;
  const timeoutMs = getAssistantTimeoutMs();
  if (!model) {
    throw new Error("OLLAMA_MODEL is not configured.");
  }

  const response = await fetchWithTimeout(`${baseUrl.replace(/\/$/, "")}/api/chat`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      stream: false,
      messages: [
        {
          role: "system",
          content:
            input.groundingMode === "general-fallback"
              ? "You are a local open-source assistant for a peptide and performance knowledge site. You may answer broadly from general knowledge when the local corpus has no matching evidence. Avoid medical advice and procurement guidance."
              : "You are a grounded research assistant. Use the supplied passages first, keep uncertainty visible, and avoid procurement advice or overconfident medical claims.",
        },
        {
          role: "user",
          content: buildPrompt(input),
        },
      ],
    }),
  }, timeoutMs);

  if (!response.ok) {
    throw new Error(`Ollama request failed with status ${response.status}.`);
  }

  const payload = await response.json();
  return {
    answer: payload.message?.content?.trim() || buildMockAnswer(input).answer,
    provider: `ollama:${model}`,
    fallbackActive: false,
  };
}

async function callOpenAiCompatible(input) {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;
  const baseUrl = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
  const timeoutMs = getAssistantTimeoutMs();

  if (!apiKey || !model) {
    throw new Error("OPENAI_API_KEY and OPENAI_MODEL are required for openai-compatible mode.");
  }

  const response = await fetchWithTimeout(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content:
            input.groundingMode === "general-fallback"
              ? "You are a local assistant for a peptide and performance knowledge site. You may answer from general knowledge when the local corpus has no matching evidence. Avoid medical advice and procurement guidance."
              : "You are a grounded research assistant. Use the supplied passages first, keep uncertainty visible, and avoid medical advice and procurement guidance.",
        },
        {
          role: "user",
          content: buildPrompt(input),
        },
      ],
    }),
  }, timeoutMs);

  if (!response.ok) {
    throw new Error(`OpenAI-compatible request failed with status ${response.status}.`);
  }

  const payload = await response.json();
  return {
    answer: payload.choices?.[0]?.message?.content?.trim() || buildMockAnswer(input).answer,
    provider: `openai-compatible:${model}`,
    fallbackActive: false,
  };
}

export async function generateAssistantAnswer(input) {
  const mode = getProviderMode();

  try {
    if (mode === "ollama") {
      return await callOllama(input);
    }

    if (mode === "openai-compatible") {
      return await callOpenAiCompatible(input);
    }
  } catch (error) {
    const normalizedError = normalizeProviderError(error, getAssistantTimeoutMs());
    return buildFallbackResult(input, mode, "provider-error", normalizedError.message);
  }

  return buildFallbackResult(input, "mock", "mock-only", "Hosted provider is not active.");
}
