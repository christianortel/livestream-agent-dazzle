import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import {
  BUNDLE_CHUNK_WARNING_LIMIT_KIB,
  VITE_CONFIG_PATHS,
  VITE_REQUIRED_MANUAL_CHUNK_LABELS,
} from "./verification-contract.mjs";

function fail(message) {
  throw new Error(message);
}

function main() {
  const verifiedConfigs = [];

  for (const configPath of VITE_CONFIG_PATHS) {
    if (!fs.existsSync(configPath)) {
      fail(`Vite config is missing: ${configPath}`);
    }

    const source = fs.readFileSync(configPath, "utf8");
    const relativePath = path.relative(process.cwd(), configPath);
    const chunkWarningToken = `chunkSizeWarningLimit: ${BUNDLE_CHUNK_WARNING_LIMIT_KIB}`;

    if (!source.includes(chunkWarningToken)) {
      fail(
        `${relativePath} drifted. Expected to include "${chunkWarningToken}".`,
      );
    }

    const missingManualChunkLabels = VITE_REQUIRED_MANUAL_CHUNK_LABELS.filter(
      (label) => !source.includes(`"${label}"`),
    );

    if (missingManualChunkLabels.length > 0) {
      fail(
        `${relativePath} is missing required manual chunk labels: ${missingManualChunkLabels.join(", ")}`,
      );
    }

    if (!source.includes("manualChunks")) {
      fail(`${relativePath} is missing manualChunks configuration.`);
    }

    verifiedConfigs.push({
      path: configPath,
      chunkWarningLimitKib: BUNDLE_CHUNK_WARNING_LIMIT_KIB,
      requiredManualChunkLabels: VITE_REQUIRED_MANUAL_CHUNK_LABELS,
    });
  }

  console.log(
    JSON.stringify(
      {
        verifiedConfigs,
      },
      null,
      2,
    ),
  );
}

main();
