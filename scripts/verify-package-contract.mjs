import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import {
  PACKAGE_ENGINES_NODE,
  PACKAGE_ENGINES_NPM,
  REQUIRED_VERIFY_SCRIPT_NAMES,
} from "./verification-contract.mjs";

const PACKAGE_PATH = path.resolve(process.cwd(), "package.json");

const REQUIRED_SCRIPT_COMMANDS = {
  "verify:audit": "node scripts/verify-evidence-audit.mjs",
  "verify:bundle-contract": "node scripts/verify-bundle-contract.mjs",
  "verify:complete": "node scripts/verify-complete.mjs",
  "verify:detail-actions": "node scripts/verify-detail-actions.mjs",
  "verify:inventory": "node scripts/verify-vendor-inventory.mjs",
  "verify:install-contract": "node scripts/verify-install-contract.mjs",
  "verify:links": "node scripts/verify-link-health.mjs",
  "verify:lockfile-contract": "node scripts/verify-lockfile-contract.mjs",
  "verify:package-contract": "node scripts/verify-package-contract.mjs",
  "verify:preview-contract": "node scripts/verify-preview-contract.mjs",
  "verify:public": "node scripts/verify-public-flows.mjs",
  "verify:tracked-tree": "node scripts/verify-tracked-tree.mjs",
  "verify:tracker": "node scripts/verify-tracker.mjs",
  "verify:toolchain": "node scripts/verify-toolchain.mjs",
  "verify:vite-contract": "node scripts/verify-vite-contract.mjs",
  "verify:vendors": "node scripts/verify-vendor-pages.mjs",
  "verify:workflow": "node scripts/verify-workflow.mjs",
};

function fail(message) {
  throw new Error(message);
}

function main() {
  if (!fs.existsSync(PACKAGE_PATH)) {
    fail("package.json is missing.");
  }

  const pkg = JSON.parse(fs.readFileSync(PACKAGE_PATH, "utf8"));
  const scripts = pkg.scripts ?? {};

  for (const scriptName of REQUIRED_VERIFY_SCRIPT_NAMES) {
    if (!(scriptName in scripts)) {
      fail(`package.json is missing required script: ${scriptName}`);
    }
  }

  for (const [scriptName, expectedCommand] of Object.entries(REQUIRED_SCRIPT_COMMANDS)) {
    if (scripts[scriptName] !== expectedCommand) {
      fail(
        `package.json script ${scriptName} drifted. Expected "${expectedCommand}" but found "${scripts[scriptName] ?? "<missing>"}".`,
      );
    }
  }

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

  console.log(
    JSON.stringify(
      {
        packagePath: PACKAGE_PATH,
        packageEnginesNode: PACKAGE_ENGINES_NODE,
        packageEnginesNpm: PACKAGE_ENGINES_NPM,
        verifiedScripts: REQUIRED_VERIFY_SCRIPT_NAMES,
      },
      null,
      2,
    ),
  );
}

main();
