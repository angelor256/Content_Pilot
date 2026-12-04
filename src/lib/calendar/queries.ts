import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ContentItemDTO } from "./schema";

const COLUMNS = "id, brand_id, platform, title, caption, design_id, status, scheduled_at, created_at";

interface Row {
  id: string;
  brand_id: string;
  platform: "instagram" | "facebook";
  title: string | null;
  caption: string | null;
  design_id: string | null;
  status: ContentItemDTO["status"];
  scheduled_at: string | null;
  created_at: string;
}

const toDTO = (r: Row): ContentItemDTO => ({
  id: r.id,
  brandId: r.brand_id,
  platform: r.platform,
  title: r.title ?? "",
  caption: r.caption,
  designId: r.design_id,
  status: r.status,
  scheduledAt: r.scheduled_at,
  createdAt: r.created_at,
});

/** Items scheduled in [from, to) plus every undated item (the "unscheduled" tray). */
export async function listCalendarItems(workspaceId: string, from: Date, to: Date): Promise<{ scheduled: ContentItemDTO[]; unscheduled: ContentItemDTO[] }> {
  const supabase = await createClient();
  const [scheduled, unscheduled] = await Promise.all([
    supabase.from("content_items").select(COLUMNS).eq("workspace_id", workspaceId).gte("scheduled_at", from.toISOString()).lt("scheduled_at", to.toISOString()).order("scheduled_at", { ascending: true }).limit(500),
    supabase.from("content_items").select(COLUMNS).eq("workspace_id", workspaceId).is("scheduled_at", null).order("created_at", { ascending: false }).limit(100),
  ]);
  for (const r of [scheduled, unscheduled]) if (r.error) console.error("[calendar:list]", r.error.code, r.error.message);
  return { scheduled: ((scheduled.data ?? []) as Row[]).map(toDTO), unscheduled: ((unscheduled.data ?? []) as Row[]).map(toDTO) };
}

/** All items with text content, newest first (Library → Captions). */
export async function listCaptionItems(workspaceId: string, limit = 200): Promise<ContentItemDTO[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("content_items").select(COLUMNS).eq("workspace_id", workspaceId).not("caption", "is", null).order("created_at", { ascending: false }).limit(limit);
  if (error) console.error("[library:captions]", error.code, error.message);
  return ((data ?? []) as Row[]).map(toDTO);
}

/** Next scheduled/ready pieces for the Overview "Up next". */
export async function listUpcoming(workspaceId: string, limit = 8): Promise<ContentItemDTO[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("content_items")
    .select(COLUMNS)
    .eq("workspace_id", workspaceId)
    .in("status", ["scheduled", "ready"])
    .gte("scheduled_at", new Date(Date.now() - 3 * 3600_000).toISOString())
    .order("scheduled_at", { ascending: true })
    .limit(limit);
  if (error) console.error("[calendar:upcoming]", error.code, error.message);
  return ((data ?? []) as Row[]).map(toDTO);
}
