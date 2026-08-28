import OpenAI from "openai";

/**
 * Claude connection via the OpenAI-compatible LLM proxy.
 *
 * The sandbox injects OPENAI_API_KEY and OPENAI_BASE_URL, and the proxy
 * routes Claude model names transparently. Never hardcode keys here.
 */

export const CLAUDE_MODELS = {
  /** Best quality — Claude Sonnet 4.5 */
  sonnet: "claude-sonnet-4-5",
  /** Highest capability — Claude Opus 4.5 */
  opus: "claude-opus-4-5",
  /** Fast & cheap — Claude Haiku 4.5 */
  haiku: "claude-haiku-4-5",
} as const;

export type ClaudeModel = (typeof CLAUDE_MODELS)[keyof typeof CLAUDE_MODELS];

export const DEFAULT_CLAUDE_MODEL: ClaudeModel = CLAUDE_MODELS.sonnet;

let cachedClient: OpenAI | null = null;

export function getClaudeClient(): OpenAI {
  if (cachedClient) return cachedClient;

  const apiKey = process.env.OPENAI_API_KEY;
  const baseURL = process.env.OPENAI_BASE_URL;

  if (!apiKey || !baseURL) {
    throw new Error(
      "Missing OPENAI_API_KEY / OPENAI_BASE_URL. Inject the LLM API key from the project's API Keys tab."
    );
  }

  cachedClient = new OpenAI({ apiKey, baseURL });
  return cachedClient;
}

export type ClaudeMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type AskClaudeOptions = {
  model?: ClaudeModel;
  maxTokens?: number;
  temperature?: number;
};

/** Simple one-shot completion. */
export async function askClaude(
  messages: ClaudeMessage[],
  options: AskClaudeOptions = {}
): Promise<string> {
  const client = getClaudeClient();

  const completion = await client.chat.completions.create({
    model: options.model ?? DEFAULT_CLAUDE_MODEL,
    messages,
    max_tokens: options.maxTokens ?? 1024,
    temperature: options.temperature,
  });

  return completion.choices[0]?.message?.content ?? "";
}

/** Streaming completion — returns an async iterable of text chunks. */
export async function* streamClaude(
  messages: ClaudeMessage[],
  options: AskClaudeOptions = {}
): AsyncGenerator<string> {
  const client = getClaudeClient();

  const stream = await client.chat.completions.create({
    model: options.model ?? DEFAULT_CLAUDE_MODEL,
    messages,
    max_tokens: options.maxTokens ?? 1024,
    temperature: options.temperature,
    stream: true,
  });

  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content;
    if (text) yield text;
  }
}
