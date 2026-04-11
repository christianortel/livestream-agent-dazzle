import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const previewRuntimePath = path.resolve(root, "scripts/preview-runtime.mjs");
const previewRuntimeSource = fs.readFileSync(previewRuntimePath, "utf8");

const PREVIEW_BOUND_SCRIPTS = [
  "verify-link-health.mjs",
  "verify-vendor-pages.mjs",
  "verify-detail-actions.mjs",
  "verify-evidence-audit.mjs",
  "verify-public-flows.mjs",
];

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function includesAll(source, snippets, fileLabel) {
  for (const snippet of snippets) {
    assert(source.includes(snippet), `${fileLabel} is missing expected contract snippet: ${snippet}`);
  }
}

includesAll(
  previewRuntimeSource,
  [
    "export const PREVIEW_TIMEOUT_MS = 30_000;",
    "export const VERIFY_STEP_TIMEOUT_MS = 30_000;",
    "export async function waitForAppReady(page, timeout = VERIFY_STEP_TIMEOUT_MS)",
    "\"#root\"",
    "\"--strictPort\"",
  ],
  "scripts/preview-runtime.mjs",
);

const verifiedScripts = [];

for (const scriptName of PREVIEW_BOUND_SCRIPTS) {
  const scriptPath = path.resolve(root, "scripts", scriptName);
  const source = fs.readFileSync(scriptPath, "utf8");

  includesAll(
    source,
    [
      'from "./preview-runtime.mjs"',
      "VERIFY_STEP_TIMEOUT_MS",
      "waitForServer",
      "startPreview",
      "stopPreview",
    ],
    scriptName,
  );

  assert(
    source.includes("const STEP_TIMEOUT_MS = VERIFY_STEP_TIMEOUT_MS;"),
    `${scriptName} does not derive STEP_TIMEOUT_MS from VERIFY_STEP_TIMEOUT_MS.`,
  );

  if (scriptName !== "verify-public-flows.mjs" && scriptName !== "verify-evidence-audit.mjs") {
    assert(
      source.includes("waitForAppReady"),
      `${scriptName} does not use shared app readiness checks.`,
    );
  }

  verifiedScripts.push(scriptName);
}

console.log(
  JSON.stringify(
    {
      previewRuntimePath,
      verifiedScripts,
      sharedContract: {
        previewTimeoutMs: 30_000,
        verifyStepTimeoutMs: 30_000,
        strictPort: true,
        sharedAppReadiness: true,
      },
    },
    null,
    2,
  ),
);
