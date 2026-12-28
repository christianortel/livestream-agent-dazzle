import fs from "node:fs";
import {
  CI_CANCEL_IN_PROGRESS,
  CI_CHECKOUT_ACTION,
  CI_CONCURRENCY_GROUP,
  CI_FAIL_FAST,
  CI_JOB_TIMEOUT_MINUTES,
  CI_MATRIX_OS,
  CI_NODE_VERSION,
  CI_PULL_REQUEST_ENABLED,
  CI_PUSH_BRANCHES,
  CI_SETUP_NODE_ACTION,
  CI_SETUP_NODE_CACHE,
  WORKFLOW_PATH,
} from "./verification-contract.mjs";

function fail(message) {
  throw new Error(message);
}

function expectMatch(text, pattern, label) {
  if (!pattern.test(text)) {
    fail(`Workflow is missing ${label}.`);
  }
}

function main() {
  if (!fs.existsSync(WORKFLOW_PATH)) {
    fail("Canonical completion workflow file is missing.");
  }

  const workflow = fs.readFileSync(WORKFLOW_PATH, "utf8");
  const matrixLabels = CI_MATRIX_OS.map((label) => label.replace(/[.*+?^${}()|[\]\\]/g, "\\  const workflow = fs.readFileSync(WORKFLOW_PATH, "utf8");"));

  expectMatch(workflow, /^name:\s+Verify Complete/m, "workflow name");
  expectMatch(
    workflow,
    new RegExp(
      `on:\\s*[\\s\\S]*?push:\\s*[\\s\\S]*?branches:\\s*[\\s\\S]*?-\\s+${CI_PUSH_BRANCHES[0]}`,
      "m",
    ),
    "push main trigger",
  );
  if (CI_PULL_REQUEST_ENABLED) {
    expectMatch(workflow, /on:\s*[\s\S]*?pull_request:/m, "pull_request trigger");
  }
  expectMatch(
    workflow,
    new RegExp(
      `concurrency:\\s*[\\s\\S]*?group:\\s*${CI_CONCURRENCY_GROUP.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s\\S]*?cancel-in-progress:\\s+${String(CI_CANCEL_IN_PROGRESS)}`,
      "m",
    ),
    "workflow concurrency guard",
  );
  expectMatch(
    workflow,
    new RegExp(`fail-fast:\\s+${String(CI_FAIL_FAST)}`, "m"),
    "matrix fail-fast policy",
  );
  expectMatch(workflow, /runs-on:\s+\$\{\{\s*matrix\.os\s*\}\}/m, "matrix-based runner");
  expectMatch(
    workflow,
    new RegExp(
      `matrix:\\s*[\\s\\S]*?os:\\s*[\\s\\S]*?-\\s+${matrixLabels[0]}[\\s\\S]*?-\\s+${matrixLabels[1]}`,
      "m",
    ),
    "Ubuntu and Windows CI matrix",
  );
  expectMatch(
    workflow,
    new RegExp(`timeout-minutes:\\s+${CI_JOB_TIMEOUT_MINUTES}`, "m"),
    "job timeout",
  );
  expectMatch(
    workflow,
    new RegExp(
      `uses:\\s+${CI_SETUP_NODE_ACTION.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s\\S]*?node-version:\\s*${CI_NODE_VERSION}[\\s\\S]*?cache:\\s*${CI_SETUP_NODE_CACHE}`,
      "m",
    ),
    "Node 22 setup with npm cache",
  );
  expectMatch(
    workflow,
    new RegExp(`uses:\\s+${CI_CHECKOUT_ACTION.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "m"),
    "checkout action",
  );
  expectMatch(workflow, /run:\s+npm ci/m, "npm ci install step");
  expectMatch(
    workflow,
    /name:\s+Install Playwright Chromium \(Linux\)[\s\S]*?if:\s+runner\.os == 'Linux'[\s\S]*?run:\s+npx playwright install --with-deps chromium/m,
    "Linux Playwright install step",
  );
  expectMatch(
    workflow,
    /name:\s+Install Playwright Chromium \(Non-Linux\)[\s\S]*?if:\s+runner\.os != 'Linux'[\s\S]*?run:\s+npx playwright install chromium/m,
    "non-Linux Playwright install step",
  );
  expectMatch(
    workflow,
    /name:\s+Run canonical completion verification[\s\S]*?run:\s+npm run verify:complete/m,
    "canonical completion command",
  );

  console.log(
    JSON.stringify(
      {
        workflowPath: WORKFLOW_PATH,
        concurrencyGroup: CI_CONCURRENCY_GROUP,
        cancelInProgress: CI_CANCEL_IN_PROGRESS,
        failFast: CI_FAIL_FAST,
        pushBranches: CI_PUSH_BRANCHES,
        pullRequestEnabled: CI_PULL_REQUEST_ENABLED,
        checkoutAction: CI_CHECKOUT_ACTION,
        setupNodeAction: CI_SETUP_NODE_ACTION,
        setupNodeCache: CI_SETUP_NODE_CACHE,
        matrixOs: CI_MATRIX_OS,
        nodeVersion: CI_NODE_VERSION,
        canonicalCommand: "npm run verify:complete",
      },
      null,
      2,
    ),
  );
}

main();
