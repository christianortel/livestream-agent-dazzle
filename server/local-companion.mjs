import http from "node:http";
import { URL } from "node:url";
import { generateAssistantAnswer, getProviderHealth } from "./assistant-provider.mjs";
import { hasYtDlp, runPipelineAndPersist } from "../scripts/lib/pipeline-runner.mjs";
import {
  createKickAuthorizationUrl,
  exchangeKickAuthorizationCode,
  getKickIntegrationStatus,
  listKickSubscriptions,
  normalizeKickWebhook,
  sendKickChatMessage,
  subscribeKickEvents,
  verifyKickWebhookSignature,
} from "./stream-bot/kick-dev-client.mjs";
import { getStreamBotStateStore } from "./stream-bot/state-store.mjs";
import { getVoiceProviderHealth } from "./stream-bot/voice-provider.mjs";

const PORT = Number(process.env.RV_COMPANION_PORT || "8787");
const STREAM_BOT_EVENTS = [
  "chat.message.sent",
  "channel.followed",
  "channel.subscription.new",
  "channel.subscription.renewal",
  "channel.subscription.gifts",
  "livestream.status.updated",
  "livestream.metadata.updated",
  "moderation.banned",
  "kicks.gifted",
];
const streamBotStore = getStreamBotStateStore();

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type",
    "cache-control": "no-store",
  });
  response.end(`${JSON.stringify(payload)}\n`);
}

async function readJson(request) {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

async function readRaw(request) {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function sendHtml(response, statusCode, html) {
  response.writeHead(statusCode, {
    "content-type": "text/html; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(html);
}

function getStreamBotHealth() {
  const dashboard = streamBotStore.getDashboardState();
  const runtime = dashboard.runtime || {};
  const commandStats = dashboard.commandStats || {};
  const heartbeatAt = runtime.heartbeatAt ? new Date(runtime.heartbeatAt).getTime() : 0;
  const heartbeatAgeMs = heartbeatAt ? Math.max(0, Date.now() - heartbeatAt) : null;
  const runtimeChecks = {
    heartbeatAgeMs,
    heartbeatFresh: heartbeatAgeMs == null ? false : heartbeatAgeMs < 15_000,
    healthStatus: runtime.healthStatus || "unknown",
    pendingCommandCount: Number(runtime.pendingCommandCount ?? commandStats.pendingCount ?? 0),
    claimedCommandCount: Number(runtime.claimedCommandCount ?? commandStats.claimedCount ?? 0),
    staleClaimedCommandCount: Number(runtime.staleClaimedCommandCount ?? commandStats.staleClaimedCount ?? 0),
    commandPollAgeMs: Number(runtime.commandPollAgeMs ?? 0),
    commandPollFailureCount: Number(runtime.commandPollFailureCount ?? 0),
  };
  return {
    ok: true,
    runtime,
    runtimeChecks,
    supervisor: dashboard.supervisor,
    observability: dashboard.observability,
    show: dashboard.show,
    providers: {
      assistant: getProviderHealth(),
      streamBot: dashboard.providers,
      voice: getVoiceProviderHealth(),
    },
    kick: getKickIntegrationStatus(),
    stage: dashboard.stage,
    voice: dashboard.voice,
    commandStats,
  };
}

function localConfidence(citations) {
  if (!citations?.length) return 0.12;
  return Math.max(0.22, Math.min(0.88, 0.22 + citations.length * 0.12));
}

const server = http.createServer(async (request, response) => {
  if (!request.url) {
    sendJson(response, 404, { error: "Missing URL." });
    return;
  }

  if (request.method === "OPTIONS") {
    sendJson(response, 204, {});
    return;
  }

  const url = new URL(request.url, `http://127.0.0.1:${PORT}`);

  try {
    if (request.method === "GET" && url.pathname === "/api/health") {
      sendJson(response, 200, {
        ok: true,
        provider: getProviderHealth(),
        tools: {
          ytDlp: hasYtDlp(),
        },
      });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/pipeline/run") {
      const body = await readJson(request);
      const result = await runPipelineAndPersist({
        adapter: body.adapter,
        label: body.label,
        query: body.query,
        target: body.target,
        sourceId: body.sourceId,
        limit: body.limit,
      });

      sendJson(response, 200, {
        ok: true,
        payload: result.payload,
        manifestEntry: result.manifestEntry,
      });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/assistant/respond") {
      const body = await readJson(request);
      const providerResult = await generateAssistantAnswer(body);

      sendJson(response, 200, {
        answer: providerResult.answer,
        citations: body.citations ?? [],
        confidence: localConfidence(body.citations),
        scopeLabel: body.scopeLabel || "Local scope",
        searchedCorpora: body.searchedCorpora ?? [],
        passages: body.passages ?? [],
        provider: providerResult.provider,
      });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/stream-bot/health") {
      sendJson(response, 200, getStreamBotHealth());
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/stream-bot/state") {
      sendJson(response, 200, {
        ok: true,
        state: streamBotStore.getDashboardState(),
        kick: getKickIntegrationStatus(),
      });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/stream-bot/events") {
      const limit = Number(url.searchParams.get("limit") || "80");
      sendJson(response, 200, {
        ok: true,
        events: streamBotStore.listRecentEvents(limit),
      });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/stream-bot/commands") {
      const body = await readJson(request);
      const command = streamBotStore.enqueueCommand(body.type || "unknown", body.payload || {});
      streamBotStore.appendEvent("operator.command.queued", command, "operator-api");
      sendJson(response, 200, { ok: true, command });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/stream-bot/ingest/mock") {
      const body = await readJson(request);
      const user = body.user || "viewer";
      const message = body.message || "";
      const command = streamBotStore.enqueueCommand("inject-viewer-message", {
        user,
        message,
        channel: body.channel || process.env.KICK_CHANNEL || "christosterone",
      });
      streamBotStore.appendEvent("viewer.message.mocked", { user, message }, "operator-api");
      sendJson(response, 200, { ok: true, command });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/stream-bot/kick/oauth/start") {
      const result = createKickAuthorizationUrl();
      sendJson(response, 200, { ok: true, ...result });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/stream-bot/kick/oauth/callback") {
      const code = url.searchParams.get("code") || "";
      const state = url.searchParams.get("state") || "";
      await exchangeKickAuthorizationCode(code, state);
      streamBotStore.appendEvent("kick.oauth.connected", { state }, "kick-oauth");
      sendHtml(
        response,
        200,
        `<!doctype html><html><body style="font-family:system-ui;background:#070b12;color:#fff;display:grid;place-items:center;min-height:100vh"><div><h1>Kick connected</h1><p>You can close this tab and return to the operator console.</p><script>setTimeout(()=>location.href='/internal/stream-bot?kick=connected',1200)</script></div></body></html>`,
      );
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/stream-bot/kick/subscriptions/sync") {
      const body = await readJson(request);
      const tokens = streamBotStore.getSnapshot("kick.tokens", {});
      if (!tokens.accessToken) {
        throw new Error("Kick user access token is not connected.");
      }

      const broadcasterUserId = Number(body.broadcasterUserId || process.env.KICK_BROADCASTER_USER_ID || 0);
      const tunnel = streamBotStore.getSnapshot("kick.tunnel", {});
      const webhookUrl = body.webhookUrl || process.env.KICK_WEBHOOK_URL || tunnel.webhookUrl;
      if (!broadcasterUserId || !webhookUrl) {
        throw new Error("broadcasterUserId and webhookUrl are required to subscribe to Kick events.");
      }

      const result = await subscribeKickEvents(tokens.accessToken, broadcasterUserId, webhookUrl, STREAM_BOT_EVENTS);
      streamBotStore.appendEvent("kick.subscriptions.synced", { broadcasterUserId, webhookUrl, result }, "kick-api");
      sendJson(response, 200, { ok: true, result });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/stream-bot/kick/subscriptions") {
      const tokens = streamBotStore.getSnapshot("kick.tokens", {});
      if (!tokens.accessToken) {
        throw new Error("Kick user access token is not connected.");
      }

      const result = await listKickSubscriptions(tokens.accessToken);
      sendJson(response, 200, { ok: true, result });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/stream-bot/kick/chat/send") {
      const body = await readJson(request);
      const tokens = streamBotStore.getSnapshot("kick.tokens", {});
      if (!tokens.accessToken) {
        throw new Error("Kick user access token is not connected.");
      }

      const result = await sendKickChatMessage(tokens.accessToken, {
        broadcasterUserId: Number(body.broadcasterUserId || process.env.KICK_BROADCASTER_USER_ID || 0),
        content: body.content || "",
        type: body.type || "bot",
        replyToMessageId: body.replyToMessageId || undefined,
      });
      streamBotStore.appendEvent("kick.chat.sent", { content: body.content, result }, "kick-api");
      sendJson(response, 200, { ok: true, result });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/stream-bot/kick/webhook") {
      const rawBody = await readRaw(request);
      const headerObject = Object.fromEntries(
        Object.entries(request.headers).map(([key, value]) => [key.toLowerCase(), Array.isArray(value) ? value[0] : value]),
      );
      const verified = await verifyKickWebhookSignature(headerObject, rawBody);
      if (!verified) {
        sendJson(response, 401, { error: "Invalid Kick webhook signature." });
        return;
      }

      const payload = rawBody ? JSON.parse(rawBody) : {};
      const normalized = normalizeKickWebhook(headerObject, payload);
      streamBotStore.appendEvent(normalized.eventType, normalized, "kick-webhook");
      streamBotStore.setSnapshot("kick", {
        ...streamBotStore.getSnapshot("kick", {}),
        lastWebhookEventType: normalized.eventType,
        lastWebhookAt: normalized.receivedAt,
      });

      if (normalized.eventType === "chat.message.sent") {
        streamBotStore.enqueueCommand("inject-viewer-message", {
          user: normalized.payload?.sender?.username || "viewer",
          message: normalized.payload?.content || "",
          replyToMessageId: normalized.payload?.message_id || "",
        });
      }

      sendJson(response, 200, { ok: true });
      return;
    }

    sendJson(response, 404, { error: "Not found." });
  } catch (error) {
    sendJson(response, 500, {
      error: error instanceof Error ? error.message : "Unexpected server error.",
    });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Research Vault companion listening on http://127.0.0.1:${PORT}`);
});
