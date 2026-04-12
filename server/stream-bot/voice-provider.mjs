const CARTESIA_BASE_URL = (process.env.CARTESIA_BASE_URL || "https://api.cartesia.ai").replace(/\/$/, "");
const CARTESIA_VERSION = process.env.CARTESIA_VERSION || "2025-04-16";
const CARTESIA_API_KEY = process.env.CARTESIA_API_KEY || "";
const CARTESIA_MODEL_ID = process.env.CARTESIA_MODEL_ID || "sonic-2";
const CARTESIA_DEFAULT_VOICE_ID =
  process.env.CARTESIA_VOICE_ID || "694f9389-aac1-45b6-b726-9d9369183238";

export const VOICE_PROVIDERS = {
  BROWSER_STAGE: "browser-stage",
  CARTESIA_BYTES: "cartesia-bytes",
};

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(value || "").trim(),
  );
}

function toBase64(buffer) {
  return Buffer.from(buffer).toString("base64");
}

export function normalizeVoiceProvider(value) {
  if (String(value || "").trim().toLowerCase() === VOICE_PROVIDERS.CARTESIA_BYTES) {
    return VOICE_PROVIDERS.CARTESIA_BYTES;
  }
  return VOICE_PROVIDERS.BROWSER_STAGE;
}

export function getVoiceProviderHealth() {
  return {
    defaultProvider: normalizeVoiceProvider(process.env.STREAM_VOICE_PROVIDER),
    browserStage: {
      available: true,
      mode: "stage-runtime",
    },
    cartesiaBytes: {
      configured: Boolean(CARTESIA_API_KEY),
      modelId: CARTESIA_MODEL_ID,
      version: CARTESIA_VERSION,
      defaultVoiceId: CARTESIA_DEFAULT_VOICE_ID,
      baseUrl: CARTESIA_BASE_URL,
    },
  };
}

export async function synthesizeProviderVoice(payload = {}) {
  const provider = normalizeVoiceProvider(payload.provider);
  if (provider !== VOICE_PROVIDERS.CARTESIA_BYTES) {
    return {
      ok: false,
      provider,
      status: "unsupported-provider",
      error: `Provider ${provider} is not server-backed.`,
    };
  }

  if (!CARTESIA_API_KEY) {
    return {
      ok: false,
      provider,
      status: "not-configured",
      error: "CARTESIA_API_KEY is not configured.",
    };
  }

  const transcript = String(payload.text || "").trim();
  if (!transcript) {
    return {
      ok: false,
      provider,
      status: "missing-text",
      error: "Text is required for synthesis.",
    };
  }

  const voiceId = isUuid(payload.preferredVoice) ? String(payload.preferredVoice) : CARTESIA_DEFAULT_VOICE_ID;
  const startedAt = Date.now();
  const response = await fetch(`${CARTESIA_BASE_URL}/tts/bytes`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${CARTESIA_API_KEY}`,
      "Cartesia-Version": CARTESIA_VERSION,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model_id: CARTESIA_MODEL_ID,
      transcript,
      voice: {
        mode: "id",
        id: voiceId,
      },
      output_format: {
        container: "mp3",
        sample_rate: 44100,
        bit_rate: 128000,
      },
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Cartesia bytes failed with ${response.status}${body ? `: ${body.slice(0, 200)}` : ""}`);
  }

  const audioBuffer = await response.arrayBuffer();
  return {
    ok: true,
    provider,
    status: "ready",
    audioDataUrl: `data:audio/mpeg;base64,${toBase64(audioBuffer)}`,
    audioMimeType: "audio/mpeg",
    modelId: CARTESIA_MODEL_ID,
    voiceId,
    durationMs: Date.now() - startedAt,
  };
}
