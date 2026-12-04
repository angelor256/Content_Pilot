"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useBrand } from "@/components/shell/brand-context";
import { getDashboardData } from "@/lib/data/repository";
import { Badge } from "@/components/ui/badge";
import type { DesignDTO } from "@/lib/studio/types";
import type { CampaignSummary, UpcomingContent } from "@/lib/types";
import { ActiveCampaigns } from "./active-campaigns";
import { Greeting } from "./greeting";
import { QuickActions } from "./quick-actions";
import { RecentDesigns } from "./recent-designs";
import { NextActions, StatsPanel, UpNext } from "./side-panels";
import { Suggestions } from "./suggestions";

export function DashboardView({ firstName, realDesigns, realUpcoming, realCampaigns }: { firstName: string; realDesigns: DesignDTO[] | null; realUpcoming: UpcomingContent[] | null; realCampaigns: CampaignSummary[] | null }) {
  const { active } = useBrand();
  const sample = useMemo(() => getDashboardData(active), [active]);
  // Signed-in accounts see their real schedule; everything else on this page that isn't wired yet stays sample.
  const upcoming = useMemo(() => (realUpcoming ? realUpcoming.filter((u) => u.brandId === active.id) : sample.upcoming), [realUpcoming, active.id, sample.upcoming]);
  const data = useMemo(
    () => ({
      ...sample,
      campaigns: realCampaigns ? realCampaigns.filter((c) => c.brandId === active.id) : sample.campaigns,
      upcoming,
      nextActions: realUpcoming
        ? sample.nextActions.map((a) => (a.id === "week" ? { ...a, done: upcoming.length >= 4, hint: upcoming.length >= 4 ? "You have a full week lined up." : `Only ${upcoming.length} piece${upcoming.length === 1 ? "" : "s"} planned ahead.` } : a))
        : sample.nextActions,
    }),
    [sample, upcoming, realUpcoming, realCampaigns, active.id],
  );
  const weekCount = upcoming.length;

  return (
    <div className="space-y-12 lg:space-y-14">
      <header className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
        <div>
          <Greeting firstName={firstName} />
          <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft">
            {weekCount > 0
              ? <>You have <strong className="font-semibold text-navy">{weekCount} {weekCount === 1 ? "piece" : "pieces"}</strong> coming up for {data.brand.name}. Let’s keep the momentum.</>
              : <>Nothing is planned for {data.brand.name} yet — a good moment to start.</>}
          </p>
        </div>

        {/* Brand card — a small taste of Brand Studio */}
        <div key={active.id} className="animate-[var(--animate-rise)] rounded-[var(--radius-lg)] bg-paper p-5 ring-1 ring-line lg:w-[340px]">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="eyebrow mb-1.5">{data.brand.industryLabel}</p>
              <p className="font-display text-2xl leading-none text-navy">{data.brand.name}</p>
            </div>
            <div aria-label="Brand colors" role="img" className="flex -space-x-1.5">
              {Object.values(data.brand.colors).slice(0, 4).map((c, i) => (
                <span key={i} className="size-5 rounded-full ring-2 ring-paper" style={{ background: c }} />
              ))}
            </div>
          </div>
          {data.brand.tagline && <p className="mb-4 text-sm italic leading-snug text-ink-soft">“{data.brand.tagline}”</p>}
          {data.brand.voice.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {data.brand.voice.map((v) => <Badge key={v} tone="neutral">{v}</Badge>)}
            </div>
          ) : (
            <Link href="/brand-studio" className="text-sm font-medium text-navy underline underline-offset-4">Add your brand voice →</Link>
          )}
        </div>
      </header>

      <div key={`${active.id}-body`} className="space-y-12 lg:space-y-14">
        <QuickActions brand={data.brand} hero={data.designs[0]} />

        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 space-y-12 lg:col-span-7 xl:col-span-8">
            <RecentDesigns designs={data.designs} brand={data.brand} real={realDesigns ? realDesigns.filter((d) => d.brandId === active.id) : undefined} />
            <ActiveCampaigns campaigns={data.campaigns} designs={data.designs} brand={data.brand} live={!!realCampaigns} />
          </div>
          <aside className="min-w-0 space-y-8 lg:col-span-5 xl:col-span-4" aria-label="Schedule and progress">
            <UpNext items={data.upcoming} />
            <NextActions actions={data.nextActions} />
            <StatsPanel stats={data.stats} />
          </aside>
        </div>

        <Suggestions items={data.suggestions} brand={data.brand} />
      </div>
    </div>
  );
}
