"use client";

import { createBrowserSupabase } from "@/lib/supabase/browser";
import { registerAsset, type ActionResult, type AssetDTO } from "./actions";
import { ASSET_MAX_BYTES, ASSET_MIME_EXT, BUCKET, type AssetType } from "./constants";

/** Validates in the browser for fast feedback — Storage policies and the bucket enforce the same rules server-side. */
export function validateImage(file: File): string | null {
  if (!ASSET_MIME_EXT[file.type]) return "Use a PNG, JPG or WebP image.";
  if (file.size > ASSET_MAX_BYTES) return "Images can be up to 5 MB.";
  if (file.size === 0) return "That file is empty.";
  return null;
}

/** Uploads straight to the private bucket (as the signed-in user), then records it via a server action. */
export async function uploadBrandAsset(args: {
  workspaceId: string;
  brandId: string;
  file: File;
  assetType: Exclude<AssetType, "generated">;
}): Promise<ActionResult<{ asset: AssetDTO }>> {
  const problem = validateImage(args.file);
  if (problem) return { ok: false, error: problem };

  // Extension comes from the validated MIME type, never from the user's filename.
  const ext = ASSET_MIME_EXT[args.file.type];
  const path = `${args.workspaceId}/${args.brandId}/${crypto.randomUUID()}.${ext}`;
  const supabase = createBrowserSupabase();
  const { error } = await supabase.storage.from(BUCKET).upload(path, args.file, {
    contentType: args.file.type,
    upsert: false,
    cacheControl: "3600",
  });
  if (error) {
    console.error("[upload]", error.message);
    return { ok: false, error: "The upload didn’t go through. Check your connection and permissions, then try again." };
  }
  return registerAsset({
    brandId: args.brandId,
    path,
    assetType: args.assetType,
    name: args.file.name.slice(0, 120),
    size: args.file.size,
    mime: args.file.type,
  });
}
