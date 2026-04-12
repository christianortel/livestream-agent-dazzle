import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getStreamBotStateStore } from "../server/stream-bot/state-store.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const logsDir = path.resolve(__dirname, "logs");
const DEFAULT_BASE_URL = process.env.STREAM_BOT_BASE_URL || "http://127.0.0.1:8787";
const DEFAULT_DURATION_MS = Math.max(30_000, Number(process.env.STREAM_BOT_SOAK_MS || 90_000));
const DEFAULT_INTERVAL_MS = Math.max(2_000, Number(process.env.STREAM_BOT_SOAK_INTERVAL_MS || 5_000));
const SOAK_REPORT_LIMIT = 12;

fs.mkdirSync(logsDir, { recursive: true });

function parseArgs(argv) {
  const options = {
    baseUrl: DEFAULT_BASE_URL.replace(/\/$/, ""),
    durationMs: DEFAULT_DURATION_MS,
    intervalMs: DEFAULT_INTERVAL_MS,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--base-url" && argv[index + 1]) {
      options.baseUrl = argv[index + 1].replace(/\/$/, "");
      index += 1;
      continue;
    }
    if (token === "--duration-ms" && argv[index + 1]) {
      options.durationMs = Math.max(30_000, Number(argv[index + 1]) || DEFAULT_DURATION_MS);
      index += 1;
      continue;
    }
    if (token === "--interval-ms" && argv[index + 1]) {
      options.intervalMs = Math.max(2_000, Number(argv[index + 1]) || DEFAULT_INTERVAL_MS);
      index += 1;
    }
  }

  return options;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function requestJson(url, init) {
  const response = await fetch(url, init);
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

async function queueCommand(baseUrl, type, payload = {}) {
  return requestJson(`${baseUrl}/api/stream-bot/commands`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ type, payload }),
  });
}

async function injectMock(baseUrl, user, message) {
  return requestJson(`${baseUrl}/api/stream-bot/ingest/mock`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ user, message }),
  });
}

async function getHealth(baseUrl) {
  return requestJson(`${baseUrl}/api/stream-bot/health`);
}

async function getState(baseUrl) {
  return requestJson(`${baseUrl}/api/stream-bot/state`);
}

function trimHistory(items, limit) {
  return items.slice(Math.max(0, items.length - limit));
}

function isLockError(error) {
  return String(error instanceof Error ? error.message : error).toLowerCase().includes("database is locked");
}

async function writeWithRetry(fn, attempts = 20, delayMs = 125) {
  let lastError = null;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return fn();
    } catch (error) {
      if (!isLockError(error) || attempt === attempts - 1) {
        throw error;
      }
      lastError = error;
      await sleep(delayMs);
    }
  }

  throw lastError || new Error("Timed out waiting for stream bot database write lock.");
}

function assertCondition(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function waitForCommands(baseUrl, commandIds, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const payload = await getState(baseUrl);
    const recentCommands = Array.isArray(payload?.state?.recentCommands) ? payload.state.recentCommands : [];
    const statuses = new Map(recentCommands.map((command) => [Number(command.id), String(command.status || "")]));
    if (commandIds.every((id) => statuses.get(id) === "done")) {
      return;
    }
    if (commandIds.some((id) => statuses.get(id) === "failed")) {
      throw new Error(`A proof command failed during soak run: ${commandIds.join(", ")}`);
    }
    await sleep(1_500);
  }

  throw new Error(`Timed out waiting for proof commands to finish: ${commandIds.join(", ")}`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const stateStore = getStreamBotStateStore();
  const startedAtIso = new Date().toISOString();
  const startedAtMs = Date.now();
  let sampleCount = 0;
  let unhealthySamples = 0;
  let maxHeartbeatAgeMs = 0;
  let maxCommandPollAgeMs = 0;
  let maxPendingCommandCount = 0;
  let maxClaimedCommandCount = 0;
  let maxStaleClaimedCount = 0;
  const samples = [];
  const notes = [];

  let initialBridgeRestarts = 0;
  let initialCompanionRestarts = 0;
  let proofCommandIds = [];
  let resetCommandId = null;

  try {
    const initialHealth = await getHealth(options.baseUrl);
    const initialSupervisor = initialHealth.supervisor || {};
    const initialServices = initialSupervisor.services || {};
    initialBridgeRestarts = Number(initialServices.bridge?.restartCount || 0);
    initialCompanionRestarts = Number(initialServices.companion?.restartCount || 0);

    await writeWithRetry(() =>
      stateStore.appendEvent(
        "system.soak.started",
        {
          startedAt: startedAtIso,
          durationMs: options.durationMs,
          intervalMs: options.intervalMs,
        },
        "soak-check",
      ),
    );

    const previewCommand = await queueCommand(options.baseUrl, "preview-voice", {
      text: "Soak proof is running. Stay alive, stay polite, and keep the queue clean.",
      mood: "talking",
      voiceAction: "replace",
    });
    const mockCommand = await injectMock(
      options.baseUrl,
      "soak-viewer",
      "If you survive this soak test, say something smug about reliability.",
    );

    proofCommandIds = [Number(previewCommand.command.id), Number(mockCommand.command.id)];
    await waitForCommands(options.baseUrl, proofCommandIds, 45_000);

    while (Date.now() - startedAtMs < options.durationMs) {
      const [health, statePayload] = await Promise.all([getHealth(options.baseUrl), getState(options.baseUrl)]);
      const runtime = health.runtime || {};
      const runtimeChecks = health.runtimeChecks || {};
      const supervisor = health.supervisor || {};
      const supervisorServices = supervisor.services || {};
      const bridgeService = supervisorServices.bridge || {};
      const companionService = supervisorServices.companion || {};
      const commandStats = health.commandStats || {};
      const state = statePayload.state || {};
      const latestCommand = Array.isArray(state.recentCommands) && state.recentCommands.length ? state.recentCommands[0] : null;

      const sample = {
        capturedAt: new Date().toISOString(),
        runtimeStatus: String(runtime.status || "unknown"),
        runtimeHealthStatus: String(runtime.healthStatus || runtimeChecks.healthStatus || "unknown"),
        heartbeatAgeMs: Number(runtimeChecks.heartbeatAgeMs || 0),
        commandPollAgeMs: Number(runtimeChecks.commandPollAgeMs || 0),
        pendingCommandCount: Number(commandStats.pendingCount || 0),
        claimedCommandCount: Number(commandStats.claimedCount || 0),
        staleClaimedCommandCount: Number(commandStats.staleClaimedCount || 0),
        bridgeStatus: String(bridgeService.status || "unknown"),
        bridgeRestarts: Number(bridgeService.restartCount || 0),
        companionStatus: String(companionService.status || "unknown"),
        companionRestarts: Number(companionService.restartCount || 0),
        latestCommandType: latestCommand?.type || null,
        latestCommandStatus: latestCommand?.status || null,
      };

      samples.push(sample);
      sampleCount += 1;
      maxHeartbeatAgeMs = Math.max(maxHeartbeatAgeMs, sample.heartbeatAgeMs);
      maxCommandPollAgeMs = Math.max(maxCommandPollAgeMs, sample.commandPollAgeMs);
      maxPendingCommandCount = Math.max(maxPendingCommandCount, sample.pendingCommandCount);
      maxClaimedCommandCount = Math.max(maxClaimedCommandCount, sample.claimedCommandCount);
      maxStaleClaimedCount = Math.max(maxStaleClaimedCount, sample.staleClaimedCommandCount);

      if (sample.runtimeHealthStatus !== "healthy") {
        unhealthySamples += 1;
        notes.push(`Runtime health degraded at ${sample.capturedAt}: ${sample.runtimeHealthStatus}`);
      }

      assertCondition(sample.runtimeStatus === "running", "Bridge runtime stopped during soak.");
      assertCondition(Boolean(runtimeChecks.heartbeatFresh), "Bridge heartbeat became stale during soak.");
      assertCondition(sample.bridgeStatus === "running", "Supervisor bridge child stopped during soak.");
      assertCondition(sample.companionStatus === "running", "Supervisor companion child stopped during soak.");
      assertCondition(sample.staleClaimedCommandCount === 0, "Stale claimed commands appeared during soak.");

      await sleep(options.intervalMs);
    }

    const finalHealth = await getHealth(options.baseUrl);
    const finalSupervisor = finalHealth.supervisor || {};
    const finalServices = finalSupervisor.services || {};
    const bridgeRestartDelta = Number(finalServices.bridge?.restartCount || 0) - initialBridgeRestarts;
    const companionRestartDelta = Number(finalServices.companion?.restartCount || 0) - initialCompanionRestarts;

    const resetCommand = await queueCommand(options.baseUrl, "reset-stage", {});
    resetCommandId = Number(resetCommand.command.id);
    await waitForCommands(options.baseUrl, [resetCommandId], 30_000);

    const report = {
      startedAt: startedAtIso,
      completedAt: new Date().toISOString(),
      durationMs: Date.now() - startedAtMs,
      intervalMs: options.intervalMs,
      status: unhealthySamples === 0 ? "passed" : "degraded",
      sampleCount,
      unhealthySamples,
      maxHeartbeatAgeMs,
      maxCommandPollAgeMs,
      maxPendingCommandCount,
      maxClaimedCommandCount,
      maxStaleClaimedCount,
      bridgeRestartDelta,
      companionRestartDelta,
      proofCommandIds,
      resetCommandId,
      notes,
      samples: trimHistory(samples, 24),
    };

    const timestamp = report.completedAt.replace(/[:.]/g, "-");
    const reportPath = path.resolve(logsDir, `soak-report-${timestamp}.json`);
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    const existing = stateStore.getSnapshot("observability", {});
    const soakReports = Array.isArray(existing.soakReports) ? existing.soakReports : [];
    await writeWithRetry(() =>
      stateStore.setSnapshot("observability", {
        ...existing,
        soakReports: trimHistory([...soakReports, { ...report, reportPath }], SOAK_REPORT_LIMIT),
        lastSoakReportAt: report.completedAt,
        updatedAt: new Date().toISOString(),
      }),
    );

    await writeWithRetry(() => stateStore.appendEvent("system.soak.completed", { ...report, reportPath }, "soak-check"));
    console.log(JSON.stringify({ ok: true, report, reportPath }, null, 2));
  } catch (error) {
    const report = {
      startedAt: startedAtIso,
      completedAt: new Date().toISOString(),
      durationMs: Date.now() - startedAtMs,
      intervalMs: options.intervalMs,
      status: "failed",
      sampleCount,
      unhealthySamples,
      maxHeartbeatAgeMs,
      maxCommandPollAgeMs,
      maxPendingCommandCount,
      maxClaimedCommandCount,
      maxStaleClaimedCount,
      bridgeRestartDelta: null,
      companionRestartDelta: null,
      proofCommandIds,
      resetCommandId,
      notes: [...notes, error instanceof Error ? error.message : String(error)],
      samples: trimHistory(samples, 24),
    };

    const timestamp = report.completedAt.replace(/[:.]/g, "-");
    const reportPath = path.resolve(logsDir, `soak-report-${timestamp}.json`);
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    const existing = stateStore.getSnapshot("observability", {});
    const soakReports = Array.isArray(existing.soakReports) ? existing.soakReports : [];
    await writeWithRetry(() =>
      stateStore.setSnapshot("observability", {
        ...existing,
        soakReports: trimHistory([...soakReports, { ...report, reportPath }], SOAK_REPORT_LIMIT),
        lastSoakReportAt: report.completedAt,
        updatedAt: new Date().toISOString(),
      }),
    );
    await writeWithRetry(() => stateStore.appendEvent("system.soak.failed", { ...report, reportPath }, "soak-check"));
    throw error;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
