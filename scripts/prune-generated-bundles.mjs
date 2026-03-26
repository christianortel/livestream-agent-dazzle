import { pruneGeneratedBundles } from "./lib/pipeline-runner.mjs";

async function main() {
  const result = await pruneGeneratedBundles({ pruneEmpty: true });
  console.log(JSON.stringify(result, null, 2));
}

await main();
