"use client";

import { ArrowRight, ImagePlus, PenTool } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { DocumentPreview } from "@/components/studio/document-preview";
import { DesignCard } from "@/components/studio/design-card";
import { useBrand } from "@/components/shell/brand-context";
import { LinkButton } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/misc";
import { FORMATS, formatSpec } from "@/lib/studio/formats";
import { TEMPLATES, buildTemplate } from "@/lib/studio/templates";
import type { DesignDTO } from "@/lib/studio/types";

export function StudioHub({ designs }: { designs: DesignDTO[] }) {
  const { active, brands, live, canEdit } = useBrand();
  const brandName = useMemo(() => new Map(brands.map((b) => [b.id, b.name])), [brands]);
  const q = `brand=${encodeURIComponent(active.id)}`;
  const featured = useMemo(() => TEMPLATES.slice(0, 4).map((t) => ({ t, doc: buildTemplate(t.id, active, "instagram-post")! })), [active]);
  const sq = formatSpec("instagram-post");

  return (
    <div className="space-y-14">
      <header className="animate-[var(--animate-rise)]">
        <p className="eyebrow mb-3">Content Studio</p>
        <h1 className="font-display text-[clamp(2rem,4vw,3rem)] font-medium leading-tight text-navy">Design something for {active.name}</h1>
        <p className="mt-3 max-w-xl text-ink-soft">Start from a template in your brand’s colors and fonts, or from a blank canvas. Every layer stays editable.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <LinkButton href={`/content-studio/new?${q}`} size="lg"><PenTool className="size-4" aria-hidden /> Blank design</LinkButton>
          <LinkButton href="/templates" variant="secondary" size="lg">Browse templates</LinkButton>
        </div>
      </header>

      <section aria-labelledby="formats">
        <SectionHeader eyebrow="Start here" title="Choose a format" />
        <h2 id="formats" className="sr-only">Choose a format</h2>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {FORMATS.map((f) => (
            <li key={f.id}>
              <Link href={`/content-studio/new?format=${f.id}&${q}`} className="group flex h-full flex-col items-start rounded-[var(--radius-md)] border border-line-strong bg-paper p-4 transition-all hover:-translate-y-0.5 hover:border-navy hover:shadow-soft">
                <span className="mb-3 flex h-14 items-end">
                  <span className="block rounded-[3px] border-2 border-navy/70 bg-sand-soft" style={{ width: Math.max(18, (f.width / Math.max(f.width, f.height)) * 52), height: Math.max(18, (f.height / Math.max(f.width, f.height)) * 52) }} aria-hidden />
                </span>
                <span className="text-sm font-semibold text-navy">{f.label}</span>
                <span className="mt-0.5 text-xs text-ink-muted">{f.hint}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="starters">
        <SectionHeader
          eyebrow="Templates"
          title={`Made with ${active.name}’s brand`}
          action={<Link href="/templates" className="inline-flex items-center gap-1 text-sm font-medium text-navy underline-offset-4 hover:underline">All templates <ArrowRight className="size-3.5" aria-hidden /></Link>}
        />
        <h2 id="starters" className="sr-only">Featured templates</h2>
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {featured.map(({ t, doc }) => (
            <li key={t.id}>
              <Link href={`/content-studio/new?template=${t.id}&${q}`} className="group block" aria-label={`Use the ${t.name} template`}>
                <div className="overflow-hidden rounded-[var(--radius-md)] shadow-soft ring-1 ring-black/5 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-lift">
                  <DocumentPreview doc={doc} width={sq.width} height={sq.height} />
                </div>
                <p className="mt-2.5 text-sm font-semibold text-navy">{t.name}</p>
                <p className="text-xs text-ink-muted">{t.category}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="my-designs">
        <SectionHeader eyebrow="Your work" title="Your designs" />
        <h2 id="my-designs" className="sr-only">Your designs</h2>
        {designs.length === 0 ? (
          <div className="flex flex-col items-center rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-paper/60 px-6 py-14 text-center">
            <span className="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-sand text-navy"><ImagePlus className="size-5" aria-hidden /></span>
            <p className="font-display text-xl text-navy">{live ? "No designs yet" : "Designs can’t be saved in demo mode"}</p>
            <p className="mt-1 max-w-sm text-sm text-ink-muted">
              {live ? (canEdit ? "Pick a template or a blank canvas above — your saved designs will show up here." : "Designs created by your team will show up here.") : "You can explore the editor and export images, but saving needs an account. Sign in to keep your work."}
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 xl:grid-cols-4">
            {designs.map((d) => (
              <DesignCard key={d.id} design={d} brandName={d.brandId ? brandName.get(d.brandId) : undefined} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
