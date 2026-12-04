import { ProviderError } from "./provider-core";

/** The slice of the Supabase client this flow needs (so it can be unit-tested with a fake). */
export interface RpcClient {
  rpc(fn: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: { code?: string; message: string } | null }>;
}

export type AiKind = "caption" | "rewrite" | "ideas" | "campaign";

export type CreditResult<T> = { ok: true; value: T; usage: { used: number; limit: number } } | { ok: false; error: string };

const GENERIC = "Something went wrong. Please try again.";
const PROVIDER_MESSAGES: Record<string, string> = {
  auth: "The AI provider rejected the server’s API key. The workspace owner should check the key in the deployment settings. No credit was used.",
  rate: "The AI provider is busy right now. Try again in a minute. No credit was used.",
  refused: "The AI couldn’t write that request. Try rephrasing it. No credit was used.",
  format: "The AI returned something unexpected. Please try again. No credit was used.",
  unavailable: "We couldn’t reach the AI service. Please try again shortly. No credit was used.",
};

/**
 * Runs one AI call under the credit rules:
 * 1. reserve a credit in the database (role, monthly quota and rate limit are enforced there, atomically);
 * 2. call the provider;
 * 3. on success log the generation; on failure give the credit back and log the failure.
 */
export async function runWithCredit<T>(o: {
  db: RpcClient;
  workspaceId: string;
  brandId: string;
  kind: AiKind;
  model: string;
  /** What to store as the prompt in the generation history. */
  promptText: string;
  call: () => Promise<T>;
  /** What to store as the result in the generation history. */
  logResult: (v: T) => unknown;
}): Promise<CreditResult<T>> {
  const { data, error } = await o.db.rpc("reserve_ai_usage", { p_workspace: o.workspaceId, p_brand: o.brandId, p_kind: o.kind });
  if (error) {
    console.error("[ai:reserve]", error.code, error.message);
    const missing = error.code === "42883" || error.code === "PGRST202" || /invalid input: kind/.test(error.message);
    return { ok: false, error: missing ? "AI usage tracking isn’t up to date. Run the latest migrations (0004 and 0006) in Supabase, then try again." : GENERIC };
  }
  const r = data as { ok: boolean; reason?: string; event_id?: string; used?: number; limit?: number };
  if (!r?.ok) {
    if (r?.reason === "quota") return { ok: false, error: `You’ve used all ${r.limit} AI generations included this month. They reset on the 1st.` };
    if (r?.reason === "rate") return { ok: false, error: "That’s a lot at once. Wait a minute and try again." };
    return { ok: false, error: "You don’t have permission to generate content in this workspace." };
  }

  const log = (status: "succeeded" | "failed", result: unknown) =>
    o.db
      .rpc("log_ai_generation", { p_workspace: o.workspaceId, p_brand: o.brandId, p_type: o.kind, p_prompt: o.promptText, p_result: result ?? null, p_model: o.model, p_status: status })
      .then(({ error: e }) => e && console.error("[ai:log]", e.code, e.message));

  try {
    const value = await o.call();
    await log("succeeded", o.logResult(value));
    return { ok: true, value, usage: { used: r.used ?? 0, limit: r.limit ?? 0 } };
  } catch (e) {
    const kind = e instanceof ProviderError ? e.kind : "unavailable";
    console.error("[ai:provider]", kind, e instanceof Error ? e.message : "");
    await o.db.rpc("release_ai_usage", { p_event: r.event_id });
    await log("failed", null);
    return { ok: false, error: PROVIDER_MESSAGES[kind] ?? GENERIC };
  }
}
