import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ContentItemDTO } from "@/lib/calendar/schema";
import type { CampaignDTO, PlanPlatform } from "./schema";

interface Row {
  id: string; brand_id: string; name: string; idea: string | null; objective: string | null; audience: string | null;
  status: CampaignDTO["status"]; start_date: string | null; end_date: string | null; platforms: PlanPlatform[] | null;
}
const COLS = "id, brand_id, name, idea, objective, audience, status, start_date, end_date, platforms";
const READY = new Set(["ready", "scheduled", "published"]);

const toDTO = (r: Row, total = 0, ready = 0): CampaignDTO => ({
  id: r.id, brandId: r.brand_id, name: r.name, idea: r.idea, objective: r.objective, audience: r.audience, status: r.status,
  startDate: r.start_date, endDate: r.end_date, platforms: r.platforms?.length ? r.platforms : ["instagram"], total, ready,
});

export async function listCampaigns(workspaceId: string): Promise<CampaignDTO[]> {
  const supabase = await createClient();
  const [c, items] = await Promise.all([
    supabase.from("campaigns").select(COLS).eq("workspace_id", workspaceId).order("created_at", { ascending: false }).limit(100),
    supabase.from("content_items").select("campaign_id, status").eq("workspace_id", workspaceId).not("campaign_id", "is", null).limit(2000),
  ]);
  if (c.error) console.error("[campaigns:list]", c.error.code, c.error.message);
  const counts = new Map<string, { total: number; ready: number }>();
  for (const it of (items.data ?? []) as { campaign_id: string; status: string }[]) {
    const e = counts.get(it.campaign_id) ?? { total: 0, ready: 0 };
    e.total++;
    if (READY.has(it.status)) e.ready++;
    counts.set(it.campaign_id, e);
  }
  return ((c.data ?? []) as Row[]).map((r) => toDTO(r, counts.get(r.id)?.total ?? 0, counts.get(r.id)?.ready ?? 0));
}

export async function getCampaign(workspaceId: string, id: string): Promise<{ campaign: CampaignDTO; pieces: ContentItemDTO[] } | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("campaigns").select(COLS).eq("id", id).eq("workspace_id", workspaceId).maybeSingle();
  if (!data) return null;
  const { data: items, error } = await supabase
    .from("content_items")
    .select("id, brand_id, platform, title, caption, design_id, status, scheduled_at, created_at")
    .eq("workspace_id", workspaceId).eq("campaign_id", id).order("scheduled_at", { ascending: true, nullsFirst: false }).limit(200);
  if (error) console.error("[campaigns:get]", error.code, error.message);
  const pieces: ContentItemDTO[] = ((items ?? []) as Record<string, string | null>[]).map((r) => ({
    id: r.id as string, brandId: r.brand_id as string, platform: r.platform as "instagram" | "facebook", title: r.title ?? "", caption: r.caption,
    designId: r.design_id, status: r.status as ContentItemDTO["status"], scheduledAt: r.scheduled_at, createdAt: r.created_at as string,
  }));
  return { campaign: toDTO(data as Row, pieces.length, pieces.filter((p) => READY.has(p.status)).length), pieces };
}
