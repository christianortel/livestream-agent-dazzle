import {
  buildCreatorRefreshPlan,
  creatorRefreshSchedulingEnabled,
  getLatestCreatorRefreshPlan,
} from "../server/creator-refresh-schedule.mjs";

export default async function handler(_req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (!creatorRefreshSchedulingEnabled()) {
    return res.status(200).json({
      enabled: false,
      generatedAt: null,
      nextScheduledRunAt: null,
      batchSize: 0,
      totalTrackedPresets: 0,
      items: [],
    });
  }

  const latest = await getLatestCreatorRefreshPlan();
  if (latest) {
    return res.status(200).json(latest);
  }

  const preview = buildCreatorRefreshPlan();
  return res.status(200).json({
    enabled: true,
    generatedAt: preview.generatedAt,
    nextScheduledRunAt: preview.nextScheduledRunAt,
    batchSize: preview.batchSize,
    totalTrackedPresets: preview.totalTrackedPresets,
    items: preview.items,
  });
}
