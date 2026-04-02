import {
  creatorRefreshSchedulingEnabled,
  runCreatorRefreshSchedule,
} from "../../server/creator-refresh-schedule.mjs";

function getCronSecret() {
  return process.env.CRON_SECRET || "";
}

function isAuthorized(req) {
  const secret = getCronSecret();
  if (!secret) return false;
  const header = req.headers.authorization || req.headers.Authorization || "";
  return header === `Bearer ${secret}`;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!creatorRefreshSchedulingEnabled()) {
    return res.status(503).json({
      enabled: false,
      error: "Creator refresh scheduling is unavailable because Blob storage is not configured.",
    });
  }

  if (!getCronSecret()) {
    return res.status(503).json({
      enabled: false,
      error: "CRON_SECRET is not configured for the creator refresh scheduler.",
    });
  }

  if (!isAuthorized(req)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const payload = await runCreatorRefreshSchedule();
    return res.status(200).json(payload);
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : "Failed to run creator refresh scheduler",
    });
  }
}
