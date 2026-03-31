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
    text: "Chat is too quiet. Drop a message and wake me up before I start judging the wallpaper.",
  },
  latestIntake: {
    user: "system",
    message: "Kick is live. Drop a message and wake the bot up.",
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
    accent: "#93ff67",
    glow: "#d3c7ff",
    ink: "#16171d",
  },
};

const state = loadState();
let moodTimer = null;
let moodToken = 0;

const els = {
  faceStage: document.getElementById("face-stage"),
  expressionLabel: document.getElementById("expression-label"),
  noteChip: document.getElementById("note-chip"),
  activityUser: document.getElementById("activity-user"),
  activityText: document.getElementById("activity-text"),
  speechSpeaker: document.getElementById("speech-speaker"),
  speechText: document.getElementById("speech-text"),
  chatChip: document.getElementById("chat-chip"),
};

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

function render() {
  applyTheme();
  els.faceStage.dataset.mood = state.avatar.mood;
  els.expressionLabel.textContent = state.avatar.expression;
  els.noteChip.textContent = state.meta.note;
  els.activityUser.textContent = state.latestIntake.user;
  els.activityText.textContent = state.latestIntake.message;
  els.speechSpeaker.textContent = state.speech.speaker;
  els.speechText.textContent = state.speech.text;
  els.chatChip.textContent = state.meta.chatChip;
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
  state.speech.text = "Chat is too quiet. Drop a message and wake me up before I start judging the wallpaper.";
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

function handleHydrate(detail = {}) {
  mergeState(state, detail);
  resumeMoodSettle();
  saveState();
  render();
}

function handleReset() {
  clearMoodTimer();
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
setInterval(maybeSleep, 1000);
