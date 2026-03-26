import { runPipeline, writeBundle } from "./lib/pipeline-runner.mjs";

const JOBS = [
  { adapter: "wordpress", sourceId: "src-mpmd", target: "https://moreplatesmoredates.com", query: "tirzepatide", limit: 10 },
  { adapter: "wordpress", sourceId: "src-mpmd", target: "https://moreplatesmoredates.com", query: "enclomiphene", limit: 10 },
  { adapter: "wordpress", sourceId: "src-mpmd", target: "https://moreplatesmoredates.com", query: "hcg", limit: 10 },
  { adapter: "wordpress", sourceId: "src-mpmd", target: "https://moreplatesmoredates.com", query: "bloodwork", limit: 10 },
  { adapter: "wordpress", sourceId: "src-vigorous-steve", target: "https://vigoroussteve.com", query: "fertility", limit: 10 },
  { adapter: "wordpress", sourceId: "src-vigorous-steve", target: "https://vigoroussteve.com", query: "bloodwork", limit: 10 },
  { adapter: "wordpress", sourceId: "src-vigorous-steve", target: "https://vigoroussteve.com", query: "estrogen", limit: 10 },
  { adapter: "wordpress", sourceId: "src-vigorous-steve", target: "https://vigoroussteve.com", query: "insulin sensitivity", limit: 10 },
  { adapter: "pubmed", sourceId: "src-pubmed", query: "bpc-157", limit: 10 },
  { adapter: "pubmed", sourceId: "src-pubmed", query: "tirzepatide obesity", limit: 10 },
  { adapter: "pubmed", sourceId: "src-pubmed", query: "enclomiphene fertility", limit: 10 },
  { adapter: "reddit", sourceId: "src-reddit-steroids", target: "Steroids", query: "enclomiphene fertility", limit: 10 },
  { adapter: "reddit", sourceId: "src-reddit-steroids", target: "Steroids", query: "primobolan hair loss", limit: 10 },
  { adapter: "reddit", sourceId: "src-reddit-mpmd", target: "moreplatesmoredates", query: "tirzepatide", limit: 10 },
];

function dedupeArticles(items) {
  const seen = new Set();
  return items.filter((item) => {
    const key = item.url || `${item.sourceId}:${item.slug}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function main() {
  const articles = [];
  const transcripts = [];
  const failures = [];

  for (const job of JOBS) {
    try {
      const result = await runPipeline(job);
      articles.push(...(result.articles ?? []));
      transcripts.push(...(result.transcripts ?? []));
      console.log(`Imported ${job.adapter} :: ${job.query || job.target}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown import failure";
      failures.push({
        job,
        message,
      });
      console.warn(`Skipped ${job.adapter} :: ${job.query || job.target} :: ${message}`);
    }
  }

  const payload = {
    articles: dedupeArticles(articles),
    transcripts,
  };

  const { outputPath, manifestEntry } = await writeBundle({
    label: "starter external corpus",
    adapter: "wordpress",
    query: "bootstrap",
    payload,
  });

  if (manifestEntry && outputPath) {
    console.log(`Wrote bootstrap corpus to ${outputPath}`);
    console.log(JSON.stringify(manifestEntry, null, 2));
  } else {
    console.log("Starter external corpus emitted no bundle because the aggregated payload was empty.");
  }
  if (failures.length) {
    console.log(JSON.stringify({ failures }, null, 2));
  }
}

await main();
