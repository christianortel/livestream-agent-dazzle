import http from "node:http";
import { URL } from "node:url";
import { generateAssistantAnswer, getProviderHealth } from "./assistant-provider.mjs";
import { hasYtDlp, runPipelineAndPersist } from "../scripts/lib/pipeline-runner.mjs";

const PORT = Number(process.env.RV_COMPANION_PORT || "8787");

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type",
    "cache-control": "no-store",
  });
  response.end(`${JSON.stringify(payload)}\n`);
}

async function readJson(request) {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function localConfidence(citations) {
  if (!citations?.length) return 0.12;
  return Math.max(0.22, Math.min(0.88, 0.22 + citations.length * 0.12));
}

const server = http.createServer(async (request, response) => {
  if (!request.url) {
    sendJson(response, 404, { error: "Missing URL." });
    return;
  }

  if (request.method === "OPTIONS") {
    sendJson(response, 204, {});
    return;
  }

  const url = new URL(request.url, `http://127.0.0.1:${PORT}`);

  try {
    if (request.method === "GET" && url.pathname === "/api/health") {
      sendJson(response, 200, {
        ok: true,
        provider: getProviderHealth(),
        tools: {
          ytDlp: hasYtDlp(),
        },
      });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/pipeline/run") {
      const body = await readJson(request);
      const result = await runPipelineAndPersist({
        adapter: body.adapter,
        label: body.label,
        query: body.query,
        target: body.target,
        sourceId: body.sourceId,
        limit: body.limit,
      });

      sendJson(response, 200, {
        ok: true,
        payload: result.payload,
        manifestEntry: result.manifestEntry,
      });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/assistant/respond") {
      const body = await readJson(request);
      const providerResult = await generateAssistantAnswer(body);

      sendJson(response, 200, {
        answer: providerResult.answer,
        citations: body.citations ?? [],
        confidence: localConfidence(body.citations),
        scopeLabel: body.scopeLabel || "Local scope",
        searchedCorpora: body.searchedCorpora ?? [],
        passages: body.passages ?? [],
        provider: providerResult.provider,
      });
      return;
    }

    sendJson(response, 404, { error: "Not found." });
  } catch (error) {
    sendJson(response, 500, {
      error: error instanceof Error ? error.message : "Unexpected server error.",
    });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Research Vault companion listening on http://127.0.0.1:${PORT}`);
});
