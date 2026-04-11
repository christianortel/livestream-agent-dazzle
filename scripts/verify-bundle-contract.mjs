import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import {
  BUNDLE_ALLOWED_OVERSIZE_ASSETS,
  BUNDLE_CHUNK_WARNING_LIMIT_KIB,
} from "./verification-contract.mjs";

const DIST_ASSETS_PATH = path.resolve(process.cwd(), "dist/assets");
const CHUNK_WARNING_LIMIT_BYTES = BUNDLE_CHUNK_WARNING_LIMIT_KIB * 1024;
const CHUNK_EXTENSIONS = new Set([".js", ".css"]);

function fail(message) {
  throw new Error(message);
}

function getAllowedOversizeMatch(fileName) {
  return BUNDLE_ALLOWED_OVERSIZE_ASSETS.find((entry) => entry.pattern.test(fileName)) ?? null;
}

function main() {
  if (!fs.existsSync(DIST_ASSETS_PATH)) {
    fail(`dist assets path is missing: ${DIST_ASSETS_PATH}`);
  }

  const emittedAssets = fs
    .readdirSync(DIST_ASSETS_PATH, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const fileName = entry.name;
      const extension = path.extname(fileName);
      return {
        fileName,
        extension,
        absolutePath: path.join(DIST_ASSETS_PATH, fileName),
      };
    })
    .filter((entry) => CHUNK_EXTENSIONS.has(entry.extension))
    .map((entry) => {
      const sizeBytes = fs.statSync(entry.absolutePath).size;
      const allowedOversize = getAllowedOversizeMatch(entry.fileName);
      return {
        fileName: entry.fileName,
        extension: entry.extension,
        sizeBytes,
        allowedOversize: allowedOversize?.label ?? null,
        allowedOversizeMaxBytes: allowedOversize?.maxBytes ?? null,
      };
    })
    .sort((left, right) => right.sizeBytes - left.sizeBytes);

  const oversizeUnexpected = [];
  const oversizeAllowedTooLarge = [];

  for (const asset of emittedAssets) {
    if (asset.sizeBytes <= CHUNK_WARNING_LIMIT_BYTES) {
      continue;
    }

    if (!asset.allowedOversize) {
      oversizeUnexpected.push(asset);
      continue;
    }

    if (asset.sizeBytes > asset.allowedOversizeMaxBytes) {
      oversizeAllowedTooLarge.push(asset);
    }
  }

  if (oversizeUnexpected.length > 0) {
    fail(
      `Unexpected oversize emitted assets detected: ${oversizeUnexpected.map((asset) => `${asset.fileName} (${asset.sizeBytes} bytes)`).join(", ")}`,
    );
  }

  if (oversizeAllowedTooLarge.length > 0) {
    fail(
      `Allowed oversize asset exceeded its explicit ceiling: ${oversizeAllowedTooLarge.map((asset) => `${asset.fileName} (${asset.sizeBytes} > ${asset.allowedOversizeMaxBytes})`).join(", ")}`,
    );
  }

  console.log(
    JSON.stringify(
      {
        distAssetsPath: DIST_ASSETS_PATH,
        chunkWarningLimitKib: BUNDLE_CHUNK_WARNING_LIMIT_KIB,
        chunkWarningLimitBytes: CHUNK_WARNING_LIMIT_BYTES,
        emittedChunkCount: emittedAssets.length,
        largestChunks: emittedAssets.slice(0, 10).map((asset) => ({
          fileName: asset.fileName,
          sizeBytes: asset.sizeBytes,
          allowedOversize: asset.allowedOversize,
        })),
        allowedOversize: BUNDLE_ALLOWED_OVERSIZE_ASSETS.map((entry) => ({
          label: entry.label,
          pattern: entry.pattern.source,
          maxBytes: entry.maxBytes,
        })),
      },
      null,
      2,
    ),
  );
}

main();
