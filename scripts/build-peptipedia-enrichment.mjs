import fs from "node:fs/promises";
import path from "node:path";

const ROOT_DIR = path.resolve(".");
const DEFAULT_BASELINE_PATH = path.join(ROOT_DIR, "src", "data", "generated", "pepti-catalog.json");
const DEFAULT_OUTPUT_PATH = path.join(
  ROOT_DIR,
  "src",
  "data",
  "generated",
  "peptipedia-enrichment.json",
);

function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith("--")) {
      args[key] = "true";
      continue;
    }
    args[key] = next;
    index += 1;
  }
  return args;
}

function normalize(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function readJson(filePath, fallback = null) {
  try {
    return JSON.parse(await fs.readFile(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

async function parseFasta(filePath) {
  if (!filePath) return new Map();
  const content = await fs.readFile(filePath, "utf8");
  const sequences = new Map();
  let currentId = null;
  let buffer = [];

  for (const line of content.split(/\r?\n/)) {
    if (!line) continue;
    if (line.startsWith(">")) {
      if (currentId && buffer.length) {
        sequences.set(currentId, buffer.join(""));
      }
      currentId = line.slice(1).trim();
      buffer = [];
      continue;
    }
    buffer.push(line.trim());
  }

  if (currentId && buffer.length) {
    sequences.set(currentId, buffer.join(""));
  }

  return sequences;
}

function normalizeMetadataPayload(payload) {
  const rawRecords = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.records)
      ? payload.records
      : [];

  return rawRecords.map((record) => {
    const externalLinks = Array.isArray(record.externalLinks)
      ? record.externalLinks
      : Array.isArray(record.links)
        ? record.links
        : [];

    return {
      id: String(record.id ?? record.sequenceId ?? record.peptipediaId ?? ""),
      name: String(record.name ?? record.title ?? record.peptide_name ?? ""),
      aliases: Array.isArray(record.aliases)
        ? record.aliases.map(String)
        : Array.isArray(record.synonyms)
          ? record.synonyms.map(String)
          : [],
      sequence: record.sequence ?? record.peptideSequence,
      activities: Array.isArray(record.activities)
        ? record.activities.map(String)
        : Array.isArray(record.biologicalActivities)
          ? record.biologicalActivities.map(String)
          : [],
      descriptors:
        record.descriptors && typeof record.descriptors === "object"
          ? Object.fromEntries(
              Object.entries(record.descriptors).map(([key, value]) => [key, String(value)]),
            )
          : {},
      externalLinks: externalLinks
        .map((link) =>
          typeof link === "string"
            ? { label: "Reference", url: link }
            : { label: String(link.label ?? link.title ?? "Reference"), url: String(link.url ?? "") },
        )
        .filter((link) => link.url),
      sourceAttribution: {
        source: String(record.source ?? "Peptipedia"),
        url: record.sourceUrl,
        license: record.license,
        note: record.note,
      },
    };
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const baseline = await readJson(args.baseline ?? DEFAULT_BASELINE_PATH);
  if (!baseline?.peptides?.length) {
    throw new Error("Unable to read baseline peptide catalog for enrichment matching.");
  }

  const metadataPayload = args.metadata ? await readJson(args.metadata, { records: [] }) : { records: [] };
  const metadataRecords = normalizeMetadataPayload(metadataPayload);
  const fastaById = await parseFasta(args.fasta ?? process.env.PEPTIPEDIA_FASTA_FILE);
  const metadataByName = new Map();

  for (const record of metadataRecords) {
    const candidates = [record.name, ...record.aliases].map(normalize).filter(Boolean);
    for (const candidate of candidates) {
      if (!metadataByName.has(candidate)) metadataByName.set(candidate, record);
    }
  }

  const records = baseline.peptides
    .map((peptide) => {
      const candidates = [peptide.name, ...(peptide.aliases ?? [])].map(normalize).filter(Boolean);
      const match = candidates.map((candidate) => metadataByName.get(candidate)).find(Boolean);
      if (!match) return null;

      const sequence = match.sequence || (match.id ? fastaById.get(match.id) : undefined);
      return {
        peptideId: peptide.id,
        matchedName: match.name || peptide.name,
        matchedAliases: match.aliases,
        sequence,
        activities: match.activities,
        descriptors: match.descriptors,
        externalLinks: match.externalLinks,
        confidence: 0.9,
        sourceAttribution: {
          source: match.sourceAttribution.source,
          url: match.sourceAttribution.url,
          license: match.sourceAttribution.license,
          note: match.sourceAttribution.note ?? "Secondary enrichment only; not canonical site content.",
        },
      };
    })
    .filter(Boolean);

  const payload = {
    generatedAt: new Date().toISOString(),
    sourceFiles: {
      baseline: args.baseline ?? DEFAULT_BASELINE_PATH,
      metadata: args.metadata ?? null,
      fasta: args.fasta ?? process.env.PEPTIPEDIA_FASTA_FILE ?? null,
    },
    records,
  };

  await fs.writeFile(args.output ?? DEFAULT_OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  console.log(`Wrote Peptipedia enrichment to ${args.output ?? DEFAULT_OUTPUT_PATH}`);
  console.log(JSON.stringify({ recordCount: records.length }, null, 2));
}

await main();
