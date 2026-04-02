import { getProviderHealth } from "../server/assistant-provider.mjs";

function getBlobToken() {
  return process.env.BLOB_READ_WRITE_TOKEN || process.env.VERCEL_BLOB_READ_WRITE_TOKEN || "";
}

export default async function handler(_req, res) {
  res.setHeader("Cache-Control", "no-store");

  return res.status(200).json({
    ok: true,
    provider: getProviderHealth(),
    tools: {
      ytDlp: false,
      sharedAnalytics: Boolean(getBlobToken()),
    },
  });
}
