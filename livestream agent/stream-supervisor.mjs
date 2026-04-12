import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { getStreamBotStateStore } from "../server/stream-bot/state-store.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(__dirname, "..");
const logsDir = path.resolve(__dirname, "logs");
const HEARTBEAT_MS = 5_000;
const RESTART_BASE_MS = 1_500;
const RESTART_MAX_MS = 15_000;
const OBSERVABILITY_HISTORY_LIMIT = 72;

fs.mkdirSync(logsDir, { recursive: true });

function parseArgs(argv) {
  const config = {
    stage: process.env.DAZZLE_STAGE || "signal-desk",
    kickChannel: process.env.KICK_CHANNEL || "christosterone",
    bridgeArgs: [],
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--stage" && argv[index + 1]) {
      config.stage = argv[index + 1];
      index += 1;
      continue;
    }
    if (arg === "--kick-channel" && argv[index + 1]) {
      config.kickChannel = argv[index + 1];
      index += 1;
      continue;
    }

    config.bridgeArgs.push(arg);
  }

  return config;
}

const config = parseArgs(process.argv.slice(2));
const stateStore = getStreamBotStateStore();
let shuttingDown = false;
let heartbeatTimer = null;

const services = {
  companion: {
    key: "companion",
    script: path.resolve(workspaceRoot, "server", "local-companion.mjs"),
    cwd: workspaceRoot,
    logPath: path.resolve(logsDir, "companion-supervised.log"),
    errorPath: path.resolve(logsDir, "companion-supervised.err.log"),
    args: [],
    child: null,
    status: "stopped",
    restartCount: 0,
    restartDelayMs: RESTART_BASE_MS,
    lastStartedAt: null,
    lastExitedAt: null,
    lastExitCode: null,
    lastExitSignal: null,
    lastRestartAt: null,
    restartTimer: null,
  },
  bridge: {
    key: "bridge",
    script: path.resolve(__dirname, "agent-bridge.mjs"),
    cwd: __dirname,
    logPath: path.resolve(logsDir, "bridge-supervised.log"),
    errorPath: path.resolve(logsDir, "bridge-supervised.err.log"),
    args: ["--stage", config.stage, "--kick-channel", config.kickChannel, "--daemon", ...config.bridgeArgs],
    child: null,
    status: "stopped",
    restartCount: 0,
    restartDelayMs: RESTART_BASE_MS,
    lastStartedAt: null,
    lastExitedAt: null,
    lastExitCode: null,
    lastExitSignal: null,
    lastRestartAt: null,
    restartTimer: null,
  },
  tunnel: {
    key: "tunnel",
    script: path.resolve(__dirname, "webhook-tunnel.mjs"),
    cwd: __dirname,
    logPath: path.resolve(logsDir, "tunnel-supervised.log"),
    errorPath: path.resolve(logsDir, "tunnel-supervised.err.log"),
    args: [],
    child: null,
    status: "stopped",
    restartCount: 0,
    restartDelayMs: RESTART_BASE_MS,
    lastStartedAt: null,
    lastExitedAt: null,
    lastExitCode: null,
    lastExitSignal: null,
    lastRestartAt: null,
    restartTimer: null,
  },
};

function log(message) {
  console.log(`[supervisor] ${message}`);
}

function appendLogLine(filePath, line) {
  fs.appendFileSync(filePath, `${line}\n`);
}

function getServiceSnapshot(service) {
  return {
    pid: service.child?.pid || null,
    status: service.status,
    restartCount: service.restartCount,
    restartDelayMs: service.restartDelayMs,
    lastStartedAt: service.lastStartedAt,
    lastExitedAt: service.lastExitedAt,
    lastExitCode: service.lastExitCode,
    lastExitSignal: service.lastExitSignal,
    lastRestartAt: service.lastRestartAt,
    command: [process.execPath, service.script, ...service.args],
    logPath: service.logPath,
    errorPath: service.errorPath,
  };
}

function trimHistory(items, limit) {
  return items.slice(Math.max(0, items.length - limit));
}

function recordSupervisorObservabilitySample() {
  const existing = stateStore.getSnapshot("observability", {});
  const supervisorSamples = Array.isArray(existing.supervisorSamples) ? existing.supervisorSamples : [];
  const sample = {
    capturedAt: new Date().toISOString(),
    status: shuttingDown ? "stopping" : "running",
    companionStatus: services.companion.status,
    companionPid: services.companion.child?.pid || null,
    companionRestarts: services.companion.restartCount,
    bridgeStatus: services.bridge.status,
    bridgePid: services.bridge.child?.pid || null,
    bridgeRestarts: services.bridge.restartCount,
    tunnelStatus: services.tunnel.status,
    tunnelPid: services.tunnel.child?.pid || null,
    tunnelRestarts: services.tunnel.restartCount,
  };

  stateStore.setSnapshot("observability", {
    ...existing,
    supervisorSamples: trimHistory([...supervisorSamples, sample], OBSERVABILITY_HISTORY_LIMIT),
    updatedAt: new Date().toISOString(),
  });
}

function syncSupervisorSnapshot(extra = {}) {
  stateStore.setSnapshot("supervisor", {
    pid: process.pid,
    status: shuttingDown ? "stopping" : "running",
    heartbeatAt: new Date().toISOString(),
    stage: config.stage,
    kickChannel: config.kickChannel,
    services: {
      companion: getServiceSnapshot(services.companion),
      bridge: getServiceSnapshot(services.bridge),
      tunnel: getServiceSnapshot(services.tunnel),
    },
    ...extra,
    updatedAt: new Date().toISOString(),
  });
  recordSupervisorObservabilitySample();
}

function pipeChildOutput(service, stream, logPath, prefix) {
  if (!stream) {
    return;
  }

  stream.on("data", (chunk) => {
    const text = String(chunk || "");
    if (!text) {
      return;
    }
    const lines = text.replace(/\r\n/g, "\n").split("\n").filter(Boolean);
    for (const line of lines) {
      appendLogLine(logPath, line);
      console.log(`[${service.key}:${prefix}] ${line}`);
    }
  });
}

function scheduleRestart(service, reason) {
  if (shuttingDown || service.restartTimer) {
    return;
  }

  const delayMs = service.restartDelayMs;
  service.lastRestartAt = new Date().toISOString();
  service.status = "restarting";
  syncSupervisorSnapshot();
  stateStore.appendEvent("supervisor.service.restart_scheduled", {
    service: service.key,
    reason,
    delayMs,
  }, "supervisor");

  service.restartTimer = setTimeout(() => {
    service.restartTimer = null;
    startService(service, reason);
  }, delayMs);

  service.restartDelayMs = Math.min(RESTART_MAX_MS, delayMs * 2);
}

function startService(service, reason = "initial") {
  if (shuttingDown) {
    return;
  }

  const outStream = fs.createWriteStream(service.logPath, { flags: "a" });
  const errStream = fs.createWriteStream(service.errorPath, { flags: "a" });
  const child = spawn(process.execPath, [service.script, ...service.args], {
    cwd: service.cwd,
    env: {
      ...process.env,
      STREAM_SUPERVISED: "1",
      STREAM_SUPERVISOR_PID: String(process.pid),
    },
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });

  service.child = child;
  service.status = "starting";
  service.lastStartedAt = new Date().toISOString();
  syncSupervisorSnapshot();

  stateStore.appendEvent("supervisor.service.spawned", {
    service: service.key,
    pid: child.pid,
    reason,
  }, "supervisor");

  pipeChildOutput(service, child.stdout, service.logPath, "out");
  pipeChildOutput(service, child.stderr, service.errorPath, "err");

  child.once("spawn", () => {
    service.status = "running";
    service.restartDelayMs = RESTART_BASE_MS;
    syncSupervisorSnapshot();
    log(`${service.key} started with pid ${child.pid}`);
  });

  child.once("exit", (code, signal) => {
    outStream.end();
    errStream.end();
    service.child = null;
    service.status = shuttingDown ? "stopped" : "exited";
    service.lastExitedAt = new Date().toISOString();
    service.lastExitCode = code;
    service.lastExitSignal = signal;
    syncSupervisorSnapshot();
    stateStore.appendEvent("supervisor.service.exited", {
      service: service.key,
      code,
      signal,
      pid: child.pid,
    }, "supervisor");
    if (!shuttingDown) {
      service.restartCount += 1;
      scheduleRestart(service, code === 0 ? "exit" : "crash");
    }
  });
}

function startHeartbeat() {
  heartbeatTimer = setInterval(() => {
    syncSupervisorSnapshot();
  }, HEARTBEAT_MS);
}

async function stopChild(service) {
  if (service.restartTimer) {
    clearTimeout(service.restartTimer);
    service.restartTimer = null;
  }

  if (!service.child) {
    service.status = "stopped";
    return;
  }

  const child = service.child;
  await new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) {
        return;
      }
      settled = true;
      resolve();
    };

    child.once("exit", finish);
    try {
      child.kill("SIGTERM");
    } catch {
      finish();
      return;
    }

    setTimeout(() => {
      if (settled) {
        return;
      }
      try {
        child.kill("SIGKILL");
      } catch {}
      finish();
    }, 4_000);
  });
}

async function shutdown(signal = "shutdown") {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  syncSupervisorSnapshot({ status: "stopping", reason: signal });
  stateStore.appendEvent("supervisor.stopping", { signal }, "supervisor");
  await Promise.all(Object.values(services).map((service) => stopChild(service)));
  syncSupervisorSnapshot({ status: "stopped", reason: signal });
}

function main() {
  log(`starting supervisor for stage=${config.stage} kick=${config.kickChannel}`);
  stateStore.appendEvent("supervisor.started", {
    pid: process.pid,
    stage: config.stage,
    kickChannel: config.kickChannel,
  }, "supervisor");
  syncSupervisorSnapshot({ status: "starting" });
  startHeartbeat();
  startService(services.companion);
  startService(services.bridge);
  startService(services.tunnel);

  process.on("SIGINT", async () => {
    await shutdown("SIGINT");
    process.exit(0);
  });

  process.on("SIGTERM", async () => {
    await shutdown("SIGTERM");
    process.exit(0);
  });
}

main();
