function getProviderMode() {
  const mode = process.env.RV_ASSISTANT_PROVIDER || "mock";
  if (mode === "ollama" || mode === "openai-compatible") {
    return mode;
  }
  return "mock";
}

export function getProviderHealth() {
  const mode = getProviderMode();
  if (mode === "ollama") {
    return {
      mode,
      configured: Boolean(process.env.OLLAMA_MODEL),
    };
  }

  if (mode === "openai-compatible") {
    return {
      mode,
      configured: Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL),
    };
  }

  return {
    mode: "mock",
    configured: true,
  };
}

function buildPrompt(input) {
  const citationLabels = input.citations.map((citation, index) => `${index + 1}. ${citation.label}`);

  return [
    "You are a local research workstation assistant.",
    "Answer only from the provided grounded passages.",
    "Be concise, structured, and explicit about uncertainty.",
    "Do not provide medical advice or procurement guidance.",
    `Active answer style: ${input.answerStyle}.`,
    `Scope: ${input.scopeLabel}.`,
    `Searched corpora: ${input.searchedCorpora.join(", ")}.`,
    citationLabels.length ? `Citation labels: ${citationLabels.join(" | ")}.` : "No citations available.",
    "Grounded passages:",
    ...input.passages.map((passage, index) => `[${index + 1}] ${passage}`),
    `User question: ${input.query}`,
    "Write a direct answer, then end with a short 'Uncertainty:' sentence.",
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

async function callOllama(input) {
  const baseUrl = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";
  const model = process.env.OLLAMA_MODEL;
  if (!model) {
    throw new Error("OLLAMA_MODEL is not configured.");
  }

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/chat`, {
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
            "You are a grounded research assistant. Only use the supplied passages. Avoid procurement advice. Keep medical certainty modest.",
        },
        {
          role: "user",
          content: buildPrompt(input),
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama request failed with status ${response.status}.`);
  }

  const payload = await response.json();
  return {
    answer: payload.message?.content?.trim() || buildMockAnswer(input).answer,
    provider: `ollama:${model}`,
  };
}

async function callOpenAiCompatible(input) {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;
  const baseUrl = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";

  if (!apiKey || !model) {
    throw new Error("OPENAI_API_KEY and OPENAI_MODEL are required for openai-compatible mode.");
  }

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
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
            "You are a grounded research assistant. Answer only from the supplied passages. Avoid medical advice and procurement guidance.",
        },
        {
          role: "user",
          content: buildPrompt(input),
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI-compatible request failed with status ${response.status}.`);
  }

  const payload = await response.json();
  return {
    answer: payload.choices?.[0]?.message?.content?.trim() || buildMockAnswer(input).answer,
    provider: `openai-compatible:${model}`,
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
    return {
      ...buildMockAnswer(input),
      provider: `${mode}-fallback`,
      error: error instanceof Error ? error.message : "Provider request failed.",
    };
  }

  return buildMockAnswer(input);
}
