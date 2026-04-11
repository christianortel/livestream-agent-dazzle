import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import process from "node:process";
import { getNpmCommand } from "./verification-contract.mjs";

const REPO_ROOT = process.cwd();
const PACKAGE_JSON_PATH = path.resolve(REPO_ROOT, "package.json");
const PACKAGE_LOCK_PATH = path.resolve(REPO_ROOT, "package-lock.json");

function fail(message) {
  throw new Error(message);
}

function main() {
  if (!fs.existsSync(PACKAGE_JSON_PATH)) {
    fail("package.json is missing.");
  }

  if (!fs.existsSync(PACKAGE_LOCK_PATH)) {
    fail("package-lock.json is missing.");
  }

  const npmCommand = getNpmCommand();
  const commandArgs = ["ci", "--dry-run", "--ignore-scripts"];

  execFileSync(
    process.platform === "win32" ? "cmd.exe" : npmCommand,
    process.platform === "win32" ? ["/c", npmCommand, ...commandArgs] : commandArgs,
    {
      cwd: REPO_ROOT,
      stdio: ["ignore", "pipe", "pipe"],
      encoding: "utf8",
    },
  );

  console.log(
    JSON.stringify(
      {
        repoRoot: REPO_ROOT,
        packageJson: PACKAGE_JSON_PATH,
        packageLock: PACKAGE_LOCK_PATH,
        installCommand:
          process.platform === "win32"
            ? `cmd.exe /c ${npmCommand} ${commandArgs.join(" ")}`
            : `${npmCommand} ${commandArgs.join(" ")}`,
      },
      null,
      2,
    ),
  );
}

main();
