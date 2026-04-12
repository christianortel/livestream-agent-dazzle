import crypto from "node:crypto";
import { getStreamBotStateStore } from "./state-store.mjs";

const KICK_API_BASE_URL = "https://api.kick.com/public/v1";
const KICK_OAUTH_BASE_URL = "https://id.kick.com";
const DEFAULT_SCOPES = [
  "user:read",
  "channel:read",
  "chat:write",
  "events:subscribe",
  "moderation:ban",
  "moderation:chat_message:manage",
];

const FALLBACK_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAq/+l1WnlRrGSolDMA+A8
6rAhMbQGmQ2SapVcGM3zq8ANXjnhDWocMqfWcTd95btDydITa10kDvHzw9WQOqp2
MZI7ZyrfzJuz5nhTPCiJwTwnEtWft7nV14BYRDHvlfqPUaZ+1KR4OCaO/wWIk/rQ
L/TjY0M70gse8rlBkbo2a8rKhu69RQTRsoaf4DVhDPEeSeI5jVrRDGAMGL3cGuyY
6CLKGdjVEM78g3JfYOvDU/RvfqD7L89TZ3iN94jrmWdGz34JNlEI5hqK8dd7C5EF
BEbZ5jgB8s8ReQV8H+MkuffjdAj3ajDDX3DOJMIut1lBrUVD1AaSrGCKHooWoL2e
twIDAQAB
-----END PUBLIC KEY-----`;

function nowIso() {
  return new Date().toISOString();
}

function base64UrlEncode(value) {
  return Buffer.from(value)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

function sha256Base64Url(value) {
  return crypto.createHash("sha256").update(value).digest("base64url");
}

function readKickConfig() {
  return {
    clientId: process.env.KICK_CLIENT_ID || "",
    clientSecret: process.env.KICK_CLIENT_SECRET || "",
    redirectUri: process.env.KICK_REDIRECT_URI || "http://localhost:8787/api/stream-bot/kick/oauth/callback",
    webhookUrl: process.env.KICK_WEBHOOK_URL || "",
    scopes: (process.env.KICK_SCOPES || DEFAULT_SCOPES.join(" ")).split(/\s+/).filter(Boolean),
  };
}

function buildHeaders(accessToken) {
  return {
    authorization: `Bearer ${accessToken}`,
    "content-type": "application/json",
  };
}

async function kickFetch(pathname, init = {}) {
  const response = await fetch(`${KICK_API_BASE_URL}${pathname}`, init);
  const raw = await response.text();
  let payload = null;
  try {
    payload = raw ? JSON.parse(raw) : null;
  } catch {
    payload = raw;
  }

  if (!response.ok) {
    throw new Error(typeof payload === "string" ? payload : payload?.message || `Kick request failed with ${response.status}`);
  }

  return payload;
}

export function getKickIntegrationStatus() {
  const config = readKickConfig();
  const store = getStreamBotStateStore();
  const tokens = store.getSnapshot("kick.tokens", {});
  const tunnel = store.getSnapshot("kick.tunnel", {});
  const webhookUrl = config.webhookUrl || tunnel.webhookUrl || "";

  return {
    configured: Boolean(config.clientId && config.clientSecret),
    redirectUri: config.redirectUri,
    webhookUrl: webhookUrl || null,
    webhookSource: config.webhookUrl ? "env" : webhookUrl ? "tunnel" : null,
    tunnelStatus: tunnel.status || null,
    tunnelUrl: tunnel.url || null,
    tunnelProvider: tunnel.provider || null,
    scopes: config.scopes,
    hasUserToken: Boolean(tokens.accessToken),
    tokenExpiresAt: tokens.expiresAt || null,
  };
}

export function createKickAuthorizationUrl() {
  const config = readKickConfig();
  if (!config.clientId) {
    throw new Error("KICK_CLIENT_ID is not configured.");
  }

  const verifier = base64UrlEncode(crypto.randomBytes(48));
  const state = base64UrlEncode(crypto.randomBytes(24));
  const challenge = sha256Base64Url(verifier);
  const store = getStreamBotStateStore();

  store.setSnapshot(`kick.oauth.${state}`, {
    verifier,
    createdAt: nowIso(),
  });

  const url = new URL(`${KICK_OAUTH_BASE_URL}/oauth/authorize`);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("scope", config.scopes.join(" "));
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("state", state);

  return {
    url: url.toString(),
    state,
  };
}

export async function exchangeKickAuthorizationCode(code, state) {
  const config = readKickConfig();
  const store = getStreamBotStateStore();
  const authState = store.getSnapshot(`kick.oauth.${state}`, null);

  if (!authState?.verifier) {
    throw new Error("Kick OAuth state was not found or has expired.");
  }

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: config.clientId,
    client_secret: config.clientSecret,
    redirect_uri: config.redirectUri,
    code_verifier: authState.verifier,
    code,
  });

  const response = await fetch(`${KICK_OAUTH_BASE_URL}/oauth/token`, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
    },
    body,
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error || "Kick OAuth token exchange failed.");
  }

  const expiresAt = new Date(Date.now() + Number(payload.expires_in || 0) * 1000).toISOString();

  store.setSnapshot("kick.tokens", {
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token,
    scope: payload.scope,
    expiresAt,
    tokenType: payload.token_type,
    updatedAt: nowIso(),
  });

  return {
    scope: payload.scope,
    expiresAt,
  };
}

export async function subscribeKickEvents(accessToken, broadcasterUserId, webhookUrl, eventNames) {
  return kickFetch("/events/subscriptions", {
    method: "POST",
    headers: buildHeaders(accessToken),
    body: JSON.stringify({
      broadcaster_user_id: broadcasterUserId,
      method: "webhook",
      webhook_url: webhookUrl,
      events: eventNames.map((name) => ({ name, version: 1 })),
    }),
  });
}

export async function listKickSubscriptions(accessToken) {
  return kickFetch("/events/subscriptions", {
    method: "GET",
    headers: buildHeaders(accessToken),
  });
}

export async function sendKickChatMessage(accessToken, { broadcasterUserId, content, type = "bot", replyToMessageId }) {
  return kickFetch("/chat", {
    method: "POST",
    headers: buildHeaders(accessToken),
    body: JSON.stringify({
      broadcaster_user_id: broadcasterUserId,
      content,
      type,
      ...(replyToMessageId ? { reply_to_message_id: replyToMessageId } : {}),
    }),
  });
}

export async function deleteKickChatMessage(accessToken, messageId) {
  return kickFetch(`/chat/${messageId}`, {
    method: "DELETE",
    headers: buildHeaders(accessToken),
  });
}

export async function banKickUser(accessToken, { broadcasterUserId, userId, duration, reason }) {
  return kickFetch("/moderation/bans", {
    method: "POST",
    headers: buildHeaders(accessToken),
    body: JSON.stringify({
      broadcaster_user_id: broadcasterUserId,
      user_id: userId,
      ...(duration ? { duration } : {}),
      ...(reason ? { reason } : {}),
    }),
  });
}

export async function unbanKickUser(accessToken, { broadcasterUserId, userId }) {
  return kickFetch("/moderation/bans", {
    method: "DELETE",
    headers: buildHeaders(accessToken),
    body: JSON.stringify({
      broadcaster_user_id: broadcasterUserId,
      user_id: userId,
    }),
  });
}

export async function fetchKickPublicKey() {
  try {
    const payload = await kickFetch("/public-key", {
      method: "GET",
    });
    return payload?.data?.public_key || FALLBACK_PUBLIC_KEY;
  } catch {
    return FALLBACK_PUBLIC_KEY;
  }
}

export async function verifyKickWebhookSignature(headers, rawBody) {
  const signature = headers["kick-event-signature"];
  const messageId = headers["kick-event-message-id"];
  const timestamp = headers["kick-event-message-timestamp"];
  if (!signature || !messageId || !timestamp) {
    return false;
  }

  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(`${messageId}.${timestamp}.${rawBody}`);
  verifier.end();

  const publicKey = await fetchKickPublicKey();
  return verifier.verify(publicKey, signature, "base64");
}

export function normalizeKickWebhook(headers, payload) {
  const eventType = headers["kick-event-type"] || "unknown";
  const version = headers["kick-event-version"] || "1";

  return {
    eventType,
    version,
    payload,
    receivedAt: nowIso(),
  };
}
