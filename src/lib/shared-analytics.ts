import type { RecentView } from "@/types/models";

type SharedRecentViewEvent = RecentView & {
  sessionId?: string;
};

export type SharedRecentViewsResponse = {
  enabled: boolean;
  recentViews: SharedRecentViewEvent[];
  updatedAt?: string | null;
};

const SHARED_ANALYTICS_SESSION_KEY = "shared-analytics-session-id";

let sharedAnalyticsUnavailable = false;

export function getSharedAnalyticsSessionId() {
  if (typeof window === "undefined") return "server-session";

  const existing = window.localStorage.getItem(SHARED_ANALYTICS_SESSION_KEY);
  if (existing) return existing;

  const nextId =
    globalThis.crypto?.randomUUID?.() ??
    `shared-session-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  window.localStorage.setItem(SHARED_ANALYTICS_SESSION_KEY, nextId);
  return nextId;
}

export function isSharedAnalyticsUnavailableStatus(status: number) {
  return status === 404 || status === 405 || status === 503 || status >= 500;
}

export function disableSharedAnalyticsForSession() {
  sharedAnalyticsUnavailable = true;
}

export function isSharedAnalyticsUnavailableForSession() {
  return sharedAnalyticsUnavailable;
}

export async function recordSharedRecentView(view: Omit<RecentView, "id">) {
  if (typeof window === "undefined" || sharedAnalyticsUnavailable) return;

  try {
    const response = await fetch("/api/analytics/recent-views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...view,
        sessionId: getSharedAnalyticsSessionId(),
      }),
    });

    if (isSharedAnalyticsUnavailableStatus(response.status)) {
      sharedAnalyticsUnavailable = true;
      return;
    }

    if (!response.ok) return;

    const payload = (await response.json().catch(() => null)) as
      | SharedRecentViewsResponse
      | null;

    if (payload?.enabled === false) sharedAnalyticsUnavailable = true;
  } catch {
    sharedAnalyticsUnavailable = true;
  }
}
