import { generateAssistantAnswer } from "../../server/assistant-provider.mjs";

function localConfidence(citations) {
  if (!citations?.length) return 0.12;
  return Math.max(0.22, Math.min(0.88, 0.22 + citations.length * 0.12));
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

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = parseBody(req.body);
    const providerResult = await generateAssistantAnswer(body);

    return res.status(200).json({
      answer: providerResult.answer,
      citations: body.citations ?? [],
      confidence: localConfidence(body.citations),
      scopeLabel: body.scopeLabel || "Site scope",
      searchedCorpora: body.searchedCorpora ?? [],
      passages: body.passages ?? [],
      provider: providerResult.provider,
      providerError: providerResult.error,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : "Unexpected server error.",
    });
  }
}
