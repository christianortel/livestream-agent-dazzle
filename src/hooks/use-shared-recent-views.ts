import { useEffect, useState } from "react";
import {
  disableSharedAnalyticsForSession,
  getSharedAnalyticsSessionId,
  isSharedAnalyticsUnavailableForSession,
  isSharedAnalyticsUnavailableStatus,
  type SharedRecentViewsResponse,
} from "@/lib/shared-analytics";
import type { RecentView } from "@/types/models";

export function useSharedRecentViews(limit = 96) {
  const [state, setState] = useState<{
    enabled: boolean;
    recentViews: RecentView[];
    updatedAt?: string | null;
  }>({
    enabled: false,
    recentViews: [],
    updatedAt: null,
  });

  useEffect(() => {
    if (typeof window === "undefined" || isSharedAnalyticsUnavailableForSession()) return;

    let isMounted = true;

    async function loadSharedRecentViews() {
      try {
        const response = await fetch(`/api/analytics/recent-views?limit=${limit}`, {
          cache: "no-store",
        });

        if (isSharedAnalyticsUnavailableStatus(response.status)) {
          disableSharedAnalyticsForSession();
          if (isMounted) {
            setState({
              enabled: false,
              recentViews: [],
              updatedAt: null,
            });
          }
          return;
        }

        if (!response.ok) return;

        const payload = (await response.json()) as SharedRecentViewsResponse;
        if (!payload.enabled) {
          disableSharedAnalyticsForSession();
          if (isMounted) {
            setState({
              enabled: false,
              recentViews: [],
              updatedAt: payload.updatedAt ?? null,
            });
          }
          return;
        }

        const currentSessionId = getSharedAnalyticsSessionId();
        const remoteRecentViews = (payload.recentViews ?? [])
          .filter((item) => item.sessionId !== currentSessionId)
          .map(({ sessionId: _sessionId, ...item }) => item);

        if (isMounted) {
          setState({
            enabled: true,
            recentViews: remoteRecentViews,
            updatedAt: payload.updatedAt ?? null,
          });
        }
      } catch {
        if (isMounted) {
          setState({
            enabled: false,
            recentViews: [],
            updatedAt: null,
          });
        }
      }
    }

    void loadSharedRecentViews();
    const interval = window.setInterval(() => void loadSharedRecentViews(), 60_000);

    return () => {
      isMounted = false;
      window.clearInterval(interval);
    };
  }, [limit]);

  return state;
}
