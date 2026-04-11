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
const REPRESENTATIVE_PAGES = [
  "/",
  "/peptides",
  "/peptides/bpc-157",
  "/research",
  "/vendors",
  "/vendors/algorx",
];
const REQUIRED_LINKS = [
  "/home",
  "/peptides",
  "/vendors",
  "/research",
  "/calculator",
  "/assistant",
  "/internal/evidence",
];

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

function normalizeInternalPath(href) {
  if (!href) return null;

  try {
    const url = new URL(href, BASE_URL);
    if (url.origin !== BASE_URL) return null;
    if (!url.pathname.startsWith("/")) return null;
    return `${url.pathname}${url.search}`;
  } catch {
    return null;
  }
}

function routeLooksBroken(bodyText) {
  const lowered = bodyText.toLowerCase();
  return (
    lowered.includes("not found") ||
    lowered.includes("page not found") ||
    lowered.includes("vendor not found") ||
    lowered.includes("compound not found")
  );
}

async function collectInternalLinks(page, route) {
  await page.goto(`${BASE_URL}${route}`, { waitUntil: "networkidle" });
  const hrefs = await page.locator("a[href]").evaluateAll((anchors) =>
    anchors.map((anchor) => anchor.getAttribute("href") ?? ""),
  );

  return hrefs
    .map((href) => normalizeInternalPath(href))
    .filter(Boolean);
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

    let discoveredInternalRoutes = [];

    await record("discover representative internal links", async () => {
      const routeSet = new Set(REQUIRED_LINKS);
      for (const route of REPRESENTATIVE_PAGES) {
        const links = await collectInternalLinks(page, route);
        for (const link of links) routeSet.add(link);
      }

      discoveredInternalRoutes = [...routeSet]
        .filter(Boolean)
        .filter((route) => !route.includes("undefined") && !route.includes("null"))
        .sort();

      assert(discoveredInternalRoutes.length >= REQUIRED_LINKS.length, "Internal link discovery returned too few routes.");
    });

    await record("required internal routes discovered", async () => {
      for (const route of REQUIRED_LINKS) {
        assert(
          discoveredInternalRoutes.includes(route),
          `Required internal route was not discovered from representative pages: ${route}`,
        );
      }
    });

    await record("discovered internal routes load cleanly", async () => {
      for (const route of discoveredInternalRoutes) {
        const errors = [];
        const onPageError = (error) => errors.push(error.message);
        page.on("pageerror", onPageError);

        await page.goto(`${BASE_URL}${route}`, { waitUntil: "networkidle" });
        const bodyText = await page.locator("body").innerText();
        page.off("pageerror", onPageError);

        assert(!routeLooksBroken(bodyText), `Route rendered a not-found state: ${route}`);
        assert(errors.length === 0, `Route threw page errors: ${route} -> ${errors.join(" | ")}`);
      }
    });

    await browser.close();

    const failed = report.filter((item) => item.status === "failed");
    console.log(
      JSON.stringify(
        {
          baseUrl: BASE_URL,
          discoveredInternalRoutes,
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
