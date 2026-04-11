import path from "node:path";
import { capture as captureActivePharm, normalize as normalizeActivePharm } from "./vendor-ingestion/adapters/activepharm.mjs";
import { capture as captureAlgoRx, normalize as normalizeAlgoRx } from "./vendor-ingestion/adapters/algorx.mjs";
import { capture as captureAlphaBiomedLabs, normalize as normalizeAlphaBiomedLabs } from "./vendor-ingestion/adapters/alpha-biomed-labs.mjs";
import { capture as captureInjectify, normalize as normalizeInjectify } from "./vendor-ingestion/adapters/injectify.mjs";
import { capture as captureOmegAmino, normalize as normalizeOmegAmino } from "./vendor-ingestion/adapters/omegamino.mjs";
import { capture as captureRuoBio, normalize as normalizeRuoBio } from "./vendor-ingestion/adapters/ruo-bio.mjs";
import {
  GENERATED_VENDOR_IMPORTS_PATH,
  NORMALIZED_BASE_DIR,
  latestRunDir,
  parseArgs,
  readJson,
  writeJson,
} from "./vendor-ingestion/shared.mjs";

const ADAPTERS = {
  algorx: {
    capture: captureAlgoRx,
    normalize: normalizeAlgoRx,
  },
  omegamino: {
    capture: captureOmegAmino,
    normalize: normalizeOmegAmino,
  },
  "ruo-bio": {
    capture: captureRuoBio,
    normalize: normalizeRuoBio,
  },
  "alpha-biomed-labs": {
    capture: captureAlphaBiomedLabs,
    normalize: normalizeAlphaBiomedLabs,
  },
  activepharm: {
    capture: captureActivePharm,
    normalize: normalizeActivePharm,
  },
  injectify: {
    capture: captureInjectify,
    normalize: normalizeInjectify,
  },
};

async function latestBundleForVendor(vendor) {
  const runDir = await latestRunDir(path.join(NORMALIZED_BASE_DIR, vendor));
  if (!runDir) return null;
  return readJson(path.join(runDir, "bundle.json"));
}

async function emitGeneratedImports(targetVendor) {
  const current = (await readJson(GENERATED_VENDOR_IMPORTS_PATH, {
    generatedAt: "",
    bundles: [],
  })) ?? { generatedAt: "", bundles: [] };
  const vendorsToEmit = targetVendor === "all" ? Object.keys(ADAPTERS) : [targetVendor];
  const replacementBundles = [];

  for (const vendor of vendorsToEmit) {
    const bundle = await latestBundleForVendor(vendor);
    if (bundle) replacementBundles.push(bundle);
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    bundles: [
      ...current.bundles.filter((bundle) => !vendorsToEmit.includes(bundle.vendor)),
      ...replacementBundles,
    ].sort((left, right) => left.vendor.localeCompare(right.vendor)),
  };

  await writeJson(GENERATED_VENDOR_IMPORTS_PATH, payload);
  return payload;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const vendor = args.vendor;
  const stage = args.stage ?? "emit";

  if (!vendor || (!(vendor in ADAPTERS) && vendor !== "all")) {
    throw new Error("Missing or unsupported --vendor. Use algorx, omegamino, ruo-bio, alpha-biomed-labs, activepharm, injectify, or all.");
  }

  if (!["capture", "normalize", "emit"].includes(stage)) {
    throw new Error("Unsupported --stage. Use capture, normalize, or emit.");
  }

  if (stage === "emit") {
    const payload = await emitGeneratedImports(vendor);
    console.log(`Wrote generated vendor imports to ${GENERATED_VENDOR_IMPORTS_PATH}`);
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  if (vendor === "all") {
    throw new Error("--vendor all is only supported with --stage emit.");
  }

  const adapter = ADAPTERS[vendor];
  const result = stage === "capture" ? await adapter.capture(args) : await adapter.normalize(args);
  console.log(JSON.stringify(result, null, 2));
}

await main();
