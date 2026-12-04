"use client";

import { ArrowLeft, CalendarDays, Loader2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useBrand } from "@/components/shell/brand-context";
import { StatusBadge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { PlatformMark, ProgressBar } from "@/components/ui/misc";
import { cn } from "@/lib/cn";
import { dayKey } from "@/lib/calendar/dates";
import { displayTitle, type ContentItemDTO } from "@/lib/calendar/schema";
import { deleteCampaign, setCampaignStatus } from "@/lib/campaigns/actions";
import { CAMPAIGN_STATUSES, type CampaignDTO } from "@/lib/campaigns/schema";
import { formatRange } from "@/lib/format";

const STATUS_LABEL: Record<string, string> = { draft: "Draft", ready: "Ready", scheduled: "Scheduled", published: "Published" };

export function CampaignDetail({ campaign: c, pieces }: { campaign: CampaignDTO; pieces: ContentItemDTO[] }) {
  const router = useRouter();
  const { canEdit } = useBrand();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const pct = c.total ? (c.ready / c.total) * 100 : 0;
  const first = pieces.find((p) => p.scheduledAt);

  const setStatus = (s: string) => {
    setError(null);
    start(async () => {
      const r = await setCampaignStatus(c.id, s);
      if (!r.ok) return setError(r.error);
      router.refresh();
    });
  };
  const del = (withPieces: boolean) => {
    setError(null);
    start(async () => {
      const r = await deleteCampaign(c.id, withPieces);
      if (!r.ok) return setError(r.error);
      router.push("/campaigns");
    });
  };

  return (
    <div className="space-y-6">
      <Link href="/campaigns" className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-navy"><ArrowLeft className="size-4" aria-hidden />Campaigns</Link>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2"><StatusBadge status={c.status} />{c.objective && <span className="text-xs text-ink-muted">{c.objective}</span>}</div>
        <h1 className="font-display text-3xl text-navy">{c.name}</h1>
        {c.idea && <p className="max-w-2xl text-sm text-ink-soft">{c.idea}</p>}
        <div className="flex max-w-md items-center gap-3">
          <ProgressBar value={pct} label="Campaign progress" className="flex-1" />
          <span className="text-xs tabular-nums text-ink-muted">{c.ready}/{c.total} ready or scheduled</span>
        </div>
        {c.startDate && c.endDate && <p className="text-xs text-ink-muted">{formatRange(c.startDate, c.endDate)}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <LinkButton href={first?.scheduledAt ? `/calendar?view=month&d=${dayKey(new Date(first.scheduledAt))}` : "/calendar"} variant="secondary" size="sm"><CalendarDays className="size-4" aria-hidden />Open in calendar</LinkButton>
          {canEdit && (
            <label className="flex items-center gap-2 text-sm text-ink-soft">
              Status
              <select value={c.status} disabled={pending} onChange={(e) => setStatus(e.target.value)} className="h-8 rounded-[var(--radius-sm)] border border-line-strong bg-paper px-2 text-sm text-navy">
                {CAMPAIGN_STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
              </select>
            </label>
          )}
        </div>
      </header>

      {error && <p role="alert" className="rounded-[var(--radius-sm)] bg-coral-tint px-3 py-2 text-sm text-coral-deep">{error}</p>}

      <section aria-labelledby="pieces-h">
        <h2 id="pieces-h" className="mb-3 font-display text-xl text-navy">Pieces</h2>
        {pieces.length === 0 ? (
          <p className="rounded-[var(--radius-md)] border border-dashed border-line-strong px-4 py-8 text-center text-sm text-ink-muted">No pieces left in this campaign.</p>
        ) : (
          <ul className="space-y-2">
            {pieces.map((p) => (
              <li key={p.id} className="flex gap-3 rounded-[var(--radius-md)] bg-paper p-3 ring-1 ring-line">
                <PlatformMark platform={p.platform} className="mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-navy">{displayTitle(p)}</p>
                  <p className="text-xs text-ink-muted">{p.scheduledAt ? new Date(p.scheduledAt).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "No date"} · {STATUS_LABEL[p.status] ?? p.status}</p>
                  {p.caption && <p className="mt-1 line-clamp-2 text-xs text-ink-soft">{p.caption}</p>}
                </div>
                {p.scheduledAt && <Link href={`/calendar?view=week&d=${dayKey(new Date(p.scheduledAt))}`} className="shrink-0 self-center text-xs text-navy underline-offset-4 hover:underline">Edit in calendar</Link>}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-ink-muted">Open a piece in the calendar to edit its caption, attach a design or mark it ready.</p>
      </section>

      {canEdit && (
        <section aria-labelledby="danger-h" className="rounded-[var(--radius-md)] ring-1 ring-line p-4">
          <h2 id="danger-h" className="text-sm font-semibold text-navy">Delete campaign</h2>
          {!confirm ? (
            <Button variant="secondary" size="sm" className="mt-2" onClick={() => setConfirm(true)}><Trash2 className="size-4" aria-hidden />Delete…</Button>
          ) : (
            <div className="mt-2 space-y-2 text-sm text-ink-soft">
              <p>Keep the pieces on your calendar (unlinked), or delete them too? Published pieces are always kept.</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" disabled={pending} onClick={() => del(false)}>{pending && <Loader2 className="size-4 animate-spin" aria-hidden />}Delete campaign, keep pieces</Button>
                <Button size="sm" variant="coral" disabled={pending} onClick={() => del(true)}>Delete campaign and pieces</Button>
                <Button size="sm" variant="ghost" disabled={pending} onClick={() => setConfirm(false)}>Cancel</Button>
              </div>
            </div>
          )}
        </section>
      )}
      <span className={cn("sr-only")} aria-live="polite">{pending ? "Working…" : ""}</span>
    </div>
  );
}
