import path from "node:path";
import process from "node:process";

export const WORKFLOW_PATH = path.resolve(
  process.cwd(),
  ".github/workflows/verify-complete.yml",
);

export const CI_MATRIX_OS = ["ubuntu-latest", "windows-latest"];
export const CI_FAIL_FAST = false;
export const CI_NODE_VERSION = 22;
export const CI_PUSH_BRANCHES = ["main"];
export const CI_PULL_REQUEST_ENABLED = true;
export const CI_CHECKOUT_ACTION = "actions/checkout@v4";
export const CI_SETUP_NODE_ACTION = "actions/setup-node@v4";
export const CI_SETUP_NODE_CACHE = "npm";
export const PACKAGE_ENGINES_NODE = `${CI_NODE_VERSION}.x`;
export const CI_NPM_MAJOR = 10;
export const PACKAGE_ENGINES_NPM = `${CI_NPM_MAJOR}.x`;
export const PACKAGE_LOCKFILE_VERSION = 3;
export const CI_JOB_TIMEOUT_MINUTES = 30;
export const CI_CONCURRENCY_GROUP = "verify-complete-${{ github.workflow }}-${{ github.ref }}";
export const CI_CANCEL_IN_PROGRESS = true;
export const TRACKED_TREE_NESTED_ENV = "VERIFY_COMPLETE_TRACKED_TREE_NESTED";
export const TRACKED_TREE_STEP_SCRIPT = "verify:tracked-tree";
export const BUNDLE_CHUNK_WARNING_LIMIT_KIB = 550;
export const BUNDLE_ALLOWED_OVERSIZE_ASSETS = [
  {
    label: "seed-data",
    pattern: /^seed-data-.*\.js$/,
    maxBytes: 1_300_000,
  },
];
export const VITE_CONFIG_PATHS = [
  path.resolve(process.cwd(), "vite.config.ts"),
  path.resolve(process.cwd(), "vite.config.js"),
];
export const VITE_REQUIRED_MANUAL_CHUNK_LABELS = [
  "react-vendor",
  "router-vendor",
  "state-vendor",
  "motion-vendor",
  "icons-vendor",
  "pdf-vendor",
  "docx-vendor",
  "search-vendor",
  "pepti-generated",
  "seed-data",
  "vault-logic",
  "vault-state",
];

export const VERIFY_COMPLETE_STEPS = [
  {
    name: "Local toolchain verification",
    script: "verify:toolchain",
  },
  {
    name: "Vendor inventory verification",
    script: "verify:inventory",
  },
  {
    name: "Vite build contract verification",
    script: "verify:vite-contract",
  },
  {
    name: "Production build verification",
    script: "build",
  },
  {
    name: "Bundle contract verification",
    script: "verify:bundle-contract",
  },
  {
    name: "Evidence audit verification",
    script: "verify:audit",
  },
  {
    name: "Completion tracker verification",
    script: "verify:tracker",
  },
  {
    name: "Package script contract verification",
    script: "verify:package-contract",
  },
  {
    name: "Package lockfile contract verification",
    script: "verify:lockfile-contract",
  },
  {
    name: "Package install contract verification",
    script: "verify:install-contract",
  },
  {
    name: "CI workflow verification",
    script: "verify:workflow",
  },
  {
    name: "Preview verification contract verification",
    script: "verify:preview-contract",
  },
  {
    name: "Internal link verification",
    script: "verify:links",
  },
  {
    name: "Detail action verification",
    script: "verify:detail-actions",
  },
  {
    name: "Tracked vendor page verification",
    script: "verify:vendors",
  },
  {
    name: "Public flow verification",
    script: "verify:public",
  },
  {
    name: "Committed tracked-tree verification",
    script: TRACKED_TREE_STEP_SCRIPT,
  },
];

export const REQUIRED_VERIFY_SCRIPT_NAMES = [
  ...new Set([
    ...VERIFY_COMPLETE_STEPS.map((step) => step.script),
    "verify:complete",
    "verify:package-contract",
  ]),
];

export const REQUIRED_COMPLETION_COMMANDS = [
  "npm run build",
  ...VERIFY_COMPLETE_STEPS.filter((step) => step.script !== "build").map(
    (step) => `npm run ${step.script}`,
  ),
  "npm run verify:complete",
];

export function getNpmCommand() {
  return process.platform === "win32" ? "npm.cmd" : "npm";
}
