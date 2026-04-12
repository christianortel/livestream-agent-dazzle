import localtunnel from "localtunnel";
import { getStreamBotStateStore } from "../server/stream-bot/state-store.mjs";

const PORT = Number(process.env.RV_COMPANION_PORT || "8787");
const PROVIDER = "localtunnel";
const RETRY_BASE_MS = 3_000;
const RETRY_MAX_MS = 30_000;
const PROBE_TIMEOUT_MS = 10_000;
const PROBE_INTERVAL_MS = 20_000;

const stateStore = getStreamBotStateStore();
let tunnel = null;
let shuttingDown = false;
let restartTimer = null;
let probeTimer = null;
let reconnectAttempts = 0;
let retryDelayMs = RETRY_BASE_MS;

function nowIso() {
  return new Date().toISOString();
}

function log(message) {
  console.log(`[webhook-tunnel] ${message}`);
}

function syncTunnelSnapshot(extra = {}) {
  const previous = stateStore.getSnapshot("kick.tunnel", {});
  const snapshot = {
    ...previous,
    provider: PROVIDER,
    port: PORT,
    pid: process.pid,
    status: shuttingDown ? "stopping" : "running",
    reconnectAttempts,
    retryDelayMs,
    updatedAt: nowIso(),
    ...extra,
  };

  stateStore.setSnapshot("kick.tunnel", snapshot);

  const kickSnapshot = stateStore.getSnapshot("kick", {});
  stateStore.setSnapshot("kick", {
    ...kickSnapshot,
    tunnelProvider: PROVIDER,
    tunnelStatus: snapshot.status,
    tunnelUrl: snapshot.url || kickSnapshot.tunnelUrl || null,
    tunnelWebhookUrl: snapshot.webhookUrl || kickSnapshot.tunnelWebhookUrl || null,
    tunnelConnectedAt: snapshot.connectedAt || kickSnapshot.tunnelConnectedAt || null,
    tunnelDisconnectedAt: snapshot.disconnectedAt || kickSnapshot.tunnelDisconnectedAt || null,
    updatedAt: nowIso(),
  });
}

function clearRestartTimer() {
  if (restartTimer) {
    clearTimeout(restartTimer);
    restartTimer = null;
  }
}

function clearProbeTimer() {
  if (probeTimer) {
    clearTimeout(probeTimer);
    probeTimer = null;
  }
}

async function probePublicHealth(url) {
  const healthUrl = `${url.replace(/\/$/, "")}/api/stream-bot/health`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    const response = await fetch(healthUrl, {
      method: "GET",
      headers: { accept: "application/json" },
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        ok: false,
        healthUrl,
        status: response.status,
        statusText: response.statusText,
      };
    }

    const data = await response.json().catch(() => ({}));
    return {
      ok: Boolean(data?.ok),
      healthUrl,
      status: response.status,
      statusText: response.statusText,
    };
  } catch (error) {
    return {
      ok: false,
      healthUrl,
      status: 0,
      statusText: error instanceof Error ? error.message : String(error),
    };
  } finally {
    clearTimeout(timeout);
  }
}

function scheduleProbe(url) {
  if (shuttingDown) {
    return;
  }

  clearProbeTimer();
  probeTimer = setTimeout(async () => {
    probeTimer = null;
    const probe = await probePublicHealth(url);
    if (!probe.ok) {
      const reason = `public-probe-failed:${probe.status}:${probe.statusText}`;
      log(`probe failed: ${reason}`);
      stateStore.appendEvent("kick.tunnel.error", { message: reason, healthUrl: probe.healthUrl }, "webhook-tunnel");
      if (tunnel) {
        try {
          tunnel.close();
        } catch {}
      }
      tunnel = null;
      scheduleReconnect(reason);
      return;
    }

    syncTunnelSnapshot({
      status: "connected",
      url,
      lastProbeAt: nowIso(),
      lastProbeHealthUrl: probe.healthUrl,
      lastProbeStatus: `${probe.status} ${probe.statusText}`.trim(),
    });
    scheduleProbe(url);
  }, PROBE_INTERVAL_MS);
}

function scheduleReconnect(reason) {
  if (shuttingDown || restartTimer) {
    return;
  }

  clearProbeTimer();
  const delayMs = retryDelayMs;
  syncTunnelSnapshot({
    status: "reconnecting",
    lastError: reason,
    disconnectedAt: nowIso(),
  });
  stateStore.appendEvent("kick.tunnel.reconnect_scheduled", { reason, delayMs }, "webhook-tunnel");

  restartTimer = setTimeout(() => {
    restartTimer = null;
    void connectTunnel();
  }, delayMs);

  retryDelayMs = Math.min(RETRY_MAX_MS, retryDelayMs * 2);
}

async function connectTunnel() {
  if (shuttingDown) {
    return;
  }

  clearRestartTimer();
  syncTunnelSnapshot({ status: "connecting" });

  try {
    tunnel = await localtunnel({ port: PORT, local_host: "127.0.0.1" });
    reconnectAttempts += 1;
    retryDelayMs = RETRY_BASE_MS;

    const url = tunnel.url;
    const webhookUrl = `${url.replace(/\/$/, "")}/api/stream-bot/kick/webhook`;
    const probe = await probePublicHealth(url);
    if (!probe.ok) {
      const reason = `initial-public-probe-failed:${probe.status}:${probe.statusText}`;
      log(`initial probe failed: ${reason}`);
      syncTunnelSnapshot({
        status: "reconnecting",
        url,
        webhookUrl,
        disconnectedAt: nowIso(),
        lastError: reason,
        lastProbeAt: nowIso(),
        lastProbeHealthUrl: probe.healthUrl,
        lastProbeStatus: `${probe.status} ${probe.statusText}`.trim(),
      });
      stateStore.appendEvent("kick.tunnel.error", { message: reason, url, healthUrl: probe.healthUrl }, "webhook-tunnel");
      try {
        tunnel.close();
      } catch {}
      tunnel = null;
      scheduleReconnect(reason);
      return;
    }

    log(`connected: ${url}`);
    syncTunnelSnapshot({
      status: "connected",
      url,
      webhookUrl,
      connectedAt: nowIso(),
      lastError: "",
      lastProbeAt: nowIso(),
      lastProbeHealthUrl: probe.healthUrl,
      lastProbeStatus: `${probe.status} ${probe.statusText}`.trim(),
    });
    stateStore.appendEvent("kick.tunnel.connected", { url, webhookUrl }, "webhook-tunnel");
    scheduleProbe(url);

    tunnel.on("close", () => {
      tunnel = null;
      log("tunnel closed");
      scheduleReconnect("closed");
    });

    tunnel.on("error", (error) => {
      const message = error instanceof Error ? error.message : String(error);
      log(`tunnel error: ${message}`);
      stateStore.appendEvent("kick.tunnel.error", { message }, "webhook-tunnel");
      scheduleReconnect(message);
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    log(`connect failed: ${message}`);
    stateStore.appendEvent("kick.tunnel.error", { message }, "webhook-tunnel");
    scheduleReconnect(message);
  }
}

async function shutdown(signal = "shutdown") {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  clearRestartTimer();
  clearProbeTimer();
  syncTunnelSnapshot({ status: "stopping", disconnectedAt: nowIso(), lastSignal: signal });
  stateStore.appendEvent("kick.tunnel.stopping", { signal }, "webhook-tunnel");
  if (tunnel) {
    try {
      tunnel.close();
    } catch {}
    tunnel = null;
  }
  syncTunnelSnapshot({ status: "stopped", disconnectedAt: nowIso(), lastSignal: signal });
}

async function main() {
  syncTunnelSnapshot({ status: "starting" });
  stateStore.appendEvent("kick.tunnel.started", { pid: process.pid, port: PORT }, "webhook-tunnel");
  await connectTunnel();

  process.on("SIGINT", async () => {
    await shutdown("SIGINT");
    process.exit(0);
  });

  process.on("SIGTERM", async () => {
    await shutdown("SIGTERM");
    process.exit(0);
  });
}

main().catch(async (error) => {
  const message = error instanceof Error ? error.message : String(error);
  stateStore.appendEvent("kick.tunnel.failed", { message }, "webhook-tunnel");
  syncTunnelSnapshot({ status: "failed", lastError: message, disconnectedAt: nowIso() });
  await shutdown("failure");
  process.exit(1);
});
