import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";

const rootDir = path.dirname(fileURLToPath(import.meta.url));
let server;
let baseUrl;

function contentType(filePath) {
  if (filePath.endsWith(".html")) return "text/html; charset=utf-8";
  if (filePath.endsWith(".css")) return "text/css; charset=utf-8";
  if (filePath.endsWith(".js")) return "text/javascript; charset=utf-8";
  if (filePath.endsWith(".png")) return "image/png";
  return "application/octet-stream";
}

test.use({
  viewport: { width: 1280, height: 720 },
  channel: "chrome",
});

test.beforeAll(async () => {
  server = http.createServer((req, res) => {
    const requestPath = req.url === "/" ? "/index.html" : req.url;
    const safePath = path.normalize(decodeURIComponent(requestPath)).replace(/^(\.\.[/\\])+/, "");
    const filePath = path.join(rootDir, safePath);

    if (!filePath.startsWith(rootDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    res.writeHead(200, { "Content-Type": contentType(filePath) });
    fs.createReadStream(filePath).pipe(res);
  });

  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.afterAll(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
});

test("renders full-screen face, wakes on chat, preserves latest intake, and resets", async ({ page }) => {
  await page.goto(`${baseUrl}/index.html`, { waitUntil: "networkidle" });

  const noOverflow = await page.evaluate(() => ({
    widthOk: document.documentElement.scrollWidth <= window.innerWidth,
    heightOk: document.documentElement.scrollHeight <= window.innerHeight,
  }));

  expect(noOverflow.widthOk).toBe(true);
  expect(noOverflow.heightOk).toBe(true);

  await expect(page.locator("#expression-label")).toHaveText("sleeping");
  await expect(page.locator("#activity-user")).toHaveText("system");
  await expect(page.locator("#activity-text")).toContainText("wake the bot up");
  await expect(page.locator("#speech-text")).toContainText("judging the wallpaper");

  await page.evaluate(() => {
    window.dispatchEvent(
      new CustomEvent("chat", {
        detail: {
          user: "viewer42",
          message: "Roast my terrible opinion.",
          chip: "Live",
        },
      }),
    );

    window.dispatchEvent(
      new CustomEvent("speech", {
        detail: {
          speaker: "agent",
          text: "viewer42, that opinion has real menace to it and I respect the effort.",
          mood: "talking",
        },
      }),
    );

    window.dispatchEvent(
      new CustomEvent("avatar", {
        detail: {
          mood: "excited",
          expression: "excited",
          note: "Crowd is hyped",
        },
      }),
    );
  });

  await expect(page.locator("#activity-user")).toHaveText("viewer42");
  await expect(page.locator("#activity-text")).toHaveText("Roast my terrible opinion.");
  await expect(page.locator("#speech-text")).toHaveText("viewer42, that opinion has real menace to it and I respect the effort.");
  await expect(page.locator("#face-stage")).toHaveAttribute("data-mood", "excited");
  await expect(page.locator("#expression-label")).toHaveText("excited");
  await expect(page.locator("#chat-chip")).toHaveText("Live");
  await expect(page.locator("#note-chip")).toHaveText("Crowd is hyped");

  await page.evaluate(() => {
    window.dispatchEvent(
      new CustomEvent("chat", {
        detail: {
          user: "agent",
          message: "This should not replace viewer intake.",
          chip: "Live",
        },
      }),
    );
  });

  await expect(page.locator("#activity-user")).toHaveText("viewer42");
  await expect(page.locator("#activity-text")).toHaveText("Roast my terrible opinion.");

  await page.evaluate(() => {
    window.dispatchEvent(
      new CustomEvent("speech", {
        detail: {
          speaker: "agent",
          text: "Holding angry face a bit longer.",
          mood: "angry",
          holdMs: 250,
          settleMood: "idle",
        },
      }),
    );
  });

  await page.waitForTimeout(120);
  await expect(page.locator("#face-stage")).toHaveAttribute("data-mood", "angry");
  await expect(page.locator("#expression-label")).toHaveText("angry");

  await page.waitForTimeout(220);
  await expect(page.locator("#face-stage")).toHaveAttribute("data-mood", "idle");
  await expect(page.locator("#expression-label")).toHaveText("idle");

  const excitedFace = await page.evaluate(
    () => getComputedStyle(document.documentElement).getPropertyValue("--face").trim(),
  );
  expect(excitedFace).toBe("#8f92d9");

  await page.screenshot({ path: path.join(rootDir, "preview-local.png") });

  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("#activity-user")).toHaveText("viewer42");
  await expect(page.locator("#face-stage")).toHaveAttribute("data-mood", "excited");

  await page.evaluate(() => {
    const now = Date.now();
    localStorage.setItem(
      "open-face-stage-v2",
      JSON.stringify({
        avatar: { mood: "idle", expression: "idle" },
        status: { label: "idle", detail: "Listening for chaos" },
        speech: {
          speaker: "agent",
          text: "Temporary active state",
        },
        latestIntake: {
          user: "viewer42",
          message: "Still here",
        },
        meta: {
          note: "Listening for chaos",
          chatChip: "Live",
          lastActivityAt: now - 241000,
        },
        theme: {
          face: "#8f92d9",
          accent: "#93ff67",
          glow: "#d3c7ff",
          ink: "#16171d",
        },
      }),
    );
  });

  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("#expression-label")).toHaveText("sleeping");
  await expect(page.locator("#speech-text")).toContainText("judging the wallpaper");

  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent("reset", { detail: {} }));
  });

  await expect(page.locator("#expression-label")).toHaveText("sleeping");
  await expect(page.locator("#activity-user")).toHaveText("system");
  await expect(page.locator("#chat-chip")).toHaveText("Manual");
});
