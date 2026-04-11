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
      // Retry until preview is ready.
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

async function getVisibleLinkHref(scope, name) {
  const link = scope.getByRole("link", { name, exact: true }).first();
  await link.waitFor({ state: "visible", timeout: STEP_TIMEOUT_MS });
  const href = await link.getAttribute("href");
  assert(href, `${name} is missing an href.`);
  assert(!href.includes("undefined"), `${name} href is invalid: ${href}`);
  assert(href !== "#", `${name} href is a placeholder.`);
  return href;
}

function assertHrefMatches(name, href, pattern) {
  assert(pattern.test(href), `${name} href did not match ${pattern}: ${href}`);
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

    await record("article detail actions are usable", async () => {
      await page.goto(`${BASE_URL}/articles/bacwater-errors`, { waitUntil: "networkidle" });

      const originalHref = await getVisibleLinkHref(page, "Open original");
      const listingHref = await getVisibleLinkHref(page, "Open listing");
      const assistantHref = await getVisibleLinkHref(page, "Open assistant in new tab");

      assertHrefMatches("Open original", originalHref, /^https?:\/\//i);
      assertHrefMatches("Open listing", listingHref, /^https?:\/\//i);
      assertHrefMatches("Open assistant in new tab", assistantHref, /^\/assistant$/i);
    });

    await record("research guide workspace actions are usable", async () => {
      await page.goto(`${BASE_URL}/research?view=guides#guides-reading`, { waitUntil: "networkidle" });
      const guidesSection = page.locator("#guides-reading");

      const fullEntryHref = await getVisibleLinkHref(guidesSection, "Open full entry");
      const listingHref = await getVisibleLinkHref(guidesSection, "Open listing");
      const assistantHref = await getVisibleLinkHref(guidesSection, "Ask assistant");

      assertHrefMatches("Open full entry", fullEntryHref, /^\/documents\/.+/i);
      assertHrefMatches("Open listing", listingHref, /^https?:\/\//i);
      assertHrefMatches("Ask assistant", assistantHref, /^\/assistant$/i);
    });

    await record("transcript detail actions are usable", async () => {
      await page.goto(`${BASE_URL}/transcripts/bacwater-boundaries`, { waitUntil: "networkidle" });

      const originalHref = await getVisibleLinkHref(page, "Open original");
      const listingHref = await getVisibleLinkHref(page, "Open listing");
      const assistantHref = await getVisibleLinkHref(page, "Open assistant in new tab");

      assertHrefMatches("Open original", originalHref, /^https?:\/\//i);
      assertHrefMatches("Open listing", listingHref, /^https?:\/\//i);
      assertHrefMatches("Open assistant in new tab", assistantHref, /^\/assistant$/i);
    });

    await browser.close();

    const failed = report.filter((item) => item.status === "failed");
    console.log(JSON.stringify({ baseUrl: BASE_URL, report }, null, 2));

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
