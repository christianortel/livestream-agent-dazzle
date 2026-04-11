import { spawn } from "node:child_process";
import process from "node:process";

const STEPS = [
  {
    name: "Vendor inventory verification",
    command: process.platform === "win32" ? "npm.cmd" : "npm",
    args: ["run", "verify:inventory"],
  },
  {
    name: "Production build verification",
    command: process.platform === "win32" ? "npm.cmd" : "npm",
    args: ["run", "build"],
  },
  {
    name: "Evidence audit verification",
    command: process.platform === "win32" ? "npm.cmd" : "npm",
    args: ["run", "verify:audit"],
  },
  {
    name: "Completion tracker verification",
    command: process.platform === "win32" ? "npm.cmd" : "npm",
    args: ["run", "verify:tracker"],
  },
  {
    name: "CI workflow verification",
    command: process.platform === "win32" ? "npm.cmd" : "npm",
    args: ["run", "verify:workflow"],
  },
  {
    name: "Internal link verification",
    command: process.platform === "win32" ? "npm.cmd" : "npm",
    args: ["run", "verify:links"],
  },
  {
    name: "Detail action verification",
    command: process.platform === "win32" ? "npm.cmd" : "npm",
    args: ["run", "verify:detail-actions"],
  },
  {
    name: "Tracked vendor page verification",
    command: process.platform === "win32" ? "npm.cmd" : "npm",
    args: ["run", "verify:vendors"],
  },
  {
    name: "Public flow verification",
    command: process.platform === "win32" ? "npm.cmd" : "npm",
    args: ["run", "verify:public"],
  },
];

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
