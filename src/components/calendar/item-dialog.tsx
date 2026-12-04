"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { DocumentPreview } from "@/components/studio/document-preview";
import { useBrand } from "@/components/shell/brand-context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { createContentItem, deleteContentItem, updateContentItem } from "@/lib/calendar/actions";
import { fromLocalInput, toLocalInput } from "@/lib/calendar/dates";
import { ITEM_STATUSES, displayTitle, type ContentItemDTO } from "@/lib/calendar/schema";
import type { DesignDTO } from "@/lib/studio/types";

export interface DialogTarget {
  /** Existing item to edit, or null to create. */
  item: ContentItemDTO | null;
  /** Defaults for a new item (ISO date from clicking a day, caption from elsewhere…). */
  defaults?: { scheduledAt?: string | null; brandId?: string; caption?: string };
}

const field = "w-full rounded-[var(--radius-sm)] border border-line-strong bg-paper px-3 text-sm text-navy outline-none transition-shadow focus:border-navy focus:ring-2 focus:ring-navy/10 disabled:opacity-60";
const Label = ({ children }: { children: React.ReactNode }) => <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-ink-muted">{children}</span>;

export function ItemDialog({ target, designs, onClose, onChanged }: { target: DialogTarget | null; designs: DesignDTO[]; onClose: () => void; onChanged: () => void }) {
  const { active, brands, canEdit, live } = useBrand();
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [title, setTitle] = useState("");
  const [brandId, setBrandId] = useState(active.id);
  const [platform, setPlatform] = useState<"instagram" | "facebook">("instagram");
  const [status, setStatus] = useState<(typeof ITEM_STATUSES)[number]>("draft");
  const [when, setWhen] = useState("");
  const [caption, setCaption] = useState("");
  const [designId, setDesignId] = useState<string>("");

  // Load the form whenever a new target opens.
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (!target) {
      if (d.open) d.close();
      return;
    }
    const it = target.item;
    setError(null);
    setConfirmDelete(false);
    setTitle(it ? (it.title || displayTitle(it)) : "");
    setBrandId(it?.brandId ?? target.defaults?.brandId ?? active.id);
    setPlatform(it?.platform ?? "instagram");
    const sched = it ? it.scheduledAt : (target.defaults?.scheduledAt ?? null);
    setWhen(toLocalInput(sched));
    setStatus(it ? (it.status === "published" ? "scheduled" : it.status) : sched ? "scheduled" : "draft");
    setCaption(it?.caption ?? target.defaults?.caption ?? "");
    setDesignId(it?.designId ?? "");
    if (!d.open) d.showModal();
  }, [target, active.id]);

  const brandDesigns = useMemo(() => designs.filter((d) => d.brandId === brandId), [designs, brandId]);
  const chosen = designs.find((d) => d.id === designId);
  const readOnly = !live || !canEdit || target?.item?.status === "published";
  const isNew = !target?.item;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const scheduledAt = fromLocalInput(when);
    if (when && !scheduledAt) return setError("That date isn’t valid.");
    const payload = { brandId, platform, title, caption: caption.trim() || null, designId: designId || null, status, scheduledAt };
    start(async () => {
      const r = isNew ? await createContentItem(payload) : await updateContentItem(target!.item!.id, payload);
      if (!r.ok) return setError(r.error);
      onChanged();
      onClose();
    });
  };

  const remove = () =>
    start(async () => {
      const r = await deleteContentItem(target!.item!.id);
      if (!r.ok) return setError(r.error);
      onChanged();
      onClose();
    });

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="item-dialog-title"
      className="m-auto w-[min(94vw,620px)] max-w-none rounded-[var(--radius-lg)] bg-canvas p-0 text-navy shadow-lift backdrop:bg-navy-900/50 backdrop:backdrop-blur-[2px]"
    >
      {target && (
        <form onSubmit={submit} className="max-h-[90dvh] overflow-y-auto p-5 sm:p-7">
          <h2 id="item-dialog-title" className="font-display text-2xl text-navy">{isNew ? "Plan a piece of content" : readOnly ? "Content details" : "Edit content"}</h2>
          <p className="mt-1 text-sm text-ink-muted">Planning only — ContentPilot doesn’t post for you. Copy the caption and export the design when it’s time.</p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <Label>Title</Label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required disabled={readOnly} placeholder="e.g. Spring menu launch" className={cn(field, "h-10")} />
            </label>
            <label className="block">
              <Label>Brand</Label>
              <select value={brandId} onChange={(e) => { setBrandId(e.target.value); setDesignId(""); }} disabled={readOnly || !isNew} className={cn(field, "h-10")}>
                {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
            <label className="block">
              <Label>Platform</Label>
              <select value={platform} onChange={(e) => setPlatform(e.target.value as typeof platform)} disabled={readOnly} className={cn(field, "h-10")}>
                <option value="instagram">Instagram</option>
                <option value="facebook">Facebook</option>
              </select>
            </label>
            <label className="block">
              <Label>Date and time</Label>
              <input type="datetime-local" value={when} onChange={(e) => { setWhen(e.target.value); if (e.target.value && status === "draft") setStatus("scheduled"); }} disabled={readOnly} className={cn(field, "h-10")} />
            </label>
            <label className="block">
              <Label>Status</Label>
              <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} disabled={readOnly} className={cn(field, "h-10")}>
                <option value="draft">Draft</option>
                <option value="ready">Ready</option>
                <option value="scheduled">Scheduled</option>
              </select>
            </label>
            <label className="block sm:col-span-2">
              <Label>Caption</Label>
              <textarea value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={5000} rows={5} disabled={readOnly} placeholder="Write it here or paste one from the AI Copywriter" className={cn(field, "resize-y py-2.5")} />
            </label>
            <div className="sm:col-span-2">
              <Label>Design</Label>
              <div className="flex items-start gap-3">
                {chosen && (
                  <div className="w-16 shrink-0 overflow-hidden rounded-[var(--radius-sm)] ring-1 ring-black/10">
                    <DocumentPreview doc={chosen.document} width={chosen.width} height={chosen.height} imageUrls={chosen.imageUrls} />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <select value={designId} onChange={(e) => setDesignId(e.target.value)} disabled={readOnly} className={cn(field, "h-10")} aria-label="Design">
                    <option value="">No design attached</option>
                    {brandDesigns.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                    {designId && !brandDesigns.some((d) => d.id === designId) && chosen && <option value={designId}>{chosen.title}</option>}
                  </select>
                  {brandDesigns.length === 0 && <p className="mt-1.5 text-xs text-ink-muted">No saved designs for this brand yet. Create one in Content Studio, then attach it here.</p>}
                </div>
              </div>
            </div>
          </div>

          {error && <p role="alert" className="mt-4 rounded-[var(--radius-sm)] bg-coral/15 px-3 py-2 text-sm text-navy">{error}</p>}
          {!live && <p className="mt-4 text-sm text-ink-muted">Demo mode can’t save. Sign in to plan your own content.</p>}

          <div className="mt-6 flex flex-wrap items-center gap-2">
            {!readOnly && (
              <Button type="submit" disabled={pending}>
                {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} {isNew ? "Add to calendar" : "Save changes"}
              </Button>
            )}
            <Button variant="ghost" onClick={onClose} disabled={pending}>{readOnly ? "Close" : "Cancel"}</Button>
            {!isNew && !readOnly && (
              <span className="ml-auto">
                {confirmDelete ? (
                  <span className="inline-flex items-center gap-2">
                    <Button variant="primary" size="sm" onClick={remove} disabled={pending}>Delete for good</Button>
                    <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>Keep</Button>
                  </span>
                ) : (
                  <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)}><Trash2 className="size-4" aria-hidden /> Delete</Button>
                )}
              </span>
            )}
          </div>
        </form>
      )}
    </dialog>
  );
}
