import { NextRequest, NextResponse } from "next/server";

import {
  askClaude,
  streamClaude,
  CLAUDE_MODELS,
  type ClaudeMessage,
  type ClaudeModel,
} from "@/lib/ai/claude";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type ChatRequestBody = {
  messages?: ClaudeMessage[];
  prompt?: string;
  system?: string;
  model?: string;
  stream?: boolean;
  maxTokens?: number;
};

const allowedModels = new Set<string>(Object.values(CLAUDE_MODELS));

function buildMessages(body: ChatRequestBody): ClaudeMessage[] | null {
  if (Array.isArray(body.messages) && body.messages.length > 0) {
    return body.messages;
  }

  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) return null;

  const messages: ClaudeMessage[] = [];
  if (typeof body.system === "string" && body.system.trim()) {
    messages.push({ role: "system", content: body.system.trim() });
  }
  messages.push({ role: "user", content: prompt });
  return messages;
}

export async function POST(request: NextRequest) {
  // Require a signed-in user when Supabase is configured; allow through
  // in local dev when Supabase env vars are absent.
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      return NextResponse.json({ error: "Sign in first." }, { status: 401 });
    }
  }

  let body: ChatRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const messages = buildMessages(body);
  if (!messages) {
    return NextResponse.json(
      { error: "Provide `prompt` or `messages`." },
      { status: 400 }
    );
  }

  const model =
    body.model && allowedModels.has(body.model)
      ? (body.model as ClaudeModel)
      : undefined;
  const maxTokens =
    typeof body.maxTokens === "number"
      ? Math.min(Math.max(body.maxTokens, 1), 4096)
      : undefined;

  try {
    if (body.stream) {
      const encoder = new TextEncoder();
      const iterator = streamClaude(messages, { model, maxTokens });

      const stream = new ReadableStream<Uint8Array>({
        async pull(controller) {
          const { value, done } = await iterator.next();
          if (done) {
            controller.close();
            return;
          }
          controller.enqueue(encoder.encode(value));
        },
        async cancel() {
          await iterator.return?.(undefined);
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-cache",
        },
      });
    }

    const reply = await askClaude(messages, { model, maxTokens });
    return NextResponse.json({ reply });
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI request failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
