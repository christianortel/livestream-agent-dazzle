import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import {
  PACKAGE_ENGINES_NODE,
  PACKAGE_ENGINES_NPM,
  PACKAGE_LOCKFILE_VERSION,
} from "./verification-contract.mjs";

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

  const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, "utf8"));
  const lockfile = JSON.parse(fs.readFileSync(PACKAGE_LOCK_PATH, "utf8"));
  const rootPackage = lockfile.packages?.[""];

  if (lockfile.lockfileVersion !== PACKAGE_LOCKFILE_VERSION) {
    fail(
      `package-lock.json lockfileVersion drifted. Expected ${PACKAGE_LOCKFILE_VERSION} but found ${lockfile.lockfileVersion ?? "<missing>"}.`,
    );
  }

  if (!rootPackage) {
    fail('package-lock.json is missing root packages[""] metadata.');
  }

  if (lockfile.name !== pkg.name || rootPackage.name !== pkg.name) {
    fail(
      `package-lock.json package name drifted. Expected "${pkg.name}" but found top-level "${lockfile.name ?? "<missing>"}" and root "${rootPackage.name ?? "<missing>"}".`,
    );
  }

  if (lockfile.version !== pkg.version || rootPackage.version !== pkg.version) {
    fail(
      `package-lock.json package version drifted. Expected "${pkg.version}" but found top-level "${lockfile.version ?? "<missing>"}" and root "${rootPackage.version ?? "<missing>"}".`,
    );
  }

  if (rootPackage.engines?.node !== PACKAGE_ENGINES_NODE) {
    fail(
      `package-lock.json root engines.node drifted. Expected "${PACKAGE_ENGINES_NODE}" but found "${rootPackage.engines?.node ?? "<missing>"}".`,
    );
  }

  if (rootPackage.engines?.npm !== PACKAGE_ENGINES_NPM) {
    fail(
      `package-lock.json root engines.npm drifted. Expected "${PACKAGE_ENGINES_NPM}" but found "${rootPackage.engines?.npm ?? "<missing>"}".`,
    );
  }

  console.log(
    JSON.stringify(
      {
        packagePath: PACKAGE_JSON_PATH,
        lockfilePath: PACKAGE_LOCK_PATH,
        lockfileVersion: PACKAGE_LOCKFILE_VERSION,
        packageName: pkg.name,
        packageVersion: pkg.version,
        packageEnginesNode: PACKAGE_ENGINES_NODE,
        packageEnginesNpm: PACKAGE_ENGINES_NPM,
      },
      null,
      2,
    ),
  );
}

main();
