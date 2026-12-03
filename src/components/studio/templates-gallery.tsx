"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { DocumentPreview } from "@/components/studio/document-preview";
import { useBrand } from "@/components/shell/brand-context";
import { LinkButton } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { FORMATS, formatSpec } from "@/lib/studio/formats";
import { TEMPLATES, TEMPLATE_CATEGORIES, buildTemplate, type TemplateCategory, type TemplateDef } from "@/lib/studio/templates";

const FORMAT_CHOICES = FORMATS.filter((f) => f.id !== "custom");

export function TemplatesGallery() {
  const { active } = useBrand();
  const [category, setCategory] = useState<TemplateCategory | "All">("All");
  const [format, setFormat] = useState<string>("instagram-post");
  const [open, setOpen] = useState<TemplateDef | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const spec = formatSpec(format);

  const list = useMemo(() => TEMPLATES.filter((t) => category === "All" || t.category === category), [category]);
  const docs = useMemo(() => new Map(TEMPLATES.map((t) => [t.id, buildTemplate(t.id, active, spec.id, spec)!])), [active, spec]);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const href = (t: TemplateDef) => `/content-studio/new?template=${t.id}&format=${spec.id}&brand=${encodeURIComponent(active.id)}`;

  return (
    <div>
      <header className="animate-[var(--animate-rise)]">
        <p className="eyebrow mb-3">Templates</p>
        <h1 className="font-display text-[clamp(2rem,4vw,3rem)] font-medium leading-tight text-navy">Start from a layout that already looks right</h1>
        <p className="mt-3 max-w-xl text-ink-soft">Every template is built from {active.name}’s colors and fonts. The sample text is placeholder copy — replace it with your own in the editor.</p>
      </header>

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="Filter by category" className="-mx-1 flex flex-wrap gap-1.5">
          {(["All", ...TEMPLATE_CATEGORIES] as const).map((c) => (
            <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={cn("rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors", category === c ? "bg-navy text-canvas" : "bg-paper text-ink-soft ring-1 ring-line-strong hover:bg-sand-soft hover:text-navy")}>
              {c}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          Format
          <select value={format} onChange={(e) => setFormat(e.target.value)} className="h-9 rounded-[var(--radius-sm)] border border-line-strong bg-paper px-2.5 text-sm text-navy">
            {FORMAT_CHOICES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
          </select>
        </label>
      </div>

      <ul className="mt-8 grid grid-cols-2 items-start gap-x-4 gap-y-7 md:grid-cols-3 xl:grid-cols-4">
        {list.map((t) => (
          <li key={t.id}>
            <button type="button" onClick={() => setOpen(t)} className="group block w-full text-left" aria-label={`Preview ${t.name}`}>
              <div className="overflow-hidden rounded-[var(--radius-md)] shadow-soft ring-1 ring-black/5 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-lift">
                <DocumentPreview doc={docs.get(t.id)!} width={spec.width} height={spec.height} />
              </div>
              <p className="mt-2.5 text-sm font-semibold text-navy">{t.name}</p>
              <p className="text-xs text-ink-muted">{t.category} · {t.blurb}</p>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === dialog.current && setOpen(null)}
        aria-labelledby="tpl-title"
        className="m-auto w-[min(92vw,760px)] max-w-none rounded-[var(--radius-lg)] bg-canvas p-0 text-navy shadow-lift backdrop:bg-navy-900/50 backdrop:backdrop-blur-[2px]"
      >
        {open && (
          <div className="grid gap-6 p-5 sm:grid-cols-[1fr_1fr] sm:p-7">
            <div className="mx-auto w-full max-w-[min(100%,48dvh*var(--r,1))] overflow-hidden rounded-[var(--radius-md)] ring-1 ring-black/10" style={{ "--r": spec.width / spec.height } as React.CSSProperties}>
              <DocumentPreview doc={docs.get(open.id)!} width={spec.width} height={spec.height} label={`${open.name} template preview`} />
            </div>
            <div className="flex flex-col">
              <button type="button" onClick={() => setOpen(null)} aria-label="Close preview" className="-mr-2 -mt-2 ml-auto inline-flex size-9 items-center justify-center rounded-full text-ink-muted hover:bg-sand-soft hover:text-navy"><X className="size-5" /></button>
              <p className="eyebrow">{open.category}</p>
              <h2 id="tpl-title" className="mt-1 font-display text-3xl text-navy">{open.name}</h2>
              <p className="mt-2 text-sm text-ink-soft">{open.blurb}</p>
              <dl className="mt-5 space-y-1.5 text-sm">
                <div className="flex justify-between"><dt className="text-ink-muted">Brand</dt><dd className="font-medium">{active.name}</dd></div>
                <div className="flex justify-between"><dt className="text-ink-muted">Fonts</dt><dd className="font-medium">{active.fonts.heading} + {active.fonts.body}</dd></div>
                <div className="flex justify-between"><dt className="text-ink-muted">Format</dt><dd className="font-medium">{spec.label}</dd></div>
              </dl>
              <div className="mt-auto flex flex-col gap-2 pt-6">
                <LinkButton href={href(open)} size="lg">Use this template</LinkButton>
                <p className="text-center text-xs text-ink-muted">Opens in the editor. Nothing is saved until you press Save.</p>
              </div>
            </div>
          </div>
        )}
      </dialog>
      <p className="mt-10 text-xs text-ink-muted">Want something else? <Link href="/content-studio/new" className="underline underline-offset-4 hover:text-navy">Start from a blank canvas</Link>.</p>
    </div>
  );
}
