import "server-only";
import { createClient } from "@/lib/supabase/server";

export interface AiUsage {
  used: number;
  limit: number;
  plan: string;
}

/** Monthly AI usage for the workspace. Returns null when it can't be read (e.g. migration 0004 not applied yet). */
export async function getAiUsage(workspaceId: string): Promise<AiUsage | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("ai_usage_summary", { p_workspace: workspaceId });
  if (error || !data) {
    if (error) console.error("[ai:usage]", error.code, error.message);
    return null;
  }
  const d = data as Partial<AiUsage>;
  return typeof d.used === "number" && typeof d.limit === "number" ? { used: d.used, limit: d.limit, plan: String(d.plan ?? "") } : null;
}

export interface DraftDTO {
  id: string;
  brandId: string;
  platform: "instagram" | "facebook";
  caption: string;
  createdAt: string;
}

export async function listDrafts(workspaceId: string, limit = 50): Promise<DraftDTO[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("content_items")
    .select("id, brand_id, platform, caption, created_at")
    .eq("workspace_id", workspaceId)
    .eq("status", "draft")
    .not("caption", "is", null)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error || !data) {
    if (error) console.error("[drafts:list]", error.code, error.message);
    return [];
  }
  return data.map((r) => ({ id: r.id, brandId: r.brand_id, platform: r.platform, caption: r.caption ?? "", createdAt: r.created_at }));
}
