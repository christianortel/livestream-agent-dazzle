import process from "node:process";

import { chromium } from "playwright";
import {
  findAvailablePort,
  getBaseUrl,
  startPreview,
  stopPreview,
  VERIFY_STEP_TIMEOUT_MS,
  waitForServer,
} from "./preview-runtime.mjs";

const STEP_TIMEOUT_MS = VERIFY_STEP_TIMEOUT_MS;
const SKIP_PREVIEW_START = process.env.SKIP_PREVIEW_START === "1";

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function readEvidenceAuditSummary(page) {
  return page.evaluate(() => {
    const metrics = {};

    for (const eyebrow of document.querySelectorAll(".eyebrow")) {
      const label = eyebrow.textContent?.trim();
      if (!label) continue;

      const container = eyebrow.parentElement;
      const value = container?.querySelector(".text-2xl")?.textContent?.trim();
      if (value) metrics[label] = value;
    }

    return metrics;
  });
}

async function main() {
  const previewPort = process.env.BASE_URL ? new URL(process.env.BASE_URL).port || "80" : await findAvailablePort();
  const baseUrl = getBaseUrl(previewPort);
  const preview = SKIP_PREVIEW_START ? null : startPreview(previewPort);
  let previewStdout = "";
  let previewStderr = "";

  preview?.stdout.on("data", (chunk) => {
    previewStdout += chunk.toString();
  });
  preview?.stderr.on("data", (chunk) => {
    previewStderr += chunk.toString();
  });

  try {
    await waitForServer(`${baseUrl}/`);

    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    page.setDefaultTimeout(STEP_TIMEOUT_MS);
    const report = [];

    const record = async (name, fn) => {
      console.log(`RUNNING: ${name}`);
      try {
        await fn();
        report.push({ name, status: "passed" });
        console.log(`PASSED: ${name}`);
      } catch (error) {
        report.push({
          name,
          status: "failed",
          detail: error instanceof Error ? error.message : String(error),
        });
        console.log(`FAILED: ${name}`);
      }
    };

    let summary = {};

    await record("internal evidence audit route loads", async () => {
      await page.goto(`${baseUrl}/internal/evidence`, { waitUntil: "domcontentloaded" });
      await page.getByRole("heading", {
        name: "Compound, topic, and creator evidence audit",
      }).waitFor({ state: "visible", timeout: STEP_TIMEOUT_MS });
    });

    await record("reduced evidence audit queues are closed", async () => {
      summary = await readEvidenceAuditSummary(page);

      assert(summary["Compounds partial"] === "0", `Expected compounds partial to be 0, received ${summary["Compounds partial"] ?? "missing"}.`);
      assert(summary["Compounds thin"] === "0", `Expected compounds thin to be 0, received ${summary["Compounds thin"] ?? "missing"}.`);
      assert(summary["Topics below standard"] === "0", `Expected topics below standard to be 0, received ${summary["Topics below standard"] ?? "missing"}.`);
      assert(summary["Creators below standard"] === "0", `Expected creators below standard to be 0, received ${summary["Creators below standard"] ?? "missing"}.`);
      assert(summary["Missing PubMed"] === "0", `Expected missing PubMed queue to be 0, received ${summary["Missing PubMed"] ?? "missing"}.`);
    });

    await browser.close();

    const failed = report.filter((item) => item.status === "failed");
    console.log(
      JSON.stringify(
        {
          baseUrl,
          summary,
          report,
        },
        null,
        2,
      ),
    );

    if (failed.length) {
      process.exitCode = 1;
    }
  } finally {
    await stopPreview(preview);

    if (process.exitCode && (previewStdout || previewStderr)) {
      console.error(previewStdout);
      console.error(previewStderr);
    }
  }
}

await main();
