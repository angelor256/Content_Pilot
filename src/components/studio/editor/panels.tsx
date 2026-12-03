"use client";

import {
  AlignCenter, AlignHorizontalJustifyCenter, AlignHorizontalJustifyEnd, AlignHorizontalJustifyStart, AlignLeft, AlignRight,
  AlignVerticalJustifyCenter, AlignVerticalJustifyEnd, AlignVerticalJustifyStart, ArrowDown, ArrowUp, Bold, CaseUpper, ChevronsDown, ChevronsUp,
  Circle, Copy, Eye, EyeOff, ImageIcon, Italic, Loader2, Lock, Square, Trash2, Type, Unlock, Upload,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { listAssets, type AssetDTO } from "@/lib/brand/actions";
import { uploadBrandAsset } from "@/lib/brand/upload";
import type { Brand } from "@/lib/types";
import { FORMATS, MAX_CANVAS, MIN_CANVAS, type FormatSpec } from "@/lib/studio/formats";
import { STUDIO_FONTS, type AlignMode, type DesignDocument, type DesignElement } from "@/lib/studio/document";
import { toStudioFont } from "@/lib/studio/templates";
import { Button } from "@/components/ui/button";
import { ColorField, Field, IconButton, NumberField, inputClass, textareaClass } from "./controls";

export const brandSwatches = (b: Brand): string[] => {
  const all = [b.colors.primary, b.colors.secondary, b.colors.accent, b.colors.surface, b.colors.ink, ...(b.extraColors ?? []), "#FFFFFF", "#000000"];
  return [...new Set(all.map((c) => c.toUpperCase()))].slice(0, 12);
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="border-b border-line/70 px-4 py-4 last:border-b-0">
    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-navy">{title}</h3>
    <div className="space-y-3">{children}</div>
  </section>
);

/* ------------------------------ Add ------------------------------ */

export function AddPanel({ brand, onText, onShape }: { brand: Brand; onText: (kind: "heading" | "subheading" | "body") => void; onShape: (t: "rect" | "ellipse") => void }) {
  const items = [
    { label: "Heading", kind: "heading" as const, cls: "text-2xl", font: brand.fonts.heading },
    { label: "Subheading", kind: "subheading" as const, cls: "text-lg", font: brand.fonts.body },
    { label: "Body text", kind: "body" as const, cls: "text-sm", font: brand.fonts.body },
  ];
  return (
    <div>
      <Section title="Text">
        <div className="grid gap-2">
          {items.map((i) => (
            <button key={i.kind} type="button" onClick={() => onText(i.kind)} className="flex items-center gap-3 rounded-[var(--radius-md)] border border-line-strong bg-paper px-3 py-2.5 text-left transition-colors hover:border-navy hover:bg-sand-soft">
              <Type className="size-4 text-ink-muted" aria-hidden />
              <span className={cn("font-semibold text-navy", i.cls)}>{i.label}</span>
              <span className="ml-auto truncate text-xs text-ink-muted">{toStudioFont(i.font)}</span>
            </button>
          ))}
        </div>
      </Section>
      <Section title="Shapes">
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => onShape("rect")} className="flex flex-col items-center gap-1.5 rounded-[var(--radius-md)] border border-line-strong bg-paper py-4 text-xs font-medium text-navy transition-colors hover:border-navy hover:bg-sand-soft">
            <Square className="size-6" aria-hidden /> Rectangle
          </button>
          <button type="button" onClick={() => onShape("ellipse")} className="flex flex-col items-center gap-1.5 rounded-[var(--radius-md)] border border-line-strong bg-paper py-4 text-xs font-medium text-navy transition-colors hover:border-navy hover:bg-sand-soft">
            <Circle className="size-6" aria-hidden /> Circle
          </button>
        </div>
      </Section>
      <p className="px-4 pb-4 text-xs leading-relaxed text-ink-muted">Tip: double-click any text on the canvas to edit it. Hold Shift while resizing a shape to keep its proportions.</p>
    </div>
  );
}

/* ----------------------------- Images ----------------------------- */

export function ImagesPanel({ brand, live, workspaceId, canEdit, onAdd }: { brand: Brand; live: boolean; workspaceId: string | null; canEdit: boolean; onAdd: (a: AssetDTO) => void }) {
  const [assets, setAssets] = useState<AssetDTO[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const usable = live && !brand.isDemo && brand.id !== "none";

  useEffect(() => {
    if (!usable) return;
    let alive = true;
    listAssets(brand.id).then((r) => {
      if (!alive) return;
      if (r.ok) setAssets(r.assets.filter((a) => a.assetType !== "generated"));
      else setError(r.error);
    });
    return () => {
      alive = false;
    };
  }, [brand.id, usable]);

  if (!usable) {
    return (
      <div className="p-4 text-sm text-ink-muted">
        <ImageIcon className="mb-2 size-6 text-navy" aria-hidden />
        <p className="font-medium text-navy">Your image library</p>
        <p className="mt-1">Photos and logos from Brand Studio appear here. Sign in to an account with a saved brand to use them — demo mode has no stored images.</p>
      </div>
    );
  }

  const upload = async (file: File) => {
    if (!workspaceId) return;
    setBusy(true);
    setError(null);
    const r = await uploadBrandAsset({ workspaceId, brandId: brand.id, file, assetType: "promo" });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setAssets((a) => [r.asset, ...(a ?? [])]);
    onAdd(r.asset);
  };

  return (
    <div className="p-4">
      {canEdit && (
        <>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f); }} />
          <Button variant="secondary" className="w-full" disabled={busy} onClick={() => fileRef.current?.click()}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />} Upload image
          </Button>
        </>
      )}
      <p className="mt-2 text-xs text-ink-muted">PNG, JPG or WebP up to 5 MB. Saved to {brand.name}’s library.</p>
      {error && <p role="alert" className="mt-3 rounded-[var(--radius-sm)] bg-coral/15 px-3 py-2 text-xs text-navy">{error}</p>}
      {assets === null && !error ? (
        <p className="mt-6 flex items-center gap-2 text-sm text-ink-muted"><Loader2 className="size-4 animate-spin" aria-hidden /> Loading images…</p>
      ) : assets && assets.length === 0 ? (
        <p className="mt-6 text-sm text-ink-muted">No images yet. Upload one to place it on your design.</p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-2">
          {assets?.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => onAdd(a)} className="group relative block aspect-square w-full overflow-hidden rounded-[var(--radius-md)] border border-line-strong bg-sand-soft" aria-label={`Add ${a.name} to the design`}>
                {a.url && (
                  // eslint-disable-next-line @next/next/no-img-element -- signed private URL
                  <img src={a.url} alt="" className="size-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ----------------------------- Layers ----------------------------- */

const typeIcon = (t: DesignElement["type"]) => (t === "text" ? Type : t === "rect" ? Square : t === "ellipse" ? Circle : ImageIcon);

export function LayersPanel({ elements, selectedId, onSelect, onToggle, onMove }: { elements: DesignElement[]; selectedId: string | null; onSelect: (id: string) => void; onToggle: (id: string, k: "locked" | "hidden") => void; onMove: (id: string, to: "forward" | "backward") => void }) {
  if (!elements.length) return <p className="p-4 text-sm text-ink-muted">No layers yet. Add text, a shape or an image from the Add tab.</p>;
  const top = elements.length - 1;
  return (
    <ul className="p-2" aria-label="Layers, top first">
      {[...elements].reverse().map((el, ri) => {
        const i = top - ri;
        const Icon = typeIcon(el.type);
        return (
          <li key={el.id} className={cn("flex items-center gap-1 rounded-[var(--radius-sm)] pr-1", el.id === selectedId ? "bg-sand" : "hover:bg-sand-soft")}>
            <button type="button" onClick={() => onSelect(el.id)} aria-current={el.id === selectedId} className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-left">
              <Icon className="size-4 shrink-0 text-ink-muted" aria-hidden />
              <span className={cn("truncate text-sm", el.hidden ? "text-ink-muted line-through" : "text-navy")}>{el.type === "text" ? el.text.split("\n")[0] || el.name : el.name}</span>
            </button>
            <IconButton className="size-7" label={`Move ${el.name} up`} onClick={() => onMove(el.id, "forward")} disabled={i === top}><ArrowUp className="size-3.5" /></IconButton>
            <IconButton className="size-7" label={`Move ${el.name} down`} onClick={() => onMove(el.id, "backward")} disabled={i === 0}><ArrowDown className="size-3.5" /></IconButton>
            <IconButton className="size-7" label={el.locked ? `Unlock ${el.name}` : `Lock ${el.name}`} active={el.locked} onClick={() => onToggle(el.id, "locked")}>{el.locked ? <Lock className="size-3.5" /> : <Unlock className="size-3.5" />}</IconButton>
            <IconButton className="size-7" label={el.hidden ? `Show ${el.name}` : `Hide ${el.name}`} active={el.hidden} onClick={() => onToggle(el.id, "hidden")}>{el.hidden ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}</IconButton>
          </li>
        );
      })}
    </ul>
  );
}

/* ----------------------------- Canvas ----------------------------- */

export function CanvasPanel({ doc, width, height, format, swatches, onBackground, onResize }: { doc: DesignDocument; width: number; height: number; format: string; swatches: string[]; onBackground: (c: string) => void; onResize: (spec: { format: FormatSpec["id"]; width: number; height: number; mode: "fit" | "keep" }) => void }) {
  const [sel, setSel] = useState<FormatSpec["id"]>(FORMATS.some((f) => f.id === format) ? (format as FormatSpec["id"]) : "custom");
  const [w, setW] = useState(width);
  const [h, setH] = useState(height);
  const [mode, setMode] = useState<"fit" | "keep">("fit");
  useEffect(() => { setW(width); setH(height); }, [width, height]);
  const changed = w !== width || h !== height || sel !== format;
  return (
    <div>
      <Section title="Size">
        <div className="grid gap-1.5">
          {FORMATS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={sel === f.id}
              onClick={() => { setSel(f.id); if (f.id !== "custom") { setW(f.width); setH(f.height); } }}
              className={cn("rounded-[var(--radius-md)] border px-3 py-2 text-left transition-colors", sel === f.id ? "border-navy bg-sand-soft" : "border-line-strong bg-paper hover:border-navy/60")}
            >
              <span className="block text-sm font-medium text-navy">{f.label}</span>
              <span className="block text-xs text-ink-muted">{f.hint}</span>
            </button>
          ))}
        </div>
        {sel === "custom" && (
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="Width" value={w} min={MIN_CANVAS} max={MAX_CANVAS} suffix="px" onChange={(n) => setW(Math.round(n))} />
            <NumberField label="Height" value={h} min={MIN_CANVAS} max={MAX_CANVAS} suffix="px" onChange={(n) => setH(Math.round(n))} />
          </div>
        )}
        <fieldset>
          <legend className="mb-1 text-[11px] font-medium uppercase tracking-wide text-ink-muted">Existing layers</legend>
          {([["fit", "Rearrange to fit the new size"], ["keep", "Leave layers where they are"]] as const).map(([m, label]) => (
            <label key={m} className="flex cursor-pointer items-center gap-2 py-1 text-sm text-navy">
              <input type="radio" name="resize-mode" checked={mode === m} onChange={() => setMode(m)} className="accent-[var(--color-navy)]" /> {label}
            </label>
          ))}
        </fieldset>
        <Button className="w-full" disabled={!changed} onClick={() => onResize({ format: sel, width: w, height: h, mode })}>Apply size</Button>
        <p className="text-xs text-ink-muted">Current: {width} × {height}px. You can undo a resize.</p>
      </Section>
      <Section title="Background">
        <ColorField label="Background color" value={doc.background} onChange={(c) => c && onBackground(c)} swatches={swatches} />
      </Section>
    </div>
  );
}

/* --------------------------- Properties --------------------------- */

interface PropsProps {
  el: DesignElement | null;
  doc: DesignDocument;
  brand: Brand;
  swatches: string[];
  index: number;
  count: number;
  canvas: { width: number; height: number };
  onPatch: (patch: Partial<DesignElement>, key?: string) => void;
  onBackground: (c: string) => void;
  onAlign: (m: AlignMode) => void;
  onReorder: (to: "front" | "back" | "forward" | "backward") => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function PropertiesPanel({ el, doc, swatches, index, count, canvas, onPatch, onBackground, onAlign, onReorder, onDuplicate, onDelete }: PropsProps) {
  if (!el) {
    return (
      <div>
        <p className="px-4 pt-4 text-sm text-ink-muted">Select a layer on the canvas to edit it, or change the background.</p>
        <Section title="Background"><ColorField label="Background color" value={doc.background} onChange={(c) => c && onBackground(c)} swatches={swatches} /></Section>
      </div>
    );
  }
  const p = (patch: Partial<DesignElement>, key?: string) => onPatch(patch, key);
  const rotated = Math.abs(el.rotation) > 0.01;
  return (
    <div>
      <Section title="Layer">
        <Field label="Name"><input className={inputClass} value={el.name} maxLength={60} onChange={(e) => p({ name: e.target.value }, "name")} /></Field>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Layer actions">
          <IconButton label="Bring to front" onClick={() => onReorder("front")} disabled={index === count - 1}><ChevronsUp className="size-4" /></IconButton>
          <IconButton label="Bring forward" onClick={() => onReorder("forward")} disabled={index === count - 1}><ArrowUp className="size-4" /></IconButton>
          <IconButton label="Send backward" onClick={() => onReorder("backward")} disabled={index === 0}><ArrowDown className="size-4" /></IconButton>
          <IconButton label="Send to back" onClick={() => onReorder("back")} disabled={index === 0}><ChevronsDown className="size-4" /></IconButton>
          <IconButton label="Duplicate (Ctrl+D)" onClick={onDuplicate}><Copy className="size-4" /></IconButton>
          <IconButton label={el.locked ? "Unlock" : "Lock"} active={el.locked} onClick={() => p({ locked: !el.locked })}>{el.locked ? <Lock className="size-4" /> : <Unlock className="size-4" />}</IconButton>
          <IconButton label="Delete (Del)" onClick={onDelete} className="hover:bg-coral/20"><Trash2 className="size-4" /></IconButton>
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Align to canvas">
          <IconButton label="Align left" onClick={() => onAlign("left")} disabled={rotated}><AlignHorizontalJustifyStart className="size-4" /></IconButton>
          <IconButton label="Align center" onClick={() => onAlign("center")} disabled={rotated}><AlignHorizontalJustifyCenter className="size-4" /></IconButton>
          <IconButton label="Align right" onClick={() => onAlign("right")} disabled={rotated}><AlignHorizontalJustifyEnd className="size-4" /></IconButton>
          <IconButton label="Align top" onClick={() => onAlign("top")} disabled={rotated}><AlignVerticalJustifyStart className="size-4" /></IconButton>
          <IconButton label="Align middle" onClick={() => onAlign("middle")} disabled={rotated}><AlignVerticalJustifyCenter className="size-4" /></IconButton>
          <IconButton label="Align bottom" onClick={() => onAlign("bottom")} disabled={rotated}><AlignVerticalJustifyEnd className="size-4" /></IconButton>
        </div>
        {rotated && <p className="text-xs text-ink-muted">Set rotation to 0° to align to the canvas.</p>}
      </Section>

      {el.type === "text" && (
        <Section title="Text">
          <Field label="Content">
            <textarea className={cn(textareaClass, "h-24 resize-y py-2")} value={el.text} maxLength={2000} onChange={(e) => p({ text: e.target.value }, "text")} />
          </Field>
          <Field label="Font">
            <select className={inputClass} value={el.fontFamily} onChange={(e) => p({ fontFamily: e.target.value as typeof el.fontFamily })}>
              {STUDIO_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="Size" value={el.fontSize} min={6} max={600} suffix="px" onChange={(n) => p({ fontSize: n }, "size")} />
            <NumberField label="Line height" value={el.lineHeight} min={0.8} max={3} step={0.05} onChange={(n) => p({ lineHeight: n }, "lh")} />
          </div>
          <NumberField label="Letter spacing" value={el.letterSpacing} min={-10} max={60} step={0.5} suffix="px" onChange={(n) => p({ letterSpacing: n }, "ls")} />
          <div className="flex flex-wrap gap-1" role="group" aria-label="Text style">
            <IconButton label="Bold" active={el.bold} onClick={() => p({ bold: !el.bold })}><Bold className="size-4" /></IconButton>
            <IconButton label="Italic" active={el.italic} onClick={() => p({ italic: !el.italic })}><Italic className="size-4" /></IconButton>
            <IconButton label="Uppercase" active={el.uppercase} onClick={() => p({ uppercase: !el.uppercase })}><CaseUpper className="size-4" /></IconButton>
            <span className="mx-1 w-px bg-line" aria-hidden />
            <IconButton label="Align text left" active={el.align === "left"} onClick={() => p({ align: "left" })}><AlignLeft className="size-4" /></IconButton>
            <IconButton label="Align text center" active={el.align === "center"} onClick={() => p({ align: "center" })}><AlignCenter className="size-4" /></IconButton>
            <IconButton label="Align text right" active={el.align === "right"} onClick={() => p({ align: "right" })}><AlignRight className="size-4" /></IconButton>
          </div>
          <ColorField label="Text color" value={el.fill} onChange={(c) => c && p({ fill: c }, "fill")} swatches={swatches} />
        </Section>
      )}

      {(el.type === "rect" || el.type === "ellipse") && (
        <Section title="Shape">
          <ColorField label="Fill" value={el.fill} allowNone onChange={(c) => p({ fill: c }, "fill")} swatches={swatches} />
          <ColorField label="Outline" value={el.stroke} allowNone onChange={(c) => p({ stroke: c, strokeWidth: c && el.strokeWidth === 0 ? 4 : el.strokeWidth }, "stroke")} swatches={swatches} />
          {el.stroke && <NumberField label="Outline width" value={el.strokeWidth} min={0} max={100} suffix="px" onChange={(n) => p({ strokeWidth: n }, "sw")} />}
          {el.type === "rect" && <NumberField label="Corner radius" value={el.cornerRadius} min={0} max={Math.round(Math.min(el.width, el.height) / 2)} suffix="px" onChange={(n) => p({ cornerRadius: n }, "cr")} />}
        </Section>
      )}

      {el.type === "image" && (
        <Section title="Image">
          <div className="flex gap-1" role="group" aria-label="Image fit">
            <Button size="sm" variant={el.fit === "cover" ? "primary" : "secondary"} aria-pressed={el.fit === "cover"} onClick={() => p({ fit: "cover" })}>Fill (crop)</Button>
            <Button size="sm" variant={el.fit === "contain" ? "primary" : "secondary"} aria-pressed={el.fit === "contain"} onClick={() => p({ fit: "contain" })}>Fit (whole)</Button>
          </div>
          <NumberField label="Corner radius" value={el.cornerRadius} min={0} max={Math.round(Math.min(el.width, el.height) / 2)} suffix="px" onChange={(n) => p({ cornerRadius: n }, "cr")} />
        </Section>
      )}

      <Section title="Position & size">
        <div className="grid grid-cols-2 gap-2">
          <NumberField label="X" value={el.x} min={-8000} max={12000} suffix="px" onChange={(n) => p({ x: Math.round(n) }, "x")} />
          <NumberField label="Y" value={el.y} min={-8000} max={12000} suffix="px" onChange={(n) => p({ y: Math.round(n) }, "y")} />
          <NumberField label="Width" value={el.width} min={1} max={8000} suffix="px" onChange={(n) => p({ width: Math.round(n) }, "w")} />
          {el.type !== "text" && <NumberField label="Height" value={el.height} min={1} max={8000} suffix="px" onChange={(n) => p({ height: Math.round(n) }, "h")} />}
          <NumberField label="Rotation" value={el.rotation} min={-360} max={360} suffix="°" onChange={(n) => p({ rotation: n }, "rot")} />
        </div>
        <label className="block">
          <span className="mb-1 flex justify-between text-[11px] font-medium uppercase tracking-wide text-ink-muted"><span>Opacity</span><span>{Math.round(el.opacity * 100)}%</span></span>
          <input type="range" min={0} max={100} value={Math.round(el.opacity * 100)} onChange={(e) => p({ opacity: Number(e.target.value) / 100 }, "opacity")} className="w-full accent-[var(--color-navy)]" />
        </label>
        <p className="text-xs text-ink-muted">Canvas: {canvas.width} × {canvas.height}px</p>
      </Section>
    </div>
  );
}
