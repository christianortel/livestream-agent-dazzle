import { spawn } from "node:child_process";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";

import { chromium } from "playwright";

const HOST = "127.0.0.1";
const PORT = "4173";
const BASE_URL = process.env.BASE_URL ?? `http://${HOST}:${PORT}`;
const PREVIEW_TIMEOUT_MS = 30_000;
const STEP_TIMEOUT_MS = 15_000;
const SKIP_PREVIEW_START = process.env.SKIP_PREVIEW_START === "1";

function npmCommand() {
  return process.platform === "win32" ? "npm.cmd" : "npm";
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function waitForServer(url) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < PREVIEW_TIMEOUT_MS) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Retry until the preview server is ready.
    }

    await delay(500);
  }

  throw new Error(`Preview server did not become ready within ${PREVIEW_TIMEOUT_MS}ms.`);
}

function startPreview() {
  if (process.platform === "win32") {
    return spawn(
      "cmd.exe",
      ["/c", npmCommand(), "run", "preview", "--", "--host", HOST, "--port", PORT],
      {
        cwd: process.cwd(),
        env: process.env,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
  }

  return spawn(npmCommand(), ["run", "preview", "--", "--host", HOST, "--port", PORT], {
    cwd: process.cwd(),
    env: process.env,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

async function stopPreview(preview) {
  if (!preview) return;

  if (process.platform === "win32" && preview.pid) {
    await new Promise((resolve) => {
      const killer = spawn("taskkill", ["/pid", String(preview.pid), "/T", "/F"], {
        stdio: "ignore",
      });
      killer.once("exit", resolve);
      killer.once("error", resolve);
    });
    return;
  }

  if (!preview.killed) {
    preview.kill("SIGTERM");
  }
  await delay(500);

  if (preview.exitCode === null && !preview.killed) {
    preview.kill("SIGKILL");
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
  const preview = SKIP_PREVIEW_START ? null : startPreview();
  let previewStdout = "";
  let previewStderr = "";

  preview?.stdout.on("data", (chunk) => {
    previewStdout += chunk.toString();
  });
  preview?.stderr.on("data", (chunk) => {
    previewStderr += chunk.toString();
  });

  try {
    await waitForServer(`${BASE_URL}/`);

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
      await page.goto(`${BASE_URL}/internal/evidence`, { waitUntil: "networkidle" });
      await page.getByRole("heading", {
        name: "Compound, topic, and creator evidence audit",
      }).waitFor({ state: "visible" });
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
          baseUrl: BASE_URL,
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
