import { list, put } from "@vercel/blob";

const CREATOR_REFRESH_LATEST_PATH = "automation/creator-refresh/latest.json";
const CREATOR_REFRESH_STATE_PATH = "automation/creator-refresh/state.json";
const CREATOR_REFRESH_HISTORY_PREFIX = "automation/creator-refresh/history/";
const DEFAULT_BATCH_SIZE = 3;

export const CREATOR_REFRESH_PRESETS = [
  {
    presetId: "creator-phase-1-depth-sweep",
    label: "Creator Phase 1 depth sweep",
    description: "Deepen the thin early creator lanes with exact transcript follow-up targets.",
    sourceIds: ["src-tanner-tattered", "src-tclinic-usa", "src-the-man-lab", "src-chase-irons"],
    sourceNames: ["Tanner/Tattered", "Tclinic USA", "The Man Lab", "Chase Irons"],
    cadenceDays: 14,
    priority: 110,
  },
  {
    presetId: "creator-phase-2-depth-sweep",
    label: "Creator Phase 2 depth sweep",
    description: "Broaden the thinner public-health and bodybuilding creator lanes with direct-target transcripts.",
    sourceIds: ["src-ultimate-human", "src-greg-doucette", "src-squat-university", "src-peter-attia"],
    sourceNames: ["Ultimate Human", "Greg Doucette", "Squat University", "Peter Attia"],
    cadenceDays: 21,
    priority: 100,
  },
  {
    presetId: "creator-phase-3-depth-sweep",
    label: "Creator Phase 3 depth sweep",
    description: "Keep the niche creator lanes from going stale with verified exact-target follow-up passes.",
    sourceIds: ["src-jacob-nach", "src-first-detachment", "src-leo-longevity", "src-santa-cruz-paleo"],
    sourceNames: ["Jacob Nach", "1st Detachment", "Leo Longevity", "Santa Cruz Paleo"],
    cadenceDays: 28,
    priority: 88,
  },
  {
    presetId: "ped-bodybuilding-creator-sweep",
    label: "PED and bodybuilding creator sweep",
    description: "Refresh high-signal bodybuilding and PED educator coverage on a steady recurring cycle.",
    sourceIds: ["src-vigorous-steve", "src-mpmd", "src-chase-irons", "src-greg-doucette", "src-tclinic-usa"],
    sourceNames: ["Vigorous Steve", "More Plates More Dates", "Chase Irons", "Greg Doucette", "Tclinic USA"],
    cadenceDays: 21,
    priority: 120,
  },
  {
    presetId: "peptide-creator-sweep",
    label: "Peptide creator sweep",
    description: "Keep peptide-first educators and peptide-adjacent transcript lanes on a recurring refresh path.",
    sourceIds: ["src-peptide-buddy", "src-jacob-nach", "src-the-man-lab"],
    sourceNames: ["Peptide Buddy", "Jacob Nach", "The Man Lab"],
    cadenceDays: 21,
    priority: 102,
  },
  {
    presetId: "longevity-health-creator-sweep",
    label: "Longevity and health creator sweep",
    description: "Refresh longevity, biomarkers, training, and health-optimization creators on a slower cycle.",
    sourceIds: ["src-huberman", "src-peter-attia", "src-bryan-johnson", "src-david-sinclair", "src-valter-longo", "src-ultimate-human"],
    sourceNames: ["Andrew Huberman", "Peter Attia", "Bryan Johnson", "David Sinclair", "Valter Longo", "Ultimate Human"],
    cadenceDays: 28,
    priority: 84,
  },
];

function getBlobToken() {
  return process.env.BLOB_READ_WRITE_TOKEN || process.env.VERCEL_BLOB_READ_WRITE_TOKEN || "";
}

export function creatorRefreshSchedulingEnabled() {
  return Boolean(getBlobToken());
}

function parseDate(value) {
  if (!value || typeof value !== "string") return undefined;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed;
}

function addDays(value, days) {
  return new Date(value.getTime() + days * 24 * 60 * 60 * 1000);
}

function safeFileStamp(value) {
  return value.replace(/[:.]/g, "-");
}

function getNextCronRunIso(now = new Date()) {
  const next = new Date(now);
  next.setUTCHours(13, 0, 0, 0);
  if (next.getTime() <= now.getTime()) {
    next.setUTCDate(next.getUTCDate() + 1);
  }
  return next.toISOString();
}

async function readBlobJson(pathname) {
  if (!creatorRefreshSchedulingEnabled()) return null;

  try {
    const { blobs } = await list({
      prefix: pathname,
      limit: 1,
      token: getBlobToken(),
    });
    const blob = blobs.find((item) => item.pathname === pathname) ?? blobs[0];
    if (!blob) return null;
    const response = await fetch(blob.url, { cache: "no-store" });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

async function writeBlobJson(pathname, payload) {
  await put(pathname, JSON.stringify(payload, null, 2), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    token: getBlobToken(),
  });
}

async function readScheduleState() {
  const payload = await readBlobJson(CREATOR_REFRESH_STATE_PATH);
  return payload && typeof payload === "object" ? payload : { presets: {} };
}

function buildPresetScheduleEntry(preset, state, now) {
  const lastScheduledAt = state?.presets?.[preset.presetId]?.lastScheduledAt;
  const lastScheduledDate = parseDate(lastScheduledAt);
  const nextDueDate = lastScheduledDate ? addDays(lastScheduledDate, preset.cadenceDays) : now;
  const dueDeltaDays = Math.floor((now.getTime() - nextDueDate.getTime()) / (1000 * 60 * 60 * 24));
  const dueStatus =
    !lastScheduledDate ? "unscheduled" : dueDeltaDays >= 0 ? "due-now" : "scheduled";
  const priorityScore =
    preset.priority +
    (!lastScheduledDate ? 250 : 0) +
    (dueDeltaDays >= 0 ? dueDeltaDays * 12 : 0) +
    Math.max(0, 10 - Math.max(0, dueDeltaDays * -1));

  return {
    presetId: preset.presetId,
    label: preset.label,
    description: preset.description,
    sourceIds: preset.sourceIds,
    sourceNames: preset.sourceNames,
    cadenceDays: preset.cadenceDays,
    lastScheduledAt: lastScheduledAt ?? null,
    nextDueAt: nextDueDate.toISOString(),
    dueStatus,
    daysOverdue: Math.max(0, dueDeltaDays),
    priorityScore,
    runbookLabel: `Run preset ${preset.presetId} from the internal ingestion panel.`,
  };
}

export function buildCreatorRefreshPlan(state = { presets: {} }, options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const batchSize =
    typeof options.batchSize === "number" && Number.isFinite(options.batchSize)
      ? Math.max(1, Math.min(6, Math.round(options.batchSize)))
      : DEFAULT_BATCH_SIZE;

  const entries = CREATOR_REFRESH_PRESETS.map((preset) =>
    buildPresetScheduleEntry(preset, state, now),
  ).sort((left, right) => {
    if (right.priorityScore !== left.priorityScore) return right.priorityScore - left.priorityScore;
    return left.label.localeCompare(right.label);
  });

  const dueEntries = entries.filter((entry) => entry.dueStatus !== "scheduled");
  const selected = (dueEntries.length ? dueEntries : entries).slice(0, batchSize);

  return {
    generatedAt: now.toISOString(),
    nextScheduledRunAt: getNextCronRunIso(now),
    batchSize,
    totalTrackedPresets: entries.length,
    items: selected,
    backlog: entries,
  };
}

export async function getLatestCreatorRefreshPlan() {
  return await readBlobJson(CREATOR_REFRESH_LATEST_PATH);
}

export async function runCreatorRefreshSchedule(options = {}) {
  if (!creatorRefreshSchedulingEnabled()) {
    return {
      enabled: false,
      generatedAt: new Date().toISOString(),
      nextScheduledRunAt: null,
      batchSize: 0,
      totalTrackedPresets: CREATOR_REFRESH_PRESETS.length,
      items: [],
    };
  }

  const now = options.now instanceof Date ? options.now : new Date();
  const state = await readScheduleState();
  const plan = buildCreatorRefreshPlan(state, { now });

  const nextState = {
    updatedAt: now.toISOString(),
    presets: {
      ...(state?.presets ?? {}),
    },
  };

  for (const item of plan.items) {
    nextState.presets[item.presetId] = {
      lastScheduledAt: now.toISOString(),
    };
  }

  const persistedItems = plan.items.map((item) => ({
    ...item,
    lastScheduledAt: now.toISOString(),
    nextDueAt: addDays(now, item.cadenceDays).toISOString(),
    dueStatus: "scheduled",
    daysOverdue: 0,
  }));

  const latestPayload = {
    enabled: true,
    generatedAt: plan.generatedAt,
    nextScheduledRunAt: plan.nextScheduledRunAt,
    batchSize: plan.batchSize,
    totalTrackedPresets: plan.totalTrackedPresets,
    items: persistedItems,
  };

  await writeBlobJson(CREATOR_REFRESH_LATEST_PATH, latestPayload);
  await writeBlobJson(
    `${CREATOR_REFRESH_HISTORY_PREFIX}${safeFileStamp(plan.generatedAt)}.json`,
    latestPayload,
  );
  await writeBlobJson(CREATOR_REFRESH_STATE_PATH, nextState);

  return latestPayload;
}
