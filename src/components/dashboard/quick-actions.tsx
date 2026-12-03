import { ArrowUpRight, LayoutTemplate, Megaphone, PenTool, WandSparkles } from "lucide-react";
import Link from "next/link";
import { PostPreview } from "@/components/art/post-preview";
import type { Brand, DesignSummary } from "@/lib/types";

const small =
  "group flex min-h-[132px] flex-col justify-between rounded-[var(--radius-lg)] bg-paper p-5 ring-1 ring-line transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift hover:ring-line-strong";

export function QuickActions({ brand, hero }: { brand: Brand; hero?: DesignSummary }) {
  const items = [
    { href: "/content-studio", label: "Generate content", sub: "Captions & ideas in your voice", icon: WandSparkles },
    { href: "/campaigns", label: "Create a campaign", sub: "From one idea to 30 days", icon: Megaphone },
    { href: "/templates", label: "Explore templates", sub: "Art-directed starting points", icon: LayoutTemplate },
  ];
  return (
    <section aria-label="Quick actions" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <Link
        href="/content-studio"
        style={{ "--i": 1 } as React.CSSProperties}
        className="stagger group relative flex min-h-[132px] flex-col justify-between overflow-hidden rounded-[var(--radius-lg)] bg-navy p-5 text-canvas transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:col-span-2"
      >
        <span className="inline-flex size-9 items-center justify-center rounded-full bg-coral text-navy-900">
          <PenTool className="size-[18px]" aria-hidden />
        </span>
        <span className="relative z-10">
          <span className="block font-display text-2xl leading-tight">Create a design</span>
          <span className="mt-1 block text-sm text-navy-300">Start from a template or a blank canvas</span>
        </span>
        {hero && (
          <span aria-hidden className="absolute -right-4 top-5 w-[34%] max-w-[150px] rotate-[6deg] rounded-sm shadow-lift ring-1 ring-white/10 transition-transform duration-500 group-hover:rotate-[2deg] group-hover:-translate-y-1">
            <PostPreview spec={hero.preview} brand={brand} format={hero.format} compact />
          </span>
        )}
        <ArrowUpRight className="absolute right-4 top-4 size-4 text-navy-300 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
      </Link>
      {items.map((it, i) => (
        <Link key={it.href} href={it.href} className={`stagger ${small}`} style={{ "--i": i + 2 } as React.CSSProperties}>
          <span className="flex items-start justify-between">
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-sand text-navy transition-colors group-hover:bg-coral-soft">
              <it.icon className="size-[18px]" aria-hidden />
            </span>
            <ArrowUpRight className="size-4 text-stone transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-navy" aria-hidden />
          </span>
          <span>
            <span className="block text-[15px] font-semibold text-navy">{it.label}</span>
            <span className="mt-0.5 block text-[13px] text-ink-muted">{it.sub}</span>
          </span>
        </Link>
      ))}
    </section>
  );
}
