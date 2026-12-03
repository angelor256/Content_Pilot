import "server-only";
import { createClient } from "@/lib/supabase/server";
import { BUCKET } from "./constants";
import { rowToBrand, type BrandRow } from "./mapper";
import type { Brand } from "@/lib/types";

const SIGNED_URL_TTL = 60 * 60; // 1 hour

/** All brands of a workspace (RLS also enforces membership), with signed logo URLs. */
export async function getWorkspaceBrands(workspaceId: string): Promise<Brand[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("brands")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: true });
  if (error || !data) {
    console.error("[brands:list]", error?.code, error?.message);
    return [];
  }
  const rows = data as BrandRow[];
  const paths = rows.map((r) => r.logo_url).filter((p): p is string => !!p);
  const signed = new Map<string, string>();
  if (paths.length) {
    const { data: urls } = await supabase.storage.from(BUCKET).createSignedUrls(paths, SIGNED_URL_TTL);
    urls?.forEach((u) => u.path && u.signedUrl && signed.set(u.path, u.signedUrl));
  }
  return rows.map((r) => rowToBrand(r, r.logo_url ? signed.get(r.logo_url) : undefined));
}
