import { spawn } from "node:child_process";
import process from "node:process";
import {
  TRACKED_TREE_NESTED_ENV,
  TRACKED_TREE_STEP_SCRIPT,
  VERIFY_COMPLETE_STEPS,
  getNpmCommand,
} from "./verification-contract.mjs";

const STEPS = VERIFY_COMPLETE_STEPS.filter(
  (step) => !(process.env[TRACKED_TREE_NESTED_ENV] === "1" && step.script === TRACKED_TREE_STEP_SCRIPT),
).map((step) => ({
  ...step,
  command: getNpmCommand(),
  args: ["run", step.script],
}));

function runStep(step) {
  return new Promise((resolve, reject) => {
    console.log(`RUNNING: ${step.name}`);
    const child =
      process.platform === "win32"
        ? spawn("cmd.exe", ["/c", step.command, ...step.args], {
            cwd: process.cwd(),
            env: process.env,
            stdio: "inherit",
          })
        : spawn(step.command, step.args, {
            cwd: process.cwd(),
            env: process.env,
            stdio: "inherit",
          });

    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === 0) {
        console.log(`PASSED: ${step.name}`);
        resolve();
        return;
      }

      reject(new Error(`${step.name} failed with exit code ${code}.`));
    });
  });
}

async function main() {
  const report = [];

  for (const step of STEPS) {
    try {
      await runStep(step);
      report.push({ name: step.name, status: "passed" });
    } catch (error) {
      report.push({
        name: step.name,
        status: "failed",
        detail: error instanceof Error ? error.message : String(error),
      });
      console.log(JSON.stringify({ report }, null, 2));
      process.exitCode = 1;
      return;
    }
  }

  console.log(JSON.stringify({ report }, null, 2));
}

await main();
