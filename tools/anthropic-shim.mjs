/**
 * Anthropic → OpenAI translation shim.
 *
 * Accepts Anthropic Messages API requests (POST /v1/messages) and forwards
 * them to the OpenAI-compatible Genspark LLM gateway, translating both the
 * request and the response (including streaming SSE events).
 *
 * Usage:  node tools/anthropic-shim.mjs   (listens on PORT, default 8787)
 * Point your Anthropic client at:  ANTHROPIC_BASE_URL=http://localhost:8787
 */

import http from "node:http";

const PORT = Number(process.env.SHIM_PORT || 8787);
const UPSTREAM = (process.env.OPENAI_BASE_URL || "").replace(/\/$/, "");
const API_KEY = process.env.OPENAI_API_KEY || "";

if (!UPSTREAM || !API_KEY) {
  console.error("Missing OPENAI_BASE_URL / OPENAI_API_KEY env vars.");
  process.exit(1);
}

/* ---------- Anthropic -> OpenAI request translation ---------- */

function contentToText(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .filter((block) => block && block.type === "text")
      .map((block) => block.text || "")
      .join("");
  }
  return "";
}

function translateRequest(body) {
  const messages = [];

  if (body.system) {
    messages.push({ role: "system", content: contentToText(body.system) });
  }

  for (const msg of body.messages || []) {
    messages.push({ role: msg.role, content: contentToText(msg.content) });
  }

  const out = {
    model: body.model,
    messages,
    max_tokens: body.max_tokens ?? 1024,
    stream: Boolean(body.stream),
  };
  if (typeof body.temperature === "number") out.temperature = body.temperature;
  if (typeof body.top_p === "number") out.top_p = body.top_p;
  if (Array.isArray(body.stop_sequences) && body.stop_sequences.length) {
    out.stop = body.stop_sequences;
  }
  return out;
}

/* ---------- OpenAI -> Anthropic response translation ---------- */

function translateResponse(openai) {
  const choice = openai.choices?.[0] || {};
  const text = choice.message?.content ?? "";
  const stopReason =
    choice.finish_reason === "length" ? "max_tokens" : "end_turn";

  return {
    id: openai.id || `msg_${Date.now()}`,
    type: "message",
    role: "assistant",
    model: openai.model,
    content: [{ type: "text", text }],
    stop_reason: stopReason,
    stop_sequence: null,
    usage: {
      input_tokens: openai.usage?.prompt_tokens ?? 0,
      output_tokens: openai.usage?.completion_tokens ?? 0,
    },
  };
}

/* ---------- Streaming translation (OpenAI SSE -> Anthropic SSE) ---------- */

function sseEvent(event, data) {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

async function handleStreaming(res, upstreamResponse, model) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  const msgId = `msg_${Date.now()}`;
  res.write(
    sseEvent("message_start", {
      type: "message_start",
      message: {
        id: msgId,
        type: "message",
        role: "assistant",
        model,
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: { input_tokens: 0, output_tokens: 0 },
      },
    })
  );
  res.write(
    sseEvent("content_block_start", {
      type: "content_block_start",
      index: 0,
      content_block: { type: "text", text: "" },
    })
  );

  const decoder = new TextDecoder();
  let buffer = "";
  let outputTokens = 0;
  let finishReason = "end_turn";

  for await (const chunk of upstreamResponse.body) {
    buffer += decoder.decode(chunk, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (payload === "[DONE]") continue;

      let parsed;
      try {
        parsed = JSON.parse(payload);
      } catch {
        continue;
      }

      const delta = parsed.choices?.[0]?.delta?.content;
      const fr = parsed.choices?.[0]?.finish_reason;
      if (fr === "length") finishReason = "max_tokens";
      if (parsed.usage?.completion_tokens) {
        outputTokens = parsed.usage.completion_tokens;
      }

      if (delta) {
        outputTokens += 1;
        res.write(
          sseEvent("content_block_delta", {
            type: "content_block_delta",
            index: 0,
            delta: { type: "text_delta", text: delta },
          })
        );
      }
    }
  }

  res.write(
    sseEvent("content_block_stop", { type: "content_block_stop", index: 0 })
  );
  res.write(
    sseEvent("message_delta", {
      type: "message_delta",
      delta: { stop_reason: finishReason, stop_sequence: null },
      usage: { output_tokens: outputTokens },
    })
  );
  res.write(sseEvent("message_stop", { type: "message_stop" }));
  res.end();
}

/* ---------- HTTP server ---------- */

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === "GET" && url.pathname === "/health") {
    return sendJson(res, 200, { ok: true, upstream: UPSTREAM });
  }

  // Model discovery for Anthropic clients
  if (req.method === "GET" && url.pathname === "/v1/models") {
    return sendJson(res, 200, {
      data: [
        { id: "claude-sonnet-4-5", type: "model", display_name: "Claude Sonnet 4.5" },
        { id: "claude-opus-4-5", type: "model", display_name: "Claude Opus 4.5" },
        { id: "claude-haiku-4-5", type: "model", display_name: "Claude Haiku 4.5" },
      ],
      has_more: false,
    });
  }

  if (req.method !== "POST" || url.pathname !== "/v1/messages") {
    return sendJson(res, 404, {
      type: "error",
      error: { type: "not_found_error", message: `No route: ${req.method} ${url.pathname}` },
    });
  }

  let anthropicBody;
  try {
    anthropicBody = JSON.parse(await readBody(req));
  } catch {
    return sendJson(res, 400, {
      type: "error",
      error: { type: "invalid_request_error", message: "Invalid JSON" },
    });
  }

  const openaiBody = translateRequest(anthropicBody);

  let upstreamResponse;
  try {
    upstreamResponse = await fetch(`${UPSTREAM}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(openaiBody),
    });
  } catch (err) {
    return sendJson(res, 502, {
      type: "error",
      error: { type: "api_error", message: `Upstream unreachable: ${err.message}` },
    });
  }

  if (!upstreamResponse.ok) {
    const text = await upstreamResponse.text();
    return sendJson(res, upstreamResponse.status, {
      type: "error",
      error: { type: "api_error", message: text.slice(0, 500) },
    });
  }

  if (openaiBody.stream) {
    return handleStreaming(res, upstreamResponse, openaiBody.model);
  }

  const openaiJson = await upstreamResponse.json();
  return sendJson(res, 200, translateResponse(openaiJson));
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Anthropic shim listening on :${PORT} -> ${UPSTREAM}`);
});
