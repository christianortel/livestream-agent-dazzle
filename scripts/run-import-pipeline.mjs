import { parseArgs, runPipelineAndPersist } from "./lib/pipeline-runner.mjs";

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.adapter) {
    throw new Error("Missing --adapter.");
  }

  const { outputPath, manifestEntry } = await runPipelineAndPersist(args);
  console.log(`Wrote pipeline bundle to ${outputPath}`);
  console.log(JSON.stringify(manifestEntry, null, 2));
}

await main();
