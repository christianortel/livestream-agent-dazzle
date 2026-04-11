import { spawn } from "node:child_process";
import net from "node:net";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";

export const HOST = "127.0.0.1";
export const PREVIEW_TIMEOUT_MS = 30_000;

function npmCommand() {
  return process.platform === "win32" ? "npm.cmd" : "npm";
}

export function getBaseUrl(port) {
  return process.env.BASE_URL ?? `http://${HOST}:${port}`;
}

export async function findAvailablePort(startPort = 4173) {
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

export async function waitForServer(url) {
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

export function startPreview(port) {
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

export async function stopPreview(preview) {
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
