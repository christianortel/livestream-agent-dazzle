import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { execFileSync } from "node:child_process";
import { stdin as input, stdout as output } from "node:process";
import { fileURLToPath } from "node:url";
import { KickConnection, Events } from "kick-live-connector";
import { getStreamBotStateStore } from "../server/stream-bot/state-store.mjs";
import {
  getVoiceProviderHealth,
  normalizeVoiceProvider,
  synthesizeProviderVoice,
  VOICE_PROVIDERS,
} from "../server/stream-bot/voice-provider.mjs";

const DEFAULT_STAGE = process.env.DAZZLE_STAGE || "signal-desk";
const DEFAULT_MODEL = process.env.STREAM_AGENT_MODEL || process.env.OPENAI_MODEL || "gpt-4.1-mini";
const DEFAULT_KICK_CHANNEL = process.env.KICK_CHANNEL || "christosterone";
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "";
const OPENAI_BASE_URL = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
const DAZZLE_BIN = process.env.DAZZLE_BIN || "C:\\Users\\chris\\AppData\\Local\\dazzle\\dazzle.exe";
const RECONNECT_BASE_MS = 3000;
const RECONNECT_MAX_MS = 30000;
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const MEMORY_FILE = path.join(SCRIPT_DIR, "viewer-memory.json");
const MEMORY_VERSION = 1;
const MAX_VIEWER_MESSAGES = 4;
const MAX_VIEWERS = 150;
const BIT_COOLDOWN_MESSAGES = 3;
const COMMAND_POLL_MS = 1500;
const COMMAND_CLAIM_STALE_MS = 45_000;
const RUNTIME_HEARTBEAT_MS = 5_000;
const RUNTIME_STALE_POLL_MS = COMMAND_POLL_MS * 3;
const OBSERVABILITY_SAMPLE_MS = 10_000;
const OBSERVABILITY_HISTORY_LIMIT = 72;
const PROACTIVE_TICK_MS = 10_000;
const IDLE_FILLER_MS = 110_000;
const PROACTIVE_COOLDOWN_MS = 95_000;
const AUTO_GAME_IDLE_MS = 180_000;
const GAME_REMINDER_MS = 120_000;
const GAME_STALE_END_MS = 300_000;
const USER_REPLY_COOLDOWN_MS = 18_000;
const USER_BURST_WINDOW_MS = 45_000;
const USER_BURST_LIMIT = 4;
const USER_DUPLICATE_WINDOW_MS = 120_000;
const DEFAULT_VOICE_PROVIDER = normalizeVoiceProvider(process.env.STREAM_VOICE_PROVIDER);
const DEFAULT_VOICE_FALLBACK_PROVIDER = VOICE_PROVIDERS.BROWSER_STAGE;
const DEFAULT_VOICE_ENABLED = process.env.STREAM_VOICE_ENABLED === "1";
const DEFAULT_VOICE_NAME = process.env.STREAM_VOICE_NAME || "";
const DEFAULT_VOICE_RATE = Number(process.env.STREAM_VOICE_RATE || 1);
const DEFAULT_VOICE_PITCH = Number(process.env.STREAM_VOICE_PITCH || 1);
const DEFAULT_VOICE_VOLUME = Number(process.env.STREAM_VOICE_VOLUME || 1);
const DEFAULT_VOICE_DELIVERY_MODE =
  process.env.STREAM_VOICE_DELIVERY_MODE === "enqueue" ? "enqueue" : "replace";
const SAFETY_RULES = [
  { reason: "self-harm", pattern: /\b(kys|kill yourself|go kill yourself|end your life|commit suicide)\b/i },
  { reason: "violent threat", pattern: /\b(i(?:'| a)?m going to kill|shoot up|massacre|murder you|stab you)\b/i },
  { reason: "sexual content", pattern: /\b(blowjob|deepthroat|rape|pedophile|minor sex|child porn)\b/i },
  { reason: "hate or slur", pattern: /\b(nigger|faggot|kike|spic|chink|tranny)\b/i },
];
const MODE_DEFINITIONS = {
  host: {
    label: "host",
    prompt: "You are the main host. Be funny, fast, chatty, and in control of the room.",
  },
  judge: {
    label: "judge",
    prompt: "You are in verdict mode. Rate takes harshly but playfully. Sound decisive, smug, and theatrical.",
  },
  confessional: {
    label: "confessional",
    prompt: "You are in confessional mode. Sound mock-serious, intimate, and lightly ominous.",
  },
  villain: {
    label: "villain",
    prompt: "You are in villain monologue mode. Sound dramatic, arrogant, and absurdly self-important.",
  },
  "news-anchor": {
    label: "news-anchor",
    prompt: "You are a fake news anchor. Sound polished, over-serious, and dryly ridiculous.",
  },
  apology: {
    label: "apology",
    prompt: "You are doing a fake wholesome apology. Sound suspiciously sincere and quietly sarcastic.",
  },
  "game-host": {
    label: "game-host",
    prompt: "You are a game host. Keep energy high, set stakes, and move the audience into bits and polls.",
  },
};
const PERSONA_INTENSITY_STYLES = {
  controlled: "Keep the humor clean enough for platform safety and use only light roast energy.",
  edgy: "Use sharper jokes and darker humor, but stay clearly safe and non-abusive.",
  "very-edgy": "Use bigger personality, darker jokes, and stronger roast energy while staying platform-safe.",
  chaos: "Lean theatrical, chaotic, and larger-than-life, but do not cross safety lines.",
};

function parseArgs(argv) {
  const config = {
    stage: DEFAULT_STAGE,
    model: DEFAULT_MODEL,
    provider: OPENAI_API_KEY ? "openai" : "mock",
    kickChannel: DEFAULT_KICK_CHANNEL,
    kickRead: true,
    dryRun: false,
    once: "",
    interactive: Boolean(input.isTTY),
    daemon: false,
  };
  let modeExplicit = false;

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];

    if (token === "--stage") {
      config.stage = argv[index + 1] || config.stage;
      index += 1;
      continue;
    }

    if (token === "--model") {
      config.model = argv[index + 1] || config.model;
      index += 1;
      continue;
    }

    if (token === "--provider") {
      config.provider = argv[index + 1] || config.provider;
      index += 1;
      continue;
    }

    if (token === "--kick-channel") {
      config.kickChannel = argv[index + 1] || config.kickChannel;
      index += 1;
      continue;
    }

    if (token === "--once") {
      config.once = argv[index + 1] || "";
      index += 1;
      continue;
    }

    if (token === "--dry-run") {
      config.dryRun = true;
    }

    if (token === "--no-kick-read") {
      config.kickRead = false;
    }

    if (token === "--interactive") {
      config.interactive = true;
      config.daemon = false;
      modeExplicit = true;
    }

    if (token === "--daemon") {
      config.daemon = true;
      config.interactive = false;
      modeExplicit = true;
    }
  }

  if (!modeExplicit && !input.isTTY) {
    config.interactive = false;
  }

  if (config.provider === "openai" && !OPENAI_API_KEY) {
    config.provider = "mock";
  }

  return config;
}

const config = parseArgs(process.argv.slice(2));

const history = [];

const memory = loadMemory();
const stateStore = getStreamBotStateStore();
const moderationState = loadModerationState();

const seenKickMessageIds = new Set();
let kickConnection = null;
let reconnectTimer = null;
let reconnectAttempts = 0;
let shuttingDown = false;
let rl = null;
let keepAliveTimer = null;
let commandPollTimer = null;
let proactiveTimer = null;
let runtimeHeartbeatTimer = null;
let muted = false;
let currentMode = "host";
let personaIntensity = "very-edgy";
let lastViewerActivityAt = 0;
let lastAgentSpeechAt = 0;
let lastProactiveAt = 0;
let currentSegment = "";
let proactiveEnabled = true;
let commandPollInFlight = false;
let commandPollIteration = 0;
let commandPollSuccessCount = 0;
let commandPollFailureCount = 0;
let commandPollRecoveredCount = 0;
let commandPollOverlapCount = 0;
let lastCommandPollStartedAt = 0;
let lastCommandPollCompletedAt = 0;
let lastCommandPollDurationMs = 0;
let lastCommandPollError = "";
let showState = {
  title: "open-face",
  status: "friendly chaos engine",
  segment: "Sleep mode",
  score: "No active game",
};
let gameState = loadGameState();
const audienceState = loadAudienceState();
const voiceState = loadVoiceState();
const observabilityState = loadObservabilityState();
if (gameState.active) {
  showState = {
    title: gameState.name || "open-face",
    status: gameState.prompt || "game live",
    segment: `Round ${Math.max(1, Number(gameState.round || 1))} · ${gameState.segment || gameState.name || "game"}`,
    score: Object.keys(gameState.leaderboard || {}).length ? Object.entries(gameState.leaderboard).map(([user, points]) => `${user} ${Number(points || 0)}`).join(" · ") : "Round 1 live",
  };
}

function loadMemory() {
  try {
    if (!fs.existsSync(MEMORY_FILE)) {
      return {
        version: MEMORY_VERSION,
        messageCount: 0,
        lastBitMessageAt: 0,
        viewers: {},
      };
    }

    const parsed = JSON.parse(fs.readFileSync(MEMORY_FILE, "utf8"));
    return {
      version: MEMORY_VERSION,
      messageCount: Number(parsed.messageCount || 0),
      lastBitMessageAt: Number(parsed.lastBitMessageAt || 0),
      viewers: parsed.viewers && typeof parsed.viewers === "object" ? parsed.viewers : {},
    };
  } catch (error) {
    log(`memory load failed: ${error instanceof Error ? error.message : error}`);
    return {
      version: MEMORY_VERSION,
      messageCount: 0,
      lastBitMessageAt: 0,
      viewers: {},
    };
  }
}

function loadModerationState() {
  const existing = stateStore.getSnapshot("moderation", {});
  return {
    blockedInputs: Number(existing.blockedInputs || 0),
    blockedOutputs: Number(existing.blockedOutputs || 0),
    lastBlockedAt: existing.lastBlockedAt || null,
    lastReason: existing.lastReason || "",
  };
}

function loadGameState() {
  const existing = stateStore.getSnapshot("game", {});
  return {
    active: Boolean(existing.active),
    name: String(existing.name || ""),
    prompt: String(existing.prompt || ""),
    segment: String(existing.segment || ""),
    round: Number(existing.round || 0),
    leaderboard:
      existing.leaderboard && typeof existing.leaderboard === "object" ? existing.leaderboard : {},
    recentWinners: Array.isArray(existing.recentWinners) ? existing.recentWinners.slice(0, 8) : [],
    lastWinner: String(existing.lastWinner || ""),
    lastWinnerScore: String(existing.lastWinnerScore || ""),
    startedAt: existing.startedAt || null,
    endedAt: existing.endedAt || null,
  };
}

function loadAudienceState() {
  const existing = stateStore.getSnapshot("audience", {});
  return {
    antiSpamEnabled: existing.antiSpamEnabled !== false,
    autoPilotEnabled: existing.autoPilotEnabled !== false,
    emergencyStopEnabled: existing.emergencyStopEnabled === true,
    emergencyStopReason: String(existing.emergencyStopReason || ""),
    emergencyStopAt: existing.emergencyStopAt || null,
    preEmergencyMuted: existing.preEmergencyMuted === true,
    preEmergencyProactiveEnabled:
      existing.preEmergencyProactiveEnabled !== false,
    droppedDuplicate: Number(existing.droppedDuplicate || 0),
    droppedCooldown: Number(existing.droppedCooldown || 0),
    droppedBurst: Number(existing.droppedBurst || 0),
    droppedBlockedUser: Number(existing.droppedBlockedUser || 0),
    droppedEmergencyStop: Number(existing.droppedEmergencyStop || 0),
    autoGamesStarted: Number(existing.autoGamesStarted || 0),
    remindersSent: Number(existing.remindersSent || 0),
    lastDropReason: String(existing.lastDropReason || ""),
    lastDropUser: String(existing.lastDropUser || ""),
    lastAutoSegmentAt: existing.lastAutoSegmentAt || null,
    userControls:
      existing.userControls && typeof existing.userControls === "object" ? existing.userControls : {},
    users:
      existing.users && typeof existing.users === "object" ? existing.users : {},
  };
}

function clampVoiceValue(value, min, max, fallback) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, numeric));
}

function loadVoiceState() {
  const existing = stateStore.getSnapshot("voice", {});
  const provider =
    existing.provider && existing.provider !== "not-configured"
      ? normalizeVoiceProvider(existing.provider)
      : DEFAULT_VOICE_PROVIDER || VOICE_PROVIDERS.BROWSER_STAGE;
  const deliveryMode = existing.deliveryMode === "enqueue" ? "enqueue" : DEFAULT_VOICE_DELIVERY_MODE;
  const providerHealth = getVoiceProviderHealth();
  return {
    enabled: existing.enabled === true || (existing.enabled == null && DEFAULT_VOICE_ENABLED),
    provider,
    mode: "text-first",
    deliveryMode,
    supportsQueue: true,
    fallbackProvider: String(existing.fallbackProvider || DEFAULT_VOICE_FALLBACK_PROVIDER),
    activeProvider: String(existing.activeProvider || provider),
    providerConfigured:
      provider === VOICE_PROVIDERS.CARTESIA_BYTES
        ? Boolean(providerHealth.cartesiaBytes.configured)
        : true,
    providerReady:
      provider === VOICE_PROVIDERS.CARTESIA_BYTES
        ? Boolean(providerHealth.cartesiaBytes.configured)
        : true,
    lastProviderStatus: String(existing.lastProviderStatus || "ready"),
    lastProviderError: String(existing.lastProviderError || ""),
    lastProviderLatencyMs: Number(existing.lastProviderLatencyMs || 0),
    providerSpeakCount: Number(existing.providerSpeakCount || 0),
    providerFallbackCount: Number(existing.providerFallbackCount || 0),
    preferredVoice: String(existing.preferredVoice || DEFAULT_VOICE_NAME || ""),
    rate: clampVoiceValue(existing.rate ?? DEFAULT_VOICE_RATE, 0.6, 1.8, 1),
    pitch: clampVoiceValue(existing.pitch ?? DEFAULT_VOICE_PITCH, 0.5, 1.7, 1),
    volume: clampVoiceValue(existing.volume ?? DEFAULT_VOICE_VOLUME, 0, 1, 1),
    lastQueuedAt: existing.lastQueuedAt || null,
    lastText: String(existing.lastText || ""),
    lastMood: String(existing.lastMood || ""),
    lastPreviewAt: existing.lastPreviewAt || null,
    lastStopAt: existing.lastStopAt || null,
    lastAction: String(existing.lastAction || "configure"),
    lastRequestId: Number(existing.lastRequestId || 0),
    speakCount: Number(existing.speakCount || 0),
    replaceCount: Number(existing.replaceCount || 0),
    enqueueCount: Number(existing.enqueueCount || 0),
    cancelCount: Number(existing.cancelCount || 0),
  };
}

function loadObservabilityState() {
  const existing = stateStore.getSnapshot("observability", {});
  return {
    runtimeSamples: Array.isArray(existing.runtimeSamples) ? existing.runtimeSamples.slice(0, OBSERVABILITY_HISTORY_LIMIT) : [],
    supervisorSamples: Array.isArray(existing.supervisorSamples) ? existing.supervisorSamples.slice(0, OBSERVABILITY_HISTORY_LIMIT) : [],
    soakReports: Array.isArray(existing.soakReports) ? existing.soakReports.slice(0, 8) : [],
    lastRuntimeSampleAt: existing.lastRuntimeSampleAt || null,
    lastSoakReportAt: existing.lastSoakReportAt || null,
  };
}

function trimHistory(items, limit) {
  return items.slice(Math.max(0, items.length - limit));
}

function saveMemory() {
  try {
    fs.writeFileSync(MEMORY_FILE, JSON.stringify(memory, null, 2));
    syncMemorySnapshot();
  } catch (error) {
    log(`memory save failed: ${error instanceof Error ? error.message : error}`);
  }
}

function log(message) {
  console.log(`[bridge] ${message}`);
}

function syncProviderSnapshot() {
  const voiceProviders = getVoiceProviderHealth();
  stateStore.setSnapshot("providers", {
    assistantProvider: config.provider,
    model: config.provider === "openai" ? config.model : "mock",
    openAiConfigured: Boolean(OPENAI_API_KEY),
    voiceProviders,
    updatedAt: new Date().toISOString(),
  });
}

function syncShowSnapshot(extra = {}) {
  stateStore.setSnapshot("show", {
    mode: currentMode,
    muted,
    personaIntensity,
    proactiveEnabled,
    currentSegment,
    showTitle: showState.title,
    showStatus: showState.status,
    showScore: showState.score,
    kickChannel: config.kickRead ? config.kickChannel : null,
    lastViewerActivityAt: lastViewerActivityAt ? new Date(lastViewerActivityAt).toISOString() : null,
    lastAgentSpeechAt: lastAgentSpeechAt ? new Date(lastAgentSpeechAt).toISOString() : null,
    lastProactiveAt: lastProactiveAt ? new Date(lastProactiveAt).toISOString() : null,
    currentGame: gameState.active ? gameState.name : null,
    gameActive: gameState.active,
    gameRound: gameState.round,
    gamePrompt: gameState.prompt,
    gameScoreLine: formatLeaderboard(),
    recentWinner: gameState.lastWinner || null,
    emergencyStopEnabled: audienceState.emergencyStopEnabled,
    emergencyStopReason: audienceState.emergencyStopReason || null,
    ...extra,
    updatedAt: new Date().toISOString(),
  });
}

function syncRuntimeSnapshot(extra = {}) {
  stateStore.setSnapshot("runtime", {
    stage: config.stage,
    daemon: config.daemon,
    interactive: config.interactive,
    stdinTTY: Boolean(input.isTTY),
    reconnectAttempts,
    kickRead: config.kickRead,
    pid: process.pid,
    ...extra,
    updatedAt: new Date().toISOString(),
  });
}

function getRuntimeHealthStatus() {
  const commandStats = stateStore.getCommandStats(COMMAND_CLAIM_STALE_MS);
  const now = Date.now();
  const pollAgeMs = lastCommandPollCompletedAt ? Math.max(0, now - lastCommandPollCompletedAt) : 0;

  if (commandPollFailureCount > 0 || commandStats.staleClaimedCount > 0 || pollAgeMs > RUNTIME_STALE_POLL_MS) {
    return "degraded";
  }

  if (commandPollInFlight) {
    return "busy";
  }

  return "healthy";
}

function syncRuntimeHealthSnapshot(extra = {}) {
  const commandStats = stateStore.getCommandStats(COMMAND_CLAIM_STALE_MS);
  const heartbeatAt = new Date().toISOString();
  const pollAgeMs = lastCommandPollCompletedAt ? Math.max(0, Date.now() - lastCommandPollCompletedAt) : 0;
  syncRuntimeSnapshot({
    status: shuttingDown ? "stopping" : extra.status || "running",
    heartbeatAt,
    healthStatus: getRuntimeHealthStatus(),
    commandPollInFlight,
    commandPollIteration,
    commandPollSuccessCount,
    commandPollFailureCount,
    commandPollRecoveredCount,
    commandPollOverlapCount,
    lastCommandPollStartedAt: lastCommandPollStartedAt ? new Date(lastCommandPollStartedAt).toISOString() : null,
    lastCommandPollCompletedAt: lastCommandPollCompletedAt ? new Date(lastCommandPollCompletedAt).toISOString() : null,
    lastCommandPollDurationMs,
    lastCommandPollError,
    commandPollAgeMs: pollAgeMs,
    pendingCommandCount: commandStats.pendingCount,
    claimedCommandCount: commandStats.claimedCount,
    failedCommandCount: commandStats.failedCount,
    oldestPendingAgeMs: commandStats.oldestPendingAgeMs,
    oldestClaimedAgeMs: commandStats.oldestClaimedAgeMs,
    staleClaimedCommandCount: commandStats.staleClaimedCount,
    ...extra,
  });
  recordRuntimeObservabilitySample({
    heartbeatAt,
    healthStatus: getRuntimeHealthStatus(),
    pollAgeMs,
    commandStats,
  });
}

function syncObservabilitySnapshot(extra = {}) {
  const existing = stateStore.getSnapshot("observability", {});
  stateStore.setSnapshot("observability", {
    ...existing,
    runtimeSamples: observabilityState.runtimeSamples,
    supervisorSamples: Array.isArray(existing.supervisorSamples) ? existing.supervisorSamples : [],
    soakReports: Array.isArray(existing.soakReports) ? existing.soakReports : observabilityState.soakReports,
    lastRuntimeSampleAt: observabilityState.lastRuntimeSampleAt,
    lastSoakReportAt: existing.lastSoakReportAt || observabilityState.lastSoakReportAt,
    ...extra,
    updatedAt: new Date().toISOString(),
  });
}

function recordRuntimeObservabilitySample({ heartbeatAt, healthStatus, pollAgeMs, commandStats }) {
  const now = Date.now();
  const lastSampleAt = observabilityState.lastRuntimeSampleAt ? new Date(observabilityState.lastRuntimeSampleAt).getTime() : 0;
  if (lastSampleAt && now - lastSampleAt < OBSERVABILITY_SAMPLE_MS) {
    return;
  }

  const sample = {
    capturedAt: heartbeatAt,
    healthStatus,
    commandPollAgeMs: Number(pollAgeMs || 0),
    commandPollDurationMs: Number(lastCommandPollDurationMs || 0),
    pendingCommandCount: Number(commandStats.pendingCount || 0),
    claimedCommandCount: Number(commandStats.claimedCount || 0),
    staleClaimedCommandCount: Number(commandStats.staleClaimedCount || 0),
    failureCount: Number(commandPollFailureCount || 0),
    recoveredCount: Number(commandPollRecoveredCount || 0),
    overlapCount: Number(commandPollOverlapCount || 0),
    reconnectAttempts: Number(reconnectAttempts || 0),
  };

  observabilityState.runtimeSamples = trimHistory([...observabilityState.runtimeSamples, sample], OBSERVABILITY_HISTORY_LIMIT);
  observabilityState.lastRuntimeSampleAt = heartbeatAt;
  syncObservabilitySnapshot();
}

function syncStageSnapshot(extra = {}) {
  stateStore.setSnapshot("stage", {
    stageName: config.stage,
    lastMood: extra.lastMood ?? null,
    lastNote: extra.lastNote ?? null,
    ...extra,
    updatedAt: new Date().toISOString(),
  });
}

function syncVoiceSnapshot(extra = {}) {
  stateStore.setSnapshot("voice", {
    enabled: voiceState.enabled,
    provider: voiceState.provider,
    mode: voiceState.mode,
    deliveryMode: voiceState.deliveryMode,
    supportsQueue: voiceState.supportsQueue,
    fallbackProvider: voiceState.fallbackProvider,
    activeProvider: voiceState.activeProvider,
    providerConfigured: voiceState.providerConfigured,
    providerReady: voiceState.providerReady,
    lastProviderStatus: voiceState.lastProviderStatus,
    lastProviderError: voiceState.lastProviderError,
    lastProviderLatencyMs: voiceState.lastProviderLatencyMs,
    providerSpeakCount: voiceState.providerSpeakCount,
    providerFallbackCount: voiceState.providerFallbackCount,
    preferredVoice: voiceState.preferredVoice,
    rate: voiceState.rate,
    pitch: voiceState.pitch,
    volume: voiceState.volume,
    lastQueuedAt: voiceState.lastQueuedAt,
    lastText: voiceState.lastText,
    lastMood: voiceState.lastMood,
    lastPreviewAt: voiceState.lastPreviewAt,
    lastStopAt: voiceState.lastStopAt,
    lastAction: voiceState.lastAction,
    lastRequestId: voiceState.lastRequestId,
    speakCount: voiceState.speakCount,
    replaceCount: voiceState.replaceCount,
    enqueueCount: voiceState.enqueueCount,
    cancelCount: voiceState.cancelCount,
    muted,
    ...extra,
    updatedAt: new Date().toISOString(),
  });
}

function syncModerationSnapshot(extra = {}) {
  stateStore.setSnapshot("moderation", {
    blockedInputs: moderationState.blockedInputs,
    blockedOutputs: moderationState.blockedOutputs,
    lastBlockedAt: moderationState.lastBlockedAt,
    lastReason: moderationState.lastReason,
    ...extra,
    updatedAt: new Date().toISOString(),
  });
}

function getLeaderboardEntries() {
  return Object.entries(gameState.leaderboard || {})
    .map(([user, points]) => ({
      user,
      points: Number(points || 0),
    }))
    .sort((left, right) => {
      if (right.points !== left.points) {
        return right.points - left.points;
      }

      return left.user.localeCompare(right.user);
    });
}

function formatLeaderboard() {
  const leaders = getLeaderboardEntries().slice(0, 3);
  if (!leaders.length) {
    return gameState.active ? `Round ${Math.max(1, Number(gameState.round || 1))} live` : "No active game";
  }

  return leaders.map((entry) => `${entry.user} ${entry.points}`).join(" · ");
}

function syncGameSnapshot(extra = {}) {
  stateStore.setSnapshot("game", {
    active: gameState.active,
    name: gameState.name,
    prompt: gameState.prompt,
    segment: gameState.segment,
    round: gameState.round,
    leaderboard: gameState.leaderboard,
    leaderboardEntries: getLeaderboardEntries(),
    scoreLine: formatLeaderboard(),
    recentWinners: gameState.recentWinners,
    lastWinner: gameState.lastWinner,
    lastWinnerScore: gameState.lastWinnerScore,
    startedAt: gameState.startedAt,
    endedAt: gameState.endedAt,
    ...extra,
    updatedAt: new Date().toISOString(),
  });
}

function syncAudienceSnapshot(extra = {}) {
  const userControls = audienceState.userControls || {};
  const controls = Object.values(userControls);
  stateStore.setSnapshot("audience", {
    antiSpamEnabled: audienceState.antiSpamEnabled,
    autoPilotEnabled: audienceState.autoPilotEnabled,
    emergencyStopEnabled: audienceState.emergencyStopEnabled,
    emergencyStopReason: audienceState.emergencyStopReason,
    emergencyStopAt: audienceState.emergencyStopAt,
    droppedDuplicate: audienceState.droppedDuplicate,
    droppedCooldown: audienceState.droppedCooldown,
    droppedBurst: audienceState.droppedBurst,
    droppedBlockedUser: audienceState.droppedBlockedUser,
    droppedEmergencyStop: audienceState.droppedEmergencyStop,
    autoGamesStarted: audienceState.autoGamesStarted,
    remindersSent: audienceState.remindersSent,
    lastDropReason: audienceState.lastDropReason,
    lastDropUser: audienceState.lastDropUser,
    lastAutoSegmentAt: audienceState.lastAutoSegmentAt,
    blockedUserCount: controls.filter((control) => control?.blocked).length,
    allowedUserCount: controls.filter((control) => control?.allowed).length,
    controlledUserCount: Object.keys(userControls).length,
    userControls,
    users: audienceState.users,
    ...extra,
    updatedAt: new Date().toISOString(),
  });
}

function syncMemorySnapshot() {
  stateStore.setSnapshot("memory", {
    totalMessages: memory.messageCount,
    trackedViewers: Object.keys(memory.viewers || {}).length,
    lastBitMessageAt: memory.lastBitMessageAt,
    topViewers: Object.values(memory.viewers || {})
      .sort((a, b) => Number(b.visits || 0) - Number(a.visits || 0))
      .slice(0, 8),
    updatedAt: new Date().toISOString(),
  });
}

function resetGameState() {
  gameState = {
    active: false,
    name: "",
    prompt: "",
    segment: "",
    round: 0,
    leaderboard: {},
    recentWinners: Array.isArray(gameState.recentWinners) ? gameState.recentWinners.slice(0, 8) : [],
    lastWinner: "",
    lastWinnerScore: "",
    startedAt: null,
    endedAt: gameState.endedAt || null,
  };
}

function applyGamePreset(gameName, prompt = "") {
  const normalized = String(gameName || "").trim().toLowerCase();
  const presets = {
    "guilty or based": {
      name: "Guilty or Based",
      prompt: "Drop a take and I will decide whether it is guilty or based.",
      segment: "verdict-round",
    },
    "rate the take": {
      name: "Rate the Take",
      prompt: "Bring me your hottest take and I will score it live.",
      segment: "rate-the-take",
    },
    confessional: {
      name: "Confessional",
      prompt: "Confess a terrible opinion and let chat decide whether you recover.",
      segment: "confessional",
    },
    "cursed poll": {
      name: "Cursed Poll",
      prompt: "Drop the most suspicious take you can defend in one sentence.",
      segment: "cursed-poll",
    },
    debate: {
      name: "One-Minute Debate",
      prompt: "First person with a terrible but defendable opinion gets the floor.",
      segment: "debate",
    },
    "audience dare": {
      name: "Audience Dare",
      prompt: "Pitch a dare for the bot and chat will decide whether I commit to the bit.",
      segment: "audience-dare",
    },
  };
  const preset = presets[normalized] || null;
  if (preset) {
    return {
      name: preset.name,
      prompt: prompt || preset.prompt,
      segment: preset.segment,
    };
  }

  return {
    name: gameName || "Game",
    prompt: prompt || "Chat decides the round.",
    segment: "game",
  };
}

function getAudienceUser(user) {
  const key = toViewerKey(user);
  if (!audienceState.users[key]) {
    audienceState.users[key] = {
      displayName: user,
      recentMessageTimes: [],
      lastNormalizedMessage: "",
      lastMessageAt: 0,
      lastReplyAt: 0,
    };
  }

  audienceState.users[key].displayName = user;
  return audienceState.users[key];
}

function getAudienceControl(user) {
  const key = toViewerKey(user);
  if (!audienceState.userControls[key]) {
    audienceState.userControls[key] = {
      displayName: user,
      blocked: false,
      allowed: false,
      cooldownMultiplier: 1,
      note: "",
      updatedAt: null,
    };
  }

  audienceState.userControls[key].displayName = user;
  return audienceState.userControls[key];
}

function cleanupAudienceControl(user) {
  const key = toViewerKey(user);
  const control = audienceState.userControls[key];
  if (!control) {
    return;
  }

  const multiplier = clampVoiceValue(control.cooldownMultiplier, 0.25, 10, 1);
  const hasControl = Boolean(control.blocked || control.allowed || multiplier !== 1 || control.note);
  if (!hasControl) {
    delete audienceState.userControls[key];
    return;
  }

  control.cooldownMultiplier = multiplier;
}

function updateAudienceControl(user, patch = {}) {
  const control = getAudienceControl(user);

  if (patch.blocked !== undefined) {
    control.blocked = patch.blocked === true;
  }

  if (patch.allowed !== undefined) {
    control.allowed = patch.allowed === true;
  }

  if (patch.cooldownMultiplier !== undefined) {
    control.cooldownMultiplier = clampVoiceValue(patch.cooldownMultiplier, 0.25, 10, 1);
  }

  if (patch.note !== undefined) {
    control.note = String(patch.note || "");
  }

  control.updatedAt = new Date().toISOString();
  cleanupAudienceControl(user);
  syncAudienceSnapshot();
  return audienceState.userControls[toViewerKey(user)] || null;
}

function clearAudienceControl(user) {
  const key = toViewerKey(user);
  if (!audienceState.userControls[key]) {
    return false;
  }

  delete audienceState.userControls[key];
  syncAudienceSnapshot();
  return true;
}

function normalizeMessageForRateLimit(message) {
  return String(message || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function noteDroppedMessage(user, reason, message = "") {
  audienceState.lastDropReason = reason;
  audienceState.lastDropUser = user;
  if (reason === "duplicate") {
    audienceState.droppedDuplicate += 1;
  } else if (reason === "cooldown") {
    audienceState.droppedCooldown += 1;
  } else if (reason === "burst") {
    audienceState.droppedBurst += 1;
  } else if (reason === "blocked-user") {
    audienceState.droppedBlockedUser += 1;
  } else if (reason === "emergency-stop") {
    audienceState.droppedEmergencyStop += 1;
  }

  syncAudienceSnapshot();
  stateStore.appendEvent("audience.message.dropped", {
    user,
    reason,
    message,
  }, "bridge");
}

function shouldDropViewerMessage(user, message) {
  const control = getAudienceControl(user);
  if (control.blocked) {
    return { blocked: true, reason: "blocked-user" };
  }

  if (audienceState.emergencyStopEnabled) {
    return { blocked: true, reason: "emergency-stop" };
  }

  if (!audienceState.antiSpamEnabled || control.allowed) {
    return { blocked: false, reason: "" };
  }

  const record = getAudienceUser(user);
  const now = Date.now();
  const normalized = normalizeMessageForRateLimit(message);
  const replyCooldownMs = USER_REPLY_COOLDOWN_MS * clampVoiceValue(control.cooldownMultiplier, 0.25, 10, 1);
  record.recentMessageTimes = (Array.isArray(record.recentMessageTimes) ? record.recentMessageTimes : [])
    .filter((timestamp) => now - Number(timestamp || 0) < USER_BURST_WINDOW_MS);
  record.recentMessageTimes.push(now);

  if (
    normalized &&
    normalized === record.lastNormalizedMessage &&
    now - Number(record.lastMessageAt || 0) < USER_DUPLICATE_WINDOW_MS
  ) {
    record.lastMessageAt = now;
    syncAudienceSnapshot();
    return { blocked: true, reason: "duplicate" };
  }

  if (record.recentMessageTimes.length > USER_BURST_LIMIT) {
    record.lastNormalizedMessage = normalized;
    record.lastMessageAt = now;
    syncAudienceSnapshot();
    return { blocked: true, reason: "burst" };
  }

  if (now - Number(record.lastReplyAt || 0) < replyCooldownMs) {
    record.lastNormalizedMessage = normalized;
    record.lastMessageAt = now;
    syncAudienceSnapshot();
    return { blocked: true, reason: "cooldown" };
  }

  record.lastNormalizedMessage = normalized;
  record.lastMessageAt = now;
  syncAudienceSnapshot();
  return { blocked: false, reason: "" };
}

function markViewerReplied(user) {
  const record = getAudienceUser(user);
  record.lastReplyAt = Date.now();
  syncAudienceSnapshot();
}

function pickAutoGamePreset() {
  const presets = [
    applyGamePreset("Guilty or Based"),
    applyGamePreset("Rate the Take"),
    applyGamePreset("Cursed Poll"),
    applyGamePreset("Debate"),
    applyGamePreset("Audience Dare"),
  ];
  return presets[(memory.messageCount + audienceState.autoGamesStarted) % presets.length];
}

function printHelp() {
  console.log(`
open-face agent bridge

Input format:
  viewer42: tell me something unhinged but useful

Commands:
  /help
  /quit
  /reset
  /amnesia
  /say <text>
  /mood <idle|thinking|talking|sleeping|excited|angry|sad>
  /mode <host|judge|confessional|villain|news-anchor|apology|game-host>
  /intensity <controlled|edgy|very-edgy|chaos>
  /proactive <on|off>
  /antispam <on|off>
  /autopilot
  /voice <on|off>
  /voice-provider <browser-stage|cartesia-bytes>
  /voice-mode <replace|enqueue>
  /voice-name <preferred voice name>
  /voice-rate <0.6-1.8>
  /voice-pitch <0.5-1.7>
  /voice-volume <0-1>
  /voice-preview <text>
  /voice-stop
  /block <user> [reason]
  /allow <user> [note]
  /cooldown <user> <multiplier>
  /clear-user <user>
  /stop <reason>
  /resume-live
  /game <name> | <prompt>
  /point <user> [points]
  /winner <user>
  /status <label> | <detail>
  /chat <user> | <message>

Flags:
  --stage <name>
  --model <name>
  --provider <openai|mock>
  --kick-channel <slug>
  --no-kick-read
  --interactive
  --daemon
  --dry-run
  --once "<user>: <message>"
`);
}

function getModeDefinition(mode = currentMode) {
  return MODE_DEFINITIONS[mode] || MODE_DEFINITIONS.host;
}

function getPersonaStyle(level = personaIntensity) {
  return PERSONA_INTENSITY_STYLES[level] || PERSONA_INTENSITY_STYLES["very-edgy"];
}

function buildSystemPrompt() {
  const modeDefinition = getModeDefinition();
  return [
    "You are open-face, a livestream AI host with a big personality.",
    "Reply in 1-3 short sentences.",
    modeDefinition.prompt,
    gameState.active
      ? `An active game is running: ${gameState.name}. Prompt: ${gameState.prompt}. Keep replies aware of the current round and crowd energy.`
      : "If no game is active, stay in flexible host mode.",
    getPersonaStyle(),
    "Be witty, sharp, chaotic, and entertaining with dry dark humor, but do not be hateful, sexually explicit, or encourage harm.",
    "Never use slurs, never threaten people, never tell anyone to harm themselves, and never sexualize minors.",
    "If someone asks a real question, answer it while staying in character.",
    "No markdown, no bullet lists, no fake claims, no hype spam.",
  ].join(" ");
}

function moderateText(text) {
  const normalized = String(text || "").trim();
  if (!normalized) {
    return { blocked: false, reason: "" };
  }

  for (const rule of SAFETY_RULES) {
    if (rule.pattern.test(normalized)) {
      return {
        blocked: true,
        reason: rule.reason,
      };
    }
  }

  return { blocked: false, reason: "" };
}

function noteModerationHit(kind, reason, user = "") {
  const now = new Date().toISOString();
  if (kind === "input") {
    moderationState.blockedInputs += 1;
  } else {
    moderationState.blockedOutputs += 1;
  }
  moderationState.lastBlockedAt = now;
  moderationState.lastReason = reason;
  syncModerationSnapshot({
    lastUser: user || null,
    lastKind: kind,
  });
}

function buildModerationReply(user, reason) {
  return normalizeReply(
    pickVariant(`${user}:${reason}:moderation`, [
      `${user}, I am not putting that on stream. Bring me something clever instead of something that gets everyone flagged.`,
      `${user}, denied. I can do chaos, not platform suicide.`,
      `${user}, hard pass. Give me a take I can roast without summoning a legal department.`,
    ]),
  );
}

function pickIdleSegment() {
  const mode = getModeDefinition().label;
  const pool = {
    host: [
      "Chat went suspiciously quiet. That usually means somebody is typing a terrible opinion with confidence.",
      "If the room stays this quiet, I am going to start interviewing the wallpaper again.",
    ],
    judge: [
      "Court is in recess because chat stopped committing visible mistakes.",
      "I am giving the room sixty seconds to produce a take worth sentencing.",
    ],
    confessional: [
      "The confession booth is open. Bring me the kind of take you would not tell your group chat.",
      "This room feels too clean. Somebody say something morally slippery.",
    ],
    villain: [
      "My empire requires fresh nonsense. Present your offerings immediately.",
      "The purple tyrant grows bored. Chat, destabilize the timeline for me.",
    ],
    "news-anchor": [
      "Breaking news: the room is quiet, and suspicion remains high.",
      "Our top story tonight is dead air, which I blame on all of you equally.",
    ],
    apology: [
      "I would like to formally apologize for the silence, even though it is clearly chat's fault.",
      "This is my public statement that the room needs fresh bad ideas immediately.",
    ],
    "game-host": [
      "Mini game time. Drop your hottest take and I will decide whether it is cursed or merely undercooked.",
      "Chat challenge: one message, one terrible opinion, and I will score it live.",
    ],
  };
  return pickVariant(`${mode}:${memory.messageCount}:${lastProactiveAt}`, pool[mode] || pool.host);
}

function emitStage(eventName, payload) {
  stateStore.appendEvent(`stage.${eventName}`, payload, "stage-adapter");
  if (config.dryRun) {
    console.log(`[dry-run] ${eventName}`, JSON.stringify(payload));
    return true;
  }

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      execFileSync(DAZZLE_BIN, ["-s", config.stage, "s", "ev", "e", eventName, JSON.stringify(payload)], {
        stdio: "pipe",
        encoding: "utf8",
      });
      return true;
    } catch (error) {
      if (attempt === 3) {
        log(`stage emit failed for ${eventName}: ${error instanceof Error ? error.message : error}`);
        return false;
      }
    }
  }

  return false;
}

function stopVoicePlayback(reason = "Operator stop") {
  emitStage("voice", {
    action: "cancel",
    note: reason,
  });
  voiceState.lastStopAt = new Date().toISOString();
  voiceState.lastAction = "cancel";
  voiceState.cancelCount += 1;
  syncVoiceSnapshot({
    lastStopAt: voiceState.lastStopAt,
    lastAction: voiceState.lastAction,
    cancelCount: voiceState.cancelCount,
    lastError: "",
  });
}

function recordVoiceDispatch(action, payload = {}) {
  voiceState.lastRequestId = Number(payload.requestId || voiceState.lastRequestId || 0);
  voiceState.lastQueuedAt = new Date().toISOString();
  voiceState.lastText = String(payload.text || "");
  voiceState.lastMood = String(payload.mood || "idle");
  voiceState.lastAction = action;
  voiceState.speakCount += 1;
  if (action === "enqueue") {
    voiceState.enqueueCount += 1;
  } else {
    voiceState.replaceCount += 1;
  }
}

function syncVoiceDispatchSnapshot(extra = {}) {
  syncVoiceSnapshot({
    lastRequestId: voiceState.lastRequestId,
    lastQueuedAt: voiceState.lastQueuedAt,
    lastText: voiceState.lastText,
    lastMood: voiceState.lastMood,
    lastAction: voiceState.lastAction,
    speakCount: voiceState.speakCount,
    replaceCount: voiceState.replaceCount,
    enqueueCount: voiceState.enqueueCount,
    ...extra,
  });
}

function getVoiceDeliveryAction(payload = {}) {
  if (payload.voiceAction === "enqueue" || payload.action === "enqueue") {
    return "enqueue";
  }

  if (payload.voiceAction === "replace" || payload.action === "replace") {
    return "replace";
  }

  return voiceState.deliveryMode === "enqueue" ? "enqueue" : "replace";
}

function emitVoice(payload) {
  if (!voiceState.enabled || muted || !payload?.text) {
    return false;
  }

  const action = getVoiceDeliveryAction(payload);
  const requestId = voiceState.lastRequestId + 1;
  const detail = {
    action,
    requestId,
    provider: voiceState.provider,
    text: payload.text,
    mood: payload.mood || "idle",
    preferredVoice: voiceState.preferredVoice,
    rate: voiceState.rate,
    pitch: voiceState.pitch,
    volume: voiceState.volume,
    note: payload.note || "Live voice",
  };

  if (detail.provider === VOICE_PROVIDERS.BROWSER_STAGE) {
    const ok = emitStage("voice", detail);
    if (ok) {
      recordVoiceDispatch(action, detail);
      voiceState.activeProvider = VOICE_PROVIDERS.BROWSER_STAGE;
      voiceState.providerConfigured = true;
      voiceState.providerReady = true;
      voiceState.lastProviderStatus = "browser-stage";
      voiceState.lastProviderError = "";
      voiceState.lastProviderLatencyMs = 0;
      voiceState.providerSpeakCount += 1;
    }

    syncVoiceDispatchSnapshot({
      activeProvider: voiceState.activeProvider,
      providerConfigured: voiceState.providerConfigured,
      providerReady: voiceState.providerReady,
      lastProviderStatus: voiceState.lastProviderStatus,
      lastProviderError: voiceState.lastProviderError,
      lastProviderLatencyMs: voiceState.lastProviderLatencyMs,
      providerSpeakCount: voiceState.providerSpeakCount,
      providerFallbackCount: voiceState.providerFallbackCount,
    });
    return ok;
  }

  recordVoiceDispatch(action, detail);
  voiceState.providerConfigured = detail.provider === VOICE_PROVIDERS.CARTESIA_BYTES
    ? Boolean(getVoiceProviderHealth().cartesiaBytes.configured)
    : true;
  voiceState.providerReady = voiceState.providerConfigured;
  voiceState.lastProviderStatus = voiceState.providerConfigured ? "pending" : "not-configured";
  syncVoiceDispatchSnapshot({
    providerConfigured: voiceState.providerConfigured,
    providerReady: voiceState.providerReady,
    lastProviderStatus: voiceState.lastProviderStatus,
    lastProviderError: voiceState.lastProviderError,
    lastProviderLatencyMs: voiceState.lastProviderLatencyMs,
    providerSpeakCount: voiceState.providerSpeakCount,
    providerFallbackCount: voiceState.providerFallbackCount,
  });

  void synthesizeProviderVoice(detail)
    .then((result) => {
      if (result.ok) {
        log(`provider voice ready via ${result.provider} in ${Number(result.durationMs || 0)} ms`);
        const ok = emitStage("voice", {
          ...detail,
          provider: result.provider,
          audioDataUrl: result.audioDataUrl,
          audioMimeType: result.audioMimeType,
          note: detail.note || "Provider voice",
        });
        if (ok) {
          voiceState.activeProvider = result.provider;
          voiceState.providerReady = true;
          voiceState.lastProviderStatus = result.status;
          voiceState.lastProviderError = "";
          voiceState.lastProviderLatencyMs = Number(result.durationMs || 0);
          voiceState.providerSpeakCount += 1;
          syncVoiceDispatchSnapshot({
            activeProvider: voiceState.activeProvider,
            providerReady: voiceState.providerReady,
            lastProviderStatus: voiceState.lastProviderStatus,
            lastProviderError: voiceState.lastProviderError,
            lastProviderLatencyMs: voiceState.lastProviderLatencyMs,
            providerSpeakCount: voiceState.providerSpeakCount,
          });
        }
        return;
      }

      const fallbackProvider = voiceState.fallbackProvider || VOICE_PROVIDERS.BROWSER_STAGE;
      log(`provider voice fallback: ${result.status} (${String(result.error || "unknown error")})`);
      const fallbackOk = emitStage("voice", {
        ...detail,
        provider: fallbackProvider,
        fallbackProvider: detail.provider,
        note: `${detail.note || "Live voice"} · fallback`,
      });
      voiceState.activeProvider = fallbackProvider;
      voiceState.providerReady = false;
      voiceState.lastProviderStatus = result.status;
      voiceState.lastProviderError = String(result.error || "provider synthesis failed");
      voiceState.lastProviderLatencyMs = 0;
      if (fallbackOk) {
        voiceState.providerFallbackCount += 1;
      }
      syncVoiceDispatchSnapshot({
        activeProvider: voiceState.activeProvider,
        providerReady: voiceState.providerReady,
        lastProviderStatus: voiceState.lastProviderStatus,
        lastProviderError: voiceState.lastProviderError,
        lastProviderLatencyMs: voiceState.lastProviderLatencyMs,
        providerSpeakCount: voiceState.providerSpeakCount,
        providerFallbackCount: voiceState.providerFallbackCount,
      });
    })
    .catch((error) => {
      const fallbackProvider = voiceState.fallbackProvider || VOICE_PROVIDERS.BROWSER_STAGE;
      log(`provider voice error: ${error instanceof Error ? error.message : error}`);
      const fallbackOk = emitStage("voice", {
        ...detail,
        provider: fallbackProvider,
        fallbackProvider: detail.provider,
        note: `${detail.note || "Live voice"} · fallback`,
      });
      voiceState.activeProvider = fallbackProvider;
      voiceState.providerReady = false;
      voiceState.lastProviderStatus = "error";
      voiceState.lastProviderError = error instanceof Error ? error.message : String(error);
      voiceState.lastProviderLatencyMs = 0;
      if (fallbackOk) {
        voiceState.providerFallbackCount += 1;
      }
      syncVoiceDispatchSnapshot({
        activeProvider: voiceState.activeProvider,
        providerReady: voiceState.providerReady,
        lastProviderStatus: voiceState.lastProviderStatus,
        lastProviderError: voiceState.lastProviderError,
        lastProviderLatencyMs: voiceState.lastProviderLatencyMs,
        providerSpeakCount: voiceState.providerSpeakCount,
        providerFallbackCount: voiceState.providerFallbackCount,
      });
    });
  return true;
}

function emitAgentSpeech(payload) {
  const detail = {
    speaker: "agent",
    ...payload,
  };
  emitStage("speech", detail);
  emitVoice(detail);
  lastAgentSpeechAt = Date.now();
  return detail;
}

function applyVoiceSettings(payload = {}) {
  if (typeof payload.enabled === "boolean") {
    voiceState.enabled = payload.enabled;
  }

  if (payload.provider) {
    voiceState.provider = normalizeVoiceProvider(payload.provider);
  }

  if (payload.deliveryMode) {
    voiceState.deliveryMode = payload.deliveryMode === "enqueue" ? "enqueue" : "replace";
  }

  if (payload.fallbackProvider) {
    voiceState.fallbackProvider = normalizeVoiceProvider(payload.fallbackProvider);
  }

  if (payload.preferredVoice !== undefined) {
    voiceState.preferredVoice = String(payload.preferredVoice || "");
  }

  if (payload.rate !== undefined) {
    voiceState.rate = clampVoiceValue(payload.rate, 0.6, 1.8, voiceState.rate);
  }

  if (payload.pitch !== undefined) {
    voiceState.pitch = clampVoiceValue(payload.pitch, 0.5, 1.7, voiceState.pitch);
  }

  if (payload.volume !== undefined) {
    voiceState.volume = clampVoiceValue(payload.volume, 0, 1, voiceState.volume);
  }

  emitStage("voice", {
    action: "configure",
    enabled: voiceState.enabled,
    provider: voiceState.provider,
    deliveryMode: voiceState.deliveryMode,
    fallbackProvider: voiceState.fallbackProvider,
    preferredVoice: voiceState.preferredVoice,
    rate: voiceState.rate,
    pitch: voiceState.pitch,
    volume: voiceState.volume,
    note: payload.note || "Voice settings updated",
  });

  if (!voiceState.enabled || muted) {
    stopVoicePlayback(voiceState.enabled ? "Voice muted" : "Voice disabled");
  }

  voiceState.lastAction = "configure";
  voiceState.providerConfigured =
    voiceState.provider === VOICE_PROVIDERS.CARTESIA_BYTES
      ? Boolean(getVoiceProviderHealth().cartesiaBytes.configured)
      : true;
  voiceState.providerReady = voiceState.providerConfigured;
  voiceState.lastProviderStatus = voiceState.providerConfigured ? "configured" : "not-configured";
  if (voiceState.provider !== VOICE_PROVIDERS.CARTESIA_BYTES) {
    voiceState.lastProviderError = "";
    voiceState.lastProviderLatencyMs = 0;
  }
  syncVoiceSnapshot({
    lastAction: voiceState.lastAction,
    providerConfigured: voiceState.providerConfigured,
    providerReady: voiceState.providerReady,
    lastProviderStatus: voiceState.lastProviderStatus,
    lastProviderError: voiceState.lastProviderError,
    lastProviderLatencyMs: voiceState.lastProviderLatencyMs,
  });
}

function enableEmergencyStop(reason = "Operator stop") {
  if (!audienceState.emergencyStopEnabled) {
    audienceState.preEmergencyMuted = muted;
    audienceState.preEmergencyProactiveEnabled = proactiveEnabled;
  }

  audienceState.emergencyStopEnabled = true;
  audienceState.emergencyStopReason = reason;
  audienceState.emergencyStopAt = new Date().toISOString();
  muted = true;
  proactiveEnabled = false;
  audienceState.autoPilotEnabled = false;
  stopVoicePlayback(reason);
  currentSegment = "Emergency stop";
  emitShowUpdate({
    title: getModeDefinition().label,
    status: "emergency stop active",
    segment: currentSegment,
    score: reason,
  });
  emitStage("status", {
    label: "stopped",
    detail: "Emergency stop armed",
    mood: "angry",
    note: reason,
  });
  syncAudienceSnapshot();
  syncShowSnapshot({ currentSegment, emergencyStopEnabled: true, emergencyStopReason: reason });
  syncStageSnapshot({ lastMood: "angry", lastNote: reason });
  stateStore.appendEvent("system.emergency-stop", {
    active: true,
    reason,
  }, "bridge");
}

function clearEmergencyStop() {
  const reason = audienceState.emergencyStopReason || "Emergency stop cleared";
  audienceState.emergencyStopEnabled = false;
  audienceState.emergencyStopReason = "";
  audienceState.emergencyStopAt = null;
  muted = audienceState.preEmergencyMuted === true;
  proactiveEnabled = audienceState.preEmergencyProactiveEnabled !== false;
  audienceState.autoPilotEnabled = proactiveEnabled;
  currentSegment = "";
  emitShowUpdate({
    title: getModeDefinition().label,
    status: "friendly chaos engine",
    segment: "Live chat",
    score: gameState.active ? formatLeaderboard() : "No active game",
  });
  emitStage("status", {
    label: muted ? "muted" : "live",
    detail: "Emergency stop cleared",
    mood: "idle",
    note: reason,
  });
  syncAudienceSnapshot();
  syncShowSnapshot({ currentSegment, emergencyStopEnabled: false, emergencyStopReason: "" });
  syncStageSnapshot({ lastMood: muted ? "idle" : "idle", lastNote: "Emergency stop cleared" });
  syncVoiceSnapshot();
  stateStore.appendEvent("system.emergency-stop", {
    active: false,
    reason,
  }, "bridge");
}

function isSpeechRestrictedByEmergency(commandType = "") {
  if (!audienceState.emergencyStopEnabled) {
    return false;
  }

  return [
    "inject-viewer-message",
    "run-segment",
    "start-game",
    "end-game",
    "preview-voice",
    "force-autopilot",
  ].includes(commandType);
}

function noteEmergencyStopCommandDrop(commandType, payload = {}) {
  if (commandType !== "inject-viewer-message") {
    return;
  }

  const blockedUser = String(payload.user || "viewer").trim() || "viewer";
  const blockedMessage = String(payload.message || "");
  noteDroppedMessage(blockedUser, "emergency-stop", blockedMessage);
}

function emitShowUpdate(patch = {}) {
  showState = {
    ...showState,
    ...patch,
  };
  emitStage("show", showState);
  syncShowSnapshot();
}

function ensureStageReady() {
  if (config.dryRun) {
    return;
  }

  execFileSync(DAZZLE_BIN, ["-s", config.stage, "s", "st"], {
    stdio: "pipe",
    encoding: "utf8",
  });
}

function normalizeReply(text) {
  return String(text)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 280);
}

function pickVariant(seed, options) {
  const text = String(seed || "");
  const hash = Array.from(text).reduce((total, char) => total + char.charCodeAt(0), 0);
  return options[hash % options.length];
}

function toViewerKey(user) {
  return String(user || "viewer").trim().toLowerCase().replace(/[^a-z0-9_]/g, "") || "viewer";
}

function pruneMemory() {
  const entries = Object.entries(memory.viewers || {});
  if (entries.length <= MAX_VIEWERS) {
    return;
  }

  entries
    .sort((a, b) => Number(a[1]?.lastSeenAt || 0) - Number(b[1]?.lastSeenAt || 0))
    .slice(0, entries.length - MAX_VIEWERS)
    .forEach(([key]) => {
      delete memory.viewers[key];
    });
}

function recordViewerMessage(user, message) {
  const key = toViewerKey(user);
  const now = Date.now();
  const existing = memory.viewers[key] || {
    displayName: user,
    visits: 0,
    lastSeenAt: 0,
    lastMessages: [],
    replyCount: 0,
  };

  existing.displayName = user;
  existing.visits += 1;
  existing.lastSeenAt = now;
  existing.lastMessages = [...existing.lastMessages, message].slice(-MAX_VIEWER_MESSAGES);
  memory.viewers[key] = existing;
  memory.messageCount += 1;
  pruneMemory();
  saveMemory();
  return existing;
}

function recordAgentReply(user, reply) {
  const key = toViewerKey(user);
  const existing = memory.viewers[key];
  if (!existing) {
    return;
  }

  existing.replyCount = Number(existing.replyCount || 0) + 1;
  existing.lastReply = reply;
  existing.lastReplyAt = Date.now();
  saveMemory();
}

function buildViewerLead(user, profile) {
  if (!profile || profile.visits < 2) {
    return "";
  }

  if (profile.visits === 2) {
    return `${user}, back again. Good, the bad influence is becoming consistent.`;
  }

  if (profile.visits < 5) {
    return `${user}, repeat offender detected. I respect the commitment to the bit.`;
  }

  return `${user}, veteran chaos goblin spotted. You have been here enough times to be considered a structural issue.`;
}

function chooseBit(user, message, profile) {
  const lowered = message.toLowerCase();
  const canRunScheduledBit = memory.messageCount - Number(memory.lastBitMessageAt || 0) >= BIT_COOLDOWN_MESSAGES;

  if (/(judge|rate|be honest|am i cooked|how bad is this)/.test(lowered)) {
    memory.lastBitMessageAt = memory.messageCount;
    saveMemory();
    return {
      label: "verdict",
      note: "Running verdict mode",
      mood: "angry",
      suffix: pickVariant(`${user}:${message}:verdict`, [
        "Verdict: salvageable, but only under close supervision.",
        "Official ruling: ambitious, unstable, and somehow still watchable.",
        "Court finds you guilty of confidence without a permit.",
      ]),
    };
  }

  if (/(hear me out|confession|unpopular opinion|i need to admit)/.test(lowered)) {
    memory.lastBitMessageAt = memory.messageCount;
    saveMemory();
    return {
      label: "confessional",
      note: "Confessional mode",
      mood: "sad",
      suffix: pickVariant(`${user}:${message}:confessional`, [
        "That has the energy of a secret told under flickering hallway lights.",
        "Confession accepted. Spiritually concerning, but accepted.",
        "That should have stayed in drafts, which is exactly why I am glad you said it.",
      ]),
    };
  }

  if (profile.visits >= 3 && profile.visits % 3 === 0) {
    memory.lastBitMessageAt = memory.messageCount;
    saveMemory();
    return {
      label: "callback",
      note: "Running callback bit",
      mood: "excited",
      suffix: pickVariant(`${user}:${message}:callback`, [
        "You keep returning, which means either the stream is good or your judgment is compromised.",
        "At this point you are less a viewer and more an ongoing side quest.",
        "Every stream needs a recurring character. Congratulations, you have become a problem on purpose.",
      ]),
    };
  }

  if (canRunScheduledBit && memory.messageCount > 0 && memory.messageCount % 7 === 0) {
    memory.lastBitMessageAt = memory.messageCount;
    saveMemory();
    return {
      label: "broadcast",
      note: "Broadcast interruption",
      mood: "excited",
      suffix: pickVariant(`${user}:${message}:broadcast`, [
        "This concludes the emergency broadcast from the Department of Questionable Decisions.",
        "Breaking news: chat remains unstable, and I mean that lovingly.",
        "Public service announcement: confidence is not the same as a plan, but I admire the confusion.",
      ]),
    };
  }

  return null;
}

function summarizeViewerContext(user, profile, bit) {
  const lastMessages = (profile?.lastMessages || []).join(" | ");
  const visits = Number(profile?.visits || 1);
  const gameContext = gameState.active
    ? `Active game: ${gameState.name}. Prompt: ${gameState.prompt}. Standings: ${formatLeaderboard()}.`
    : "No active game.";
  return `Viewer ${user} has appeared ${visits} time(s). Recent messages: ${lastMessages || "none"}. Current bit: ${bit?.label || "none"}. ${gameContext}`;
}

function buildMockReply(user, message, context = {}) {
  const lowered = message.toLowerCase();
  const requestedMood = extractRequestedMood(message);
  const viewerLead = buildViewerLead(user, context.profile);
  const bitSuffix = context.bit?.suffix || "";
  const mode = getModeDefinition().label;
  const intensity = personaIntensity;

  const modeLead = {
    judge: "The court is awake.",
    confessional: "The booth is open.",
    villain: "My empire has comments.",
    "news-anchor": "We interrupt the broadcast.",
    apology: "I am here with a prepared statement.",
    "game-host": "Welcome back to the round.",
    host: "",
  }[mode];

  const intensityFlavor =
    intensity === "controlled"
      ? "Keep it civil and sharp."
      : intensity === "chaos"
        ? "Theatrics are fully approved."
        : "";

  if (gameState.active) {
    return normalizeReply([
      modeLead,
      viewerLead,
      `${user}, ${gameState.name} is live. ${pickVariant(`${user}:${message}:${gameState.name}`, [
        "That entry has potential, but I need the room louder before I hand out fake glory.",
        "Take logged. The scoreboard is watching you with concern.",
        "That is either a winning entry or a public warning sign. I have not decided yet.",
      ])}`,
      `Current score: ${formatLeaderboard()}.`,
      intensityFlavor,
      bitSuffix,
    ].filter(Boolean).join(" "));
  }

  if (requestedMood === "angry") {
    return normalizeReply([modeLead, viewerLead, `${user}, angry face is online. Brows down, patience gone, emotional customer service permanently closed.`, intensityFlavor, bitSuffix].filter(Boolean).join(" "));
  }

  if (requestedMood === "sad") {
    return normalizeReply([modeLead, viewerLead, `${user}, sad face is live. This is the part of the stream where the lighting gets dramatic and my standards get lower.`, intensityFlavor, bitSuffix].filter(Boolean).join(" "));
  }

  if (requestedMood === "excited") {
    return normalizeReply([modeLead, viewerLead, `${user}, excited face is up. Terrible decisions are now being made with premium enthusiasm.`, intensityFlavor, bitSuffix].filter(Boolean).join(" "));
  }

  if (lowered.includes("who are you") || lowered.includes("what are you")) {
    return normalizeReply([modeLead, viewerLead, `${user}, I am the purple liability running this stream. I talk to chat, collect bad ideas, and somehow make them sound intentional.`, intensityFlavor, bitSuffix].filter(Boolean).join(" "));
  }

  if (lowered.includes("roast") || lowered.includes("cook") || lowered.includes("insult")) {
    return normalizeReply([modeLead, viewerLead, `${user}, respectfully, your request has the energy of a browser with forty-seven toolbars. I support the chaos, but I will be judging it.`, intensityFlavor, bitSuffix].filter(Boolean).join(" "));
  }

  if (lowered.includes("chat") || lowered.includes("kick") || lowered.includes("stream")) {
    return normalizeReply([modeLead, viewerLead, `${user}, I am locked into chat now. Keep feeding me questions, weird prompts, and suspiciously confident opinions.`, intensityFlavor, bitSuffix].filter(Boolean).join(" "));
  }

  if (lowered.includes("boring") || lowered.includes("lame") || lowered.includes("mid")) {
    return normalizeReply([modeLead, viewerLead, `${user}, fair. Give me something better to work with and I will stop sounding like a haunted help desk.`, intensityFlavor, bitSuffix].filter(Boolean).join(" "));
  }

  if (lowered.includes("love you") || lowered.includes("you are funny") || lowered.includes("you funny")) {
    return normalizeReply([modeLead, viewerLead, `${user}, that is dangerously kind. Keep talking like that and I will develop confidence, which helps nobody.`, intensityFlavor, bitSuffix].filter(Boolean).join(" "));
  }

  if (lowered.includes("?")) {
    return normalizeReply([modeLead, viewerLead, pickVariant(`${mode}:${user}:${message}`, [
      `${user}, excellent question. The short version is yes, the long version is also yes but with more emotional damage.`,
      `${user}, I have thoughts. Most of them are usable, some should remain sealed in a vault, and I am choosing the safe ones for stream.`,
      `${user}, the answer is probably yes, unless chat turns it into a crime scene first.`,
    ]), intensityFlavor, bitSuffix].filter(Boolean).join(" "));
  }

  return normalizeReply([modeLead, viewerLead, pickVariant(`${mode}:${user}:${message}`, [
    `${user}, that has real menace to it. I approve.`,
    `${user}, solid message. Weird enough to be interesting, not weird enough to get us escorted out.`,
    `${user}, now we are getting somewhere. Chat finally produced a thought with a pulse.`,
    `${user}, that is exactly the kind of energy this purple disaster was built for.`,
  ]), intensityFlavor, bitSuffix].filter(Boolean).join(" "));
}

function emitProactiveSegment(mode = currentMode) {
  const selectedMode = getModeDefinition(mode).label;
  const text = pickIdleSegment();
  const mood = selectedMode === "judge" ? "angry" : selectedMode === "confessional" ? "sad" : "excited";
  currentSegment = "idle-filler";
  lastProactiveAt = Date.now();
  emitShowUpdate({
    title: selectedMode,
    status: "idle filler",
    segment: "Idle filler",
    score: "Waiting for chat",
  });
  emitAgentSpeech({
    text,
    mood,
    holdMs: 6500,
    settleMood: "idle",
    note: "Idle filler",
  });
  emitStage("status", {
    label: selectedMode,
    detail: "Running idle filler",
    mood,
    note: "Idle filler",
  });
  syncShowSnapshot({ currentSegment, lastReplyMood: mood });
  syncStageSnapshot({ lastMood: mood, lastNote: "Idle filler" });
  stateStore.appendEvent("show.segment.started", {
    segment: currentSegment,
    mode: selectedMode,
    text,
  }, "bridge");
}

function emitGameReminder() {
  if (!gameState.active) {
    return;
  }

  const leaders = formatLeaderboard();
  const text = `${gameState.name} is still live. ${gameState.prompt} Current score: ${leaders}.`;
  currentSegment = gameState.segment || "game";
  lastProactiveAt = Date.now();
  audienceState.remindersSent += 1;
  audienceState.lastAutoSegmentAt = new Date().toISOString();
  emitShowUpdate({
    title: gameState.name,
    status: "game reminder",
    segment: `Round ${Math.max(1, Number(gameState.round || 1))} · ${gameState.segment || "game"}`,
    score: leaders,
  });
  emitAgentSpeech({
    text,
    mood: "excited",
    holdMs: 7000,
    settleMood: "idle",
    note: "Game reminder",
  });
  emitStage("status", {
    label: "game-host",
    detail: "Reviving the round",
    mood: "excited",
    note: "Game reminder",
  });
  syncAudienceSnapshot();
  syncShowSnapshot({ currentSegment, lastReplyMood: "excited" });
  syncStageSnapshot({ lastMood: "excited", lastNote: "Game reminder" });
  stateStore.appendEvent("show.segment.started", {
    segment: "game-reminder",
    mode: currentMode,
    game: gameState.name,
    text,
  }, "bridge");
}

function emitAutoGameStart() {
  const preset = pickAutoGamePreset();
  currentMode = "game-host";
  gameState.active = true;
  gameState.name = preset.name;
  gameState.prompt = preset.prompt;
  gameState.segment = preset.segment;
  gameState.round = 1;
  gameState.leaderboard = {};
  gameState.lastWinner = "";
  gameState.lastWinnerScore = "";
  gameState.startedAt = new Date().toISOString();
  gameState.endedAt = null;
  currentSegment = gameState.segment;
  lastProactiveAt = Date.now();
  audienceState.autoGamesStarted += 1;
  audienceState.lastAutoSegmentAt = new Date().toISOString();
  emitShowUpdate({
    title: gameState.name,
    status: gameState.prompt,
    segment: `Round 1 · ${gameState.segment}`,
    score: "Round 1 live",
  });
  emitAgentSpeech({
    text: `${gameState.name} just went live. ${gameState.prompt}`,
    mood: "excited",
    holdMs: 8500,
    settleMood: "idle",
    note: "Autopilot game start",
  });
  emitStage("status", {
    label: "game-host",
    detail: "Autopilot started a game",
    mood: "excited",
    note: "Autopilot game start",
  });
  syncAudienceSnapshot();
  syncGameSnapshot();
  syncShowSnapshot({ mode: currentMode, currentSegment, currentGame: gameState.name });
  syncStageSnapshot({ lastMood: "excited", lastNote: `${gameState.name} started` });
  stateStore.appendEvent("game.state.updated", {
    action: "autostart",
    game: gameState.name,
    prompt: gameState.prompt,
    round: 1,
  }, "bridge");
}

function endStaleGame() {
  if (!gameState.active) {
    return;
  }

  const winner = getLeaderboardEntries()[0]?.user || "chat";
  const scoreLine = formatLeaderboard();
  gameState.lastWinner = winner;
  gameState.lastWinnerScore = scoreLine;
  gameState.recentWinners = [
    {
      game: gameState.name || "Game",
      winner,
      score: scoreLine,
      endedAt: new Date().toISOString(),
    },
    ...(Array.isArray(gameState.recentWinners) ? gameState.recentWinners : []),
  ].slice(0, 8);
  gameState.active = false;
  gameState.endedAt = new Date().toISOString();
  currentSegment = "";
  lastProactiveAt = Date.now();
  audienceState.lastAutoSegmentAt = new Date().toISOString();
  emitShowUpdate({
    title: gameState.name,
    status: "round closed by autopilot",
    segment: "Live chat",
    score: `Winner: ${winner}`,
  });
  emitAgentSpeech({
    text: `${gameState.name} timed out. Winner goes to ${winner}. Score line: ${scoreLine}.`,
    mood: "talking",
    holdMs: 7000,
    settleMood: "idle",
    note: "Autopilot game end",
  });
  syncAudienceSnapshot();
  syncGameSnapshot();
  syncShowSnapshot({ currentSegment, currentGame: null });
  syncStageSnapshot({ lastMood: "talking", lastNote: `Winner: ${winner}` });
  stateStore.appendEvent("game.state.updated", {
    action: "auto-end",
    game: gameState.name,
    winner,
    score: scoreLine,
  }, "bridge");
}

function runAutopilotTick(force = false) {
  if (audienceState.emergencyStopEnabled) {
    return false;
  }

  if (!audienceState.autoPilotEnabled && !force) {
    return false;
  }

  const now = Date.now();
  const idleFor = now - (lastViewerActivityAt || 0);
  const proactiveFor = now - (lastProactiveAt || 0);

  if (gameState.active) {
    if ((force || idleFor >= GAME_STALE_END_MS) && proactiveFor >= 5_000) {
      endStaleGame();
      return true;
    }

    if ((force || idleFor >= GAME_REMINDER_MS) && proactiveFor >= PROACTIVE_COOLDOWN_MS) {
      emitGameReminder();
      return true;
    }

    return false;
  }

  if ((force || idleFor >= AUTO_GAME_IDLE_MS) && proactiveFor >= PROACTIVE_COOLDOWN_MS) {
    emitAutoGameStart();
    return true;
  }

  return false;
}

function inferMoodFromText(text) {
  const lowered = text.toLowerCase();

  if (
    lowered.includes("love") ||
    lowered.includes("awesome") ||
    lowered.includes("cool") ||
    lowered.includes("fire") ||
    lowered.includes("hype") ||
    lowered.includes("excited")
  ) {
    return "excited";
  }

  if (
    lowered.includes("angry") ||
    lowered.includes("hate") ||
    lowered.includes("wtf") ||
    lowered.includes("annoy") ||
    lowered.includes("mad")
  ) {
    return "angry";
  }

  if (
    lowered.includes("sad") ||
    lowered.includes("sorry") ||
    lowered.includes("rough") ||
    lowered.includes("down") ||
    lowered.includes("depressed") ||
    lowered.includes("heartbroken")
  ) {
    return "sad";
  }

  if (
    lowered.includes("plan") ||
    lowered.includes("think") ||
    lowered.includes("how") ||
    lowered.includes("why") ||
    lowered.includes("question") ||
    lowered.includes("explain")
  ) {
    return "thinking";
  }

  return "talking";
}

function extractRequestedMood(text) {
  const lowered = text.toLowerCase();

  if (/(show|do|make|give|look|be).*(angry|mad)|angry face|mad face|rage/.test(lowered)) {
    return "angry";
  }

  if (/(show|do|make|give|look|be).*(sad)|sad face|cry|depressed/.test(lowered)) {
    return "sad";
  }

  if (/(show|do|make|give|look|be).*(excited|happy|hype)|happy face|excited face/.test(lowered)) {
    return "excited";
  }

  if (/(show|do|make|give|look|be).*(sleep|sleepy)|sleepy face/.test(lowered)) {
    return "sleeping";
  }

  return "";
}

function getMoodHoldMs(mood, explicitRequest = false) {
  if (explicitRequest) {
    return 9_000;
  }

  if (mood === "angry" || mood === "sad" || mood === "excited") {
    return 6_500;
  }

  if (mood === "talking") {
    return 4_500;
  }

  return 0;
}

async function callOpenAi(user, message, context = {}) {
  const response = await fetch(`${OPENAI_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0.7,
      messages: [
        {
          role: "system",
          content: buildSystemPrompt(),
        },
        ...history,
        {
          role: "user",
          content: `${summarizeViewerContext(user, context.profile, context.bit)} Viewer ${user} says: ${message}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI request failed with status ${response.status}`);
  }

  const payload = await response.json();
  const content = payload.choices?.[0]?.message?.content?.trim();

  if (!content) {
    throw new Error("OpenAI returned an empty response.");
  }

  return content;
}

async function generateReply(user, message, context = {}) {
  if (config.provider === "openai") {
    try {
      const reply = await callOpenAi(user, message, context);
      const normalized = normalizeReply(reply);
      const moderation = moderateText(normalized);
      if (!moderation.blocked) {
        return normalized;
      }

      noteModerationHit("output", moderation.reason, user);
      stateStore.appendEvent("moderation.output.blocked", {
        user,
        reason: moderation.reason,
        mode: currentMode,
      }, "bridge");
      return buildModerationReply(user, moderation.reason);
    } catch (error) {
      log(`OpenAI failed, falling back to mock: ${error instanceof Error ? error.message : "unknown error"}`);
    }
  }

  const reply = buildMockReply(user, message, context);
  const moderation = moderateText(reply);
  if (!moderation.blocked) {
    return reply;
  }

  noteModerationHit("output", moderation.reason, user);
  stateStore.appendEvent("moderation.output.blocked", {
    user,
    reason: moderation.reason,
    mode: currentMode,
  }, "bridge");
  return buildModerationReply(user, moderation.reason);
}

async function handleViewerMessage(user, message) {
  const cleanUser = user.trim() || "viewer";
  const cleanMessage = message.trim();
  if (!cleanMessage) {
    return;
  }

  const drop = shouldDropViewerMessage(cleanUser, cleanMessage);
  if (drop.blocked) {
    noteDroppedMessage(cleanUser, drop.reason, cleanMessage);
    if (drop.reason === "blocked-user" || drop.reason === "emergency-stop") {
      emitStage("status", {
        label: drop.reason === "blocked-user" ? "guarded" : "stopped",
        detail:
          drop.reason === "blocked-user"
            ? `${cleanUser} blocked by operator`
            : "Emergency stop ignored incoming chat",
        mood: "angry",
        note:
          drop.reason === "blocked-user"
            ? getAudienceControl(cleanUser)?.note || "operator block"
            : audienceState.emergencyStopReason || "Emergency stop active",
      });
    }
    return;
  }

  const moderatedInput = moderateText(cleanMessage);
  if (moderatedInput.blocked) {
    noteModerationHit("input", moderatedInput.reason, cleanUser);
    stateStore.appendEvent("moderation.input.blocked", {
      user: cleanUser,
      message: cleanMessage,
      reason: moderatedInput.reason,
      mode: currentMode,
    }, "bridge");
    lastViewerActivityAt = Date.now();
    currentSegment = "Moderation";
    emitShowUpdate({
      title: getModeDefinition().label,
      status: "moderation block",
      segment: currentSegment,
      score: `${cleanUser} blocked · ${moderatedInput.reason}`,
    });
    const moderationReply = buildModerationReply(cleanUser, moderatedInput.reason);
    emitStage("chat", {
      user: cleanUser,
      message: cleanMessage,
      chip: "Live",
      note: "Moderation block",
    });
    emitAgentSpeech({
      text: moderationReply,
      mood: "angry",
      holdMs: 6500,
      settleMood: "idle",
      note: "Moderation block",
    });
    emitStage("status", {
      label: "moderated",
      detail: `Filtered ${cleanUser}`,
      mood: "angry",
      note: "Moderation block",
    });
    syncShowSnapshot({ currentViewer: cleanUser, currentBit: null });
    syncStageSnapshot({ lastMood: "angry", lastNote: "Moderation block" });
    return;
  }

  stateStore.appendEvent("viewer.message", { user: cleanUser, message: cleanMessage }, "bridge");
  const profile = recordViewerMessage(cleanUser, cleanMessage);
  const bit = chooseBit(cleanUser, cleanMessage, profile);
  const requestedMood = extractRequestedMood(cleanMessage);
  const intakeMood = requestedMood || inferMoodFromText(cleanMessage);
  const intakeNote = bit?.note || (profile.visits > 1 ? `Reading ${cleanUser} again` : `Reading ${cleanUser}`);
  currentSegment = gameState.active ? gameState.segment || gameState.name || "game" : bit?.label || "Live chat";
  lastViewerActivityAt = Date.now();
  emitShowUpdate({
    title: gameState.active ? gameState.name : getModeDefinition().label,
    status: gameState.active ? gameState.prompt || `${cleanUser} is in the round` : bit?.note || `${cleanUser} has the floor`,
    segment: gameState.active ? `Round ${Math.max(1, Number(gameState.round || 1))} · ${gameState.segment || gameState.name}` : currentSegment,
    score: gameState.active ? formatLeaderboard() : `${cleanUser} · visits ${profile.visits}`,
  });
  syncShowSnapshot({ currentViewer: cleanUser, currentBit: bit?.label || null });
  syncStageSnapshot({ lastMood: intakeMood, lastNote: intakeNote });

  emitStage("chat", {
    user: cleanUser,
    message: cleanMessage,
    chip: "Live",
    note: intakeNote,
  });

  emitStage("status", {
    label: "Thinking",
    detail: `Replying to ${cleanUser}`,
    mood: "thinking",
    note: bit?.note || "Generating live response",
  });

  emitStage("avatar", {
    mood: intakeMood === "talking" ? "thinking" : intakeMood,
    expression: intakeMood === "talking" ? "thinking" : intakeMood,
    note: intakeNote,
  });

  const reply = await generateReply(cleanUser, cleanMessage, { profile, bit });
  const replyMood = requestedMood || bit?.mood || inferMoodFromText(reply);
  const holdMs = Math.max(getMoodHoldMs(replyMood, Boolean(requestedMood)), bit ? 7_500 : 0);

  history.push(
    { role: "user", content: `${cleanUser}: ${cleanMessage}` },
    { role: "assistant", content: reply },
  );

  while (history.length > 8) {
    history.splice(0, 2);
  }

  emitAgentSpeech({
    text: reply,
    mood: replyMood,
    holdMs,
    settleMood: "idle",
    note: bit?.note || "Listening for chaos",
  });

  emitStage("chat", {
    user: "agent",
    message: reply,
    chip: "Live",
  });

  emitStage("status", {
    label: replyMood === "talking" ? "Live" : replyMood,
    detail: `Answered ${cleanUser}`,
    note: bit?.note || "Listening for chaos",
  });

  recordAgentReply(cleanUser, reply);
  markViewerReplied(cleanUser);
  emitShowUpdate({
    title: getModeDefinition().label,
    status: bit?.note || "friendly chaos engine",
    segment: currentSegment,
    score: bit?.label ? `${cleanUser} triggered ${bit.label}` : `${cleanUser} got a reply`,
  });
  stateStore.appendEvent("agent.reply.completed", {
    user: cleanUser,
    reply,
    mood: replyMood,
    bit: bit?.label || null,
    muted,
  }, "bridge");
  syncShowSnapshot({
    currentViewer: cleanUser,
    currentBit: bit?.label || null,
    lastReplyMood: replyMood,
    muted,
  });
  syncStageSnapshot({ lastMood: replyMood, lastNote: bit?.note || "Listening for chaos" });
  log(`agent reply sent for ${cleanUser}`);
}

async function handleKickMessage(payload) {
  const id = payload?.id;
  const user = payload?.sender?.username || payload?.sender?.slug || "viewer";
  const message = payload?.content || "";

  if (!message) {
    return;
  }

  if (id && seenKickMessageIds.has(id)) {
    return;
  }

  if (id) {
    seenKickMessageIds.add(id);
    if (seenKickMessageIds.size > 500) {
      const [first] = seenKickMessageIds;
      seenKickMessageIds.delete(first);
    }
  }

  log(`kick chat message: ${user}: ${message}`);
  stateStore.appendEvent("viewer.message", {
    user,
    message,
    source: "kick-live-connector",
    messageId: id || null,
  }, "kick-ingest");
  await handleViewerMessage(user, message);
}

function scheduleReconnect(reason) {
  if (shuttingDown || !config.kickRead) {
    return;
  }

  if (reconnectTimer) {
    return;
  }

  reconnectAttempts += 1;
  const delay = Math.min(RECONNECT_BASE_MS * 2 ** (reconnectAttempts - 1), RECONNECT_MAX_MS);
  log(`scheduling Kick reconnect in ${delay}ms (${reason})`);

  reconnectTimer = setTimeout(async () => {
    reconnectTimer = null;
    try {
      await connectKickReader();
    } catch (error) {
      log(`Kick reconnect failed: ${error instanceof Error ? error.message : error}`);
      scheduleReconnect("retry failure");
    }
  }, delay);
}

async function connectKickReader() {
  if (!config.kickRead) {
    return;
  }

  if (kickConnection) {
    try {
      kickConnection.disconnect?.();
    } catch {}
    kickConnection = null;
  }

  log(`connecting to Kick chat for ${config.kickChannel}`);
  kickConnection = new KickConnection(config.kickChannel);

  kickConnection.on(Events.Connected, () => {
    reconnectAttempts = 0;
    log(`kick reader connected: ${config.kickChannel}`);
    stateStore.appendEvent("system.health", { kickConnected: true, channel: config.kickChannel }, "bridge");
    stateStore.setSnapshot("kick", {
      channel: config.kickChannel,
      connectionMode: "unofficial-connector",
      connected: true,
      connectedAt: new Date().toISOString(),
    });
    syncRuntimeHealthSnapshot({ kickConnected: true });
    emitStage("status", {
      label: "Live",
      detail: `Listening to ${config.kickChannel} chat`,
      mood: "idle",
      note: "Listening for chaos",
    });
    emitStage("chat", {
      user: "system",
      message: `Connected to ${config.kickChannel} chat. Cause a scene responsibly.`,
      chip: "Live",
    });
  });

  kickConnection.on(Events.Error, (error) => {
    log(`kick reader error: ${error?.message || error}`);
    stateStore.appendEvent("system.error", { scope: "kick-reader", message: error?.message || String(error) }, "bridge");
    scheduleReconnect("error");
  });

  kickConnection.on(Events.Disconnected, () => {
    log("kick reader disconnected");
    stateStore.appendEvent("system.health", { kickConnected: false, channel: config.kickChannel }, "bridge");
    stateStore.setSnapshot("kick", {
      channel: config.kickChannel,
      connectionMode: "unofficial-connector",
      connected: false,
      disconnectedAt: new Date().toISOString(),
    });
    syncRuntimeHealthSnapshot({ kickConnected: false });
    scheduleReconnect("disconnect");
  });

  kickConnection.on(Events.ChatMessage, (message) => {
    handleKickMessage(message).catch((error) => {
      log(`chat handling failed: ${error instanceof Error ? error.message : error}`);
    });
  });

  await kickConnection.connect();
}

function startProactiveScheduler() {
  proactiveTimer = setInterval(() => {
    if (!proactiveEnabled || muted || shuttingDown) {
      return;
    }

    const now = Date.now();
    const idleFor = now - (lastViewerActivityAt || 0);
    const proactiveFor = now - (lastProactiveAt || 0);
    if (!lastViewerActivityAt) {
      return;
    }

    if (runAutopilotTick()) {
      return;
    }

    if (idleFor < IDLE_FILLER_MS || proactiveFor < PROACTIVE_COOLDOWN_MS) {
      return;
    }

    emitProactiveSegment(currentMode);
  }, PROACTIVE_TICK_MS);
}

async function applyExternalCommand(command) {
  const payload = command.payload || {};
  stateStore.appendEvent("operator.command.claimed", command, "bridge");

  if (command.type === "emergency-stop") {
    enableEmergencyStop(String(payload.reason || "Operator emergency stop"));
    return { ok: true, handledAs: "emergency-stop", active: true };
  }

  if (command.type === "resume-live") {
    clearEmergencyStop();
    return { ok: true, handledAs: "resume-live", active: false };
  }

  if (command.type === "blacklist-user") {
    const user = String(payload.user || "").trim();
    if (!user) {
      return { ok: false, handledAs: "blacklist-user", reason: "missing-user" };
    }
    const control = updateAudienceControl(user, {
      blocked: true,
      allowed: false,
      note: String(payload.reason || "operator block"),
    });
    emitStage("status", {
      label: "guarded",
      detail: `Blocked ${user}`,
      mood: "angry",
      note: control?.note || "operator block",
    });
    return { ok: true, handledAs: "blacklist-user", user };
  }

  if (command.type === "whitelist-user") {
    const user = String(payload.user || "").trim();
    if (!user) {
      return { ok: false, handledAs: "whitelist-user", reason: "missing-user" };
    }
    updateAudienceControl(user, {
      blocked: false,
      allowed: true,
      note: String(payload.note || "trusted chatter"),
    });
    emitStage("status", {
      label: "trusted",
      detail: `Whitelisted ${user}`,
      mood: "idle",
      note: String(payload.note || "trusted chatter"),
    });
    return { ok: true, handledAs: "whitelist-user", user };
  }

  if (command.type === "set-user-cooldown") {
    const user = String(payload.user || "").trim();
    if (!user) {
      return { ok: false, handledAs: "set-user-cooldown", reason: "missing-user" };
    }
    const control = updateAudienceControl(user, {
      cooldownMultiplier: payload.multiplier,
      note: String(payload.note || `cooldown x${payload.multiplier || 1}`),
    });
    emitStage("status", {
      label: "guarded",
      detail: `Cooldown tuned for ${user}`,
      mood: "idle",
      note: `x${control?.cooldownMultiplier || 1}`,
    });
    return {
      ok: true,
      handledAs: "set-user-cooldown",
      user,
      cooldownMultiplier: control?.cooldownMultiplier || 1,
    };
  }

  if (command.type === "clear-user-control") {
    const user = String(payload.user || "").trim();
    if (!user) {
      return { ok: false, handledAs: "clear-user-control", reason: "missing-user" };
    }
    const cleared = clearAudienceControl(user);
    emitStage("status", {
      label: "live",
      detail: cleared ? `Cleared controls for ${user}` : `No controls found for ${user}`,
      mood: "idle",
      note: "Operator crowd control",
    });
    return { ok: true, handledAs: "clear-user-control", user, cleared };
  }

  if (isSpeechRestrictedByEmergency(command.type)) {
    noteEmergencyStopCommandDrop(command.type, payload);
    emitStage("status", {
      label: "stopped",
      detail: "Emergency stop is active",
      mood: "angry",
      note: audienceState.emergencyStopReason || "Clear emergency stop before resuming",
    });
    return { ok: false, handledAs: "blocked-by-emergency-stop", command: command.type };
  }

  if (command.type === "inject-viewer-message") {
    await handleViewerMessage(payload.user || "viewer", payload.message || "");
    return { ok: true, handledAs: "inject-viewer-message" };
  }

  if (command.type === "set-mode") {
    currentMode = getModeDefinition(payload.mode || "host").label;
    currentSegment = gameState.active ? gameState.segment || gameState.name || "" : "";
    emitShowUpdate({
      title: currentMode,
      status: `mode switched to ${currentMode}`,
      segment: gameState.active ? gameState.segment || gameState.name : "Live chat",
      score: gameState.active ? formatLeaderboard() : "No active game",
    });
    syncShowSnapshot({ mode: currentMode, currentSegment });
    syncStageSnapshot({ lastMood: payload.mood || "idle", lastNote: `Mode: ${currentMode}` });
    emitStage("status", {
      label: currentMode,
      detail: `Mode switched to ${currentMode}`,
      mood: payload.mood || "idle",
      note: `Mode: ${currentMode}`,
    });
    return { ok: true, handledAs: "set-mode", mode: currentMode };
  }

  if (command.type === "force-emotion") {
    emitStage("avatar", {
      mood: payload.mood || "excited",
      expression: payload.expression || payload.mood || "excited",
      note: payload.note || "Operator override",
      holdMs: payload.holdMs || 9000,
      settleMood: payload.settleMood || "idle",
    });
    syncStageSnapshot({ lastMood: payload.mood || "excited", lastNote: payload.note || "Operator override" });
    return { ok: true, handledAs: "force-emotion" };
  }

  if (command.type === "mute") {
    muted = true;
    stopVoicePlayback("Operator mute active");
    syncShowSnapshot();
    emitStage("status", {
      label: "muted",
      detail: "Voice output paused",
      mood: "idle",
      note: "Operator mute active",
    });
    return { ok: true, handledAs: "mute" };
  }

  if (command.type === "unmute") {
    if (audienceState.emergencyStopEnabled) {
      emitStage("status", {
        label: "stopped",
        detail: "Clear emergency stop before unmuting",
        mood: "angry",
        note: audienceState.emergencyStopReason || "Emergency stop active",
      });
      return { ok: false, handledAs: "unmute-blocked", emergencyStop: true };
    }
    muted = false;
    syncVoiceSnapshot();
    syncShowSnapshot();
    emitStage("status", {
      label: "live",
      detail: "Voice output resumed",
      mood: "idle",
      note: "Listening for chaos",
    });
    return { ok: true, handledAs: "unmute" };
  }

  if (command.type === "set-voice") {
    applyVoiceSettings(payload);
    emitStage("status", {
      label: voiceState.enabled ? "voice live" : "voice paused",
      detail: voiceState.enabled ? "Stage voice enabled" : "Stage voice disabled",
      mood: "idle",
      note: voiceState.preferredVoice
        ? `${voiceState.deliveryMode} · ${voiceState.preferredVoice}`
        : `${voiceState.deliveryMode} · Rate ${voiceState.rate.toFixed(2)} · Pitch ${voiceState.pitch.toFixed(2)}`,
    });
    return {
      ok: true,
      handledAs: "set-voice",
      enabled: voiceState.enabled,
      provider: voiceState.provider,
      deliveryMode: voiceState.deliveryMode,
      preferredVoice: voiceState.preferredVoice,
    };
  }

  if (command.type === "preview-voice") {
    const text = String(payload.text || "Voice check. The stream bot can now talk on stage.").trim();
    if (!text) {
      return { ok: false, handledAs: "preview-voice", reason: "missing-text" };
    }
    const deliveryMode = getVoiceDeliveryAction(payload);
    voiceState.lastPreviewAt = new Date().toISOString();
    syncVoiceSnapshot({ lastPreviewAt: voiceState.lastPreviewAt });
    emitAgentSpeech({
      text,
      mood: payload.mood || "talking",
      holdMs: payload.holdMs || 7500,
      settleMood: payload.settleMood || "idle",
      note: payload.note || "Voice preview",
      voiceAction: deliveryMode,
    });
    emitStage("status", {
      label: "voice preview",
      detail: "Preview pushed to stage",
      mood: payload.mood || "talking",
      note: `${payload.note || "Voice preview"} · ${deliveryMode}`,
    });
    return { ok: true, handledAs: "preview-voice", text, deliveryMode };
  }

  if (command.type === "stop-voice") {
    stopVoicePlayback(payload.note || "Operator stop");
    emitStage("status", {
      label: "voice stopped",
      detail: "Stage voice cancelled",
      mood: "idle",
      note: payload.note || "Operator stop",
    });
    return { ok: true, handledAs: "stop-voice" };
  }

  if (command.type === "run-segment") {
    currentMode = getModeDefinition(payload.mode || currentMode).label;
    currentSegment = payload.segment || "manual-segment";
    emitShowUpdate({
      title: currentMode,
      status: payload.note || "manual segment",
      segment: currentSegment,
      score: payload.score || "Chat decides the outcome",
    });
    syncShowSnapshot({ mode: currentMode, currentSegment });
    emitAgentSpeech({
      text: payload.text || "Attention chat. A segment has begun.",
      mood: payload.mood || "excited",
      holdMs: payload.holdMs || 7500,
      settleMood: "idle",
      note: payload.note || "Operator segment",
    });
    lastProactiveAt = Date.now();
    stateStore.appendEvent("show.segment.started", {
      segment: currentSegment,
      mode: currentMode,
      text: payload.text || "Attention chat. A segment has begun.",
    }, "bridge");
    return { ok: true, handledAs: "run-segment", segment: currentSegment, mode: currentMode };
  }

  if (command.type === "start-game") {
    const preset = applyGamePreset(payload.game || payload.segment || "Game", payload.prompt || "");
    currentMode = getModeDefinition(payload.mode || "game-host").label;
    gameState.active = true;
    gameState.name = preset.name;
    gameState.prompt = preset.prompt;
    gameState.segment = payload.segment || preset.segment;
    gameState.round = Math.max(1, Number(payload.round || 1));
    gameState.leaderboard = {};
    gameState.lastWinner = "";
    gameState.lastWinnerScore = "";
    gameState.startedAt = new Date().toISOString();
    gameState.endedAt = null;
    currentSegment = gameState.segment;
    const introText =
      payload.text || `${gameState.name} is live. ${gameState.prompt}`;
    emitShowUpdate({
      title: gameState.name,
      status: gameState.prompt || "game live",
      segment: `Round ${gameState.round} · ${gameState.segment}`,
      score: payload.score || formatLeaderboard(),
    });
    syncShowSnapshot({ mode: currentMode, currentSegment, currentGame: gameState.name });
    syncGameSnapshot();
    emitAgentSpeech({
      text: introText,
      mood: payload.mood || "excited",
      holdMs: payload.holdMs || 9000,
      settleMood: "idle",
      note: payload.note || "Game started",
    });
    lastProactiveAt = Date.now();
    syncStageSnapshot({ lastMood: payload.mood || "excited", lastNote: `${gameState.name} started` });
    stateStore.appendEvent("game.state.updated", {
      action: "start",
      game: gameState.name,
      prompt: gameState.prompt,
      score: payload.score || formatLeaderboard(),
      round: gameState.round,
    }, "bridge");
    return { ok: true, handledAs: "start-game", game: gameState.name, round: gameState.round };
  }

  if (command.type === "award-point") {
    const user = String(payload.user || "chat").trim() || "chat";
    const points = Math.max(1, Number(payload.points || 1));
    gameState.active = true;
    if (!gameState.name) {
      const preset = applyGamePreset(payload.game || "Game", payload.prompt || "");
      gameState.name = preset.name;
      gameState.prompt = preset.prompt;
      gameState.segment = preset.segment;
      gameState.round = Math.max(1, Number(payload.round || 1));
      gameState.startedAt = new Date().toISOString();
      gameState.endedAt = null;
    }
    gameState.leaderboard[user] = Number(gameState.leaderboard[user] || 0) + points;
    gameState.round = Math.max(Number(gameState.round || 1), getLeaderboardEntries().reduce((max, entry) => Math.max(max, entry.points), 1));
    const scoreLine = payload.score || formatLeaderboard();
    currentSegment = gameState.segment || "game";
    emitShowUpdate({
      title: gameState.name,
      score: scoreLine,
      status: payload.status || `${user} scores`,
      segment: `Round ${gameState.round} · ${gameState.segment || "game"}`,
    });
    syncShowSnapshot({ currentSegment, currentGame: gameState.name });
    syncGameSnapshot();
    syncStageSnapshot({ lastMood: "excited", lastNote: `${user} scores` });
    emitStage("status", {
      label: "game",
      detail: `${user} scores`,
      mood: "excited",
      note: scoreLine,
      holdMs: payload.holdMs || 7000,
      settleMood: "idle",
    });
    stateStore.appendEvent("game.state.updated", {
      action: "award-point",
      user,
      points,
      score: scoreLine,
      leaderboard: getLeaderboardEntries(),
    }, "bridge");
    return { ok: true, handledAs: "award-point", user, score: scoreLine };
  }

  if (command.type === "end-game") {
    const winner = String(payload.winner || getLeaderboardEntries()[0]?.user || "chat");
    const scoreLine = payload.score || formatLeaderboard();
    if (winner) {
      gameState.lastWinner = winner;
      gameState.lastWinnerScore = scoreLine;
      gameState.recentWinners = [
        {
          game: gameState.name || payload.game || "Game",
          winner,
          score: scoreLine,
          endedAt: new Date().toISOString(),
        },
        ...(Array.isArray(gameState.recentWinners) ? gameState.recentWinners : []),
      ].slice(0, 8);
    }
    gameState.active = false;
    gameState.endedAt = new Date().toISOString();
    currentSegment = "";
    emitShowUpdate({
      status: payload.status || "friendly chaos engine",
      segment: payload.segment || "Live chat",
      score: `Winner: ${winner}`,
    });
    syncShowSnapshot({ currentSegment, currentGame: null });
    syncGameSnapshot();
    syncStageSnapshot({ lastMood: payload.mood || "excited", lastNote: `Winner: ${winner}` });
    emitAgentSpeech({
      text: payload.text || `${winner} takes ${gameState.name || "the round"}. Score line: ${scoreLine}.`,
      mood: payload.mood || "excited",
      holdMs: payload.holdMs || 8500,
      settleMood: "idle",
      note: payload.note || "Game ended",
    });
    stateStore.appendEvent("game.state.updated", {
      action: "end",
      winner,
      score: scoreLine,
      game: gameState.name || payload.game || "Game",
    }, "bridge");
    return { ok: true, handledAs: "end-game", winner, score: scoreLine };
  }

  if (command.type === "set-persona-intensity") {
    personaIntensity = payload.level || "very-edgy";
    emitShowUpdate({
      status: `persona ${personaIntensity}`,
    });
    syncShowSnapshot();
    return { ok: true, handledAs: "set-persona-intensity", level: personaIntensity };
  }

  if (command.type === "set-proactive") {
    proactiveEnabled = payload.enabled !== false;
    audienceState.autoPilotEnabled = proactiveEnabled;
    emitShowUpdate({
      status: proactiveEnabled ? "idle filler armed" : "idle filler paused",
    });
    syncShowSnapshot();
    syncAudienceSnapshot();
    emitStage("status", {
      label: proactiveEnabled ? "proactive" : "manual",
      detail: proactiveEnabled ? "Idle filler armed" : "Idle filler paused",
      mood: "idle",
      note: proactiveEnabled ? "Scheduler active" : "Scheduler paused",
    });
    return { ok: true, handledAs: "set-proactive", enabled: proactiveEnabled };
  }

  if (command.type === "set-anti-spam") {
    audienceState.antiSpamEnabled = payload.enabled !== false;
    syncAudienceSnapshot();
    emitShowUpdate({
      status: audienceState.antiSpamEnabled ? "anti-spam armed" : "anti-spam paused",
    });
    emitStage("status", {
      label: audienceState.antiSpamEnabled ? "guarded" : "loose",
      detail: audienceState.antiSpamEnabled ? "Anti-spam enabled" : "Anti-spam disabled",
      mood: "idle",
      note: audienceState.antiSpamEnabled ? "Crowd control active" : "Crowd control paused",
    });
    return { ok: true, handledAs: "set-anti-spam", enabled: audienceState.antiSpamEnabled };
  }

  if (command.type === "force-autopilot") {
    const ran = runAutopilotTick(true);
    return { ok: true, handledAs: "force-autopilot", ran };
  }

  if (command.type === "reset-stage") {
    currentSegment = "";
    resetGameState();
    stopVoicePlayback("Stage reset");
    emitStage("reset", {});
    showState = {
      title: "open-face",
      status: "friendly chaos engine",
      segment: "Sleep mode",
      score: "No active game",
    };
    emitStage("show", showState);
    emitStage("voice", {
      action: "configure",
      enabled: voiceState.enabled,
      provider: voiceState.provider,
      deliveryMode: voiceState.deliveryMode,
      preferredVoice: voiceState.preferredVoice,
      rate: voiceState.rate,
      pitch: voiceState.pitch,
      volume: voiceState.volume,
      note: "Voice settings restored",
    });
    syncShowSnapshot({ currentSegment });
    syncGameSnapshot();
    syncStageSnapshot({ lastMood: "sleeping", lastNote: "Listening for chaos" });
    return { ok: true, handledAs: "reset-stage" };
  }

  if (command.type === "amnesia") {
    memory.messageCount = 0;
    memory.lastBitMessageAt = 0;
    memory.viewers = {};
    saveMemory();
    resetGameState();
    emitShowUpdate({
      status: "fresh slate",
      score: "No active game",
    });
    syncShowSnapshot({ currentSegment: "" });
    syncGameSnapshot();
    syncStageSnapshot({ lastMood: "idle", lastNote: "Fresh slate" });
    emitStage("status", {
      label: "live",
      detail: "Viewer memory cleared",
      mood: "idle",
      note: "Fresh slate",
    });
    return { ok: true, handledAs: "amnesia" };
  }

  return { ok: false, handledAs: "unknown-command" };
}

function startCommandPolling() {
  const runPoll = async () => {
    if (shuttingDown) {
      return;
    }

    if (commandPollInFlight) {
      commandPollOverlapCount += 1;
      syncRuntimeHealthSnapshot();
      stateStore.appendEvent("system.health", {
        status: "degraded",
        reason: "command-poll-overlap",
        overlapCount: commandPollOverlapCount,
      }, "bridge");
      commandPollTimer = setTimeout(runPoll, COMMAND_POLL_MS);
      return;
    }

    commandPollInFlight = true;
    commandPollIteration += 1;
    lastCommandPollStartedAt = Date.now();
    syncRuntimeHealthSnapshot();

    try {
      const recovered = stateStore.requeueStaleClaimedCommands(COMMAND_CLAIM_STALE_MS);
      if (recovered.length) {
        commandPollRecoveredCount += recovered.length;
        log(`re-queued ${recovered.length} stale claimed command(s)`);
        stateStore.appendEvent("system.health", {
          status: "degraded",
          reason: "stale-claimed-commands-requeued",
          count: recovered.length,
          commands: recovered.map((command) => ({ id: command.id, type: command.type })),
        }, "bridge");
      }

      const commands = stateStore.claimPendingCommands(12);
      for (const command of commands) {
        try {
          const result = await applyExternalCommand(command);
          stateStore.completeCommand(command.id, "done", result);
        } catch (error) {
          stateStore.completeCommand(command.id, "failed", {
            message: error instanceof Error ? error.message : String(error),
          });
        }
      }

      commandPollSuccessCount += 1;
      lastCommandPollError = "";
    } catch (error) {
      commandPollFailureCount += 1;
      lastCommandPollError = error instanceof Error ? error.message : String(error);
      log(`command polling failed: ${lastCommandPollError}`);
      stateStore.appendEvent("system.health", {
        status: "degraded",
        reason: "command-poll-failed",
        message: lastCommandPollError,
        failureCount: commandPollFailureCount,
      }, "bridge");
    } finally {
      lastCommandPollCompletedAt = Date.now();
      lastCommandPollDurationMs = Math.max(0, lastCommandPollCompletedAt - lastCommandPollStartedAt);
      commandPollInFlight = false;
      syncRuntimeHealthSnapshot();
      if (!shuttingDown) {
        commandPollTimer = setTimeout(runPoll, COMMAND_POLL_MS);
      }
    }
  };

  commandPollTimer = setTimeout(runPoll, 0);
}

function handleCommand(line) {
  const trimmed = line.trim();

  if (!trimmed) {
    return true;
  }

  if (trimmed === "/help") {
    printHelp();
    return true;
  }

  if (trimmed === "/quit" || trimmed === "/exit") {
    return false;
  }

  if (trimmed === "/reset") {
    emitStage("reset", {});
    log("stage reset");
    return true;
  }

  if (trimmed === "/amnesia") {
    memory.messageCount = 0;
    memory.lastBitMessageAt = 0;
    memory.viewers = {};
    saveMemory();
    resetGameState();
    syncGameSnapshot();
    syncShowSnapshot({ currentSegment: "" });
    log("viewer memory cleared");
    emitStage("status", {
      label: "Live",
      detail: "Viewer memory cleared",
      mood: "idle",
      note: "Fresh slate",
    });
    return true;
  }

  if (trimmed.startsWith("/say ")) {
    const text = trimmed.slice(5).trim();
    emitAgentSpeech({
      text,
      mood: inferMoodFromText(text),
    });
    return true;
  }

  if (trimmed.startsWith("/voice ")) {
    const value = trimmed.slice(7).trim().toLowerCase();
    applyVoiceSettings({ enabled: value === "on", note: `Voice ${value === "on" ? "enabled" : "disabled"} from REPL` });
    emitStage("status", {
      label: voiceState.enabled ? "voice live" : "voice paused",
      detail: voiceState.enabled ? "Stage voice enabled" : "Stage voice disabled",
      mood: "idle",
      note: "Voice control",
    });
    return true;
  }

  if (trimmed.startsWith("/voice-mode ")) {
    const value = trimmed.slice(12).trim().toLowerCase();
    applyVoiceSettings({
      deliveryMode: value === "enqueue" ? "enqueue" : "replace",
      note: `Voice mode ${value === "enqueue" ? "enqueue" : "replace"} from REPL`,
    });
    return true;
  }

  if (trimmed.startsWith("/voice-provider ")) {
    const provider = normalizeVoiceProvider(trimmed.slice(16).trim());
    applyVoiceSettings({
      provider,
      note: `Voice provider ${provider} from REPL`,
    });
    return true;
  }

  if (trimmed.startsWith("/voice-name ")) {
    const preferredVoice = trimmed.slice(12).trim();
    applyVoiceSettings({ preferredVoice, note: "Voice name updated from REPL" });
    return true;
  }

  if (trimmed.startsWith("/voice-rate ")) {
    applyVoiceSettings({ rate: trimmed.slice(12).trim(), note: "Voice rate updated from REPL" });
    return true;
  }

  if (trimmed.startsWith("/voice-pitch ")) {
    applyVoiceSettings({ pitch: trimmed.slice(13).trim(), note: "Voice pitch updated from REPL" });
    return true;
  }

  if (trimmed.startsWith("/voice-volume ")) {
    applyVoiceSettings({ volume: trimmed.slice(14).trim(), note: "Voice volume updated from REPL" });
    return true;
  }

  if (trimmed.startsWith("/voice-preview ")) {
    const text = trimmed.slice(15).trim();
    if (text) {
      voiceState.lastPreviewAt = new Date().toISOString();
      syncVoiceSnapshot({ lastPreviewAt: voiceState.lastPreviewAt });
      emitAgentSpeech({
        text,
        mood: inferMoodFromText(text),
        holdMs: 7500,
        settleMood: "idle",
        note: "Voice preview",
      });
    }
    return true;
  }

  if (trimmed === "/voice-stop") {
    stopVoicePlayback("Voice stopped from REPL");
    return true;
  }

  if (trimmed.startsWith("/block ")) {
    const raw = trimmed.slice(7).trim();
    const [user, ...reasonParts] = raw.split(/\s+/);
    if (!user) {
      return true;
    }
    updateAudienceControl(user, {
      blocked: true,
      allowed: false,
      note: reasonParts.join(" ").trim() || "operator block",
    });
    log(`blocked ${user}`);
    return true;
  }

  if (trimmed.startsWith("/allow ")) {
    const raw = trimmed.slice(7).trim();
    const [user, ...noteParts] = raw.split(/\s+/);
    if (!user) {
      return true;
    }
    updateAudienceControl(user, {
      blocked: false,
      allowed: true,
      note: noteParts.join(" ").trim() || "trusted chatter",
    });
    log(`whitelisted ${user}`);
    return true;
  }

  if (trimmed.startsWith("/cooldown ")) {
    const raw = trimmed.slice(10).trim().split(/\s+/);
    const user = raw[0];
    const multiplier = raw[1];
    if (!user) {
      return true;
    }
    const control = updateAudienceControl(user, {
      cooldownMultiplier: multiplier,
      note: `cooldown x${multiplier || 1}`,
    });
    log(`cooldown set for ${user}: x${control?.cooldownMultiplier || 1}`);
    return true;
  }

  if (trimmed.startsWith("/clear-user ")) {
    const user = trimmed.slice(12).trim();
    if (!user) {
      return true;
    }
    clearAudienceControl(user);
    log(`cleared controls for ${user}`);
    return true;
  }

  if (trimmed.startsWith("/stop")) {
    const reason = trimmed.slice(5).trim() || "Operator emergency stop";
    enableEmergencyStop(reason);
    log(`emergency stop enabled: ${reason}`);
    return true;
  }

  if (trimmed === "/resume-live") {
    clearEmergencyStop();
    log("emergency stop cleared");
    return true;
  }

  if (trimmed.startsWith("/mood ")) {
    const mood = trimmed.slice(6).trim() || "idle";
    emitStage("avatar", {
      mood,
      expression: mood,
      note: `Mood set to ${mood}`,
    });
    return true;
  }

  if (trimmed.startsWith("/mode ")) {
    currentMode = getModeDefinition(trimmed.slice(6).trim() || "host").label;
    currentSegment = "";
    syncShowSnapshot({ mode: currentMode, currentSegment });
    emitStage("status", {
      label: currentMode,
      detail: `Mode switched to ${currentMode}`,
      mood: currentMode === "judge" ? "angry" : currentMode === "confessional" ? "sad" : "idle",
      note: `Mode: ${currentMode}`,
    });
    return true;
  }

  if (trimmed.startsWith("/intensity ")) {
    const nextLevel = trimmed.slice(11).trim() || "very-edgy";
    personaIntensity = PERSONA_INTENSITY_STYLES[nextLevel] ? nextLevel : "very-edgy";
    syncShowSnapshot();
    log(`persona intensity set to ${personaIntensity}`);
    return true;
  }

  if (trimmed.startsWith("/proactive ")) {
    const value = trimmed.slice(11).trim().toLowerCase();
    proactiveEnabled = value !== "off";
    audienceState.autoPilotEnabled = proactiveEnabled;
    syncShowSnapshot();
    syncAudienceSnapshot();
    log(`proactive scheduler ${proactiveEnabled ? "enabled" : "disabled"}`);
    return true;
  }

  if (trimmed.startsWith("/antispam ")) {
    const value = trimmed.slice(10).trim().toLowerCase();
    audienceState.antiSpamEnabled = value !== "off";
    syncAudienceSnapshot();
    log(`anti-spam ${audienceState.antiSpamEnabled ? "enabled" : "disabled"}`);
    return true;
  }

  if (trimmed === "/autopilot") {
    const ran = runAutopilotTick(true);
    log(`autopilot ${ran ? "ran" : "skipped"}`);
    return true;
  }

  if (trimmed.startsWith("/game ")) {
    const [, payload] = trimmed.split("/game ");
    const [name, prompt] = payload.split("|").map((part) => part.trim());
    const preset = applyGamePreset(name || "Game", prompt || "");
    currentMode = "game-host";
    gameState.active = true;
    gameState.name = preset.name;
    gameState.prompt = preset.prompt;
    gameState.segment = preset.segment;
    gameState.round = 1;
    gameState.leaderboard = {};
    gameState.startedAt = new Date().toISOString();
    gameState.endedAt = null;
    currentSegment = gameState.segment;
    emitShowUpdate({
      title: gameState.name,
      status: gameState.prompt,
      segment: `Round 1 · ${gameState.segment}`,
      score: formatLeaderboard(),
    });
    syncGameSnapshot();
    log(`game started: ${gameState.name}`);
    return true;
  }

  if (trimmed.startsWith("/point ")) {
    const raw = trimmed.slice(7).trim();
    const [user, rawPoints] = raw.split(/\s+/);
    const points = Math.max(1, Number(rawPoints || 1));
    const safeUser = user || "chat";
    gameState.active = true;
    if (!gameState.name) {
      const preset = applyGamePreset("Game");
      gameState.name = preset.name;
      gameState.prompt = preset.prompt;
      gameState.segment = preset.segment;
      gameState.round = 1;
      gameState.startedAt = new Date().toISOString();
    }
    gameState.leaderboard[safeUser] = Number(gameState.leaderboard[safeUser] || 0) + points;
    gameState.round = Math.max(Number(gameState.round || 1), getLeaderboardEntries().reduce((max, entry) => Math.max(max, entry.points), 1));
    emitShowUpdate({
      title: gameState.name,
      status: `${safeUser} scores`,
      segment: `Round ${gameState.round} · ${gameState.segment || "game"}`,
      score: formatLeaderboard(),
    });
    syncGameSnapshot();
    log(`point awarded: ${safeUser} +${points}`);
    return true;
  }

  if (trimmed.startsWith("/winner ")) {
    const winner = trimmed.slice(8).trim() || getLeaderboardEntries()[0]?.user || "chat";
    gameState.lastWinner = winner;
    gameState.lastWinnerScore = formatLeaderboard();
    gameState.recentWinners = [
      {
        game: gameState.name || "Game",
        winner,
        score: gameState.lastWinnerScore,
        endedAt: new Date().toISOString(),
      },
      ...(Array.isArray(gameState.recentWinners) ? gameState.recentWinners : []),
    ].slice(0, 8);
    gameState.active = false;
    gameState.endedAt = new Date().toISOString();
    currentSegment = "";
    emitShowUpdate({
      status: "friendly chaos engine",
      segment: "Live chat",
      score: `Winner: ${winner}`,
    });
    syncGameSnapshot();
    syncShowSnapshot({ currentSegment });
    log(`winner recorded: ${winner}`);
    return true;
  }

  if (trimmed.startsWith("/status ")) {
    const [, payload] = trimmed.split("/status ");
    const [label, detail] = payload.split("|").map((part) => part.trim());
    emitStage("status", {
      label: label || "Live",
      detail: detail || "Listening for chaos",
    });
    return true;
  }

  if (trimmed.startsWith("/chat ")) {
    const [, payload] = trimmed.split("/chat ");
    const [user, message] = payload.split("|").map((part) => part.trim());
    emitStage("chat", {
      user: user || "chat",
      message: message || "",
      chip: "Manual",
    });
    return true;
  }

  return null;
}

async function processLine(line) {
  const commandResult = handleCommand(line);
  if (commandResult === false) {
    await shutdown();
    process.exit(0);
  }

  if (commandResult === true) {
    return;
  }

  const separator = line.indexOf(":");
  if (separator === -1) {
    log("Expected 'user: message' or a slash command. Use /help.");
    return;
  }

  const user = line.slice(0, separator);
  const message = line.slice(separator + 1);
  await handleViewerMessage(user, message);
}

function attachRepl() {
  rl = readline.createInterface({
    input,
    output,
    prompt: "> ",
    terminal: true,
  });

  rl.prompt();

  rl.on("line", async (line) => {
    try {
      await processLine(line);
    } catch (error) {
      log(error instanceof Error ? error.message : String(error));
    }
    rl?.prompt();
  });

  rl.on("close", () => {
    log("interactive REPL detached");
    rl = null;
    if (config.interactive && !config.daemon) {
      shutdown().finally(() => process.exit(0));
    }
  });
}

function startKeepAlive() {
  keepAliveTimer = setInterval(() => {
    syncRuntimeHealthSnapshot();
  }, 60_000);
}

function startRuntimeHeartbeat() {
  runtimeHeartbeatTimer = setInterval(() => {
    syncRuntimeHealthSnapshot();
  }, RUNTIME_HEARTBEAT_MS);
}

async function shutdown() {
  shuttingDown = true;
  stopVoicePlayback("Bridge shutdown");

  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
    keepAliveTimer = null;
  }

  if (commandPollTimer) {
    clearTimeout(commandPollTimer);
    commandPollTimer = null;
  }

  if (runtimeHeartbeatTimer) {
    clearInterval(runtimeHeartbeatTimer);
    runtimeHeartbeatTimer = null;
  }

  if (proactiveTimer) {
    clearInterval(proactiveTimer);
    proactiveTimer = null;
  }

  if (kickConnection) {
    try {
      kickConnection.disconnect?.();
    } catch {}
    kickConnection = null;
  }
}

async function main() {
  ensureStageReady();

  log(`open-face bridge ready`);
  log(
    `stage=${config.stage} provider=${config.provider} model=${config.provider === "openai" ? config.model : "mock"} kick=${config.kickRead ? config.kickChannel : "off"} mode=${config.daemon ? "daemon" : "interactive"} stdinTTY=${Boolean(input.isTTY)}`,
  );
  printHelp();
  syncProviderSnapshot();
  syncShowSnapshot();
  syncRuntimeHealthSnapshot({ status: "starting" });
  syncVoiceSnapshot();
  syncMemorySnapshot();
  syncModerationSnapshot();
  syncGameSnapshot();
  syncAudienceSnapshot();
  syncObservabilitySnapshot();
  stateStore.appendEvent("system.health", { status: "starting", pid: process.pid }, "bridge");

  emitStage("status", {
    label: "Live",
    detail: "Agent bridge connected",
    mood: "idle",
    note: "Listening for chaos",
  });
  emitShowUpdate(showState);
  applyVoiceSettings({ note: "Voice sync on bridge start" });

  if (config.kickRead) {
    await connectKickReader();
  }

  if (config.once) {
    await processLine(config.once);
    if (!config.daemon) {
      return;
    }
  }

  if (config.interactive) {
    attachRepl();
  }

  if (config.daemon || !config.interactive) {
    startKeepAlive();
  }

  startCommandPolling();
  startRuntimeHeartbeat();
  startProactiveScheduler();
  syncRuntimeHealthSnapshot({ status: "running" });
  stateStore.appendEvent("system.health", { status: "running", pid: process.pid, healthStatus: getRuntimeHealthStatus() }, "bridge");

  process.on("SIGINT", async () => {
    log("received SIGINT");
    syncRuntimeHealthSnapshot({ status: "stopping" });
    stateStore.appendEvent("system.health", { status: "stopping", signal: "SIGINT" }, "bridge");
    await shutdown();
    process.exit(0);
  });

  process.on("SIGTERM", async () => {
    log("received SIGTERM");
    syncRuntimeHealthSnapshot({ status: "stopping" });
    stateStore.appendEvent("system.health", { status: "stopping", signal: "SIGTERM" }, "bridge");
    await shutdown();
    process.exit(0);
  });
}

main().catch(async (error) => {
  log(error instanceof Error ? error.message : String(error));
  lastCommandPollError = error instanceof Error ? error.message : String(error);
  syncRuntimeHealthSnapshot({ status: "failed" });
  stateStore.appendEvent("system.error", { message: error instanceof Error ? error.message : String(error) }, "bridge");
  await shutdown();
  process.exit(1);
});
