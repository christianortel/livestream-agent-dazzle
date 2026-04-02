import { useEffect, useState } from "react";
import type { CreatorRefreshScheduleSnapshot } from "@/types/models";

const emptyPlan: CreatorRefreshScheduleSnapshot = {
  enabled: false,
  generatedAt: null,
  nextScheduledRunAt: null,
  batchSize: 0,
  totalTrackedPresets: 0,
  items: [],
};

export function useCreatorRefreshPlan() {
  const [plan, setPlan] = useState<CreatorRefreshScheduleSnapshot>(emptyPlan);

  useEffect(() => {
    let ignore = false;

    async function loadPlan() {
      try {
        const response = await fetch("/api/creator-refresh-plan", { cache: "no-store" });
        if (!response.ok) return;
        const payload = (await response.json()) as CreatorRefreshScheduleSnapshot;
        if (!ignore) {
          setPlan({
            ...emptyPlan,
            ...payload,
            items: Array.isArray(payload?.items) ? payload.items : [],
          });
        }
      } catch {
      }
    }

    void loadPlan();
    return () => {
      ignore = true;
    };
  }, []);

  return plan;
}
