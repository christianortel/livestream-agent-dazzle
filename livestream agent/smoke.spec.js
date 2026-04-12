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
  await page.addInitScript(() => {
    class MockUtterance {
      constructor(text) {
        this.text = text;
        this.rate = 1;
        this.pitch = 1;
        this.volume = 1;
        this.voice = null;
        this.lang = "en-US";
        this.onend = null;
        this.onerror = null;
      }
    }

    let current = null;
    let currentAudio = null;
    const synth = {
      _listeners: {},
      speak(utterance) {
        current = utterance;
        utterance.onstart?.();
        setTimeout(() => {
          if (current !== utterance) {
            return;
          }
          utterance.onboundary?.({ name: "word", charIndex: 0 });
        }, 25);
        setTimeout(() => {
          if (current !== utterance) {
            return;
          }
          utterance.onboundary?.({ name: "word", charIndex: 6 });
        }, 65);
        setTimeout(() => {
          if (current !== utterance) {
            return;
          }
          current = null;
          utterance.onend?.();
        }, 120);
      },
      cancel() {
        current = null;
      },
      getVoices() {
        return [{ name: "Mock English", lang: "en-US" }];
      },
      addEventListener(eventName, handler) {
        this._listeners[eventName] = handler;
      },
    };

    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      writable: true,
      value: MockUtterance,
    });

    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      writable: true,
      value: synth,
    });

    class MockAudio {
      constructor(src) {
        this.src = src;
        this.preload = "auto";
        this.volume = 1;
        this.playbackRate = 1;
        this.currentTime = 0;
        this.onended = null;
        this.onerror = null;
      }

      play() {
        currentAudio = this;
        return new Promise((resolve) => {
          setTimeout(() => {
            if (currentAudio !== this) {
              resolve();
              return;
            }
            currentAudio = null;
            this.onended?.();
            resolve();
          }, 120);
        });
      }

      pause() {
        if (currentAudio === this) {
          currentAudio = null;
        }
      }
    }

    Object.defineProperty(window, "Audio", {
      configurable: true,
      writable: true,
      value: MockAudio,
    });
  });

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
  await expect(page.locator("#speech-text")).toContainText("narrating the void");
  await expect(page.locator("#avatar-canvas")).toBeVisible();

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

  await page.evaluate(() => {
    window.dispatchEvent(
      new CustomEvent("voice", {
        detail: {
          action: "configure",
          enabled: true,
          provider: "browser-stage",
          deliveryMode: "enqueue",
          preferredVoice: "Mock English",
          rate: 1,
          pitch: 1,
          volume: 1,
          note: "Voice queue ready",
        },
      }),
    );

    window.dispatchEvent(
      new CustomEvent("voice", {
        detail: {
          action: "enqueue",
          requestId: 1,
          text: "First queued line",
          provider: "browser-stage",
          preferredVoice: "Mock English",
          note: "First queued line",
        },
      }),
    );

    window.dispatchEvent(
      new CustomEvent("voice", {
        detail: {
          action: "enqueue",
          requestId: 2,
          text: "Second queued line",
          provider: "browser-stage",
          preferredVoice: "Mock English",
          note: "Second queued line",
        },
      }),
    );
  });

  await page.waitForTimeout(30);
  const queuedVoiceState = await page.evaluate(() => JSON.parse(localStorage.getItem("open-face-stage-v2")).voice);
  expect(queuedVoiceState.deliveryMode).toBe("enqueue");
  expect(queuedVoiceState.queueDepth).toBe(1);
  expect(queuedVoiceState.speaking).toBe(true);
  expect(queuedVoiceState.lipSyncActive).toBe(true);
  expect(queuedVoiceState.speakingLevel).toBeGreaterThan(0);
  expect(queuedVoiceState.mouthShape).not.toBe("rest");
  expect(queuedVoiceState.mouthShapeStrength).toBeGreaterThan(0);

  await page.waitForTimeout(280);
  const settledVoiceState = await page.evaluate(() => JSON.parse(localStorage.getItem("open-face-stage-v2")).voice);
  expect(settledVoiceState.queueDepth).toBe(0);
  expect(settledVoiceState.speaking).toBe(false);
  expect(settledVoiceState.lastRequestId).toBe(2);
  expect(settledVoiceState.speakingLevel).toBe(0);
  expect(settledVoiceState.lipSyncActive).toBe(false);
  expect(settledVoiceState.lipSyncTickCount).toBeGreaterThan(0);
  expect(settledVoiceState.visemeTickCount).toBeGreaterThan(0);
  expect(settledVoiceState.mouthShape).toBe("rest");

  await page.evaluate(() => {
    window.dispatchEvent(
      new CustomEvent("voice", {
        detail: {
          action: "replace",
          requestId: 3,
          text: "Replace line takes over immediately",
          provider: "browser-stage",
          preferredVoice: "Mock English",
          note: "Replace line",
        },
      }),
    );
  });

  await page.waitForTimeout(20);
  const replaceVoiceState = await page.evaluate(() => JSON.parse(localStorage.getItem("open-face-stage-v2")).voice);
  expect(replaceVoiceState.lastAction).toBe("replace");
  expect(replaceVoiceState.lastRequestId).toBe(3);

  await page.evaluate(() => {
    window.dispatchEvent(
      new CustomEvent("voice", {
        detail: {
          action: "configure",
          enabled: true,
          provider: "cartesia-bytes",
          fallbackProvider: "browser-stage",
          providerConfigured: false,
          providerReady: false,
          providerStatus: "not-configured",
          preferredVoice: "694f9389-aac1-45b6-b726-9d9369183238",
          note: "Provider voice configured",
        },
      }),
    );

    window.dispatchEvent(
      new CustomEvent("voice", {
        detail: {
          action: "replace",
          requestId: 4,
          text: "Provider audio payload should play through the stage audio path.",
          provider: "cartesia-bytes",
          fallbackProvider: "browser-stage",
          providerReady: true,
          providerStatus: "ready",
          audioMimeType: "audio/mpeg",
          audioDataUrl: "data:audio/mpeg;base64,ZmFrZQ==",
          note: "Provider audio",
        },
      }),
    );
  });

  await page.waitForTimeout(20);
  const providerVoiceState = await page.evaluate(() => JSON.parse(localStorage.getItem("open-face-stage-v2")).voice);
  expect(providerVoiceState.provider).toBe("cartesia-bytes");
  expect(providerVoiceState.activeProvider).toBe("cartesia-bytes");
  expect(providerVoiceState.lastAudioMimeType).toBe("audio/mpeg");
  expect(providerVoiceState.lipSyncActive).toBe(true);
  expect(providerVoiceState.speakingLevel).toBeGreaterThan(0);
  expect(providerVoiceState.mouthShape).not.toBe("rest");
  expect(providerVoiceState.mouthShapeStrength).toBeGreaterThan(0);

  await page.waitForTimeout(140);
  const providerSettledState = await page.evaluate(() => JSON.parse(localStorage.getItem("open-face-stage-v2")).voice);
  expect(providerSettledState.speaking).toBe(false);
  expect(providerSettledState.lastRequestId).toBe(4);
  expect(providerSettledState.speakingLevel).toBe(0);
  expect(providerSettledState.lipSyncActive).toBe(false);
  expect(providerSettledState.mouthShape).toBe("rest");

  await page.screenshot({ path: path.join(rootDir, "preview-local.png") });

  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("#activity-user")).toHaveText("viewer42");
  await expect(page.locator("#face-stage")).toHaveAttribute("data-mood", "idle");
  const persistedVoiceState = await page.evaluate(() => JSON.parse(localStorage.getItem("open-face-stage-v2")).voice);
  expect(persistedVoiceState.deliveryMode).toBe("enqueue");
  expect(persistedVoiceState.lastRequestId).toBe(4);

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
  await expect(page.locator("#speech-text")).toContainText("narrating the void");

  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent("reset", { detail: {} }));
  });

  await expect(page.locator("#expression-label")).toHaveText("sleeping");
  await expect(page.locator("#activity-user")).toHaveText("system");
  await expect(page.locator("#chat-chip")).toHaveText("Manual");
});
