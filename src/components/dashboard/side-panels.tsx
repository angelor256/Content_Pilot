import { ArrowRight, CalendarDays, Check, TrendingUp } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { PlatformMark, SectionHeader, SparkBars } from "@/components/ui/misc";
import { cn } from "@/lib/cn";
import { formatDay, formatTime } from "@/lib/format";
import type { DashboardStats, NextAction, UpcomingContent } from "@/lib/types";

export function UpNext({ items }: { items: UpcomingContent[] }) {
  let lastDay = "";
  return (
    <section aria-labelledby="upnext-h">
      <SectionHeader eyebrow="Content Calendar" title="Up next" />
      <h2 id="upnext-h" className="sr-only">Up next</h2>
      {items.length === 0 ? (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-paper/60 p-8 text-center">
          <CalendarDays className="mx-auto mb-3 size-6 text-stone" aria-hidden />
          <p className="font-display text-lg text-navy">Nothing scheduled</p>
          <p className="mt-1 text-sm text-ink-muted">Assign a design to a date and it will appear here.</p>
        </div>
      ) : (
        <ol className="rounded-[var(--radius-lg)] bg-paper p-2 ring-1 ring-line">
          {items.slice(0, 5).map((u, i) => {
            const { weekday, day } = formatDay(u.scheduledAt);
            const key = `${weekday}${day}`;
            const first = key !== lastDay;
            lastDay = key;
            return (
              <li key={u.id} className="stagger flex gap-3 rounded-[var(--radius-md)] p-3 transition-colors hover:bg-canvas" style={{ "--i": i + 3 } as React.CSSProperties}>
                <div className="w-10 shrink-0 text-center" aria-hidden={!first}>
                  {first ? (
                    <>
                      <p className="eyebrow !text-[10px]">{weekday}</p>
                      <p className="font-display text-2xl leading-none text-navy">{day}</p>
                    </>
                  ) : null}
                </div>
                <div className="min-w-0 flex-1 border-l border-line pl-3">
                  <p className="truncate text-sm font-medium text-navy">{u.title}</p>
                  <p className="mt-0.5 truncate text-xs text-ink-muted">
                    {formatTime(u.scheduledAt)}{u.campaignName ? ` · ${u.campaignName}` : ""}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <PlatformMark platform={u.platform} className="size-5 text-[9px]" />
                    <StatusBadge status={u.status} />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <Link href="/calendar" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-navy underline-offset-4 hover:underline">
        Open calendar <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </section>
  );
}

export function NextActions({ actions }: { actions: NextAction[] }) {
  const done = actions.filter((a) => a.done).length;
  return (
    <section aria-labelledby="next-h" className="rounded-[var(--radius-lg)] bg-sand-soft p-5 ring-1 ring-line">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 id="next-h" className="font-display text-xl text-navy">Next steps</h2>
        <span className="text-xs tabular-nums text-ink-muted">{done} of {actions.length}</span>
      </div>
      <ul className="space-y-1">
        {actions.map((a) => (
          <li key={a.id}>
            <Link href={a.href} className="group flex items-start gap-3 rounded-[var(--radius-md)] p-2 -mx-2 transition-colors hover:bg-paper/70">
              <span
                aria-hidden
                className={cn("mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full ring-1 transition-colors", a.done ? "bg-navy text-canvas ring-navy" : "bg-paper text-transparent ring-line-strong group-hover:ring-navy")}
              >
                <Check className="size-3" strokeWidth={3} />
              </span>
              <span className="min-w-0">
                <span className={cn("block text-sm font-medium", a.done ? "text-ink-muted line-through decoration-line-strong" : "text-navy")}>
                  {a.label}
                  <span className="sr-only">{a.done ? " (completed)" : ""}</span>
                </span>
                <span className="block text-xs text-ink-muted">{a.hint}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function StatsPanel({ stats }: { stats: DashboardStats }) {
  const up = stats.designsDelta >= 0;
  return (
    <section aria-labelledby="stats-h" className="rounded-[var(--radius-lg)] bg-paper p-5 ring-1 ring-line">
      <div className="mb-5 flex items-center justify-between">
        <h2 id="stats-h" className="font-display text-xl text-navy">This month</h2>
        {stats.designsDelta !== 0 && (
          <span className={cn("inline-flex items-center gap-1 text-xs font-medium", up ? "text-ok" : "text-coral-deep")}>
            <TrendingUp className={cn("size-3.5", !up && "rotate-180")} aria-hidden />
            {up ? "+" : ""}{stats.designsDelta}% designs
          </span>
        )}
      </div>
      <dl className="mb-6 grid grid-cols-3 gap-2">
        {[
          { k: "Designs", v: stats.designsThisMonth },
          { k: "Captions", v: stats.captionsThisMonth },
          { k: "Scheduled", v: stats.scheduled },
        ].map((s) => (
          <div key={s.k}>
            <dd className="font-display text-[2rem] leading-none text-navy tabular-nums">{s.v}</dd>
            <dt className="mt-1.5 text-xs text-ink-muted">{s.k}</dt>
          </div>
        ))}
      </dl>
      <p className="eyebrow mb-3">Designs per week · last 8 weeks</p>
      <SparkBars data={stats.weekly} label="Designs created per week over the last eight weeks" />
    </section>
  );
}
