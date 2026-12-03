import "server-only";
import { createClient } from "@/lib/supabase/server";
import { BUCKET } from "@/lib/brand/constants";
import { imagePaths, parseDocument } from "./document";
import type { DesignDTO } from "./types";

const TTL = 60 * 60;
const COLUMNS = "id, brand_id, title, format, canvas_width, canvas_height, document, updated_at";

interface Row {
  id: string;
  brand_id: string | null;
  title: string;
  format: string;
  canvas_width: number;
  canvas_height: number;
  document: unknown;
  updated_at: string;
}

async function toDTOs(rows: Row[]): Promise<DesignDTO[]> {
  const supabase = await createClient();
  const parsed = rows
    .map((r) => ({ r, doc: parseDocument(r.document) }))
    .filter((x): x is { r: Row; doc: NonNullable<ReturnType<typeof parseDocument>> } => {
      if (!x.doc) console.error("[designs] invalid document skipped", x.r.id);
      return !!x.doc;
    });
  const paths = [...new Set(parsed.flatMap((x) => imagePaths(x.doc)))];
  const signed = new Map<string, string>();
  if (paths.length) {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, TTL);
    data?.forEach((u) => u.path && u.signedUrl && signed.set(u.path, u.signedUrl));
  }
  return parsed.map(({ r, doc }) => ({
    id: r.id,
    brandId: r.brand_id,
    title: r.title,
    format: r.format,
    width: r.canvas_width,
    height: r.canvas_height,
    document: doc,
    updatedAt: r.updated_at,
    imageUrls: Object.fromEntries(imagePaths(doc).flatMap((p) => (signed.has(p) ? [[p, signed.get(p)!]] : []))),
  }));
}

/** Most recently edited designs of a workspace (RLS also enforces membership). */
export async function listDesigns(workspaceId: string, opts: { brandId?: string; limit?: number } = {}): Promise<DesignDTO[]> {
  const supabase = await createClient();
  let q = supabase.from("designs").select(COLUMNS).eq("workspace_id", workspaceId).order("updated_at", { ascending: false }).limit(opts.limit ?? 60);
  if (opts.brandId) q = q.eq("brand_id", opts.brandId);
  const { data, error } = await q;
  if (error || !data) {
    console.error("[designs:list]", error?.code, error?.message);
    return [];
  }
  return toDTOs(data as Row[]);
}

export async function getDesign(workspaceId: string, id: string): Promise<DesignDTO | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("designs").select(COLUMNS).eq("workspace_id", workspaceId).eq("id", id).maybeSingle();
  if (error) console.error("[designs:get]", error.code, error.message);
  if (!data) return null;
  return (await toDTOs([data as Row]))[0] ?? null;
}
