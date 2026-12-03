import { ArrowUpRight, ImagePlus } from "lucide-react";
import Link from "next/link";
import { PostPreview } from "@/components/art/post-preview";
import { StatusBadge } from "@/components/ui/badge";
import { SectionHeader } from "@/components/ui/misc";
import { FORMAT_LABEL, relativeTime } from "@/lib/format";
import type { Brand, DesignSummary } from "@/lib/types";

export function RecentDesigns({ designs, brand }: { designs: DesignSummary[]; brand: Brand }) {
  return (
    <section aria-labelledby="recent-designs">
      <SectionHeader
        eyebrow="Content Studio"
        title="Recent designs"
        action={
          <Link href="/library" className="inline-flex items-center gap-1 text-sm font-medium text-navy underline-offset-4 hover:underline">
            View library <ArrowUpRight className="size-3.5" aria-hidden />
          </Link>
        }
      />
      <h2 id="recent-designs" className="sr-only">Recent designs</h2>

      {designs.length === 0 ? (
        <div className="flex flex-col items-center rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-paper/60 px-6 py-14 text-center">
          <span className="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-sand text-navy"><ImagePlus className="size-5" aria-hidden /></span>
          <p className="font-display text-xl text-navy">Your first design starts here</p>
          <p className="mt-1 max-w-xs text-sm text-ink-muted">Pick a template and ContentPilot will apply {brand.name}’s colors and voice.</p>
        </div>
      ) : (
        <ul className="columns-2 gap-4 [column-fill:_balance]">
          {designs.slice(0, 4).map((d, i) => (
            <li key={d.id} className="stagger mb-5 break-inside-avoid" style={{ "--i": i + 3 } as React.CSSProperties}>
              <Link href="/content-studio" className="group block" aria-label={`${d.title} — open in Content Studio`}>
                <div className="relative overflow-hidden rounded-[var(--radius-md)] shadow-soft ring-1 ring-black/5 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-lift">
                  <PostPreview spec={d.preview} brand={brand} format={d.format} />
                  <span className="absolute inset-x-3 bottom-3 translate-y-2 rounded-full bg-navy/90 px-3 py-1.5 text-center text-xs font-medium text-canvas opacity-0 backdrop-blur transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                    Open in editor
                  </span>
                </div>
                <div className="mt-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy">{d.title}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {FORMAT_LABEL[d.format]} · <span suppressHydrationWarning>{relativeTime(d.updatedAt)}</span>
                    </p>
                  </div>
                  <StatusBadge status={d.status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
