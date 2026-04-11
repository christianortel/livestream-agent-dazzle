import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const GENERATED_VENDOR_IMPORTS_PATH = path.resolve(
  process.cwd(),
  "src/data/generated/vendor-imports.json",
);

const TRACKED_VENDOR_LANES = [
  { vendor: "activepharm", state: "generated-bundle" },
  { vendor: "algorx", state: "generated-bundle" },
  { vendor: "alpha-biomed-labs", state: "generated-bundle" },
  { vendor: "injectify", state: "generated-bundle" },
  { vendor: "omegamino", state: "generated-bundle" },
  { vendor: "ruo-bio", state: "generated-bundle" },
  {
    vendor: "kits4less",
    state: "source-only",
    rationale:
      "Explicit source-only / local-recovery lane tracked in the completion program.",
  },
];

function fail(message) {
  throw new Error(message);
}

function toCountMap(products) {
  return products.reduce((accumulator, product) => {
    const key = product.classification ?? "unclassified";
    accumulator[key] = (accumulator[key] ?? 0) + 1;
    return accumulator;
  }, {});
}

function assertSameMembers(label, actual, expected) {
  const actualSet = new Set(actual);
  const expectedSet = new Set(expected);
  const missing = expected.filter((item) => !actualSet.has(item));
  const extra = actual.filter((item) => !expectedSet.has(item));

  if (missing.length || extra.length) {
    fail(
      `${label} mismatch. Missing: ${missing.join(", ") || "none"}. Extra: ${extra.join(", ") || "none"}.`,
    );
  }
}

function readGeneratedVendorImports() {
  return JSON.parse(fs.readFileSync(GENERATED_VENDOR_IMPORTS_PATH, "utf8"));
}

function getBundleMap(payload) {
  return new Map(payload.bundles.map((bundle) => [bundle.vendor, bundle]));
}

function getVendorAttributes(bundle) {
  const vendor = bundle.vendors?.[0];
  return vendor?.importMeta?.attributes ?? {};
}

function assertClassificationSet(bundle, expectedClassifications) {
  const actualClassifications = [
    ...new Set((bundle.unresolvedProducts ?? []).map((product) => product.classification ?? "unclassified")),
  ].sort();
  const expectedSorted = [...expectedClassifications].sort();
  assertSameMembers(`${bundle.vendor} unresolved classifications`, actualClassifications, expectedSorted);
}

function main() {
  const payload = readGeneratedVendorImports();
  const trackedGeneratedVendors = TRACKED_VENDOR_LANES.filter(
    (entry) => entry.state === "generated-bundle",
  ).map((entry) => entry.vendor);
  const trackedSourceOnlyVendors = TRACKED_VENDOR_LANES.filter(
    (entry) => entry.state === "source-only",
  );
  const generatedBundleVendors = payload.bundles.map((bundle) => bundle.vendor).sort();

  assertSameMembers(
    "generated vendor bundle inventory",
    generatedBundleVendors,
    [...trackedGeneratedVendors].sort(),
  );

  if (!trackedSourceOnlyVendors.length) {
    fail("At least one explicit source-only or local-recovery lane must be declared when used by policy.");
  }

  const bundleMap = getBundleMap(payload);

  const algorxBundle = bundleMap.get("algorx");
  if (!algorxBundle) fail("AlgoRX bundle is missing.");
  const algorxAttributes = getVendorAttributes(algorxBundle);
  if (algorxAttributes.importedVisibleTreatmentRows !== "58") {
    fail(
      `AlgoRX visible treatment row count drifted. Expected 58, received ${algorxAttributes.importedVisibleTreatmentRows ?? "missing"}.`,
    );
  }
  if (algorxAttributes.publicExactSlugProducts !== "1") {
    fail(
      `AlgoRX exact public route count drifted. Expected 1, received ${algorxAttributes.publicExactSlugProducts ?? "missing"}.`,
    );
  }
  assertClassificationSet(algorxBundle, [
    "vendor-shelf-only-treatment",
    "adjacent-treatment",
    "stack",
  ]);

  const activePharmBundle = bundleMap.get("activepharm");
  if (!activePharmBundle) fail("ActivePharm bundle is missing.");
  assertClassificationSet(activePharmBundle, ["provider-only-private-label"]);

  const omegAminoBundle = bundleMap.get("omegamino");
  if (!omegAminoBundle) fail("OmegAmino bundle is missing.");
  assertClassificationSet(omegAminoBundle, ["formula-coded", "supply"]);

  const ruoBioBundle = bundleMap.get("ruo-bio");
  if (!ruoBioBundle) fail("RUO.bio bundle is missing.");
  assertClassificationSet(ruoBioBundle, ["opaque", "supply"]);

  const injectifyBundle = bundleMap.get("injectify");
  if (!injectifyBundle) fail("Injectify bundle is missing.");
  if ((injectifyBundle.unresolvedProducts ?? []).length !== 0) {
    fail(`Injectify unresolved count drifted. Expected 0, received ${(injectifyBundle.unresolvedProducts ?? []).length}.`);
  }

  const summary = {
    generatedAt: payload.generatedAt,
    trackedVendorInventory: TRACKED_VENDOR_LANES,
    bundles: payload.bundles.map((bundle) => ({
      vendor: bundle.vendor,
      mappedProducts: bundle.vendorProducts.length,
      unresolvedProducts: (bundle.unresolvedProducts ?? []).length,
      unresolvedClassifications: toCountMap(bundle.unresolvedProducts ?? []),
      importAttributes: getVendorAttributes(bundle),
    })),
  };

  console.log(JSON.stringify(summary, null, 2));
}

main();
