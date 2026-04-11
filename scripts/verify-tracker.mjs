import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const TRACKER_PATH = path.resolve(
  process.cwd(),
  "docs/post-board-completion-tracker.md",
);
const GENERATED_VENDOR_IMPORTS_PATH = path.resolve(
  process.cwd(),
  "src/data/generated/vendor-imports.json",
);
const SEED_PATH = path.resolve(process.cwd(), "src/data/seed.ts");

const TRACKED_GENERATED_VENDORS = [
  { slug: "activepharm", label: "ActivePharm" },
  { slug: "algorx", label: "AlgoRX" },
  { slug: "alpha-biomed-labs", label: "Alpha Bio Med Labs" },
  { slug: "injectify", label: "Injectify" },
  { slug: "omegamino", label: "OmegAmino" },
  { slug: "ruo-bio", label: "RUO.bio" },
];

const REQUIRED_COMPLETION_COMMANDS = [
  "npm run build",
  "npm run verify:inventory",
  "npm run verify:audit",
  "npm run verify:tracker",
  "npm run verify:workflow",
  "npm run verify:links",
  "npm run verify:detail-actions",
  "npm run verify:public",
  "npm run verify:complete",
];

const KITS4LESS_CURRENT_PRODUCT_URL_PATTERN =
  /productUrl:\s*"https:\/\/kits4less\.com\/product\//g;
const KITS4LESS_ARCHIVED_PRODUCT_URL_PATTERN =
  /productUrl:\s*"https:\/\/staging\.kits4less\.com\/product\//g;
const KITS4LESS_ALL_PRODUCT_URL_PATTERN =
  /productUrl:\s*"https:\/\/(?:staging\.)?kits4less\.com\/product\//g;

function fail(message) {
  throw new Error(message);
}

function readText(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function readJson(filePath) {
  return JSON.parse(readText(filePath));
}

function countMatches(text, regex) {
  return [...text.matchAll(regex)].length;
}

function expectContains(text, expected, label) {
  if (!text.includes(expected)) {
    fail(`Tracker is missing ${label}: ${expected}`);
  }
}

function expectMatches(text, pattern, label) {
  if (!pattern.test(text)) {
    fail(`Tracker is missing ${label}.`);
  }
}

function getBundleMap(payload) {
  return new Map(payload.bundles.map((bundle) => [bundle.vendor, bundle]));
}

function getUnresolvedCount(bundle, classification) {
  return (bundle.unresolvedProducts ?? []).filter(
    (product) => (product.classification ?? "unclassified") === classification,
  ).length;
}

function verifyVendorSnapshot(tracker, label, checks) {
  expectContains(tracker, `- \`${label}\`: \`Done\``, `${label} completion line`);

  for (const check of checks) {
    expectContains(tracker, check, `${label} snapshot`);
  }
}

function main() {
  const tracker = readText(TRACKER_PATH);
  const generatedVendorImports = readJson(GENERATED_VENDOR_IMPORTS_PATH);
  const seed = readText(SEED_PATH);
  const bundleMap = getBundleMap(generatedVendorImports);

  expectContains(
    tracker,
    "Under the locked completion definition in this document, the website is now `100% complete`",
    "completion call",
  );
  expectMatches(
    tracker,
    /### Active Completion Blockers[\s\S]*?- none[\s\S]*?### Future Maintenance Triggers/m,
    "explicit no-blocker state",
  );
  expectContains(
    tracker,
    "[C:\\Users\\chris\\Peptide-Wiki\\.github\\workflows\\verify-complete.yml]",
    "CI workflow reference",
  );

  for (const command of REQUIRED_COMPLETION_COMMANDS) {
    expectContains(tracker, `\`${command}\``, `${command} completion command`);
  }

  for (const vendor of TRACKED_GENERATED_VENDORS) {
    expectContains(
      tracker,
      `- \`${vendor.label}\``,
      `${vendor.label} tracked vendor inventory entry`,
    );
  }
  expectContains(
    tracker,
    "- `Kits4Less`",
    "Kits4Less tracked source-only inventory entry",
  );

  const activePharm = bundleMap.get("activepharm");
  const algorx = bundleMap.get("algorx");
  const alphaBiomed = bundleMap.get("alpha-biomed-labs");
  const injectify = bundleMap.get("injectify");
  const omegAmino = bundleMap.get("omegamino");
  const ruoBio = bundleMap.get("ruo-bio");

  if (!activePharm || !algorx || !alphaBiomed || !injectify || !omegAmino || !ruoBio) {
    fail("One or more tracked vendor bundles are missing from vendor-imports.json.");
  }

  verifyVendorSnapshot(tracker, "AlgoRX", [
    `- \`${algorx.vendorProducts.length}\` mapped compound-aligned treatments`,
    `- \`${(algorx.unresolvedProducts ?? []).length}\` unresolved shelf rows`,
    `- \`${algorx.vendors?.[0]?.importMeta?.attributes?.importedVisibleTreatmentRows}\` in-scope public rows`,
    `- \`${getUnresolvedCount(algorx, "vendor-shelf-only-treatment")}\` \`vendor-shelf-only-treatment\``,
    `- \`${getUnresolvedCount(algorx, "adjacent-treatment")}\` \`adjacent-treatment\``,
    `- \`${getUnresolvedCount(algorx, "stack")}\` \`stack\``,
    `- \`${algorx.vendors?.[0]?.importMeta?.attributes?.publicExactSlugProducts}\` exact public per-item route`,
  ]);

  verifyVendorSnapshot(tracker, "Kits4Less", [
    `- \`${countMatches(seed, KITS4LESS_CURRENT_PRODUCT_URL_PATTERN)}\` current public \`kits4less.com\` routes`,
    `- \`${countMatches(seed, KITS4LESS_ARCHIVED_PRODUCT_URL_PATTERN)}\` archived legacy \`staging.kits4less.com\` route`,
    `- \`${countMatches(seed, KITS4LESS_ALL_PRODUCT_URL_PATTERN)}\` tracked product/context routes`,
  ]);

  verifyVendorSnapshot(tracker, "ActivePharm", [
    `- \`${activePharm.vendorProducts.length}\` mapped`,
    `- \`${(activePharm.unresolvedProducts ?? []).length}\` unresolved`,
    `- \`${getUnresolvedCount(activePharm, "provider-only-private-label")}\` \`provider-only-private-label\``,
  ]);

  verifyVendorSnapshot(tracker, "Alpha Bio Med Labs", [
    `- \`${alphaBiomed.vendorProducts.length}\` mapped`,
    `- \`${(alphaBiomed.unresolvedProducts ?? []).length}\` unresolved`,
  ]);

  verifyVendorSnapshot(tracker, "Injectify", [
    `- \`${injectify.vendorProducts.length}\` mapped`,
    `- \`${(injectify.unresolvedProducts ?? []).length}\` unresolved`,
  ]);

  verifyVendorSnapshot(tracker, "RUO.bio", [
    `- \`${ruoBio.vendorProducts.length}\` mapped`,
    `- \`${(ruoBio.unresolvedProducts ?? []).length}\` unresolved`,
    `- \`${getUnresolvedCount(ruoBio, "supply")}\` \`supply\``,
    `- \`${getUnresolvedCount(ruoBio, "opaque")}\` \`opaque\``,
  ]);

  verifyVendorSnapshot(tracker, "OmegAmino", [
    `- \`${omegAmino.vendorProducts.length}\` mapped`,
    `- \`${(omegAmino.unresolvedProducts ?? []).length}\` unresolved`,
    `- \`${getUnresolvedCount(omegAmino, "formula-coded")}\` \`formula-coded\``,
    `- \`${getUnresolvedCount(omegAmino, "supply")}\` \`supply\``,
  ]);

  expectContains(tracker, "`compoundsScopedOut=21`", "compound scoped-out count");
  expectContains(tracker, "`compoundsBelowStandard=0`", "compound below-standard count");
  expectContains(tracker, "`topicsBelowStandard=0`", "topic below-standard count");
  expectContains(tracker, "`creatorsBelowStandard=0`", "creator below-standard count");
  expectContains(tracker, "`1st-detachment` now verifies:", "1st Detachment audit note");

  console.log(
    JSON.stringify(
      {
        trackerPath: TRACKER_PATH,
        verifiedCommands: REQUIRED_COMPLETION_COMMANDS,
        verifiedVendors: {
          activepharm: {
            mapped: activePharm.vendorProducts.length,
            unresolved: (activePharm.unresolvedProducts ?? []).length,
          },
          algorx: {
            mapped: algorx.vendorProducts.length,
            unresolved: (algorx.unresolvedProducts ?? []).length,
            visibleRows: Number(
              algorx.vendors?.[0]?.importMeta?.attributes?.importedVisibleTreatmentRows ??
                0,
            ),
          },
          "alpha-biomed-labs": {
            mapped: alphaBiomed.vendorProducts.length,
            unresolved: (alphaBiomed.unresolvedProducts ?? []).length,
          },
          injectify: {
            mapped: injectify.vendorProducts.length,
            unresolved: (injectify.unresolvedProducts ?? []).length,
          },
          omegamino: {
            mapped: omegAmino.vendorProducts.length,
            unresolved: (omegAmino.unresolvedProducts ?? []).length,
          },
          "ruo-bio": {
            mapped: ruoBio.vendorProducts.length,
            unresolved: (ruoBio.unresolvedProducts ?? []).length,
          },
          kits4less: {
            currentRoutes: countMatches(seed, KITS4LESS_CURRENT_PRODUCT_URL_PATTERN),
            archivedRoutes: countMatches(
              seed,
              KITS4LESS_ARCHIVED_PRODUCT_URL_PATTERN,
            ),
          },
        },
        auditSnapshot: {
          compoundsScopedOut: 21,
          compoundsBelowStandard: 0,
          topicsBelowStandard: 0,
          creatorsBelowStandard: 0,
        },
      },
      null,
      2,
    ),
  );
}

main();
