import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";
import {
  CI_NODE_VERSION,
  CI_NPM_MAJOR,
  PACKAGE_ENGINES_NODE,
  PACKAGE_ENGINES_NPM,
  getNpmCommand,
} from "./verification-contract.mjs";

const require = createRequire(import.meta.url);
const REPO_ROOT = process.cwd();
const PACKAGE_JSON_PATH = path.resolve(REPO_ROOT, "package.json");
const PACKAGE_LOCK_PATH = path.resolve(REPO_ROOT, "package-lock.json");
const NODE_MODULES_PATH = path.resolve(REPO_ROOT, "node_modules");
const NODE_MODULES_BIN_PATH = path.resolve(NODE_MODULES_PATH, ".bin");

function fail(message) {
  throw new Error(message);
}

function assertExists(targetPath, description) {
  if (!fs.existsSync(targetPath)) {
    fail(`${description} is missing at ${targetPath}`);
  }
}

function resolveBin(binaryName) {
  const candidates =
    process.platform === "win32"
      ? [`${binaryName}.cmd`, `${binaryName}.exe`, binaryName]
      : [binaryName];

  for (const candidate of candidates) {
    const fullPath = path.resolve(NODE_MODULES_BIN_PATH, candidate);
    if (fs.existsSync(fullPath)) {
      return fullPath;
    }
  }

  fail(`Required local binary ${binaryName} is missing from ${NODE_MODULES_BIN_PATH}`);
}

function main() {
  assertExists(PACKAGE_JSON_PATH, "package.json");
  assertExists(PACKAGE_LOCK_PATH, "package-lock.json");
  assertExists(NODE_MODULES_PATH, "node_modules");
  assertExists(NODE_MODULES_BIN_PATH, "node_modules/.bin");

  const nodeMajor = Number.parseInt(process.versions.node.split(".")[0] ?? "", 10);
  if (!Number.isInteger(nodeMajor) || nodeMajor !== CI_NODE_VERSION) {
    fail(
      `Local Node major version drifted. Expected ${CI_NODE_VERSION}.x but found ${process.versions.node}.`,
    );
  }

  const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, "utf8"));
  if (pkg.engines?.node !== PACKAGE_ENGINES_NODE) {
    fail(
      `package.json engines.node drifted. Expected "${PACKAGE_ENGINES_NODE}" but found "${pkg.engines?.node ?? "<missing>"}".`,
    );
  }
  if (pkg.engines?.npm !== PACKAGE_ENGINES_NPM) {
    fail(
      `package.json engines.npm drifted. Expected "${PACKAGE_ENGINES_NPM}" but found "${pkg.engines?.npm ?? "<missing>"}".`,
    );
  }

  const npmVersion = execFileSync(
    process.platform === "win32" ? "cmd.exe" : getNpmCommand(),
    process.platform === "win32" ? ["/c", getNpmCommand(), "-v"] : ["-v"],
    {
      cwd: REPO_ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    },
  ).trim();
  const npmMajor = Number.parseInt(npmVersion.split(".")[0] ?? "", 10);
  if (!Number.isInteger(npmMajor) || npmMajor !== CI_NPM_MAJOR) {
    fail(`Local npm major version drifted. Expected ${CI_NPM_MAJOR}.x but found ${npmVersion}.`);
  }

  const tscPath = resolveBin("tsc");
  const vitePath = resolveBin("vite");

  const playwrightPackagePath = require.resolve("playwright/package.json", {
    paths: [REPO_ROOT],
  });

  console.log(
    JSON.stringify(
      {
        repoRoot: REPO_ROOT,
        packageJson: PACKAGE_JSON_PATH,
        packageLock: PACKAGE_LOCK_PATH,
        nodeVersion: process.versions.node,
        expectedNodeMajor: CI_NODE_VERSION,
        packageEnginesNode: PACKAGE_ENGINES_NODE,
        npmVersion,
        expectedNpmMajor: CI_NPM_MAJOR,
        packageEnginesNpm: PACKAGE_ENGINES_NPM,
        nodeModules: NODE_MODULES_PATH,
        nodeModulesBin: NODE_MODULES_BIN_PATH,
        binaries: {
          tsc: tscPath,
          vite: vitePath,
        },
        playwrightPackage: playwrightPackagePath,
      },
      null,
      2,
    ),
  );
}

main();
