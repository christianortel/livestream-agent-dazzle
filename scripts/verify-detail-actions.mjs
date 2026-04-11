import process from "node:process";

import { chromium } from "playwright";
import {
  findAvailablePort,
  getBaseUrl,
  startPreview,
  stopPreview,
  VERIFY_STEP_TIMEOUT_MS,
  waitForAppReady,
  waitForServer,
} from "./preview-runtime.mjs";

const STEP_TIMEOUT_MS = VERIFY_STEP_TIMEOUT_MS;
const SKIP_PREVIEW_START = process.env.SKIP_PREVIEW_START === "1";

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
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

    await record("article detail actions are usable", async () => {
      await page.goto(`${baseUrl}/articles/bacwater-errors`, { waitUntil: "domcontentloaded" });
      await waitForAppReady(page, STEP_TIMEOUT_MS);

      const originalHref = await getVisibleLinkHref(page, "Open original");
      const listingHref = await getVisibleLinkHref(page, "Open listing");
      const assistantHref = await getVisibleLinkHref(page, "Open assistant in new tab");

      assertHrefMatches("Open original", originalHref, /^https?:\/\//i);
      assertHrefMatches("Open listing", listingHref, /^https?:\/\//i);
      assertHrefMatches("Open assistant in new tab", assistantHref, /^\/assistant$/i);
    });

    await record("research guide workspace actions are usable", async () => {
      await page.goto(`${baseUrl}/research?view=guides#guides-reading`, { waitUntil: "domcontentloaded" });
      await waitForAppReady(page, STEP_TIMEOUT_MS);
      const guidesSection = page.locator("#guides-reading");
      await guidesSection.waitFor({ state: "visible", timeout: STEP_TIMEOUT_MS });

      const fullEntryHref = await getVisibleLinkHref(guidesSection, "Open full entry");
      const listingHref = await getVisibleLinkHref(guidesSection, "Open listing");
      const assistantHref = await getVisibleLinkHref(guidesSection, "Ask assistant");

      assertHrefMatches("Open full entry", fullEntryHref, /^\/documents\/.+/i);
      assertHrefMatches("Open listing", listingHref, /^https?:\/\//i);
      assertHrefMatches("Ask assistant", assistantHref, /^\/assistant$/i);
    });

    await record("transcript detail actions are usable", async () => {
      await page.goto(`${baseUrl}/transcripts/bacwater-boundaries`, { waitUntil: "domcontentloaded" });
      await waitForAppReady(page, STEP_TIMEOUT_MS);

      const originalHref = await getVisibleLinkHref(page, "Open original");
      const listingHref = await getVisibleLinkHref(page, "Open listing");
      const assistantHref = await getVisibleLinkHref(page, "Open assistant in new tab");

      assertHrefMatches("Open original", originalHref, /^https?:\/\//i);
      assertHrefMatches("Open listing", listingHref, /^https?:\/\//i);
      assertHrefMatches("Open assistant in new tab", assistantHref, /^\/assistant$/i);
    });

    await browser.close();

    const failed = report.filter((item) => item.status === "failed");
    console.log(JSON.stringify({ baseUrl, report }, null, 2));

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
