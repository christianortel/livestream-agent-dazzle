import { list, put } from "@vercel/blob";

const SHARED_RECENT_VIEWS_PATH = "analytics/shared-recent-views.json";
const MAX_STORED_RECENT_VIEWS = 240;
const DEDUPE_WINDOW_MS = 15 * 60 * 1000;

function getBlobToken() {
  return process.env.BLOB_READ_WRITE_TOKEN || process.env.VERCEL_BLOB_READ_WRITE_TOKEN || "";
}

function sharedAnalyticsEnabled() {
  return Boolean(getBlobToken());
}

function parseLimit(rawValue) {
  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed) || parsed <= 0) return 96;
  return Math.min(Math.round(parsed), MAX_STORED_RECENT_VIEWS);
}

function normalizeSnapshot(payload) {
  const recentViews = Array.isArray(payload?.recentViews)
    ? payload.recentViews
        .filter(
          (item) =>
            item &&
            typeof item.id === "string" &&
            typeof item.entityType === "string" &&
            typeof item.entityId === "string" &&
            typeof item.title === "string" &&
            typeof item.viewedAt === "string",
        )
        .sort((left, right) => right.viewedAt.localeCompare(left.viewedAt))
        .slice(0, MAX_STORED_RECENT_VIEWS)
    : [];

  return {
    updatedAt: typeof payload?.updatedAt === "string" ? payload.updatedAt : null,
    recentViews,
  };
}

async function readSnapshot() {
  if (!sharedAnalyticsEnabled()) {
    return { updatedAt: null, recentViews: [] };
  }

  try {
    const { blobs } = await list({
      prefix: SHARED_RECENT_VIEWS_PATH,
      limit: 1,
      token: getBlobToken(),
    });
    const blob = blobs.find((item) => item.pathname === SHARED_RECENT_VIEWS_PATH) ?? blobs[0];

    if (!blob) return { updatedAt: null, recentViews: [] };

    const response = await fetch(blob.url, { cache: "no-store" });
    if (!response.ok) return { updatedAt: null, recentViews: [] };

    return normalizeSnapshot(await response.json());
  } catch {
    return { updatedAt: null, recentViews: [] };
  }
}

async function writeSnapshot(snapshot) {
  await put(SHARED_RECENT_VIEWS_PATH, JSON.stringify(snapshot), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    token: getBlobToken(),
  });
}

function buildRecentViewId() {
  return globalThis.crypto?.randomUUID?.() ?? `shared-view-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function parseBody(body) {
  if (!body) return {};
  if (typeof body === "string") {
    try {
      return JSON.parse(body);
    } catch {
      return {};
    }
  }
  return body;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    if (!sharedAnalyticsEnabled()) {
      return res.status(200).json({
        enabled: false,
        updatedAt: null,
        recentViews: [],
      });
    }

    const snapshot = await readSnapshot();
    return res.status(200).json({
      enabled: true,
      updatedAt: snapshot.updatedAt,
      recentViews: snapshot.recentViews.slice(0, parseLimit(req.query.limit)),
    });
  }

  if (req.method === "POST") {
    const payload = parseBody(req.body);

    if (!sharedAnalyticsEnabled()) {
      return res.status(202).json({ enabled: false, accepted: false });
    }

    if (
      typeof payload.entityType !== "string" ||
      typeof payload.entityId !== "string" ||
      typeof payload.title !== "string" ||
      typeof payload.viewedAt !== "string"
    ) {
      return res.status(400).json({ error: "Invalid recent view payload" });
    }

    const snapshot = await readSnapshot();
    const sessionId =
      typeof payload.sessionId === "string" && payload.sessionId.trim()
        ? payload.sessionId.trim()
        : "anonymous";
    const viewedAt =
      typeof payload.viewedAt === "string" && !Number.isNaN(new Date(payload.viewedAt).getTime())
        ? payload.viewedAt
        : new Date().toISOString();
    const viewedAtMs = new Date(viewedAt).getTime();

    const nextView = {
      id: buildRecentViewId(),
      entityType: payload.entityType,
      entityId: payload.entityId,
      title: payload.title,
      slug: typeof payload.slug === "string" ? payload.slug : undefined,
      sessionId,
      viewedAt,
    };

    const dedupedRecentViews = snapshot.recentViews.filter((item) => {
      const itemViewedAtMs = new Date(item.viewedAt).getTime();
      const sameSession = item.sessionId === sessionId;
      const sameEntity = item.entityType === nextView.entityType && item.entityId === nextView.entityId;
      const insideWindow =
        Number.isFinite(itemViewedAtMs) && Math.abs(viewedAtMs - itemViewedAtMs) < DEDUPE_WINDOW_MS;
      return !(sameSession && sameEntity && insideWindow);
    });

    const nextSnapshot = {
      updatedAt: viewedAt,
      recentViews: [nextView, ...dedupedRecentViews].slice(0, MAX_STORED_RECENT_VIEWS),
    };

    await writeSnapshot(nextSnapshot);
    return res.status(202).json({ enabled: true, accepted: true, updatedAt: viewedAt });
  }

  res.setHeader("Allow", "GET, POST");
  return res.status(405).json({ error: "Method not allowed" });
}
