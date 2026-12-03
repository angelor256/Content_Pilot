"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSession } from "@/lib/auth/session";
import { documentSchema, imagePaths } from "./document";
import { MAX_CANVAS, MIN_CANVAS, FORMAT_IDS } from "./formats";

export type StudioResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const GENERIC = "Something went wrong. Please try again.";
const canWrite = (role: string) => role === "owner" || role === "admin" || role === "editor";
const uuid = z.string().uuid();

async function context() {
  if (!isSupabaseConfigured) return null;
  const s = await getSession();
  if (s.mode !== "live" || !s.workspace || !s.role) return null;
  return { supabase: await createClient(), workspaceId: s.workspace.id, role: s.role };
}
const NO_ACCOUNT = { ok: false as const, error: "Sign in to an account to save designs." };

const saveSchema = z.object({
  id: uuid.optional(),
  brandId: uuid.nullable(),
  title: z.string().trim().min(1, "Give your design a name.").max(120),
  format: z.enum(FORMAT_IDS),
  width: z.number().int().min(MIN_CANVAS).max(MAX_CANVAS),
  height: z.number().int().min(MIN_CANVAS).max(MAX_CANVAS),
  document: documentSchema,
});

/** Creates or updates a design. Workspace comes from the session; every image must live in this workspace's folder. */
export async function saveDesign(input: unknown): Promise<StudioResult<{ id: string; updatedAt: string }>> {
  const ctx = await context();
  if (!ctx) return NO_ACCOUNT;
  if (!canWrite(ctx.role)) return { ok: false, error: "Viewers can’t save designs." };
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "This design isn’t valid." };
  const d = parsed.data;

  const prefix = `${ctx.workspaceId}/`;
  if (imagePaths(d.document).some((p) => !p.startsWith(prefix) || p.includes(".."))) {
    return { ok: false, error: "This design uses an image that isn’t part of your workspace." };
  }

  const row = {
    brand_id: d.brandId,
    title: d.title,
    format: d.format,
    canvas_width: d.width,
    canvas_height: d.height,
    document: d.document,
  };
  const q = d.id
    ? ctx.supabase.from("designs").update(row).eq("id", d.id).eq("workspace_id", ctx.workspaceId)
    : ctx.supabase.from("designs").insert({ ...row, workspace_id: ctx.workspaceId });
  const { data, error } = await q.select("id, updated_at").maybeSingle();
  if (error) {
    console.error("[designs:save]", error.code, error.message);
    if (error.code === "54000") return { ok: false, error: "You’ve reached the limit of 500 designs for this workspace." };
    if (error.code === "23514") return { ok: false, error: "This design is too large to save. Remove some layers and try again." };
    return { ok: false, error: GENERIC };
  }
  if (!data) return { ok: false, error: "This design no longer exists, or you don’t have permission to edit it." };
  revalidatePath("/content-studio");
  revalidatePath("/");
  return { ok: true, id: data.id, updatedAt: data.updated_at };
}

export async function deleteDesign(id: string): Promise<StudioResult> {
  const ctx = await context();
  if (!ctx) return NO_ACCOUNT;
  if (!canWrite(ctx.role)) return { ok: false, error: "Viewers can’t delete designs." };
  if (!uuid.safeParse(id).success) return { ok: false, error: GENERIC };
  const { data, error } = await ctx.supabase.from("designs").delete().eq("id", id).eq("workspace_id", ctx.workspaceId).select("id");
  if (error) {
    console.error("[designs:delete]", error.code, error.message);
    return { ok: false, error: GENERIC };
  }
  if (!data?.length) return { ok: false, error: "That design no longer exists, or you don’t have permission to delete it." };
  revalidatePath("/content-studio");
  revalidatePath("/");
  return { ok: true };
}

export async function duplicateDesign(id: string): Promise<StudioResult<{ id: string }>> {
  const ctx = await context();
  if (!ctx) return NO_ACCOUNT;
  if (!canWrite(ctx.role)) return { ok: false, error: "Viewers can’t duplicate designs." };
  if (!uuid.safeParse(id).success) return { ok: false, error: GENERIC };
  const { data: src, error } = await ctx.supabase
    .from("designs")
    .select("brand_id, title, format, canvas_width, canvas_height, document")
    .eq("id", id)
    .eq("workspace_id", ctx.workspaceId)
    .maybeSingle();
  if (error || !src) return { ok: false, error: "That design no longer exists." };
  const { data, error: insErr } = await ctx.supabase
    .from("designs")
    .insert({ ...src, title: `${src.title} (copy)`.slice(0, 120), workspace_id: ctx.workspaceId })
    .select("id")
    .single();
  if (insErr || !data) {
    console.error("[designs:duplicate]", insErr?.code, insErr?.message);
    if (insErr?.code === "54000") return { ok: false, error: "You’ve reached the limit of 500 designs for this workspace." };
    return { ok: false, error: GENERIC };
  }
  revalidatePath("/content-studio");
  return { ok: true, id: data.id };
}
