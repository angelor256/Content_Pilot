"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSession } from "@/lib/auth/session";
import { contentItemInput } from "./schema";

export type CalResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const GENERIC = "Something went wrong. Please try again.";
const NO_ACCOUNT = { ok: false as const, error: "Sign in to plan content." };
const canWrite = (role: string) => role === "owner" || role === "admin" || role === "editor";
const uuid = z.string().uuid();

async function context() {
  if (!isSupabaseConfigured) return null;
  const s = await getSession();
  if (s.mode !== "live" || !s.workspace || !s.role) return null;
  return { supabase: await createClient(), workspaceId: s.workspace.id, role: s.role };
}

const touch = () => {
  revalidatePath("/calendar");
  revalidatePath("/library");
  revalidatePath("/");
};

function mapError(code: string | undefined, message: string | undefined): string {
  console.error("[content-items]", code, message);
  if (code === "54000") return "You’ve reached the limit of 2,000 saved items.";
  if (code === "23503") return "That brand or design no longer exists.";
  if (code === "23514") return "Check the title, date and status of this piece.";
  return GENERIC;
}

const columns = (v: z.infer<typeof contentItemInput>) => ({
  brand_id: v.brandId,
  platform: v.platform,
  title: v.title,
  caption: v.caption || null,
  design_id: v.designId,
  status: v.status,
  scheduled_at: v.scheduledAt,
});

export async function createContentItem(raw: unknown): Promise<CalResult<{ id: string }>> {
  const ctx = await context();
  if (!ctx) return NO_ACCOUNT;
  if (!canWrite(ctx.role)) return { ok: false, error: "Viewers can’t plan content." };
  const p = contentItemInput.safeParse(raw);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? GENERIC };
  const { data, error } = await ctx.supabase.from("content_items").insert({ ...columns(p.data), workspace_id: ctx.workspaceId }).select("id").single();
  if (error || !data) return { ok: false, error: mapError(error?.code, error?.message) };
  touch();
  return { ok: true, id: data.id };
}

export async function updateContentItem(id: string, raw: unknown): Promise<CalResult> {
  const ctx = await context();
  if (!ctx) return NO_ACCOUNT;
  if (!canWrite(ctx.role)) return { ok: false, error: "Viewers can’t edit content." };
  if (!uuid.safeParse(id).success) return { ok: false, error: GENERIC };
  const p = contentItemInput.safeParse(raw);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? GENERIC };
  const { data, error } = await ctx.supabase.from("content_items").update(columns(p.data)).eq("id", id).eq("workspace_id", ctx.workspaceId).select("id");
  if (error) return { ok: false, error: mapError(error.code, error.message) };
  if (!data?.length) return { ok: false, error: "That piece no longer exists, or you can’t edit it." };
  touch();
  return { ok: true };
}

const moveInput = z.object({
  scheduledAt: z.string().refine((s) => !Number.isNaN(Date.parse(s)) && new Date(s).getUTCFullYear() >= 2020 && new Date(s).getUTCFullYear() <= 2099).nullable(),
});

/** Drag & drop: only the date changes. Dropping an undated draft on a day schedules it; clearing the date returns it to drafts. */
export async function moveContentItem(id: string, scheduledAt: string | null): Promise<CalResult<{ status: "draft" | "ready" | "scheduled" }>> {
  const ctx = await context();
  if (!ctx) return NO_ACCOUNT;
  if (!canWrite(ctx.role)) return { ok: false, error: "Viewers can’t move content." };
  if (!uuid.safeParse(id).success || !moveInput.safeParse({ scheduledAt }).success) return { ok: false, error: GENERIC };

  const { data: cur, error: readErr } = await ctx.supabase.from("content_items").select("status").eq("id", id).eq("workspace_id", ctx.workspaceId).maybeSingle();
  if (readErr || !cur) return { ok: false, error: "That piece no longer exists." };
  const status = scheduledAt === null ? (cur.status === "scheduled" ? "draft" : cur.status) : cur.status === "draft" ? "scheduled" : cur.status;
  if (status === "published") return { ok: false, error: "Published pieces can’t be moved." };

  const { error } = await ctx.supabase.from("content_items").update({ scheduled_at: scheduledAt, status }).eq("id", id).eq("workspace_id", ctx.workspaceId);
  if (error) return { ok: false, error: mapError(error.code, error.message) };
  touch();
  return { ok: true, status };
}

export async function deleteContentItem(id: string): Promise<CalResult> {
  const ctx = await context();
  if (!ctx) return NO_ACCOUNT;
  if (!canWrite(ctx.role)) return { ok: false, error: "Viewers can’t delete content." };
  if (!uuid.safeParse(id).success) return { ok: false, error: GENERIC };
  const { data, error } = await ctx.supabase.from("content_items").delete().eq("id", id).eq("workspace_id", ctx.workspaceId).select("id");
  if (error) return { ok: false, error: mapError(error.code, error.message) };
  if (!data?.length) return { ok: false, error: "That piece no longer exists." };
  touch();
  return { ok: true };
}
