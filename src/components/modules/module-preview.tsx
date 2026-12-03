"use client";

import { Check } from "lucide-react";
import { PostPreview } from "@/components/art/post-preview";
import { useBrand } from "@/components/shell/brand-context";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { NAV_ITEMS } from "@/lib/nav";
import { MODULE_FEATURES } from "@/lib/modules";
import { getDashboardData } from "@/lib/data/repository";
import { useMemo } from "react";

/**
 * Honest placeholder for modules that ship in later phases.
 * It states clearly what is coming and when — it does not simulate working features.
 */
export function ModulePreview({ href }: { href: string }) {
  const item = NAV_ITEMS.find((n) => n.href === href)!;
  const copy = MODULE_FEATURES[href];
  const { active } = useBrand();
  const designs = useMemo(() => getDashboardData(active.id).designs.slice(0, 3), [active.id]);
  const Icon = item.icon;

  return (
    <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-20 lg:pt-6">
      <div className="animate-[var(--animate-rise)]">
        <div className="mb-6 flex items-center gap-3">
          <span className="inline-flex size-11 items-center justify-center rounded-full bg-navy text-coral"><Icon className="size-5" aria-hidden /></span>
          <Badge tone="coral">Arrives in Phase {item.phase}</Badge>
        </div>
        <p className="eyebrow mb-3">{item.label}</p>
        <h1 className="font-display text-[clamp(2.2rem,4.6vw,3.5rem)] font-medium leading-[1.02] text-navy">{copy.headline}</h1>
        <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-soft">{item.blurb}</p>

        <ul className="mt-8 space-y-3.5">
          {copy.features.map((f) => (
            <li key={f} className="flex items-start gap-3 text-[15px] text-navy">
              <span aria-hidden className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-coral-soft text-coral-deep"><Check className="size-3" strokeWidth={3} /></span>
              {f}
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <LinkButton href="/" variant="primary" size="lg">Back to Overview</LinkButton>
          <span className="text-sm text-ink-muted">Nothing on this page is functional yet.</span>
        </div>
      </div>

      <div aria-hidden className="relative mx-auto h-[360px] w-full max-w-[460px] sm:h-[460px]">
        <div className="absolute inset-6 rounded-full bg-sand" />
        {designs.map((d, i) => {
          const pos = [
            "left-0 top-6 w-[46%] -rotate-6",
            "right-0 top-0 w-[50%] rotate-3",
            "bottom-0 left-[22%] w-[48%] rotate-[-2deg]",
          ][i];
          return (
            <div key={d.id} className={`absolute overflow-hidden rounded-[var(--radius-md)] shadow-lift ring-1 ring-black/5 animate-[var(--animate-rise)] ${pos}`} style={{ animationDelay: `${i * 120}ms` }}>
              <PostPreview spec={d.preview} brand={active} format="instagram-post" compact={i !== 1} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
