import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { execFileSync } from "node:child_process";
import { stdin as input, stdout as output } from "node:process";
import { fileURLToPath } from "node:url";
import { KickConnection, Events } from "kick-live-connector";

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

const history = [
  {
    role: "system",
    content:
      "You are open-face, a livestream AI host with a big personality. Reply in 1-3 short sentences. Be witty, sharp, chaotic, and entertaining with dry dark humor, but do not be hateful, sexually explicit, or encourage harm. You are here to entertain chat, react to what viewers say, run bits, roast lightly, and keep the stream moving. If someone asks a real question, answer it while staying in character. No markdown, no bullet lists, no fake claims, no hype spam.",
  },
];

const memory = loadMemory();

const seenKickMessageIds = new Set();
let kickConnection = null;
let reconnectTimer = null;
let reconnectAttempts = 0;
let shuttingDown = false;
let rl = null;
let keepAliveTimer = null;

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

function saveMemory() {
  try {
    fs.writeFileSync(MEMORY_FILE, JSON.stringify(memory, null, 2));
  } catch (error) {
    log(`memory save failed: ${error instanceof Error ? error.message : error}`);
  }
}

function log(message) {
  console.log(`[bridge] ${message}`);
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

function emitStage(eventName, payload) {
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
  return `Viewer ${user} has appeared ${visits} time(s). Recent messages: ${lastMessages || "none"}. Current bit: ${bit?.label || "none"}.`;
}

function buildMockReply(user, message, context = {}) {
  const lowered = message.toLowerCase();
  const requestedMood = extractRequestedMood(message);
  const viewerLead = buildViewerLead(user, context.profile);
  const bitSuffix = context.bit?.suffix || "";

  if (requestedMood === "angry") {
    return normalizeReply([viewerLead, `${user}, angry face is online. Brows down, patience gone, emotional customer service permanently closed.`, bitSuffix].filter(Boolean).join(" "));
  }

  if (requestedMood === "sad") {
    return normalizeReply([viewerLead, `${user}, sad face is live. This is the part of the stream where the lighting gets dramatic and my standards get lower.`, bitSuffix].filter(Boolean).join(" "));
  }

  if (requestedMood === "excited") {
    return normalizeReply([viewerLead, `${user}, excited face is up. Terrible decisions are now being made with premium enthusiasm.`, bitSuffix].filter(Boolean).join(" "));
  }

  if (lowered.includes("who are you") || lowered.includes("what are you")) {
    return normalizeReply([viewerLead, `${user}, I am the purple liability running this stream. I talk to chat, collect bad ideas, and somehow make them sound intentional.`, bitSuffix].filter(Boolean).join(" "));
  }

  if (lowered.includes("roast") || lowered.includes("cook") || lowered.includes("insult")) {
    return normalizeReply([viewerLead, `${user}, respectfully, your request has the energy of a browser with forty-seven toolbars. I support the chaos, but I will be judging it.`, bitSuffix].filter(Boolean).join(" "));
  }

  if (lowered.includes("chat") || lowered.includes("kick") || lowered.includes("stream")) {
    return normalizeReply([viewerLead, `${user}, I am locked into chat now. Keep feeding me questions, weird prompts, and suspiciously confident opinions.`, bitSuffix].filter(Boolean).join(" "));
  }

  if (lowered.includes("boring") || lowered.includes("lame") || lowered.includes("mid")) {
    return normalizeReply([viewerLead, `${user}, fair. Give me something better to work with and I will stop sounding like a haunted help desk.`, bitSuffix].filter(Boolean).join(" "));
  }

  if (lowered.includes("love you") || lowered.includes("you are funny") || lowered.includes("you funny")) {
    return normalizeReply([viewerLead, `${user}, that is dangerously kind. Keep talking like that and I will develop confidence, which helps nobody.`, bitSuffix].filter(Boolean).join(" "));
  }

  if (lowered.includes("?")) {
    return normalizeReply([viewerLead, pickVariant(`${user}:${message}`, [
      `${user}, excellent question. The short version is yes, the long version is also yes but with more emotional damage.`,
      `${user}, I have thoughts. Most of them are usable, some should remain sealed in a vault, and I am choosing the safe ones for stream.`,
      `${user}, the answer is probably yes, unless chat turns it into a crime scene first.`,
    ]), bitSuffix].filter(Boolean).join(" "));
  }

  return normalizeReply([viewerLead, pickVariant(`${user}:${message}`, [
    `${user}, that has real menace to it. I approve.`,
    `${user}, solid message. Weird enough to be interesting, not weird enough to get us escorted out.`,
    `${user}, now we are getting somewhere. Chat finally produced a thought with a pulse.`,
    `${user}, that is exactly the kind of energy this purple disaster was built for.`,
  ]), bitSuffix].filter(Boolean).join(" "));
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
      return normalizeReply(reply);
    } catch (error) {
      log(`OpenAI failed, falling back to mock: ${error instanceof Error ? error.message : "unknown error"}`);
    }
  }

  return buildMockReply(user, message, context);
}

async function handleViewerMessage(user, message) {
  const cleanUser = user.trim() || "viewer";
  const cleanMessage = message.trim();
  if (!cleanMessage) {
    return;
  }

  const profile = recordViewerMessage(cleanUser, cleanMessage);
  const bit = chooseBit(cleanUser, cleanMessage, profile);
  const requestedMood = extractRequestedMood(cleanMessage);
  const intakeMood = requestedMood || inferMoodFromText(cleanMessage);
  const intakeNote = bit?.note || (profile.visits > 1 ? `Reading ${cleanUser} again` : `Reading ${cleanUser}`);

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

  while (history.length > 9) {
    history.splice(1, 2);
  }

  emitStage("speech", {
    speaker: "agent",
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
    scheduleReconnect("error");
  });

  kickConnection.on(Events.Disconnected, () => {
    log("kick reader disconnected");
    scheduleReconnect("disconnect");
  });

  kickConnection.on(Events.ChatMessage, (message) => {
    handleKickMessage(message).catch((error) => {
      log(`chat handling failed: ${error instanceof Error ? error.message : error}`);
    });
  });

  await kickConnection.connect();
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
    emitStage("speech", {
      speaker: "agent",
      text,
      mood: inferMoodFromText(text),
    });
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
  keepAliveTimer = setInterval(() => {}, 60_000);
}

async function shutdown() {
  shuttingDown = true;

  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
    keepAliveTimer = null;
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

  emitStage("status", {
    label: "Live",
    detail: "Agent bridge connected",
    mood: "idle",
    note: "Listening for chaos",
  });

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

  process.on("SIGINT", async () => {
    log("received SIGINT");
    await shutdown();
    process.exit(0);
  });

  process.on("SIGTERM", async () => {
    log("received SIGTERM");
    await shutdown();
    process.exit(0);
  });
}

main().catch(async (error) => {
  log(error instanceof Error ? error.message : String(error));
  await shutdown();
  process.exit(1);
});
