import { ArrowUpRight, Megaphone } from "lucide-react";
import Link from "next/link";
import { PostPreview } from "@/components/art/post-preview";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { PlatformMark, ProgressBar, SectionHeader } from "@/components/ui/misc";
import { formatRange } from "@/lib/format";
import type { Brand, CampaignSummary, DesignSummary } from "@/lib/types";

export function ActiveCampaigns({ campaigns, designs, brand, live = false }: { campaigns: CampaignSummary[]; designs: DesignSummary[]; brand: Brand; live?: boolean }) {
  return (
    <section aria-labelledby="campaigns-h">
      <SectionHeader
        eyebrow="Campaign Planner"
        title="Campaigns"
        action={
          <Link href="/campaigns" className="inline-flex items-center gap-1 text-sm font-medium text-navy underline-offset-4 hover:underline">
            All campaigns <ArrowUpRight className="size-3.5" aria-hidden />
          </Link>
        }
      />
      <h2 id="campaigns-h" className="sr-only">Campaigns</h2>

      {campaigns.length === 0 ? (
        <div className="flex flex-col items-center rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-paper/60 px-6 py-12 text-center">
          <span className="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-sand text-navy"><Megaphone className="size-5" aria-hidden /></span>
          <p className="font-display text-xl text-navy">No campaigns yet</p>
          <p className="mb-5 mt-1 max-w-xs text-sm text-ink-muted">Describe an idea and get a structured plan with posts, captions and dates.</p>
          <LinkButton href="/campaigns" variant="coral">Create a campaign</LinkButton>
        </div>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-lg)] bg-paper ring-1 ring-line">
          {campaigns.map((c, i) => {
            const pct = c.piecesTotal ? (c.piecesReady / c.piecesTotal) * 100 : 0;
            const thumbs = c.previewDesignIds.map((id) => designs.find((d) => d.id === id)).filter((d): d is DesignSummary => !!d);
            return (
              <li key={c.id} className="stagger" style={{ "--i": i + 4 } as React.CSSProperties}>
                <Link href={live ? `/campaigns/${c.id}` : "/campaigns"} className="group grid gap-4 p-5 transition-colors hover:bg-canvas sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="min-w-0">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <StatusBadge status={c.status} />
                      <Badge tone="neutral">{c.objective}</Badge>
                      <span className="flex gap-1">
                        {c.platforms.map((p) => <PlatformMark key={p} platform={p} className="size-5 text-[9px]" />)}
                      </span>
                    </div>
                    <h3 className="font-display text-xl leading-snug text-navy">{c.name}</h3>
                    <p className="mt-0.5 line-clamp-1 text-sm text-ink-muted">{c.concept}</p>
                    <div className="mt-4 flex items-center gap-3">
                      <ProgressBar value={pct} label={`${c.name} progress`} className="max-w-[260px] flex-1" />
                      <span className="text-xs tabular-nums text-ink-muted">{c.piecesReady}/{c.piecesTotal} pieces ready · {formatRange(c.startDate, c.endDate)}</span>
                    </div>
                  </div>
                  <div aria-hidden className="hidden items-center sm:flex">
                    {thumbs.map((t, idx) => (
                      <span key={t.id} className="-ml-4 w-14 overflow-hidden rounded-[var(--radius-sm)] shadow-soft ring-2 ring-paper transition-transform duration-300 first:ml-0 group-hover:translate-x-0.5" style={{ zIndex: 10 - idx, transform: `rotate(${(idx - 1) * 3}deg)` }}>
                        <PostPreview spec={t.preview} brand={brand} format="instagram-post" compact />
                      </span>
                    ))}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
