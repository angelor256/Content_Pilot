"use client";

import { ImagePlus, Trash2, Upload } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { deleteAsset, listAssets, setBrandLogo, type AssetDTO } from "@/lib/brand/actions";
import { ASSET_TYPES } from "@/lib/brand/constants";
import { uploadBrandAsset } from "@/lib/brand/upload";
import { Button } from "@/components/ui/button";

type UploadType = Exclude<(typeof ASSET_TYPES)[number]["id"], never>;

const prettySize = (b: number) => (b > 1_000_000 ? `${(b / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1000))} KB`);

export function AssetLibrary({ brandId, workspaceId, canEdit }: { brandId: string; workspaceId: string; canEdit: boolean }) {
  const [assets, setAssets] = useState<AssetDTO[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | UploadType>("all");
  const [uploadType, setUploadType] = useState<UploadType>("product");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setError(null);
    const res = await listAssets(brandId);
    if (res.ok) setAssets(res.assets);
    else { setError(res.error); setAssets([]); }
  }, [brandId]);

  useEffect(() => {
    setAssets(null);
    void load();
  }, [load]);

  async function upload(files: FileList | File[]) {
    const list = Array.from(files);
    if (!list.length) return;
    setBusy(true); setError(null); setNotice(null);
    let done = 0;
    for (const file of list) {
      const res = await uploadBrandAsset({ workspaceId, brandId, file, assetType: uploadType });
      if (!res.ok) { setError(`${file.name}: ${res.error}`); break; }
      setAssets((prev) => [res.asset, ...(prev ?? [])]);
      done++;
    }
    if (done) setNotice(done === 1 ? "Image uploaded." : `${done} images uploaded.`);
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  async function remove(id: string) {
    setConfirmId(null); setError(null); setNotice(null);
    const res = await deleteAsset(id);
    if (!res.ok) return setError(res.error);
    setAssets((prev) => prev?.filter((a) => a.id !== id) ?? null);
    setNotice("Asset deleted.");
  }

  async function chooseLogo(id: string) {
    setError(null); setNotice(null);
    const res = await setBrandLogo(brandId, id);
    setNotice(res.ok ? "Logo updated." : null);
    if (!res.ok) setError(res.error);
  }

  const shown = (assets ?? []).filter((a) => filter === "all" || a.assetType === filter);

  return (
    <div>
      {canEdit && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); void upload(e.dataTransfer.files); }}
          className={cn("rounded-[var(--radius-lg)] border border-dashed p-6 text-center transition-colors", dragging ? "border-navy bg-coral-tint" : "border-line-strong bg-canvas")}
        >
          <span className="mx-auto mb-3 inline-flex size-11 items-center justify-center rounded-full bg-sand text-navy"><ImagePlus className="size-5" aria-hidden /></span>
          <p className="text-sm font-medium text-navy">Drop images here or choose files</p>
          <p className="mt-1 text-xs text-ink-muted">PNG, JPG or WebP · up to 5 MB each</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <label className="sr-only" htmlFor="asset-type">Asset type</label>
            <select id="asset-type" value={uploadType} onChange={(e) => setUploadType(e.target.value as UploadType)} className="h-10 rounded-[var(--radius-md)] bg-paper px-3 text-sm text-navy ring-1 ring-line-strong focus:outline-none focus:ring-2 focus:ring-navy">
              {ASSET_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
            <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={(e) => e.target.files && void upload(e.target.files)} />
            <Button variant="primary" disabled={busy} onClick={() => input.current?.click()}>
              <Upload className="size-4" aria-hidden /> {busy ? "Uploading…" : "Choose files"}
            </Button>
          </div>
          {uploadType === "logo" && <p className="mt-3 text-xs text-ink-muted">A logo you upload here becomes the brand’s active logo.</p>}
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter assets">
        {[{ id: "all", label: "All" }, ...ASSET_TYPES].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={filter === t.id}
            onClick={() => setFilter(t.id as "all" | UploadType)}
            className={cn("rounded-full px-3 py-1.5 text-xs font-medium transition-colors", filter === t.id ? "bg-navy text-canvas" : "bg-sand-soft text-ink-soft hover:bg-sand")}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div aria-live="polite" className="mt-3 min-h-5 text-sm">
        {error && <p role="alert" className="text-coral-deep">{error}</p>}
        {notice && !error && <p className="text-ok">{notice}</p>}
      </div>

      {assets === null ? (
        <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Loading assets">
          {[0, 1, 2].map((i) => <li key={i} className="aspect-square animate-pulse rounded-[var(--radius-md)] bg-sand-soft" />)}
        </ul>
      ) : shown.length === 0 ? (
        <p className="rounded-[var(--radius-md)] bg-sand-soft px-4 py-8 text-center text-sm text-ink-muted">
          {assets.length === 0 ? "No assets yet. Upload logos, product photos and backgrounds to reuse them in your designs." : "Nothing in this category yet."}
        </p>
      ) : (
        <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {shown.map((a) => (
            <li key={a.id} className="group relative overflow-hidden rounded-[var(--radius-md)] bg-sand-soft ring-1 ring-line">
              <div className="aspect-square">
                {a.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.url} alt={a.name} loading="lazy" className="size-full object-cover" />
                ) : (
                  <div className="flex size-full items-center justify-center text-xs text-ink-muted">Preview unavailable</div>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 bg-paper px-2.5 py-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-navy" title={a.name}>{a.name}</p>
                  <p className="text-[11px] text-ink-muted">{ASSET_TYPES.find((t) => t.id === a.assetType)?.label ?? a.assetType} · {prettySize(a.size)}</p>
                </div>
              </div>
              {canEdit && (
                <div className="absolute inset-x-2 top-2 flex justify-between gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                  {a.assetType === "logo" ? (
                    <button type="button" onClick={() => void chooseLogo(a.id)} className="rounded-full bg-paper/95 px-2.5 py-1 text-[11px] font-medium text-navy shadow-soft hover:bg-paper">Use as logo</button>
                  ) : <span />}
                  {confirmId === a.id ? (
                    <button type="button" onClick={() => void remove(a.id)} className="rounded-full bg-coral-deep px-2.5 py-1 text-[11px] font-medium text-white shadow-soft">Confirm delete</button>
                  ) : (
                    <button type="button" aria-label={`Delete ${a.name}`} onClick={() => setConfirmId(a.id)} className="inline-flex size-7 items-center justify-center rounded-full bg-paper/95 text-navy shadow-soft hover:text-coral-deep">
                      <Trash2 className="size-3.5" aria-hidden />
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
