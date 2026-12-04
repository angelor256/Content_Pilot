"use client";

import { FlaskConical, Megaphone, Plus } from "lucide-react";
import Link from "next/link";
import { useBrand } from "@/components/shell/brand-context";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { PlatformMark, ProgressBar } from "@/components/ui/misc";
import { formatRange } from "@/lib/format";
import type { CampaignDTO } from "@/lib/campaigns/schema";

export function CampaignsList({ campaigns, demo }: { campaigns: CampaignDTO[]; demo: boolean }) {
  const { active, canEdit } = useBrand();
  const mine = campaigns.filter((c) => c.brandId === active.id);
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-ink-muted">Campaign Planner</p>
          <h1 className="font-display text-3xl text-navy">Campaigns</h1>
          <p className="mt-1 max-w-xl text-sm text-ink-muted">Turn one idea into a dated plan of posts. Everything lands on your calendar as drafts you can edit, move and approve. Nothing is published automatically.</p>
        </div>
        {(canEdit || demo) && (
          <LinkButton href="/campaigns/new" variant="coral"><Plus className="size-4" aria-hidden />New campaign</LinkButton>
        )}
      </header>

      {demo && (
        <p className="flex items-start gap-2 rounded-[var(--radius-md)] bg-sand-soft px-4 py-3 text-sm text-ink-soft ring-1 ring-line">
          <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden />
          These campaigns are fictional samples. You can try the planner, but saving needs an account.
        </p>
      )}

      {mine.length === 0 ? (
        <div className="flex flex-col items-center rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-paper/60 px-6 py-14 text-center">
          <span className="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-sand text-navy"><Megaphone className="size-5" aria-hidden /></span>
          <p className="font-display text-xl text-navy">No campaigns for {active.name} yet</p>
          <p className="mb-5 mt-1 max-w-sm text-sm text-ink-muted">Describe an idea, pick a duration and review a complete plan before anything is saved.</p>
          {(canEdit || demo) && <LinkButton href="/campaigns/new" variant="coral">Plan a campaign</LinkButton>}
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {mine.map((c) => {
            const pct = c.total ? (c.ready / c.total) * 100 : 0;
            const body = (
              <>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <StatusBadge status={c.status} />
                  {c.objective && <Badge tone="neutral">{c.objective}</Badge>}
                  <span className="flex gap-1">{c.platforms.map((p) => <PlatformMark key={p} platform={p} className="size-5 text-[9px]" />)}</span>
                </div>
                <h2 className="font-display text-xl leading-snug text-navy">{c.name}</h2>
                {c.idea && <p className="mt-0.5 line-clamp-2 text-sm text-ink-muted">{c.idea}</p>}
                <div className="mt-4 flex items-center gap-3">
                  <ProgressBar value={pct} label={`${c.name} progress`} className="flex-1" />
                  <span className="text-xs tabular-nums text-ink-muted">{c.ready}/{c.total} ready</span>
                </div>
                {c.startDate && c.endDate && <p className="mt-1.5 text-xs text-ink-muted">{formatRange(c.startDate, c.endDate)}</p>}
              </>
            );
            return (
              <li key={c.id} className="rounded-[var(--radius-lg)] bg-paper ring-1 ring-line transition-shadow hover:shadow-soft">
                {demo ? <div className="p-5">{body}</div> : <Link href={`/campaigns/${c.id}`} className="block p-5">{body}</Link>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
