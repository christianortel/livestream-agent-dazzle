import { AvatarScene } from "./avatar-scene.js";

const STORAGE_KEY = "open-face-stage-v2";
const SLEEP_TIMEOUT_MS = 240_000;
const AGENT_USER = "agent";

const defaultState = {
  avatar: {
    mood: "sleeping",
    expression: "sleeping",
  },
  status: {
    label: "sleeping",
    detail: "Listening for chaos",
  },
  speech: {
    speaker: "agent",
    text: "Chat is too quiet. Drop a message and wake me up before I start narrating the void.",
  },
  latestIntake: {
    user: "system",
    message: "Kick is live. Drop a message and wake the bot up.",
  },
  show: {
    title: "open-face",
    status: "friendly chaos engine",
    segment: "Sleep mode",
    score: "No active game",
  },
  voice: {
    enabled: false,
    provider: "browser-stage",
    activeProvider: "browser-stage",
    fallbackProvider: "browser-stage",
    deliveryMode: "replace",
    preferredVoice: "",
    rate: 1,
    pitch: 1,
    volume: 1,
    speaking: false,
    queueDepth: 0,
    supportsQueue: true,
    supported: "speechSynthesis" in window,
    providerConfigured: true,
    providerReady: true,
    lastProviderStatus: "ready",
    providerSpeakCount: 0,
    providerFallbackCount: 0,
    lastText: "",
    lastError: "",
    lastAction: "configure",
    lastRequestId: 0,
    lastStartedAt: 0,
    lastEndedAt: 0,
    lastAudioMimeType: "",
    speakingLevel: 0,
    lipSyncActive: false,
    lipSyncSource: "",
    lipSyncTickCount: 0,
    mouthShape: "rest",
    mouthShapeStrength: 0,
    visemeTickCount: 0,
  },
  meta: {
    note: "Listening for chaos",
    chatChip: "Manual",
    lastActivityAt: 0,
    moodUntil: 0,
    settleMood: "idle",
    settleExpression: "idle",
  },
  theme: {
    face: "#8f92d9",
    accent: "#78ffd0",
    glow: "#ddd2ff",
    ink: "#16171d",
  },
};

const state = loadState();
let moodTimer = null;
let moodToken = 0;
let activeUtterance = null;
let activeAudio = null;
let availableVoices = [];
let activeVoiceRequest = null;
let voiceQueue = [];
let lipSyncInterval = null;
let lipSyncReleaseTimer = null;

const els = {
  faceStage: document.getElementById("face-stage"),
  avatarCanvas: document.getElementById("avatar-canvas"),
  expressionLabel: document.getElementById("expression-label"),
  noteChip: document.getElementById("note-chip"),
  activityUser: document.getElementById("activity-user"),
  activityText: document.getElementById("activity-text"),
  showTitle: document.getElementById("show-title"),
  showStatus: document.getElementById("show-status"),
  showSegment: document.getElementById("show-segment"),
  showScore: document.getElementById("show-score"),
  speechSpeaker: document.getElementById("speech-speaker"),
  speechText: document.getElementById("speech-text"),
  chatChip: document.getElementById("chat-chip"),
};
const avatarScene = els.avatarCanvas ? new AvatarScene(els.avatarCanvas) : null;

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return structuredClone(defaultState);
    }

    return mergeState(structuredClone(defaultState), JSON.parse(saved));
  } catch (error) {
    console.warn("Failed to load avatar state", error);
    return structuredClone(defaultState);
  }
}

function mergeState(base, incoming) {
  if (!incoming || typeof incoming !== "object") {
    return base;
  }

  Object.keys(incoming).forEach((key) => {
    const next = incoming[key];

    if (Array.isArray(next)) {
      base[key] = next;
      return;
    }

    if (next && typeof next === "object") {
      base[key] = mergeState(base[key] ?? {}, next);
      return;
    }

    base[key] = next;
  });

  return base;
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function escapeText(value) {
  return String(value ?? "");
}

function applyTheme() {
  const root = document.documentElement;
  root.style.setProperty("--face", state.theme.face);
  root.style.setProperty("--accent", state.theme.accent);
  root.style.setProperty("--face-glow", state.theme.glow);
  root.style.setProperty("--ink", state.theme.ink);
}

function clampValue(value, min, max, fallback) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, numeric));
}

function getSynth() {
  return "speechSynthesis" in window ? window.speechSynthesis : null;
}

function loadVoices() {
  const synth = getSynth();
  availableVoices = synth?.getVoices?.() || [];
  state.voice.supported = Boolean(synth);
}

function pickPreferredVoice(name) {
  if (!availableVoices.length) {
    return null;
  }

  if (name) {
    const normalized = String(name).trim().toLowerCase();
    const exact = availableVoices.find((voice) => voice.name.toLowerCase() === normalized);
    if (exact) {
      return exact;
    }
    const partial = availableVoices.find((voice) => voice.name.toLowerCase().includes(normalized));
    if (partial) {
      return partial;
    }
  }

  return (
    availableVoices.find((voice) => /^en[-_]/i.test(voice.lang)) ||
    availableVoices.find((voice) => /english/i.test(voice.name)) ||
    availableVoices[0] ||
    null
  );
}

function syncVoiceUi(note = undefined) {
  state.voice.queueDepth = voiceQueue.length;
  state.voice.speaking = Boolean(activeVoiceRequest);
  if (note !== undefined) {
    state.meta.note = note;
  }
}

function normalizeMouthShape(shape = "rest") {
  const normalized = String(shape || "rest").trim().toLowerCase();
  if (["rest", "open", "wide", "round", "tight", "smile"].includes(normalized)) {
    return normalized;
  }
  return "rest";
}

function setMouthCue(shape = "rest", strength = 0, source = "") {
  state.voice.mouthShape = normalizeMouthShape(shape);
  const numeric = Number(strength);
  state.voice.mouthShapeStrength = Number.isFinite(numeric) ? Math.max(0, Math.min(1, numeric)) : 0;
  if (state.voice.mouthShapeStrength <= 0.01) {
    state.voice.mouthShape = "rest";
  }
  if (state.voice.mouthShape !== "rest") {
    state.voice.lipSyncSource = source || state.voice.lipSyncSource || "estimated";
  }
}

function setSpeakingLevel(level = 0, source = "") {
  const numeric = Number(level);
  state.voice.speakingLevel = Number.isFinite(numeric) ? Math.max(0, Math.min(1, numeric)) : 0;
  state.voice.lipSyncActive = state.voice.speakingLevel > 0.01;
  state.voice.lipSyncSource = state.voice.lipSyncActive ? source || state.voice.lipSyncSource || "estimated" : "";
  if (!state.voice.lipSyncActive) {
    setMouthCue("rest", 0, source);
  }
}

function clearLipSyncTimers() {
  if (lipSyncInterval) {
    clearInterval(lipSyncInterval);
    lipSyncInterval = null;
  }

  if (lipSyncReleaseTimer) {
    clearTimeout(lipSyncReleaseTimer);
    lipSyncReleaseTimer = null;
  }
}

function stopLipSync(source = "") {
  clearLipSyncTimers();
  setSpeakingLevel(0, source);
  setMouthCue("rest", 0, source);
}

function classifyMouthShape(fragment = "") {
  const text = String(fragment || "").trim().toLowerCase();
  if (!text) {
    return "open";
  }

  if (/[mwouq]/.test(text)) {
    return "round";
  }
  if (/^(f|v|b|p|m)/.test(text) || /th|sh|ch/.test(text)) {
    return "tight";
  }
  if (/[iey]/.test(text)) {
    return "wide";
  }
  if (/[ae]/.test(text)) {
    return "smile";
  }
  return "open";
}

function pulseLipSync(level = 1, durationMs = 140, source = "boundary", shape = "open") {
  clearTimeout(lipSyncReleaseTimer);
  setSpeakingLevel(level, source);
  setMouthCue(shape, Math.max(0.2, Number(level || 0)), source);
  lipSyncReleaseTimer = setTimeout(() => {
    setSpeakingLevel(Math.max(0.08, Number(level || 0) * 0.22), source);
    setMouthCue(shape, Math.max(0.08, Number(level || 0) * 0.18), source);
    saveState();
    render();
  }, Math.max(60, Number(durationMs || 140)));
}

function estimateLipSyncFrames(text = "", baseDurationMs = 0) {
  const tokens = String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!tokens.length) {
    return [];
  }

  const estimatedDuration = Math.max(
    Number(baseDurationMs || 0),
    tokens.reduce((total, token) => total + Math.max(110, Math.min(320, token.length * 32)), 0),
  );
  const slot = Math.max(90, Math.round(estimatedDuration / tokens.length));
  let offset = 0;
  return tokens.map((token, index) => {
    const emphasis = /[!?]/.test(token) ? 0.96 : /[aeiouy]/i.test(token) ? 0.82 : 0.68;
    const hold = Math.max(70, Math.min(slot, Math.round(slot * (0.72 + token.length / 18))));
    const frame = {
      at: offset,
      level: Math.max(0.52, Math.min(1, emphasis + (index % 2 ? 0.08 : 0))),
      hold,
      shape: classifyMouthShape(token),
    };
    offset += slot;
    return frame;
  });
}

function getBoundaryFragment(text = "", charIndex = 0) {
  const full = String(text || "");
  if (!full.trim()) {
    return "";
  }
  const start = Math.max(0, Number(charIndex || 0));
  const slice = full.slice(start);
  const match = slice.match(/^[^\s.,!?;:]+/);
  return match?.[0] || full.trim().split(/\s+/)[0] || "";
}

function startEstimatedLipSync(text = "", options = {}) {
  clearLipSyncTimers();
  const frames = estimateLipSyncFrames(text, options.durationMs || 0);
  if (!frames.length) {
    setSpeakingLevel(options.idleLevel || 0.2, options.source || "estimated");
    setMouthCue("open", options.idleLevel || 0.2, options.source || "estimated");
    return;
  }

  setSpeakingLevel(options.idleLevel || 0.2, options.source || "estimated");
  setMouthCue(frames[0].shape || "open", frames[0].level || options.idleLevel || 0.2, options.source || "estimated");
  const startedAt = performance.now();
  let index = 0;
  lipSyncInterval = setInterval(() => {
    const elapsed = performance.now() - startedAt;
    while (index < frames.length && elapsed >= frames[index].at) {
      const frame = frames[index];
      pulseLipSync(frame.level, frame.hold, options.source || "estimated", frame.shape || "open");
      state.voice.lipSyncTickCount += 1;
      state.voice.visemeTickCount += 1;
      index += 1;
    }

    if (index >= frames.length) {
      clearInterval(lipSyncInterval);
      lipSyncInterval = null;
      const linger = Math.max(80, Math.min(240, Math.round((options.durationMs || 0) * 0.08) || 110));
      lipSyncReleaseTimer = setTimeout(() => {
        setSpeakingLevel(options.idleLevel || 0.14, options.source || "estimated");
        setMouthCue("rest", 0, options.source || "estimated");
        saveState();
        render();
      }, linger);
    }
  }, 32);
}

function playNextVoiceRequest() {
  if (activeVoiceRequest || !state.voice.enabled) {
    syncVoiceUi();
    saveState();
    render();
    return;
  }

  const next = voiceQueue.shift();
  syncVoiceUi();
  if (!next) {
    saveState();
    render();
    return;
  }

  startVoiceRequest(next);
}

function cancelVoicePlayback(note = "Voice stopped", options = {}) {
  const { clearQueue = true } = options;
  const synth = getSynth();
  try {
    synth?.cancel?.();
  } catch (error) {
    state.voice.lastError = error instanceof Error ? error.message : String(error);
  }
  if (clearQueue) {
    voiceQueue = [];
  }
  if (activeAudio) {
    try {
      activeAudio.pause?.();
      activeAudio.currentTime = 0;
      activeAudio.src = "";
    } catch (error) {
      state.voice.lastError = error instanceof Error ? error.message : String(error);
    }
  }
  activeAudio = null;
  activeUtterance = null;
  activeVoiceRequest = null;
  stopLipSync("cancel");
  state.voice.lastAction = "cancel";
  state.voice.lastEndedAt = Date.now();
  syncVoiceUi(note);
}

function startVoiceRequest(request) {
  if (request.audioDataUrl) {
    state.voice.lastError = "";
    state.voice.lastText = String(request.text || "");
    state.voice.lastRequestId = Number(request.requestId || state.voice.lastRequestId || 0);
    state.voice.lastAction = String(request.action || "replace");
    state.voice.lastStartedAt = Date.now();
    state.voice.provider = request.provider || state.voice.provider;
    state.voice.activeProvider = request.provider || state.voice.activeProvider || state.voice.provider;
    state.voice.fallbackProvider = request.fallbackProvider || state.voice.fallbackProvider;
    state.voice.deliveryMode = request.deliveryMode || state.voice.deliveryMode;
    state.voice.lastAudioMimeType = String(request.audioMimeType || "");
    state.voice.providerReady = request.providerReady !== false;
    state.voice.lastProviderStatus = String(request.providerStatus || "ready");
    state.voice.lastProviderError = String(request.providerError || "");
    activeVoiceRequest = request;
    syncVoiceUi(request.note || (voiceQueue.length ? `Speaking aloud · ${voiceQueue.length} queued` : "Speaking aloud"));
    setSpeakingLevel(0.24, request.provider || "audio");
    startEstimatedLipSync(state.voice.lastText, {
      source: request.provider || "audio",
      durationMs: Math.max(320, Math.round(state.voice.lastText.length * 58)),
      idleLevel: 0.16,
    });
    saveState();
    render();
    const audio = new Audio(request.audioDataUrl);
    audio.preload = "auto";
    audio.volume = clampValue(request.volume ?? state.voice.volume, 0, 1, 1);
    audio.playbackRate = clampValue(request.rate ?? state.voice.rate, 0.6, 1.8, 1);
    state.voice.rate = audio.playbackRate;
    state.voice.volume = audio.volume;
    activeAudio = audio;

    audio.onended = () => {
      if (activeAudio !== audio) {
        return;
      }
      activeAudio = null;
      activeVoiceRequest = null;
      stopLipSync("complete");
      state.voice.lastEndedAt = Date.now();
      state.voice.lastAction = "complete";
      syncVoiceUi(
        state.avatar.mood !== "sleeping"
          ? (voiceQueue.length ? `Voice queued · ${voiceQueue.length} waiting` : "Listening for chaos")
          : state.meta.note,
      );
      saveState();
      render();
      playNextVoiceRequest();
    };

    audio.onerror = () => {
      if (activeAudio !== audio) {
        return;
      }
      activeAudio = null;
      activeVoiceRequest = null;
      stopLipSync("error");
      state.voice.lastEndedAt = Date.now();
      state.voice.lastAction = "error";
      state.voice.lastError = "audio playback failed";
      syncVoiceUi("Voice playback failed");
      saveState();
      render();
      playNextVoiceRequest();
    };

    Promise.resolve(audio.play?.())
      .then(() => {
        syncVoiceUi(request.note || (voiceQueue.length ? `Speaking aloud · ${voiceQueue.length} queued` : "Speaking aloud"));
        saveState();
        render();
      })
      .catch((error) => {
        if (activeAudio !== audio) {
          return;
        }
        activeAudio = null;
        activeVoiceRequest = null;
        stopLipSync("error");
        state.voice.lastEndedAt = Date.now();
        state.voice.lastAction = "error";
        state.voice.lastError = error instanceof Error ? error.message : String(error);
        syncVoiceUi("Voice playback failed");
        saveState();
        render();
        playNextVoiceRequest();
      });
    return;
  }

  const synth = getSynth();
  if (!synth || typeof SpeechSynthesisUtterance === "undefined") {
    state.voice.supported = false;
    state.voice.lastError = "speech synthesis unavailable";
    activeVoiceRequest = null;
    voiceQueue = [];
    state.voice.lastAction = "error";
    state.meta.note = "Voice unavailable in this browser";
    stopLipSync("error");
    syncVoiceUi();
    saveState();
    render();
    return;
  }

  loadVoices();
  state.voice.lastError = "";
  state.voice.lastText = String(request.text || "");
  state.voice.lastRequestId = Number(request.requestId || state.voice.lastRequestId || 0);
  state.voice.lastAction = String(request.action || "replace");
  state.voice.lastStartedAt = Date.now();
  state.voice.provider = request.provider || state.voice.provider;
  state.voice.activeProvider = request.provider || state.voice.activeProvider || state.voice.provider;
  state.voice.fallbackProvider = request.fallbackProvider || state.voice.fallbackProvider;
  state.voice.deliveryMode = request.deliveryMode || state.voice.deliveryMode;
  state.voice.providerReady = request.providerReady !== false;
  state.voice.lastProviderStatus = String(request.providerStatus || "ready");
  state.voice.lastProviderError = String(request.providerError || "");
  activeVoiceRequest = request;
  syncVoiceUi(request.note || (voiceQueue.length ? `Speaking aloud · ${voiceQueue.length} queued` : "Speaking aloud"));
  setSpeakingLevel(0.24, request.provider || "browser-stage");
  startEstimatedLipSync(state.voice.lastText, {
    source: request.provider || "browser-stage",
    durationMs: Math.max(260, Math.round(state.voice.lastText.length * 54)),
    idleLevel: 0.16,
  });
  saveState();
  render();
  const utterance = new SpeechSynthesisUtterance(state.voice.lastText);
  const chosenVoice = pickPreferredVoice(request.preferredVoice || state.voice.preferredVoice);
  if (chosenVoice) {
    utterance.voice = chosenVoice;
    utterance.lang = chosenVoice.lang;
    state.voice.preferredVoice = chosenVoice.name;
  }
  utterance.rate = clampValue(request.rate ?? state.voice.rate, 0.6, 1.8, 1);
  utterance.pitch = clampValue(request.pitch ?? state.voice.pitch, 0.5, 1.7, 1);
  utterance.volume = clampValue(request.volume ?? state.voice.volume, 0, 1, 1);
  state.voice.rate = utterance.rate;
  state.voice.pitch = utterance.pitch;
  state.voice.volume = utterance.volume;
  activeUtterance = utterance;

  utterance.onstart = () => {
    if (activeUtterance !== utterance) {
      return;
    }
    setSpeakingLevel(0.28, request.provider || "browser-stage");
    saveState();
    render();
  };

  utterance.onboundary = (event) => {
    if (activeUtterance !== utterance) {
      return;
    }
    const fragment = getBoundaryFragment(state.voice.lastText, event?.charIndex || 0);
    const shape = classifyMouthShape(fragment);
    if (event?.name === "sentence") {
      pulseLipSync(0.92, 180, request.provider || "browser-stage", shape);
    } else {
      pulseLipSync(0.76, 120, request.provider || "browser-stage", shape);
    }
    state.voice.lipSyncTickCount += 1;
    state.voice.visemeTickCount += 1;
    saveState();
    render();
  };

  utterance.onend = () => {
    if (activeUtterance !== utterance) {
      return;
    }
    activeUtterance = null;
    activeVoiceRequest = null;
    stopLipSync("complete");
    state.voice.lastEndedAt = Date.now();
    state.voice.lastAction = "complete";
    syncVoiceUi(state.avatar.mood !== "sleeping"
      ? (voiceQueue.length ? `Voice queued · ${voiceQueue.length} waiting` : "Listening for chaos")
      : state.meta.note);
    saveState();
    render();
    playNextVoiceRequest();
  };

  utterance.onerror = (event) => {
    if (activeUtterance !== utterance) {
      return;
    }
    activeUtterance = null;
    activeVoiceRequest = null;
    stopLipSync("error");
    state.voice.lastEndedAt = Date.now();
    state.voice.lastAction = "error";
    state.voice.lastError = event?.error || "speech synthesis error";
    syncVoiceUi("Voice playback failed");
    saveState();
    render();
    playNextVoiceRequest();
  };

  synth.speak(utterance);
  syncVoiceUi(request.note || (voiceQueue.length ? `Speaking aloud · ${voiceQueue.length} queued` : "Speaking aloud"));
  saveState();
  render();
}

function queueVoiceRequest(detail = {}, action = state.voice.deliveryMode || "replace") {
  if (!state.voice.enabled || !detail.text) {
    syncVoiceUi();
    saveState();
    render();
    return;
  }

  state.voice.supported = Boolean(getSynth()) || Boolean(detail.audioDataUrl);
  if (detail.provider) {
    state.voice.provider = detail.provider;
  }
  if (detail.audioDataUrl && detail.provider) {
    state.voice.activeProvider = String(detail.provider);
  }
  if (detail.fallbackProvider) {
    state.voice.fallbackProvider = String(detail.fallbackProvider || state.voice.fallbackProvider);
  }
  if (detail.activeProvider) {
    state.voice.activeProvider = String(detail.activeProvider || state.voice.activeProvider);
  }
  if (detail.providerConfigured !== undefined) {
    state.voice.providerConfigured = Boolean(detail.providerConfigured);
  }
  if (detail.providerReady !== undefined) {
    state.voice.providerReady = Boolean(detail.providerReady);
  }
  if (detail.providerStatus) {
    state.voice.lastProviderStatus = String(detail.providerStatus);
  }
  if (detail.providerError !== undefined) {
    state.voice.lastProviderError = String(detail.providerError || "");
  }
  if (detail.audioMimeType) {
    state.voice.lastAudioMimeType = String(detail.audioMimeType);
  }
  if (detail.preferredVoice !== undefined) {
    state.voice.preferredVoice = String(detail.preferredVoice || "");
  }
  if (detail.rate !== undefined) {
    state.voice.rate = clampValue(detail.rate, 0.6, 1.8, state.voice.rate);
  }
  if (detail.pitch !== undefined) {
    state.voice.pitch = clampValue(detail.pitch, 0.5, 1.7, state.voice.pitch);
  }
  if (detail.volume !== undefined) {
    state.voice.volume = clampValue(detail.volume, 0, 1, state.voice.volume);
  }

  const request = {
    requestId: Number(detail.requestId || Date.now()),
    text: String(detail.text || ""),
    provider: detail.provider || state.voice.provider,
    preferredVoice: detail.preferredVoice ?? state.voice.preferredVoice,
    rate: detail.rate ?? state.voice.rate,
    pitch: detail.pitch ?? state.voice.pitch,
    volume: detail.volume ?? state.voice.volume,
    note: detail.note || "Live voice",
    action,
    deliveryMode: state.voice.deliveryMode,
    audioDataUrl: detail.audioDataUrl || "",
    audioMimeType: detail.audioMimeType || "",
    fallbackProvider: detail.fallbackProvider || state.voice.fallbackProvider,
    providerReady: detail.providerReady ?? state.voice.providerReady,
    providerStatus: detail.providerStatus || state.voice.lastProviderStatus,
    providerError: detail.providerError || state.voice.lastProviderError,
  };

  if (action === "replace") {
    cancelVoicePlayback(request.note || "Voice queue refreshed");
    voiceQueue = [request];
    state.voice.lastAction = "replace";
    syncVoiceUi(voiceQueue.length > 1 ? `Voice queue refreshed · ${voiceQueue.length} queued` : request.note || "Voice queue refreshed");
    saveState();
    render();
    playNextVoiceRequest();
    return;
  }

  voiceQueue.push(request);
  state.voice.lastAction = "enqueue";
  syncVoiceUi(activeVoiceRequest ? `Voice queued · ${voiceQueue.length} waiting` : request.note || "Voice queued");
  saveState();
  render();
  playNextVoiceRequest();
}

function render() {
  applyTheme();
  els.faceStage.dataset.mood = state.avatar.mood;
  els.expressionLabel.textContent = state.avatar.expression;
  els.noteChip.textContent = state.meta.note;
  els.activityUser.textContent = state.latestIntake.user;
  els.activityText.textContent = state.latestIntake.message;
  els.showTitle.textContent = state.show.title;
  els.showStatus.textContent = state.show.status;
  els.showSegment.textContent = state.show.segment;
  els.showScore.textContent = state.show.score;
  els.speechSpeaker.textContent = state.speech.speaker;
  els.speechText.textContent = state.speech.text;
  els.chatChip.textContent = state.meta.chatChip;
  avatarScene?.setTheme(state.theme);
  avatarScene?.setMood(state.avatar.mood);
  avatarScene?.setSpeechActivity(state.voice.speakingLevel || 0);
  avatarScene?.setMouthCue(state.voice.mouthShape || "rest", state.voice.mouthShapeStrength || 0);
}

function clearMoodTimer() {
  if (moodTimer) {
    clearTimeout(moodTimer);
    moodTimer = null;
  }

  moodToken += 1;
  state.meta.moodUntil = 0;
  state.meta.settleMood = "idle";
  state.meta.settleExpression = "idle";
}

function queueMoodSettle(holdMs, nextMood = "idle", nextExpression = nextMood) {
  clearMoodTimer();

  const duration = Number(holdMs || 0);
  if (!duration || duration < 1) {
    return;
  }

  const token = moodToken;
  state.meta.moodUntil = Date.now() + duration;
  state.meta.settleMood = nextMood;
  state.meta.settleExpression = nextExpression;

  moodTimer = setTimeout(() => {
    if (token !== moodToken || state.avatar.mood === "sleeping") {
      return;
    }

    setMood(nextMood, nextExpression);
    state.status.detail = "Listening for chaos";
    state.meta.note = "Listening for chaos";
    clearMoodTimer();
    saveState();
    render();
  }, duration);
}

function resumeMoodSettle() {
  const moodUntil = Number(state.meta.moodUntil || 0);
  if (!moodUntil) {
    return;
  }

  const remaining = moodUntil - Date.now();
  if (remaining > 0) {
    queueMoodSettle(
      remaining,
      state.meta.settleMood || "idle",
      state.meta.settleExpression || state.meta.settleMood || "idle",
    );
    return;
  }

  if (!["sleeping", "idle", "thinking"].includes(state.avatar.mood)) {
    setMood("idle", "idle");
    state.status.detail = "Listening for chaos";
    state.meta.note = "Listening for chaos";
  }

  clearMoodTimer();
}

function markActivity(timestamp = Date.now()) {
  state.meta.lastActivityAt = timestamp;
}

function shouldTreatAsIncoming(user) {
  return String(user || "").trim().toLowerCase() !== AGENT_USER;
}

function setMood(mood, expression = mood) {
  state.avatar.mood = mood;
  state.avatar.expression = expression;
  state.status.label = expression;
}

function maybeSleep() {
  const lastActivityAt = Number(state.meta.lastActivityAt || 0);
  if (!lastActivityAt) {
    return;
  }

  if (Date.now() - lastActivityAt < SLEEP_TIMEOUT_MS) {
    return;
  }

  if (state.avatar.mood === "sleeping") {
    return;
  }

  setMood("sleeping", "sleeping");
  state.status.detail = "Listening for chaos";
  state.meta.note = "Listening for chaos";
  state.speech.speaker = "agent";
  state.speech.text = "Chat is too quiet. Drop a message and wake me up before I start narrating the void.";
  saveState();
  render();
}

function handleAvatar(detail = {}) {
  if (detail.mood) {
    setMood(detail.mood, detail.expression || detail.mood);
    if (detail.holdMs) {
      queueMoodSettle(detail.holdMs, detail.settleMood || "idle", detail.settleExpression || detail.settleMood || "idle");
    } else {
      clearMoodTimer();
    }
  }

  if (detail.note) {
    state.meta.note = detail.note;
  }

  if (detail.face || detail.accent || detail.glow || detail.ink) {
    handleTheme(detail);
    return;
  }

  saveState();
  render();
}

function handleSpeech(detail = {}) {
  state.speech.speaker = detail.speaker || state.speech.speaker;
  state.speech.text = detail.text || detail.message || state.speech.text;

  if (detail.mood) {
    setMood(detail.mood, detail.expression || detail.mood);
    if (detail.holdMs) {
      queueMoodSettle(detail.holdMs, detail.settleMood || "idle", detail.settleExpression || detail.settleMood || "idle");
    } else {
      clearMoodTimer();
    }
  } else if (!detail.preserveMood) {
    setMood("talking", "talking");
    if (detail.holdMs) {
      queueMoodSettle(detail.holdMs, detail.settleMood || "idle", detail.settleExpression || detail.settleMood || "idle");
    } else {
      clearMoodTimer();
    }
  }

  if (detail.note) {
    state.meta.note = detail.note;
  }

  if (detail.speaker && shouldTreatAsIncoming(detail.speaker)) {
    markActivity();
  }

  saveState();
  render();
}

function handleChat(detail = {}) {
  const incoming = Array.isArray(detail.items)
    ? detail.items.find((item) => shouldTreatAsIncoming(item.user || item.author))
    : {
        user: detail.user || detail.author || "chat",
        message: detail.message || detail.detail || "",
      };

  if (incoming && shouldTreatAsIncoming(incoming.user)) {
    state.latestIntake.user = incoming.user;
    state.latestIntake.message = incoming.message;
    markActivity();

    if (state.avatar.mood === "sleeping") {
      setMood("thinking", "thinking");
    }
  }

  if (detail.chip) {
    state.meta.chatChip = detail.chip;
  }

  if (detail.note) {
    state.meta.note = detail.note;
  }

  saveState();
  render();
}

function handleStatus(detail = {}) {
  if (detail.label) {
    state.status.label = detail.label;
  }

  if (detail.detail) {
    state.status.detail = detail.detail;
  }

  if (detail.note) {
    state.meta.note = detail.note;
  }

  if (detail.mood) {
    setMood(detail.mood, detail.expression || detail.mood);
    if (detail.holdMs) {
      queueMoodSettle(detail.holdMs, detail.settleMood || "idle", detail.settleExpression || detail.settleMood || "idle");
    } else {
      clearMoodTimer();
    }
    if (detail.mood !== "sleeping") {
      markActivity();
    }
  }

  saveState();
  render();
}

function handleTheme(detail = {}) {
  if (detail.face) {
    state.theme.face = detail.face;
  }

  if (detail.accent) {
    state.theme.accent = detail.accent;
  }

  if (detail.glow) {
    state.theme.glow = detail.glow;
  }

  if (detail.ink) {
    state.theme.ink = detail.ink;
  }

  if (detail.note) {
    state.meta.note = detail.note;
  }

  saveState();
  render();
}

function handleShow(detail = {}) {
  if (detail.title) {
    state.show.title = detail.title;
  }

  if (detail.status) {
    state.show.status = detail.status;
  }

  if (detail.segment) {
    state.show.segment = detail.segment;
  }

  if (detail.score) {
    state.show.score = detail.score;
  }

  if (detail.note) {
    state.meta.note = detail.note;
  }

  saveState();
  render();
}

function handleVoice(detail = {}) {
  if (detail.action === "configure") {
    if (typeof detail.enabled === "boolean") {
      state.voice.enabled = detail.enabled;
    }
    if (detail.provider) {
      state.voice.provider = detail.provider;
    }
    if (detail.fallbackProvider) {
      state.voice.fallbackProvider = String(detail.fallbackProvider || state.voice.fallbackProvider);
    }
    if (detail.deliveryMode) {
      state.voice.deliveryMode = detail.deliveryMode === "enqueue" ? "enqueue" : "replace";
    }
    if (detail.providerConfigured !== undefined) {
      state.voice.providerConfigured = Boolean(detail.providerConfigured);
    }
    if (detail.providerReady !== undefined) {
      state.voice.providerReady = Boolean(detail.providerReady);
    }
    if (detail.providerStatus) {
      state.voice.lastProviderStatus = String(detail.providerStatus);
    }
    if (detail.providerError !== undefined) {
      state.voice.lastProviderError = String(detail.providerError || "");
    }
    if (detail.preferredVoice !== undefined) {
      state.voice.preferredVoice = String(detail.preferredVoice || "");
    }
    if (detail.rate !== undefined) {
      state.voice.rate = clampValue(detail.rate, 0.6, 1.8, state.voice.rate);
    }
    if (detail.pitch !== undefined) {
      state.voice.pitch = clampValue(detail.pitch, 0.5, 1.7, state.voice.pitch);
    }
    if (detail.volume !== undefined) {
      state.voice.volume = clampValue(detail.volume, 0, 1, state.voice.volume);
    }
    if (detail.note) {
      state.meta.note = detail.note;
    }
    if (!state.voice.enabled) {
      cancelVoicePlayback(detail.note || "Voice disabled");
    }
    syncVoiceUi(detail.note);
    saveState();
    render();
    return;
  }

  if (detail.action === "cancel") {
    cancelVoicePlayback(detail.note || "Voice stopped");
    syncVoiceUi(detail.note || "Voice stopped");
    saveState();
    render();
    return;
  }

  if (detail.enabled !== undefined) {
    state.voice.enabled = Boolean(detail.enabled);
  }
  if (detail.provider) {
    state.voice.provider = detail.provider;
  }
  if (detail.preferredVoice !== undefined) {
    state.voice.preferredVoice = String(detail.preferredVoice || "");
  }
  if (detail.rate !== undefined) {
    state.voice.rate = clampValue(detail.rate, 0.6, 1.8, state.voice.rate);
  }
  if (detail.pitch !== undefined) {
    state.voice.pitch = clampValue(detail.pitch, 0.5, 1.7, state.voice.pitch);
  }
  if (detail.volume !== undefined) {
    state.voice.volume = clampValue(detail.volume, 0, 1, state.voice.volume);
  }

  if (!state.voice.enabled || !detail.text) {
    syncVoiceUi();
    saveState();
    render();
    return;
  }

  const action =
    detail.action === "enqueue" ? "enqueue" : detail.action === "replace" ? "replace" : state.voice.deliveryMode || "replace";
  queueVoiceRequest(detail, action);
}

function handleHydrate(detail = {}) {
  mergeState(state, detail);
  resumeMoodSettle();
  avatarScene?.setSpeechActivity(state.voice?.speakingLevel || 0);
  avatarScene?.setMouthCue(state.voice?.mouthShape || "rest", state.voice?.mouthShapeStrength || 0);
  saveState();
  render();
}

function handleReset() {
  clearMoodTimer();
  cancelVoicePlayback("Voice stopped");
  voiceQueue = [];
  activeVoiceRequest = null;
  localStorage.removeItem(STORAGE_KEY);
  Object.assign(state, structuredClone(defaultState));
  render();
}

const handlers = {
  avatar: handleAvatar,
  speech: handleSpeech,
  chat: handleChat,
  status: handleStatus,
  theme: handleTheme,
  show: handleShow,
  voice: handleVoice,
  hydrate: handleHydrate,
  reset: handleReset,
};

Object.entries(handlers).forEach(([eventName, handler]) => {
  window.addEventListener(eventName, (event) => {
    try {
      handler(event.detail || {});
    } catch (error) {
      console.error(`Failed to process ${eventName} event`, error);
    }
  });
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();

  if (key === "1") {
    handleAvatar({ mood: "idle", expression: "idle", note: "Listening for chaos" });
  }

  if (key === "2") {
    handleAvatar({ mood: "thinking", expression: "thinking", note: "Reading chat" });
  }

  if (key === "3") {
    handleSpeech({ text: "Talking mode enabled.", mood: "talking", speaker: "agent" });
  }

  if (key === "4") {
    handleAvatar({ mood: "sleeping", expression: "sleeping", note: "Listening for chaos" });
  }

  if (key === "5") {
    handleAvatar({ mood: "excited", expression: "excited", note: "Pumped up" });
  }

  if (key === "6") {
    handleAvatar({ mood: "angry", expression: "angry", note: "Locked in" });
  }

  if (key === "7") {
    handleAvatar({ mood: "sad", expression: "sad", note: "Low energy" });
  }

  if (key === "r") {
    handleReset();
  }
});

render();
resumeMoodSettle();
loadVoices();
setInterval(maybeSleep, 1000);
window.addEventListener("resize", () => avatarScene?.resize());
window.addEventListener("beforeunload", () => avatarScene?.destroy());
window.speechSynthesis?.addEventListener?.("voiceschanged", loadVoices);
