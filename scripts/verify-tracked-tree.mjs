import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { spawn } from "node:child_process";
import { TRACKED_TREE_NESTED_ENV, getNpmCommand } from "./verification-contract.mjs";

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child =
      process.platform === "win32"
        ? spawn("cmd.exe", ["/c", command, ...args], {
            cwd: options.cwd ?? process.cwd(),
            env: options.env ?? process.env,
            stdio: options.stdio ?? "inherit",
          })
        : spawn(command, args, {
            cwd: options.cwd ?? process.cwd(),
            env: options.env ?? process.env,
            stdio: options.stdio ?? "inherit",
          });

    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`${command} ${args.join(" ")} failed with exit code ${code}.`));
    });
  });
}

async function pathExists(targetPath) {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function removeNodeModulesLink(linkPath) {
  if (!(await pathExists(linkPath))) {
    return;
  }

  try {
    await fs.rm(linkPath, { recursive: true, force: true });
  } catch {
    if (process.platform === "win32") {
      await run("rmdir", [linkPath], { stdio: "ignore" });
    } else {
      await fs.unlink(linkPath);
    }
  }
}

async function main() {
  const repoRoot = process.cwd();
  const gitRoot = path.join(repoRoot, ".git");
  const nodeModulesPath = path.join(repoRoot, "node_modules");
  const nodeModulesBinPath = path.join(nodeModulesPath, ".bin");

  if (!(await pathExists(gitRoot))) {
    throw new Error("verify:tracked-tree must run from the repository root.");
  }

  if (!(await pathExists(nodeModulesPath))) {
    throw new Error("node_modules is missing in the primary worktree. Run npm ci before verify:tracked-tree.");
  }

  // Windows TEMP can contain an 8.3 alias (RUNNER~1). Vite resolves index.html
  // to the long path, so start the worktree from the same canonical directory.
  const tempDir = await fs.realpath(process.env.RUNNER_TEMP || os.tmpdir());
  const tempRoot = await fs.mkdtemp(path.join(tempDir, "peptidewiki-tracked-tree-"));
  const tempNodeModules = path.join(tempRoot, "node_modules");

  try {
    await run("git", ["worktree", "add", "--detach", tempRoot, "HEAD"]);
    await fs.symlink(nodeModulesPath, tempNodeModules, process.platform === "win32" ? "junction" : "dir");
    await run(getNpmCommand(), ["run", "verify:complete"], {
      cwd: tempRoot,
      env: {
        ...process.env,
        PATH: `${nodeModulesBinPath}${path.delimiter}${process.env.PATH ?? ""}`,
        [TRACKED_TREE_NESTED_ENV]: "1",
      },
    });

    console.log(
      JSON.stringify(
        {
          repoRoot,
          verifiedTrackedTree: tempRoot,
        },
        null,
        2,
      ),
    );
  } finally {
    await removeNodeModulesLink(tempNodeModules);
    if (await pathExists(tempRoot)) {
      try {
        await run("git", ["worktree", "remove", "--force", tempRoot], { stdio: "ignore" });
      } catch {
        // Best-effort cleanup continues below.
      }
      await fs.rm(tempRoot, { recursive: true, force: true });
    }
  }
}

await main();
