import process from "node:process";

import { chromium } from "playwright";
import {
  findAvailablePort,
  getBaseUrl,
  startPreview,
  stopPreview,
  waitForServer,
} from "./preview-runtime.mjs";

const STEP_TIMEOUT_MS = 15_000;
const SKIP_PREVIEW_START = process.env.SKIP_PREVIEW_START === "1";

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function loadRoute(page, url) {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.locator("body").waitFor({ state: "visible", timeout: STEP_TIMEOUT_MS });
}

async function loadVendorRoute(page, baseUrl, slug, name) {
  await loadRoute(page, `${baseUrl}/vendors/${slug}`);
  await page.getByRole("heading", { name, exact: true }).waitFor({
    state: "visible",
    timeout: STEP_TIMEOUT_MS,
  });
}

async function getNormalizedBodyText(page) {
  return (await page.locator("body").innerText())
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

async function ensureSectionVisible(page, selector, description) {
  await page.waitForFunction(
    (target) => {
      const element = document.querySelector(target);
      if (!element) return false;
      const rect = element.getBoundingClientRect();
      return rect.top >= 0 && rect.top < window.innerHeight;
    },
    selector,
    { timeout: STEP_TIMEOUT_MS },
  );

  const visible = await page.locator(selector).isVisible();
  assert(visible, `${description} did not become visible.`);
}

function getCompoundResearchFlowButton(page, label, metaPattern) {
  const namePattern = new RegExp(`^${escapeRegex(label)}\\s+${metaPattern}$`);
  return page
    .locator("section")
    .filter({ hasText: "Research flow" })
    .getByRole("button", { name: namePattern })
    .first();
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

    await record("homepage -> compounds search flow", async () => {
      await loadRoute(page, `${baseUrl}/`);
      await page.getByRole("button", { name: "Search", exact: true }).click();
      await page.waitForURL(`${baseUrl}/peptides`, { timeout: STEP_TIMEOUT_MS });
      assert(page.url() === `${baseUrl}/peptides`, "Search CTA did not navigate to the compound explorer.");
    });

    await record("compound explorer -> compound detail", async () => {
      await page.locator("input").first().fill("bpc-157");
      await page.locator('a[href="/peptides/bpc-157"]').first().click();
      await page.waitForURL(`${baseUrl}/peptides/bpc-157`, { timeout: STEP_TIMEOUT_MS });
      assert(page.url() === `${baseUrl}/peptides/bpc-157`, "Compound search did not open the BPC-157 page.");
    });

    await record("compound page section switching", async () => {
      await getCompoundResearchFlowButton(page, "Studies", "\\d+ linked").click();
      await ensureSectionVisible(page, "#literature-links", "Studies section");

      await getCompoundResearchFlowButton(page, "Guides", "Protocols and docs").click();
      await ensureSectionVisible(page, "#protocols", "Guides section");

      await getCompoundResearchFlowButton(page, "Vendor options", "\\d+ options").click();
      await ensureSectionVisible(page, "#product", "Vendor options section");
    });

    await record("compound -> vendor flow", async () => {
      await page.getByRole("link", { name: "View vendor" }).first().click();
      await page.waitForURL(/\/vendors\/.+$/, { timeout: STEP_TIMEOUT_MS });
      assert(/\/vendors\/.+$/.test(page.url()), "Compound vendor jump did not open a vendor page.");
    });

    await record("research hub lane switching", async () => {
      await loadRoute(page, `${baseUrl}/research`);

      await page.getByRole("button", { name: "Creator insights", exact: true }).click();
      await page.waitForURL(`${baseUrl}/research?view=creator-insights#creator-reading`, {
        timeout: STEP_TIMEOUT_MS,
      });
      await ensureSectionVisible(page, "#creator-reading", "Creator insights section");

      await page.getByRole("button", { name: "Guides", exact: true }).click();
      await page.waitForURL(`${baseUrl}/research?view=guides#guides-reading`, {
        timeout: STEP_TIMEOUT_MS,
      });
      await ensureSectionVisible(page, "#guides-reading", "Guides section");

      await page.getByRole("button", { name: "Overview", exact: true }).click();
      await page.waitForURL(`${baseUrl}/research?view=overview#overview-reading`, {
        timeout: STEP_TIMEOUT_MS,
      });
      await ensureSectionVisible(page, "#overview-reading", "Overview section");
    });

    await record("AlgoRX vendor page truthfulness", async () => {
      await loadVendorRoute(page, baseUrl, "algorx", "AlgoRX");
      const body = await getNormalizedBodyText(page);
      assert(body.includes("public treatment listing"), "AlgoRX page is missing the public-listing access label.");
      assert(body.includes("shelf-only treatment"), "AlgoRX page is missing the shelf-only badge.");
      assert(body.includes("adjacent treatment"), "AlgoRX page is missing the adjacent-treatment badge.");
      assert(body.includes("stack"), "AlgoRX page is missing the stack badge.");

      const openListing = page.locator('a[href="https://algorx.ai/treatments"]').first();
      assert(await openListing.isVisible(), "AlgoRX page is missing the live treatment-listing action.");
    });

    await record("Representative vendor state labels", async () => {
      await loadVendorRoute(page, baseUrl, "injectify", "Injectify");
      assert(
        (await getNormalizedBodyText(page)).includes("register-gated detail shell"),
        "Injectify page is missing the register-gated label.",
      );

      await loadVendorRoute(page, baseUrl, "activepharm", "ActivePharm");
      assert(
        (await getNormalizedBodyText(page)).includes("provider-only detail shell"),
        "ActivePharm page is missing the provider-only label.",
      );

      await loadVendorRoute(page, baseUrl, "kits4less", "Kits4Less");
      assert(
        (await getNormalizedBodyText(page)).includes("archived staging route"),
        "Kits4Less page is missing the archived-route label.",
      );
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
