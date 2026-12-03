"use client";

import { ArrowLeft, Download, Layers, Loader2, Maximize2, Minus, Plus, Redo2, Save, SlidersHorizontal, Type, Undo2, ImageIcon, Crop } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { AssetDTO } from "@/lib/brand/actions";
import { useBrand } from "@/components/shell/brand-context";
import { Button } from "@/components/ui/button";
import type { Brand } from "@/lib/types";
import {
  alignElement, estimateTextHeight, makeImage, makeShape, makeText, newId, reorder, resizeDocument, MAX_ELEMENTS,
  type AlignMode, type DesignDocument, type DesignElement,
} from "@/lib/studio/document";
import { clampCanvas } from "@/lib/studio/formats";
import { canRedo, canUndo, createHistory, push, redo, replace, undo, type History } from "@/lib/studio/history";
import { toStudioFont } from "@/lib/studio/templates";
import { saveDesign } from "@/lib/studio/actions";
import type { CanvasHandle, Patch } from "./canvas";
import { IconButton, inputClass } from "./controls";
import { AddPanel, CanvasPanel, ImagesPanel, LayersPanel, PropertiesPanel, brandSwatches } from "./panels";

// Konva touches `window` on import, so the canvas is client-only.
const EditorCanvas = dynamic(() => import("./canvas").then((m) => m.EditorCanvas), {
  ssr: false,
  loading: () => <div className="flex h-64 items-center justify-center text-sm text-ink-muted"><Loader2 className="mr-2 size-4 animate-spin" aria-hidden /> Loading editor…</div>,
});

export interface InitialDesign {
  id?: string;
  title: string;
  format: string;
  width: number;
  height: number;
  document: DesignDocument;
  brandId: string | null;
  imageUrls: Record<string, string>;
}

interface Snap {
  doc: DesignDocument;
  width: number;
  height: number;
  format: string;
}

type Tab = "add" | "images" | "layers" | "canvas" | "edit";
const TABS: { id: Tab; label: string; icon: typeof Type }[] = [
  { id: "add", label: "Add", icon: Type },
  { id: "images", label: "Images", icon: ImageIcon },
  { id: "layers", label: "Layers", icon: Layers },
  { id: "canvas", label: "Canvas", icon: Crop },
  { id: "edit", label: "Edit", icon: SlidersHorizontal },
];

const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));

function loadNaturalSize(url: string): Promise<{ w: number; h: number } | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function Editor({ initial, brand }: { initial: InitialDesign; brand: Brand }) {
  const router = useRouter();
  const { live, workspaceId, canEdit } = useBrand();

  const [hist, setHist] = useState<History<Snap>>(() => createHistory({ doc: initial.document, width: initial.width, height: initial.height, format: initial.format }));
  const [rev, setRev] = useState(0);
  const [savedRev, setSavedRev] = useState(0);
  const [title, setTitle] = useState(initial.title);
  const [savedTitle, setSavedTitle] = useState(initial.title);
  const [designId, setDesignId] = useState(initial.id);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("add");
  const [zoomMode, setZoomMode] = useState<"fit" | number>("fit");
  const [imageUrls, setImageUrls] = useState(initial.imageUrls);
  const [status, setStatus] = useState<{ kind: "idle" | "saving" | "saved" | "error" | "info"; text?: string }>({ kind: "idle" });
  const [fitZoom, setFitZoom] = useState(0.4);

  const { doc, width, height, format } = hist.present;
  const stageBox = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<CanvasHandle>(null);
  const swatches = useMemo(() => brandSwatches(brand), [brand]);
  const dirty = rev !== savedRev || title !== savedTitle;
  const zoom = zoomMode === "fit" ? fitZoom : zoomMode;
  const canSave = live && canEdit;

  /* ---- history helpers ---- */
  const commit = useCallback((fn: (s: Snap) => Snap, key?: string) => {
    setHist((h) => push(h, fn(h.present), { key }));
    setRev((r) => r + 1);
  }, []);
  const commitDoc = useCallback((fn: (d: DesignDocument) => DesignDocument, key?: string) => commit((s) => ({ ...s, doc: fn(s.doc) }), key), [commit]);
  const patchEl = useCallback((id: string, patch: Patch, key?: string) => commitDoc((d) => ({ ...d, elements: d.elements.map((e) => (e.id === id ? ({ ...e, ...patch } as DesignElement) : e)) }), key), [commitDoc]);
  const doUndo = useCallback(() => { setHist(undo); setRev((r) => r + 1); }, []);
  const doRedo = useCallback(() => { setHist(redo); setRev((r) => r + 1); }, []);

  const measure = useCallback((id: string, h: number) => {
    setHist((cur) => {
      const target = cur.present.doc.elements.find((e) => e.id === id);
      if (!target || Math.abs(target.height - h) <= 1) return cur;
      const next = { ...cur.present, doc: { ...cur.present.doc, elements: cur.present.doc.elements.map((e) => (e.id === id ? { ...e, height: Math.max(1, h) } : e)) } };
      return replace(cur, next);
    });
  }, []);

  const selected = doc.elements.find((e) => e.id === selectedId) ?? null;
  const selIndex = selected ? doc.elements.indexOf(selected) : -1;

  /* ---- adding ---- */
  const full = doc.elements.length >= MAX_ELEMENTS;
  const guard = (): boolean => {
    if (full) setStatus({ kind: "error", text: `A design can have up to ${MAX_ELEMENTS} layers.` });
    return !full;
  };
  const addElement = (el: DesignElement) => {
    commitDoc((d) => ({ ...d, elements: [...d.elements, el] }));
    setSelectedId(el.id);
    setTab("edit");
  };
  const addText = (kind: "heading" | "subheading" | "body") => {
    if (!guard()) return;
    const f = kind === "heading" ? { size: 0.085, text: "Add a heading", head: true, bold: false } : kind === "subheading" ? { size: 0.05, text: "Add a subheading", head: false, bold: true } : { size: 0.034, text: "Add your text here", head: false, bold: false };
    const fontSize = Math.round(Math.min(width, height * 1.2) * f.size);
    const w = Math.round(width * 0.7);
    addElement(makeText({
      text: f.text, name: f.text, fontFamily: toStudioFont(f.head ? brand.fonts.heading : brand.fonts.body), fontSize, bold: f.bold, fill: brand.colors.ink,
      width: w, x: Math.round((width - w) / 2), y: Math.round(height / 2 - fontSize), height: estimateTextHeight(f.text, fontSize, w, 1.15),
    }));
  };
  const addShape = (t: "rect" | "ellipse") => {
    if (!guard()) return;
    const s = Math.round(Math.min(width, height) * 0.3);
    addElement(makeShape(t, { width: s, height: s, x: Math.round((width - s) / 2), y: Math.round((height - s) / 2), fill: brand.colors.accent }));
  };
  const addImage = async (a: AssetDTO) => {
    if (!guard()) return;
    if (a.url) setImageUrls((m) => ({ ...m, [a.path]: a.url! }));
    const size = a.url ? await loadNaturalSize(a.url) : null;
    const maxW = width * 0.6;
    const maxH = height * 0.6;
    const ratio = size ? size.w / size.h : 1;
    let w = maxW;
    let h = w / ratio;
    if (h > maxH) { h = maxH; w = h * ratio; }
    addElement(makeImage(a.path, a.name, { width: Math.round(w), height: Math.round(h), x: Math.round((width - w) / 2), y: Math.round((height - h) / 2) }));
  };

  /* ---- element actions ---- */
  const remove = useCallback((id: string) => {
    commitDoc((d) => ({ ...d, elements: d.elements.filter((e) => e.id !== id) }));
    setSelectedId(null);
  }, [commitDoc]);
  const duplicate = useCallback((id: string) => {
    if (doc.elements.length >= MAX_ELEMENTS) return setStatus({ kind: "error", text: `A design can have up to ${MAX_ELEMENTS} layers.` });
    const src = doc.elements.find((e) => e.id === id);
    if (!src) return;
    const copy = { ...src, id: newId(), name: `${src.name} copy`.slice(0, 60), x: src.x + 30, y: src.y + 30, locked: false } as DesignElement;
    commitDoc((d) => ({ ...d, elements: [...d.elements, copy] }));
    setSelectedId(copy.id);
  }, [commitDoc, doc.elements]);
  const move = (id: string, to: "front" | "back" | "forward" | "backward") => commitDoc((d) => ({ ...d, elements: reorder(d.elements, id, to) }));
  const toggle = (id: string, k: "locked" | "hidden") => {
    patchEl(id, { [k]: !doc.elements.find((e) => e.id === id)?.[k] } as Patch);
    if (k === "hidden" && selectedId === id) setSelectedId(null);
  };

  const applyResize = (s: { format: string; width: number; height: number; mode: "fit" | "keep" }) => {
    const w = clampCanvas(s.width);
    const h = clampCanvas(s.height);
    commit((cur) => ({ doc: resizeDocument(cur.doc, { width: cur.width, height: cur.height }, { width: w, height: h }, s.mode), width: w, height: h, format: s.format }));
    setZoomMode("fit");
  };

  /* ---- save / export ---- */
  const save = useCallback(async () => {
    if (!canSave) return;
    setStatus({ kind: "saving" });
    const r = await saveDesign({ id: designId, brandId: brand.id === "none" || brand.isDemo ? null : brand.id, title: title.trim() || "Untitled design", format, width, height, document: doc });
    if (!r.ok) return setStatus({ kind: "error", text: r.error });
    setSavedRev(rev);
    setSavedTitle(title.trim() || "Untitled design");
    if (!title.trim()) setTitle("Untitled design");
    setStatus({ kind: "saved", text: "Saved" });
    if (!designId) {
      setDesignId(r.id);
      router.replace(`/content-studio/${r.id}`);
    }
  }, [canSave, designId, brand, title, format, width, height, doc, rev, router]);

  const exportAs = (mime: "image/png" | "image/jpeg") => {
    try {
      const url = canvasRef.current?.toDataURL(mime);
      if (!url) throw new Error("no canvas");
      const a = document.createElement("a");
      a.href = url;
      const slug = (title.trim() || "design").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "design";
      a.download = `${slug}.${mime === "image/png" ? "png" : "jpg"}`;
      a.click();
      setStatus({ kind: "info", text: `Exported ${width} × ${height}px` });
    } catch (e) {
      console.error("[export]", e);
      setStatus({ kind: "error", text: "Export failed. If your design uses images, reload the page and try again." });
    }
  };

  /* ---- zoom to fit ---- */
  useEffect(() => {
    const el = stageBox.current;
    if (!el) return;
    const calc = () => {
      const pad = 48;
      const z = Math.min((el.clientWidth - pad) / width, (el.clientHeight - pad) / height, 1);
      setFitZoom(Math.max(0.05, Math.round(z * 1000) / 1000));
    };
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, height]);
  const stepZoom = (dir: 1 | -1) => setZoomMode(Math.min(2, Math.max(0.1, Math.round((zoom + dir * 0.1) * 100) / 100)));

  /* ---- keyboard ---- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const mod = e.metaKey || e.ctrlKey;
      const k = e.key.toLowerCase();
      if (mod && k === "z") { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); }
      else if (mod && k === "y") { e.preventDefault(); doRedo(); }
      else if (mod && k === "s") { e.preventDefault(); void save(); }
      else if (mod && k === "d" && selectedId) { e.preventDefault(); duplicate(selectedId); }
      else if ((k === "delete" || k === "backspace") && selected && !selected.locked) { e.preventDefault(); remove(selected.id); }
      else if (k === "escape") setSelectedId(null);
      else if (k.startsWith("arrow") && selected && !selected.locked) {
        e.preventDefault();
        const d = e.shiftKey ? 10 : 1;
        patchEl(selected.id, { x: selected.x + (k === "arrowright" ? d : k === "arrowleft" ? -d : 0), y: selected.y + (k === "arrowdown" ? d : k === "arrowup" ? -d : 0) }, `nudge-${selected.id}`);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doUndo, doRedo, save, duplicate, remove, patchEl, selected, selectedId]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const select = (id: string | null) => { setSelectedId(id); if (id) setTab("edit"); };

  const statusText = status.kind === "saving" ? "Saving…" : status.kind === "error" || status.kind === "info" ? status.text : dirty ? "Unsaved changes" : status.kind === "saved" ? "All changes saved" : designId ? "Saved" : canSave ? "Not saved yet" : "";
  const saveHint = !live ? "Demo mode can’t save designs — sign in to keep your work. You can still export." : !canEdit ? "Viewers can’t save designs." : "";

  return (
    <div className="flex h-dvh flex-col bg-canvas">
      {/* Top bar */}
      <header className="flex flex-wrap items-center gap-2 border-b border-line bg-paper px-3 py-2">
        <Link
          href="/content-studio"
          onClick={(e) => { if (dirty && !confirm("You have unsaved changes. Leave without saving?")) e.preventDefault(); }}
          className="inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] text-ink-soft hover:bg-sand-soft hover:text-navy"
          aria-label="Back to Content Studio"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <input aria-label="Design name" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} className={cn(inputClass, "w-40 font-medium sm:w-60")} placeholder="Untitled design" />
        <div className="flex items-center" role="group" aria-label="History">
          <IconButton label="Undo (Ctrl+Z)" onClick={doUndo} disabled={!canUndo(hist)}><Undo2 className="size-4" /></IconButton>
          <IconButton label="Redo (Ctrl+Shift+Z)" onClick={doRedo} disabled={!canRedo(hist)}><Redo2 className="size-4" /></IconButton>
        </div>
        <div className="hidden items-center sm:flex" role="group" aria-label="Zoom">
          <IconButton label="Zoom out" onClick={() => stepZoom(-1)}><Minus className="size-4" /></IconButton>
          <button type="button" onClick={() => setZoomMode("fit")} title="Fit to screen" className="min-w-12 rounded-[var(--radius-sm)] px-1 text-center text-xs font-medium tabular-nums text-navy hover:bg-sand-soft">{Math.round(zoom * 100)}%</button>
          <IconButton label="Zoom in" onClick={() => stepZoom(1)}><Plus className="size-4" /></IconButton>
          <IconButton label="Fit to screen" onClick={() => setZoomMode("fit")}><Maximize2 className="size-4" /></IconButton>
        </div>
        <p role="status" aria-live="polite" className={cn("ml-auto hidden max-w-[16rem] truncate text-xs md:block", status.kind === "error" ? "text-[#a3402f]" : "text-ink-muted")}>{statusText}</p>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <Button variant="secondary" size="sm" onClick={() => exportAs("image/png")}><Download className="size-4" aria-hidden /> PNG</Button>
          <Button variant="secondary" size="sm" onClick={() => exportAs("image/jpeg")} className="hidden sm:inline-flex"><Download className="size-4" aria-hidden /> JPG</Button>
          <Button size="sm" onClick={() => void save()} disabled={!canSave || status.kind === "saving" || (!dirty && !!designId)} title={saveHint || "Save (Ctrl+S)"}>
            {status.kind === "saving" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />} Save
          </Button>
        </div>
        {(saveHint || statusText) && <p role="note" className={cn("w-full text-xs md:hidden", status.kind === "error" ? "text-[#a3402f]" : "text-ink-muted")}>{status.kind === "error" || status.kind === "info" ? status.text : saveHint || statusText}</p>}
      </header>
      {saveHint && <p className="hidden border-b border-line bg-sand-soft px-4 py-1.5 text-xs text-ink-soft md:block">{saveHint}</p>}

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Canvas */}
        <div ref={stageBox} className="relative min-h-0 flex-1 overflow-auto bg-[#EFEBE4]" onMouseDown={(e) => e.target === e.currentTarget && setSelectedId(null)}>
          <div className="flex min-h-full min-w-full items-center justify-center p-6">
            <div className="shadow-lift ring-1 ring-black/5">
              <EditorCanvas ref={canvasRef} doc={doc} width={width} height={height} zoom={zoom} selectedId={selectedId} onSelect={select} onPatch={(id, p) => patchEl(id, p)} onMeasure={measure} imageUrls={imageUrls} />
            </div>
          </div>
        </div>

        {/* Side panel */}
        <aside className="flex h-[46dvh] min-h-0 flex-col border-t border-line bg-paper lg:h-auto lg:w-[340px] lg:border-l lg:border-t-0" aria-label="Editor tools">
          <div role="tablist" aria-label="Tools" className="flex shrink-0 border-b border-line">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls="studio-panel"
                type="button"
                onClick={() => setTab(t.id)}
                className={cn("flex flex-1 flex-col items-center gap-0.5 border-b-2 py-2 text-[11px] font-medium transition-colors", tab === t.id ? "border-coral text-navy" : "border-transparent text-ink-muted hover:text-navy")}
              >
                <t.icon className="size-4" aria-hidden />
                {t.label}
              </button>
            ))}
          </div>
          <div id="studio-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="min-h-0 flex-1 overflow-y-auto">
            {tab === "add" && <AddPanel brand={brand} onText={addText} onShape={addShape} />}
            {tab === "images" && <ImagesPanel brand={brand} live={live} workspaceId={workspaceId} canEdit={canEdit} onAdd={addImage} />}
            {tab === "layers" && <LayersPanel elements={doc.elements} selectedId={selectedId} onSelect={select} onToggle={toggle} onMove={(id, to) => move(id, to)} />}
            {tab === "canvas" && <CanvasPanel doc={doc} width={width} height={height} format={format} swatches={swatches} onBackground={(c) => commitDoc((d) => ({ ...d, background: c }), "bg")} onResize={applyResize} />}
            {tab === "edit" && (
              <PropertiesPanel
                el={selected}
                doc={doc}
                brand={brand}
                swatches={swatches}
                index={selIndex}
                count={doc.elements.length}
                canvas={{ width, height }}
                onPatch={(p, key) => selected && patchEl(selected.id, p as Patch, key && `${key}-${selected.id}`)}
                onBackground={(c) => commitDoc((d) => ({ ...d, background: c }), "bg")}
                onAlign={(m: AlignMode) => selected && commitDoc((d) => ({ ...d, elements: d.elements.map((e) => (e.id === selected.id ? alignElement(e, m, { width, height }) : e)) }))}
                onReorder={(to) => selected && move(selected.id, to)}
                onDuplicate={() => selected && duplicate(selected.id)}
                onDelete={() => selected && remove(selected.id)}
              />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
