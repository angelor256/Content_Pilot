"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSession } from "@/lib/auth/session";
import { fieldErrors } from "@/lib/auth/validation";
import { assetInputSchema, brandInputSchema, createBrandSchema, type BrandInput } from "./schema";
import { BUCKET, FONT_PAIRINGS } from "./constants";

export type ActionResult<T = object> =
  | ({ ok: true } & T)
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export interface AssetDTO {
  id: string;
  path: string;
  assetType: string;
  name: string;
  size: number;
  createdAt: string;
  url?: string;
}

const SIGNED_URL_TTL = 60 * 60;
const GENERIC = "Something went wrong. Please try again.";
const FORBIDDEN = "You don’t have permission to do that, or this brand no longer exists.";

/** Resolves the caller's workspace on the server — never trusted from the client. */
async function context() {
  if (!isSupabaseConfigured) return null;
  const session = await getSession();
  if (session.mode !== "live" || !session.workspace || !session.role) return null;
  return { supabase: await createClient(), workspaceId: session.workspace.id, role: session.role };
}
const NO_ACCOUNT = { ok: false as const, error: "Sign in to an account to manage brands." };
const canWrite = (role: string) => role === "owner" || role === "admin" || role === "editor";

export async function createBrand(input: { name: string; industry: string; description?: string }): Promise<ActionResult<{ brandId: string }>> {
  const ctx = await context();
  if (!ctx) return NO_ACCOUNT;
  if (!canWrite(ctx.role)) return { ok: false, error: "Viewers can’t create brands." };
  const parsed = createBrandSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };

  const { data, error } = await ctx.supabase
    .from("brands")
    .insert({
      workspace_id: ctx.workspaceId,
      name: parsed.data.name,
      industry: parsed.data.industry,
      description: parsed.data.description ?? null,
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("[brands:create]", error?.code, error?.message);
    if (error?.code === "54000") return { ok: false, error: "You’ve reached the limit of 5 brands for this workspace." };
    return { ok: false, error: GENERIC };
  }
  revalidatePath("/", "layout");
  return { ok: true, brandId: data.id };
}

export async function updateBrand(brandId: string, input: BrandInput): Promise<ActionResult> {
  const ctx = await context();
  if (!ctx) return NO_ACCOUNT;
  if (!canWrite(ctx.role)) return { ok: false, error: "Viewers can’t edit brands." };
  const parsed = brandInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;
  const pairing = FONT_PAIRINGS.find((f) => f.id === d.fontPairing)!;

  const { data, error } = await ctx.supabase
    .from("brands")
    .update({
      name: d.name,
      industry: d.industry,
      tagline: d.tagline ?? null,
      description: d.description ?? null,
      target_audience: d.audience ?? null,
      website: d.website ?? null,
      social_links: { instagram: d.instagram ?? null, facebook: d.facebook ?? null },
      products_services: d.productsServices ?? null,
      tone_of_voice: d.voice,
      voice_notes: d.voiceNotes ?? null,
      colors: { primary: d.primary, secondary: d.secondary, accent: d.accent, extra: d.extraColors },
      typography: { heading: pairing.heading, body: pairing.body },
      visual_style: d.visualStyle ?? null,
    })
    .eq("id", brandId)
    .eq("workspace_id", ctx.workspaceId)
    .select("id");
  if (error) {
    console.error("[brands:update]", error.code, error.message);
    return { ok: false, error: GENERIC };
  }
  if (!data?.length) return { ok: false, error: FORBIDDEN };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteBrand(brandId: string): Promise<ActionResult> {
  const ctx = await context();
  if (!ctx) return NO_ACCOUNT;
  if (ctx.role !== "owner" && ctx.role !== "admin") return { ok: false, error: "Only owners and admins can delete brands." };

  // Remove stored files first (best effort), then the row (assets rows cascade).
  const prefix = `${ctx.workspaceId}/${brandId}`;
  const { data: files } = await ctx.supabase.storage.from(BUCKET).list(prefix, { limit: 1000 });
  if (files?.length) await ctx.supabase.storage.from(BUCKET).remove(files.map((f) => `${prefix}/${f.name}`));

  const { data, error } = await ctx.supabase.from("brands").delete().eq("id", brandId).eq("workspace_id", ctx.workspaceId).select("id");
  if (error) {
    console.error("[brands:delete]", error.code, error.message);
    return { ok: false, error: GENERIC };
  }
  if (!data?.length) return { ok: false, error: FORBIDDEN };
  revalidatePath("/", "layout");
  return { ok: true };
}

async function signAssets(supabase: NonNullable<Awaited<ReturnType<typeof context>>>["supabase"], rows: { id: string; file_url: string; asset_type: string; metadata: unknown; created_at: string }[]): Promise<AssetDTO[]> {
  const urls = new Map<string, string>();
  if (rows.length) {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(rows.map((r) => r.file_url), SIGNED_URL_TTL);
    data?.forEach((u) => u.path && u.signedUrl && urls.set(u.path, u.signedUrl));
  }
  return rows.map((r) => {
    const m = (r.metadata && typeof r.metadata === "object" ? r.metadata : {}) as { name?: string; size?: number };
    return { id: r.id, path: r.file_url, assetType: r.asset_type, name: m.name ?? "image", size: m.size ?? 0, createdAt: r.created_at, url: urls.get(r.file_url) };
  });
}

export async function listAssets(brandId: string): Promise<ActionResult<{ assets: AssetDTO[] }>> {
  const ctx = await context();
  if (!ctx) return NO_ACCOUNT;
  if (!/^[0-9a-f-]{36}$/i.test(brandId)) return { ok: false, error: GENERIC };
  const { data, error } = await ctx.supabase
    .from("brand_assets")
    .select("id, file_url, asset_type, metadata, created_at")
    .eq("brand_id", brandId)
    .eq("workspace_id", ctx.workspaceId)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("[assets:list]", error.code, error.message);
    return { ok: false, error: "We couldn’t load your assets." };
  }
  return { ok: true, assets: await signAssets(ctx.supabase, data ?? []) };
}

/** Called after the browser has uploaded the file straight to Storage. Records it (and sets the logo). */
export async function registerAsset(input: unknown): Promise<ActionResult<{ asset: AssetDTO }>> {
  const ctx = await context();
  if (!ctx) return NO_ACCOUNT;
  if (!canWrite(ctx.role)) return { ok: false, error: "Viewers can’t upload assets." };
  const parsed = assetInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "That file isn’t valid." };
  const a = parsed.data;

  // The object must live under THIS workspace and brand — never a path chosen by the client elsewhere.
  const expected = new RegExp(`^${ctx.workspaceId}/${a.brandId}/[a-z0-9-]+\\.(png|jpg|webp)$`, "i");
  const cleanup = () => ctx.supabase.storage.from(BUCKET).remove([a.path]);
  if (!expected.test(a.path)) return { ok: false, error: "That file isn’t valid." };

  const { data, error } = await ctx.supabase
    .from("brand_assets")
    .insert({
      workspace_id: ctx.workspaceId,
      brand_id: a.brandId,
      asset_type: a.assetType,
      file_url: a.path,
      metadata: { name: a.name, size: a.size, mime: a.mime },
    })
    .select("id, file_url, asset_type, metadata, created_at")
    .single();
  if (error || !data) {
    console.error("[assets:register]", error?.code, error?.message);
    await cleanup();
    return { ok: false, error: error?.code === "54000" ? "This brand reached the limit of 100 assets." : GENERIC };
  }
  if (a.assetType === "logo") {
    const { error: logoErr } = await ctx.supabase.from("brands").update({ logo_url: a.path }).eq("id", a.brandId).eq("workspace_id", ctx.workspaceId);
    if (logoErr) console.error("[assets:logo]", logoErr.code, logoErr.message);
  }
  revalidatePath("/", "layout");
  const [asset] = await signAssets(ctx.supabase, [data]);
  return { ok: true, asset };
}

export async function setBrandLogo(brandId: string, assetId: string | null): Promise<ActionResult> {
  const ctx = await context();
  if (!ctx) return NO_ACCOUNT;
  if (!canWrite(ctx.role)) return { ok: false, error: "Viewers can’t edit brands." };
  let path: string | null = null;
  if (assetId) {
    const { data } = await ctx.supabase.from("brand_assets").select("file_url").eq("id", assetId).eq("brand_id", brandId).eq("workspace_id", ctx.workspaceId).maybeSingle();
    if (!data) return { ok: false, error: FORBIDDEN };
    path = data.file_url;
  }
  const { data, error } = await ctx.supabase.from("brands").update({ logo_url: path }).eq("id", brandId).eq("workspace_id", ctx.workspaceId).select("id");
  if (error) return { ok: false, error: GENERIC };
  if (!data?.length) return { ok: false, error: FORBIDDEN };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteAsset(assetId: string): Promise<ActionResult> {
  const ctx = await context();
  if (!ctx) return NO_ACCOUNT;
  if (!canWrite(ctx.role)) return { ok: false, error: "Viewers can’t delete assets." };
  const { data: row } = await ctx.supabase
    .from("brand_assets")
    .select("file_url, brand_id")
    .eq("id", assetId)
    .eq("workspace_id", ctx.workspaceId)
    .maybeSingle();
  if (!row) return { ok: false, error: FORBIDDEN };

  const { error } = await ctx.supabase.from("brand_assets").delete().eq("id", assetId).eq("workspace_id", ctx.workspaceId);
  if (error) {
    console.error("[assets:delete]", error.code, error.message);
    return { ok: false, error: GENERIC };
  }
  // If this was the logo, clear the reference so nothing points at a missing file.
  await ctx.supabase.from("brands").update({ logo_url: null }).eq("id", row.brand_id).eq("logo_url", row.file_url);
  await ctx.supabase.storage.from(BUCKET).remove([row.file_url]);
  revalidatePath("/", "layout");
  return { ok: true };
}
