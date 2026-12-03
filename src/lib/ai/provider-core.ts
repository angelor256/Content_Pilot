import type { ChatMessage } from "./prompts";

export interface AiConfig {
  apiKey: string;
  model: string;
}

export type ProviderFailure = "auth" | "rate" | "unavailable" | "refused" | "format";
export class ProviderError extends Error {
  constructor(public kind: ProviderFailure, detail: string) {
    super(detail);
  }
}

const TIMEOUT_MS = 45_000;

/**
 * Calls OpenAI Chat Completions with strict JSON-schema output.
 * Error messages never include the request, the key or the provider's raw body.
 */
export async function runStructuredChat(
  cfg: AiConfig,
  messages: ChatMessage[],
  schemaName: string,
  schema: object,
  fetchImpl: typeof fetch = fetch,
): Promise<unknown> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetchImpl("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: ctl.signal,
      headers: { "content-type": "application/json", authorization: `Bearer ${cfg.apiKey}` },
      body: JSON.stringify({
        model: cfg.model,
        messages,
        max_completion_tokens: 1800,
        response_format: { type: "json_schema", json_schema: { name: schemaName, strict: true, schema } },
      }),
    });
  } catch (e) {
    throw new ProviderError("unavailable", e instanceof Error && e.name === "AbortError" ? "timeout" : "network");
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new ProviderError("auth", `status ${res.status}`);
    if (res.status === 429) throw new ProviderError("rate", "status 429");
    throw new ProviderError("unavailable", `status ${res.status}`);
  }
  let body: { choices?: { message?: { content?: string | null; refusal?: string | null } }[] };
  try {
    body = await res.json();
  } catch {
    throw new ProviderError("format", "invalid response body");
  }
  const msg = body.choices?.[0]?.message;
  if (msg?.refusal) throw new ProviderError("refused", "model refused");
  if (!msg?.content) throw new ProviderError("format", "empty content");
  try {
    return JSON.parse(msg.content);
  } catch {
    throw new ProviderError("format", "content is not JSON");
  }
}
