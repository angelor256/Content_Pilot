"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSession } from "@/lib/auth/session";
import { rowToBrand, type BrandRow } from "@/lib/brand/mapper";
import { listBrands } from "@/lib/data/repository";
import { buildMessages } from "./prompts";
import { runWithCredit } from "./run";
import { getAiConfig, ProviderError, runStructuredChat } from "./provider";
import { sampleCaptions, sampleIdeas } from "./sample";
import { captionOutput, copyInput, draftInput, ideasOutput, JSON_SCHEMAS, rewriteOutput, type CopyData } from "./schema";

export type GenerateResult =
  | { ok: true; sample: boolean; result: CopyData; usage?: { used: number; limit: number } }
  | { ok: false; error: string };

const GENERIC = "Something went wrong. Please try again.";
const canWrite = (role: string) => role === "owner" || role === "admin" || role === "editor";

function parseOutput(kind: "caption" | "rewrite" | "ideas", json: unknown): CopyData | null {
  if (kind === "caption") {
    const r = captionOutput.safeParse(json);
    return r.success ? { kind, data: r.data } : null;
  }
  if (kind === "rewrite") {
    const r = rewriteOutput.safeParse(json);
    return r.success ? { kind, data: r.data } : null;
  }
  const r = ideasOutput.safeParse(json);
  return r.success ? { kind, data: r.data } : null;
}

/**
 * Generates marketing copy for the caller's brand.
 * - Public demo (no Supabase): ALWAYS sample output, so anonymous visitors can never spend the provider key.
 * - Signed in without a provider key: labelled sample output, no credit used.
 * - Signed in with a key: reserves a credit (role + quota + rate limit enforced in the database), calls the provider,
 *   validates the answer, and gives the credit back if the provider fails.
 */
export async function generateCopy(raw: unknown): Promise<GenerateResult> {
  const parsed = copyInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Check your input: " + (parsed.error.issues[0]?.message ?? "something is missing") + "." };
  const input = parsed.data;

  // ---- Demo mode: sample only ----
  if (!isSupabaseConfigured) {
    const brand = listBrands().find((b) => b.id === input.brandId) ?? listBrands()[0];
    return sampleFor(input, brand);
  }

  const session = await getSession();
  if (session.mode !== "live" || !session.workspace || !session.role) return { ok: false, error: "Sign in to use the AI Copywriter." };
  if (!canWrite(session.role)) return { ok: false, error: "Viewers can’t generate copy. Ask an editor or owner." };
  const workspaceId = session.workspace.id;
  const supabase = await createClient();

  if (!/^[0-9a-f-]{36}$/i.test(input.brandId)) return { ok: false, error: "Choose one of your brands first." };
  const { data: row } = await supabase.from("brands").select("*").eq("id", input.brandId).eq("workspace_id", workspaceId).maybeSingle();
  if (!row) return { ok: false, error: "That brand no longer exists." };
  const brand = rowToBrand(row as BrandRow);

  const cfg = getAiConfig();
  if (!cfg) return sampleFor(input, brand);

  const outcome = await runWithCredit({
    db: supabase,
    workspaceId,
    brandId: brand.id,
    kind: input.kind,
    model: cfg.model,
    promptText: input.kind === "caption" ? input.topic : input.kind === "rewrite" ? `${input.action}: ${input.text}` : (input.focus ?? ""),
    call: async () => {
      const json = await runStructuredChat(cfg, buildMessages(brand, input), `${input.kind}_result`, JSON_SCHEMAS[input.kind]);
      const result = parseOutput(input.kind, json);
      if (!result) throw new ProviderError("format", "schema mismatch");
      return result;
    },
    logResult: (r) => r.data,
  });
  if (!outcome.ok) return { ok: false, error: outcome.error };
  return { ok: true, sample: false, result: outcome.value, usage: outcome.usage };
}

function sampleFor(input: z.infer<typeof copyInput>, brand: Parameters<typeof sampleCaptions>[0]): GenerateResult {
  if (input.kind === "caption") return { ok: true, sample: true, result: { kind: "caption", data: sampleCaptions(brand, input) } };
  if (input.kind === "ideas") return { ok: true, sample: true, result: { kind: "ideas", data: sampleIdeas(brand, input) } };
  return { ok: false, error: "Rewriting needs a connected AI provider — it can’t be faked. Connect OPENAI_API_KEY to enable it." };
}

/* ---------------- Saved captions (content_items drafts) ---------------- */

export async function saveDraft(raw: unknown): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const parsed = draftInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "That caption can’t be saved: " + (parsed.error.issues[0]?.message ?? "invalid") + "." };
  if (!isSupabaseConfigured) return { ok: false, error: "Sign in to save captions." };
  const session = await getSession();
  if (session.mode !== "live" || !session.workspace || !session.role) return { ok: false, error: "Sign in to save captions." };
  if (!canWrite(session.role)) return { ok: false, error: "Viewers can’t save captions." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("content_items")
    .insert({ workspace_id: session.workspace.id, brand_id: parsed.data.brandId, platform: parsed.data.platform, caption: parsed.data.caption, status: "draft" })
    .select("id")
    .single();
  if (error || !data) {
    console.error("[drafts:save]", error?.code, error?.message);
    if (error?.code === "54000") return { ok: false, error: "You’ve reached the limit of 2,000 saved items." };
    return { ok: false, error: GENERIC };
  }
  revalidatePath("/copywriter");
  return { ok: true, id: data.id };
}

export async function deleteDraft(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!z.string().uuid().safeParse(id).success) return { ok: false, error: GENERIC };
  if (!isSupabaseConfigured) return { ok: false, error: "Sign in to manage saved captions." };
  const session = await getSession();
  if (session.mode !== "live" || !session.workspace || !session.role) return { ok: false, error: "Sign in to manage saved captions." };
  if (!canWrite(session.role)) return { ok: false, error: "Viewers can’t delete captions." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("content_items").delete().eq("id", id).eq("workspace_id", session.workspace.id).select("id");
  if (error) {
    console.error("[drafts:delete]", error.code, error.message);
    return { ok: false, error: GENERIC };
  }
  if (!data?.length) return { ok: false, error: "That caption no longer exists." };
  revalidatePath("/copywriter");
  return { ok: true };
}
