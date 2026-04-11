import { spawn } from "node:child_process";
import net from "node:net";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";

import { chromium } from "playwright";

const HOST = "127.0.0.1";
const PREVIEW_TIMEOUT_MS = 30_000;
const STEP_TIMEOUT_MS = 15_000;
const SKIP_PREVIEW_START = process.env.SKIP_PREVIEW_START === "1";

const VENDOR_EXPECTATIONS = [
  {
    slug: "activepharm",
    name: "ActivePharm",
    requiredSnippets: [
      "provider-only detail shell",
      "33 product images",
      "26 private-label entries",
    ],
  },
  {
    slug: "algorx",
    name: "AlgoRX",
    requiredSnippets: [
      "public treatment listing",
      "27 shelf-only treatments",
      "14 adjacent treatments",
      "5 stacks",
    ],
  },
  {
    slug: "alpha-biomed-labs",
    name: "Alpha Bio Med Labs",
    requiredSnippets: ["public detail pages", "87 product images"],
  },
  {
    slug: "injectify",
    name: "Injectify",
    requiredSnippets: [
      "register-gated detail shell",
      "14 products tied to direct current listing pages",
      "9 testing-backed products",
    ],
  },
  {
    slug: "kits4less",
    name: "Kits4Less",
    requiredSnippets: [
      "public detail pages",
      "34 products tied to direct current listing pages",
      "archived staging route",
    ],
  },
  {
    slug: "omegamino",
    name: "OmegAmino",
    requiredSnippets: [
      "public detail pages",
      "9 formula-coded rows",
      "3 supply rows",
    ],
  },
  {
    slug: "ruo-bio",
    name: "RUO.bio",
    requiredSnippets: [
      "register-gated detail shell",
      "1 supply rows",
      "3 opaque entries",
    ],
  },
];

function npmCommand() {
  return process.platform === "win32" ? "npm.cmd" : "npm";
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function getBaseUrl(port) {
  return process.env.BASE_URL ?? `http://${HOST}:${port}`;
}

async function findAvailablePort(startPort = 4173) {
  let port = startPort;

  while (port < startPort + 100) {
    const candidate = await new Promise((resolve) => {
      const server = net.createServer();
      server.unref();
      server.once("error", () => resolve(false));
      server.listen(port, HOST, () => {
        server.close(() => resolve(true));
      });
    });

    if (candidate) return String(port);
    port += 1;
  }

  throw new Error(`No available preview port found starting from ${startPort}.`);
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

function startPreview(port) {
  if (process.platform === "win32") {
    return spawn(
      "cmd.exe",
      ["/c", npmCommand(), "run", "preview", "--", "--host", HOST, "--port", port],
      {
        cwd: process.cwd(),
        env: process.env,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
  }

  return spawn(npmCommand(), ["run", "preview", "--", "--host", HOST, "--port", port], {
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

    for (const vendor of VENDOR_EXPECTATIONS) {
      const name = `tracked vendor page verifies: ${vendor.slug}`;
      console.log(`RUNNING: ${name}`);

      try {
        await page.goto(`${baseUrl}/vendors/${vendor.slug}`, { waitUntil: "networkidle" });
        await page.getByRole("heading", { name: vendor.name, exact: true }).waitFor({
          state: "visible",
        });

        const body = (await page.locator("body").innerText())
          .toLowerCase()
          .replace(/\s+/g, " ")
          .trim();
        assert(!body.includes("page unavailable"), `${vendor.slug} rendered an unavailable page state.`);
        assert(!body.includes("not found"), `${vendor.slug} rendered a not-found state.`);

        for (const snippet of vendor.requiredSnippets) {
          assert(
            body.includes(snippet.toLowerCase()),
            `${vendor.slug} is missing expected vendor truth snippet: ${snippet}`,
          );
        }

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
    }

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
