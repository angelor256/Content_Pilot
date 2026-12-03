import { ArrowRight, Lightbulb, Megaphone, PenLine, Sparkles } from "lucide-react";
import Link from "next/link";
import type { Brand, Suggestion } from "@/lib/types";

const KIND = {
  campaign: { label: "Campaign idea", icon: Megaphone },
  post: { label: "Post idea", icon: Lightbulb },
  caption: { label: "Caption", icon: PenLine },
} as const;

export function Suggestions({ items, brand }: { items: Suggestion[]; brand: Brand }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="sugg-h" className="relative overflow-hidden rounded-[var(--radius-lg)] bg-navy p-6 text-canvas sm:p-8">
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-coral/10" />
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full ring-1 ring-coral/25" />
      <div className="relative mb-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-coral">
            <Sparkles className="size-3.5" aria-hidden /> Suggested for {brand.name}
          </p>
          <h2 id="sugg-h" className="font-display text-3xl leading-none">What to make next</h2>
        </div>
        <p className="max-w-xs text-xs leading-relaxed text-navy-300">
          Sample suggestions written for this demo. Live, brand-aware AI ideas arrive in Phase 5.
        </p>
      </div>
      <ul className="relative grid gap-4 md:grid-cols-3">
        {items.map((s) => {
          const K = KIND[s.kind];
          return (
            <li key={s.id}>
              <Link href={s.href} className="group flex h-full flex-col rounded-[var(--radius-md)] bg-white/[0.05] p-5 ring-1 ring-white/10 transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/[0.09]">
                <span className="mb-4 inline-flex items-center gap-2 text-xs text-navy-300">
                  <K.icon className="size-4 text-coral" aria-hidden /> {K.label}
                </span>
                <span className="font-display text-xl leading-snug">{s.title}</span>
                <span className="mt-2 text-[13px] leading-relaxed text-navy-300">{s.reason}</span>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-medium text-canvas">
                  {s.cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
