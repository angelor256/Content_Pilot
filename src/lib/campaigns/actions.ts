"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSession } from "@/lib/auth/session";
import { rowToBrand, type BrandRow } from "@/lib/brand/mapper";
import { runWithCredit } from "@/lib/ai/run";
import { getAiConfig, ProviderError, runStructuredChat } from "@/lib/ai/provider";
import { buildPlanMessages, endDayKey, mergeAiPieces, planSkeleton } from "./plan";
import { AI_PLAN_JSON_SCHEMA, CAMPAIGN_STATUSES, aiPlanOutput, createInput, planInput, type PlanPiece } from "./schema";

export type PlanResult =
  | { ok: true; /** true = deterministic starter plan (no AI wrote it) */ starter: boolean; pieces: PlanPiece[]; usage?: { used: number; limit: number } }
  | { ok: false; error: string };

const GENERIC = "Something went wrong. Please try again.";
const canWrite = (role: string) => role === "owner" || role === "admin" || role === "editor";
const uuid = z.string().uuid();

async function liveContext() {
  if (!isSupabaseConfigured) return null;
  const s = await getSession();
  if (s.mode !== "live" || !s.workspace || !s.role) return null;
  return { supabase: await createClient(), workspaceId: s.workspace.id, role: s.role };
}

/**
 * Builds the campaign plan (nothing is saved). Structure always comes from the deterministic skeleton.
 * The public demo never calls the provider. Without a provider key, or when the AI step isn't possible,
 * the user gets the labelled starter plan.
 */
export async function planCampaign(raw: unknown): Promise<PlanResult> {
  const p = planInput.safeParse(raw);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? GENERIC };
  const input = p.data;
  const skeleton = planSkeleton(input);

  if (!isSupabaseConfigured) return { ok: true, starter: true, pieces: skeleton };
  const ctx = await liveContext();
  if (!ctx) return { ok: false, error: "Sign in to plan campaigns." };
  if (!canWrite(ctx.role)) return { ok: false, error: "Viewers can’t plan campaigns. Ask an editor or owner." };
  if (!uuid.safeParse(input.brandId).success) return { ok: false, error: "Choose one of your brands first." };
  const { data: row } = await ctx.supabase.from("brands").select("*").eq("id", input.brandId).eq("workspace_id", ctx.workspaceId).maybeSingle();
  if (!row) return { ok: false, error: "That brand no longer exists." };
  const brand = rowToBrand(row as BrandRow);

  const cfg = getAiConfig();
  if (!cfg) return { ok: true, starter: true, pieces: skeleton };

  const out = await runWithCredit({
    db: ctx.supabase,
    workspaceId: ctx.workspaceId,
    brandId: brand.id,
    kind: "campaign",
    model: cfg.model,
    promptText: `${input.name}: ${input.idea}`,
    call: async () => {
      const json = await runStructuredChat(cfg, buildPlanMessages(brand, input, skeleton, input.language), "campaign_plan", AI_PLAN_JSON_SCHEMA);
      const parsed = aiPlanOutput.safeParse(json);
      const merged = parsed.success ? mergeAiPieces(skeleton, parsed.data.pieces) : null;
      if (!merged) throw new ProviderError("format", "plan mismatch");
      return merged;
    },
    logResult: (v) => ({ pieces: v.length }),
  });
  if (!out.ok) return { ok: false, error: out.error };
  return { ok: true, starter: false, pieces: out.value, usage: out.usage };
}

export type SaveResult = { ok: true; id: string } | { ok: false; error: string };

/** Saves the (possibly edited) plan: one campaign + its pieces as draft items on the calendar. Rolls the campaign back if the pieces can't be saved. */
export async function createCampaign(raw: unknown): Promise<SaveResult> {
  const ctx = await liveContext();
  if (!ctx) return { ok: false, error: "Sign in to save campaigns." };
  if (!canWrite(ctx.role)) return { ok: false, error: "Viewers can’t create campaigns." };
  const p = createInput.safeParse(raw);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? GENERIC };
  const v = p.data;
  if (!uuid.safeParse(v.brandId).success) return { ok: false, error: "Choose one of your brands first." };

  const { data: camp, error } = await ctx.supabase
    .from("campaigns")
    .insert({
      workspace_id: ctx.workspaceId, brand_id: v.brandId, name: v.name, idea: v.idea || null, objective: v.objective, audience: v.audience || null,
      platforms: v.platforms, start_date: v.startDate, end_date: endDayKey(v.startDate, v.durationDays), status: "planned",
    })
    .select("id")
    .single();
  if (error || !camp) {
    console.error("[campaigns:create]", error?.code, error?.message);
    if (error?.code === "54000") return { ok: false, error: "You’ve reached the limit of 50 campaigns. Delete one to add another." };
    if (error?.code === "23503") return { ok: false, error: "That brand no longer exists." };
    return { ok: false, error: GENERIC };
  }
  const { error: itemsErr } = await ctx.supabase.from("content_items").insert(
    v.pieces.map((pc) => ({
      workspace_id: ctx.workspaceId, brand_id: v.brandId, campaign_id: camp.id, platform: pc.platform, title: pc.title,
      caption: pc.caption || null, status: "draft" as const, scheduled_at: pc.scheduledAt,
    })),
  );
  if (itemsErr) {
    console.error("[campaigns:pieces]", itemsErr.code, itemsErr.message);
    await ctx.supabase.from("campaigns").delete().eq("id", camp.id).eq("workspace_id", ctx.workspaceId);
    if (itemsErr.code === "54000") return { ok: false, error: "That would go over your saved-item limit (2,000). Delete some pieces first." };
    return { ok: false, error: "We couldn’t save the pieces, so nothing was created. Please try again." };
  }
  for (const path of ["/campaigns", "/calendar", "/library", "/"]) revalidatePath(path);
  return { ok: true, id: camp.id };
}

export async function setCampaignStatus(id: string, status: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const ctx = await liveContext();
  if (!ctx) return { ok: false, error: "Sign in to manage campaigns." };
  if (!canWrite(ctx.role)) return { ok: false, error: "Viewers can’t edit campaigns." };
  if (!uuid.safeParse(id).success || !(CAMPAIGN_STATUSES as readonly string[]).includes(status)) return { ok: false, error: GENERIC };
  const { data, error } = await ctx.supabase.from("campaigns").update({ status }).eq("id", id).eq("workspace_id", ctx.workspaceId).select("id");
  if (error) { console.error("[campaigns:status]", error.code, error.message); return { ok: false, error: GENERIC }; }
  if (!data?.length) return { ok: false, error: "That campaign no longer exists." };
  revalidatePath("/campaigns"); revalidatePath(`/campaigns/${id}`); revalidatePath("/");
  return { ok: true };
}

/** Deletes a campaign. Its pieces are kept (unlinked) unless deletePieces is true. */
export async function deleteCampaign(id: string, deletePieces: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  const ctx = await liveContext();
  if (!ctx) return { ok: false, error: "Sign in to manage campaigns." };
  if (!canWrite(ctx.role)) return { ok: false, error: "Viewers can’t delete campaigns." };
  if (!uuid.safeParse(id).success) return { ok: false, error: GENERIC };
  if (deletePieces) {
    const { error } = await ctx.supabase.from("content_items").delete().eq("campaign_id", id).eq("workspace_id", ctx.workspaceId).neq("status", "published");
    if (error) { console.error("[campaigns:delete-pieces]", error.code, error.message); return { ok: false, error: GENERIC }; }
  }
  const { data, error } = await ctx.supabase.from("campaigns").delete().eq("id", id).eq("workspace_id", ctx.workspaceId).select("id");
  if (error) { console.error("[campaigns:delete]", error.code, error.message); return { ok: false, error: GENERIC }; }
  if (!data?.length) return { ok: false, error: "That campaign no longer exists." };
  for (const path of ["/campaigns", "/calendar", "/library", "/"]) revalidatePath(path);
  return { ok: true };
}

