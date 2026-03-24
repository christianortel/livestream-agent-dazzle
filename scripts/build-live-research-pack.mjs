import fs from "node:fs/promises";
import path from "node:path";

const GENERATED_DIR = path.resolve("public", "import-presets", "generated");
const MANIFEST_PATH = path.join(GENERATED_DIR, "manifest.json");
const PACK_DATE_PREFIX = "2026-03-24";
const ALLOWED_SOURCES = new Set(["src-pubmed", "src-mpmd", "src-vigorous-steve"]);
const ALLOWED_ADAPTERS = new Set(["pubmed", "wordpress"]);
const SOURCE_LABELS = {
  "src-pubmed": "PubMed",
  "src-mpmd": "More Plates More Dates",
  "src-vigorous-steve": "Vigorous Steve",
};

const PACK_DEFINITIONS = [
  {
    id: "2026-03-24-live-research-pack",
    label: "Live research pack",
    query: "curated-pack",
    description: "Strongest overall external research corpus built from successful live sweeps.",
    tags: ["broad", "starter", "cross-source"],
    matches: () => true,
  },
  {
    id: "2026-03-24-fertility-endocrine-pack",
    label: "Fertility and endocrine pack",
    query: "curated-pack:fertility-endocrine",
    description: "HCG, enclomiphene, TRT, fertility, estrogen, prolactin, and sexual-health coverage.",
    tags: ["fertility", "endocrine", "sexual-health"],
    matches: (entry) =>
      hasAnyToken(entry, [
        "fertility",
        "hcg",
        "enclomiphene",
        "trt",
        "estrogen",
        "prolactin",
        "cabergoline",
        "sexual function",
        "sexual desire",
        "desire",
        "cialis",
        "libido",
      ]),
  },
  {
    id: "2026-03-24-glp1-metabolic-pack",
    label: "GLP-1 and metabolic pack",
    query: "curated-pack:glp1-metabolic",
    description: "Semaglutide, tirzepatide, retatrutide, obesity, insulin sensitivity, metformin, and tesamorelin coverage.",
    tags: ["glp-1", "metabolic", "fat-loss"],
    matches: (entry) =>
      hasAnyToken(entry, [
        "semaglutide",
        "tirzepatide",
        "retatrutide",
        "obesity",
        "insulin sensitivity",
        "metformin",
        "tesamorelin",
        "visceral adipose",
        "lipodystrophy",
      ]),
  },
  {
    id: "2026-03-24-growth-recovery-pack",
    label: "Growth and recovery pack",
    query: "curated-pack:growth-recovery",
    description: "Growth hormone, secretagogues, wound healing, regeneration, and recovery-focused coverage.",
    tags: ["growth", "recovery", "healing"],
    matches: (entry) =>
      hasAnyToken(entry, [
        "mk-677",
        "growth hormone",
        "cjc-1295",
        "ipamorelin",
        "bpc-157",
        "tb-500",
        "thymosin beta 4",
        "ghk-cu",
        "wound healing",
      ]),
  },
  {
    id: "2026-03-24-cognition-nootropic-pack",
    label: "Cognition and nootropic pack",
    query: "curated-pack:cognition-nootropic",
    description: "Semax, Selank, neuroprotection, anxiety, and cognition-adjacent coverage.",
    tags: ["cognition", "nootropic", "neuro"],
    matches: (entry) =>
      hasAnyToken(entry, [
        "semax",
        "selank",
        "neuroprotection",
        "anxiety",
        "cognitive",
      ]),
  },
  {
    id: "2026-03-24-bloodwork-cardiovascular-pack",
    label: "Bloodwork and cardiovascular pack",
    query: "curated-pack:bloodwork-cardiovascular",
    description: "Blood pressure, bloodwork, TRT support, estrogen, and cardiometabolic management coverage.",
    tags: ["bloodwork", "cardiovascular", "monitoring"],
    matches: (entry) =>
      hasAnyToken(entry, [
        "blood pressure",
        "bloodwork",
        "trt",
        "estrogen",
        "insulin sensitivity",
        "cabergoline",
        "cialis",
      ]),
  },
  {
    id: "2026-03-24-hair-appearance-pack",
    label: "Hair and appearance pack",
    query: "curated-pack:hair-appearance",
    description: "Hair growth, hair loss, GHK-Cu, and appearance-support coverage.",
    tags: ["hair", "appearance", "cosmetic"],
    matches: (entry) =>
      hasAnyToken(entry, [
        "hair loss",
        "hair growth",
        "ghk-cu",
        "cagrilintide",
        "melanotan",
        "tanning",
      ]),
  },
  {
    id: "2026-03-24-immune-longevity-pack",
    label: "Immune and longevity pack",
    query: "curated-pack:immune-longevity",
    description: "Thymosin Alpha-1, Thymalin, Epitalon, immune support, sleep, and longevity-adjacent coverage.",
    tags: ["immune", "longevity", "sleep"],
    matches: (entry) =>
      hasAnyToken(entry, [
        "thymosin alpha 1",
        "thymalin",
        "immune",
        "epitalon",
        "aging",
        "sleep",
        "hematocrit",
      ]),
  },
  {
    id: "2026-03-24-lipids-libido-pack",
    label: "Lipids and libido pack",
    query: "curated-pack:lipids-libido",
    description: "Libido, sexual-support, cholesterol, lipid markers, and related appearance-performance coverage.",
    tags: ["lipids", "libido", "performance"],
    matches: (entry) =>
      hasAnyToken(entry, [
        "libido",
        "cialis",
        "cholesterol",
        "blood pressure",
        "sexual desire",
        "pt-141",
      ]),
  },
  {
    id: "2026-03-24-thyroid-androgen-pack",
    label: "Thyroid and androgen pack",
    query: "curated-pack:thyroid-androgen",
    description: "Testosterone, thyroid, hematocrit, cholesterol, and hormone-optimization support coverage.",
    tags: ["thyroid", "androgen", "hormone-optimization"],
    matches: (entry) =>
      hasAnyToken(entry, [
        "thyroid",
        "testosterone",
        "hematocrit",
        "cholesterol",
        "trt",
        "growth hormone",
      ]),
  },
];

function dedupeById(items = []) {
  const seen = new Map();
  for (const item of items) {
    if (!item?.id) continue;
    seen.set(item.id, item);
  }
  return [...seen.values()];
}

function shouldIncludeManifestEntry(entry) {
  if (!entry?.id) return false;
  if (String(entry.query ?? "").startsWith("curated-pack")) return false;
  if (!String(entry.createdAt || "").startsWith(PACK_DATE_PREFIX)) return false;
  if (!ALLOWED_ADAPTERS.has(entry.adapter)) return false;
  if (!ALLOWED_SOURCES.has(entry.sourceId)) return false;
  const counts = entry.recordCounts ?? {};
  return (counts.articles ?? 0) > 0 || (counts.documents ?? 0) > 0 || (counts.transcripts ?? 0) > 0;
}

function canonicalBundleKey(entry) {
  return [entry.sourceId || "", entry.adapter || "", String(entry.query ?? "").trim().toLowerCase()].join("::");
}

function dedupeManifestEntries(manifest) {
  const selected = new Map();
  for (const entry of manifest) {
    if (!shouldIncludeManifestEntry(entry)) continue;
    const key = canonicalBundleKey(entry);
    const current = selected.get(key);
    if (!current) {
      selected.set(key, entry);
      continue;
    }

    const currentTime = new Date(current.createdAt || 0).getTime();
    const nextTime = new Date(entry.createdAt || 0).getTime();
    if (nextTime >= currentTime) {
      selected.set(key, entry);
    }
  }
  return [...selected.values()];
}

function hasAnyToken(entry, tokens) {
  const haystack = `${entry.label ?? ""} ${entry.query ?? ""}`.toLowerCase();
  return tokens.some((token) => haystack.includes(token));
}

function buildSourceBreakdown(selected) {
  return [
    ...selected
      .reduce((accumulator, entry) => {
        const counts = entry.recordCounts ?? {};
        const current = accumulator.get(entry.sourceId) ?? {
          sourceId: entry.sourceId,
          label: SOURCE_LABELS[entry.sourceId] ?? entry.sourceId,
          articles: 0,
          documents: 0,
          transcripts: 0,
          sourceCitations: 0,
        };
        current.articles += counts.articles ?? 0;
        current.documents += counts.documents ?? 0;
        current.transcripts += counts.transcripts ?? 0;
        current.sourceCitations += counts.sourceCitations ?? 0;
        accumulator.set(entry.sourceId, current);
        return accumulator;
      }, new Map())
      .values(),
  ].sort((left, right) => right.articles - left.articles);
}

async function buildPack(definition, manifest, payloadCache) {
  const selected = manifest.filter((entry) => definition.matches(entry));
  if (!selected.length) {
    return null;
  }

  const payloads = await Promise.all(
    selected.map(async (entry) => {
      if (payloadCache.has(entry.id)) {
        return payloadCache.get(entry.id);
      }
      const filename = path.basename(entry.href);
      const filePath = path.join(GENERATED_DIR, filename);
      const payload = JSON.parse(await fs.readFile(filePath, "utf8"));
      payloadCache.set(entry.id, payload);
      return payload;
    }),
  );

  const packPayload = {
    articles: dedupeById(payloads.flatMap((payload) => payload.articles ?? [])),
    documents: dedupeById(payloads.flatMap((payload) => payload.documents ?? [])),
    transcripts: dedupeById(payloads.flatMap((payload) => payload.transcripts ?? [])),
    sourceCitations: dedupeById(payloads.flatMap((payload) => payload.sourceCitations ?? [])),
    sources: dedupeById(payloads.flatMap((payload) => payload.sources ?? [])),
    notes: dedupeById(payloads.flatMap((payload) => payload.notes ?? [])),
    favorites: dedupeById(payloads.flatMap((payload) => payload.favorites ?? [])),
  };

  const outputPath = path.join(GENERATED_DIR, `${definition.id}.json`);
  await fs.writeFile(outputPath, JSON.stringify(packPayload, null, 2));

  return {
    manifestEntry: {
      id: definition.id,
      label: definition.label,
      adapter: "workspace-files",
      query: definition.query,
      createdAt: new Date().toISOString(),
      recordCounts: {
        articles: packPayload.articles.length,
        documents: packPayload.documents.length,
        transcripts: packPayload.transcripts.length,
        sourceCitations: packPayload.sourceCitations.length,
      },
      packSummary: {
        bundleCount: selected.length,
        description: definition.description,
        bundleIds: selected.map((entry) => entry.id),
        tags: definition.tags ?? [],
        sourceBreakdown: buildSourceBreakdown(selected),
      },
      href: `/import-presets/generated/${definition.id}.json`,
    },
    outputPath,
  };
}

async function main() {
  const manifest = JSON.parse(await fs.readFile(MANIFEST_PATH, "utf8"));
  const canonicalManifest = dedupeManifestEntries(manifest);
  const payloadCache = new Map();
  const built = (
    await Promise.all(PACK_DEFINITIONS.map((definition) => buildPack(definition, canonicalManifest, payloadCache)))
  ).filter(Boolean);

  if (!built.length) {
    throw new Error("No matching generated bundles found for curated packs.");
  }

  const packIds = new Set(PACK_DEFINITIONS.map((definition) => definition.id));
  const nextManifest = [
    ...built.map((item) => item.manifestEntry),
    ...manifest.filter((entry) => !packIds.has(entry.id)),
  ];

  await fs.writeFile(MANIFEST_PATH, JSON.stringify(nextManifest, null, 2));

  for (const item of built) {
    console.log(`Wrote curated pack to ${item.outputPath}`);
    console.log(JSON.stringify(item.manifestEntry, null, 2));
  }
}

await main();
