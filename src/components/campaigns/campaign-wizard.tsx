"use client";

import { ArrowLeft, FlaskConical, Loader2, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useBrand } from "@/components/shell/brand-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PlatformMark } from "@/components/ui/misc";
import { cn } from "@/lib/cn";
import { createCampaign, planCampaign } from "@/lib/campaigns/actions";
import { DEFAULT_HOUR, addDays, dayKey, parseDayKey, startOfDay } from "@/lib/calendar/dates";
import { DURATIONS, OBJECTIVES, PLATFORMS, type Objective, type PlanPiece, type PlanPlatform } from "@/lib/campaigns/schema";

const field = "w-full rounded-[var(--radius-sm)] border border-line-strong bg-paper px-3 text-sm text-navy outline-none transition-shadow focus:border-navy focus:ring-2 focus:ring-navy/10";
const Label = ({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) => <label htmlFor={htmlFor} className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-ink-muted">{children}</label>;

/** Concrete local instant for a day offset, at the default posting hour. */
function instant(startKey: string, offset: number): Date {
  const base = parseDayKey(startKey) ?? startOfDay(new Date());
  const d = addDays(base, offset);
  d.setHours(DEFAULT_HOUR, 0, 0, 0);
  return d;
}
const dayLabel = (startKey: string, offset: number) => instant(startKey, offset).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

export function CampaignWizard({ aiConfigured, language }: { aiConfigured: boolean; language: "en" | "es" }) {
  const router = useRouter();
  const { active, live, canEdit } = useBrand();
  const [name, setName] = useState("");
  const [idea, setIdea] = useState("");
  const [audience, setAudience] = useState("");
  const [objective, setObjective] = useState<Objective>("Brand awareness");
  const [duration, setDuration] = useState<7 | 15 | 30>(15);
  const [perWeek, setPerWeek] = useState(3);
  const [platforms, setPlatforms] = useState<PlanPlatform[]>(["instagram"]);
  const [start, setStart] = useState(() => dayKey(addDays(startOfDay(new Date()), 1)));
  const [pending, startT] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<{ pieces: PlanPiece[]; starter: boolean; start: string; duration: number } | null>(null);

  const noBrand = active.id === "none";
  const togglePlatform = (p: PlanPlatform) => setPlatforms((cur) => (cur.includes(p) ? (cur.length > 1 ? cur.filter((x) => x !== p) : cur) : [...cur, p]));
  const input = () => ({ brandId: active.id, name, idea, objective, audience, durationDays: duration, postsPerWeek: perWeek, platforms, startDate: start, language });

  const build = () => {
    setError(null);
    startT(async () => {
      const r = await planCampaign(input());
      if (!r.ok) return setError(r.error);
      setPlan({ pieces: r.pieces, starter: r.starter, start, duration });
    });
  };

  const save = () => {
    if (!plan) return;
    setError(null);
    startT(async () => {
      const r = await createCampaign({ ...input(), startDate: plan.start, durationDays: plan.duration, pieces: plan.pieces.map((p) => ({ ...p, scheduledAt: instant(plan.start, p.dayOffset).toISOString() })) });
      if (!r.ok) return setError(r.error);
      router.push(`/campaigns/${r.id}`);
    });
  };

  const edit = (i: number, patch: Partial<PlanPiece>) => setPlan((p) => p && { ...p, pieces: p.pieces.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const remove = (i: number) => setPlan((p) => p && { ...p, pieces: p.pieces.filter((_, j) => j !== i) });

  if (plan) {
    return (
      <div className="space-y-5">
        <button type="button" onClick={() => { setPlan(null); setError(null); }} className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-navy"><ArrowLeft className="size-4" aria-hidden />Edit brief</button>
        <header>
          <h1 className="font-display text-3xl text-navy">{name}</h1>
          <p className="mt-1 text-sm text-ink-muted">{plan.pieces.length} pieces over {plan.duration} days, starting {dayLabel(plan.start, 0)}. Review and edit before saving.</p>
        </header>
        <p className="flex items-start gap-2 rounded-[var(--radius-md)] bg-sand-soft px-4 py-3 text-sm text-ink-soft ring-1 ring-line">
          {plan.starter ? <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden /> : <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden />}
          {plan.starter
            ? "Starter plan (no AI): dates, platforms and neutral post themes are arranged for you; captions are empty for you to write. Use the AI Copywriter to fill them in."
            : "Written by AI from your brand profile. Check facts, prices and dates before you use anything."}
        </p>
        <ul className="space-y-3">
          {plan.pieces.map((p, i) => (
            <li key={i} className="grid gap-3 rounded-[var(--radius-md)] bg-paper p-4 ring-1 ring-line sm:grid-cols-[150px_1fr]">
              <div className="flex items-center gap-2 sm:flex-col sm:items-start">
                <PlatformMark platform={p.platform} />
                <label className="text-xs text-ink-muted">
                  <span className="sr-only">Day for piece {i + 1}</span>
                  <select value={p.dayOffset} onChange={(e) => edit(i, { dayOffset: Number(e.target.value) })} className={cn(field, "h-9")}>
                    {Array.from({ length: plan.duration }, (_, d) => <option key={d} value={d}>{dayLabel(plan.start, d)}</option>)}
                  </select>
                </label>
              </div>
              <div className="space-y-2">
                <input aria-label={`Title of piece ${i + 1}`} value={p.title} maxLength={120} onChange={(e) => edit(i, { title: e.target.value })} className={cn(field, "h-9 font-medium")} />
                <textarea aria-label={`Caption of piece ${i + 1}`} value={p.caption} maxLength={5000} rows={p.caption ? 4 : 2} placeholder="Caption (optional, you can write it later)" onChange={(e) => edit(i, { caption: e.target.value })} className={cn(field, "py-2")} />
                <button type="button" onClick={() => remove(i)} disabled={plan.pieces.length <= 1} className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-coral-deep disabled:opacity-40"><Trash2 className="size-3.5" aria-hidden />Remove piece</button>
              </div>
            </li>
          ))}
        </ul>
        {error && <p role="alert" className="rounded-[var(--radius-sm)] bg-coral-tint px-3 py-2 text-sm text-coral-deep">{error}</p>}
        <div className="flex flex-wrap items-center gap-3">
          {live && canEdit ? (
            <Button variant="coral" onClick={save} disabled={pending}>{pending && <Loader2 className="size-4 animate-spin" aria-hidden />}Save campaign and add to calendar</Button>
          ) : (
            <Button variant="secondary" disabled title="Sign in to save">Sign in to save</Button>
          )}
          {!live && <span className="text-xs text-ink-muted">This is the public demo, nothing can be saved.</span>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link href="/campaigns" className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-navy"><ArrowLeft className="size-4" aria-hidden />Campaigns</Link>
      <header>
        <h1 className="font-display text-3xl text-navy">New campaign</h1>
        <p className="mt-1 text-sm text-ink-muted">For <strong className="text-navy">{active.name}</strong>. You&rsquo;ll review the plan before anything is saved.</p>
      </header>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {aiConfigured && live
          ? <Badge tone="neutral"><Sparkles className="size-3" aria-hidden />AI writes titles and captions (uses 1 credit)</Badge>
          : <Badge tone="neutral"><FlaskConical className="size-3" aria-hidden />No AI: you&rsquo;ll get a starter plan with empty captions</Badge>}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); build(); }} className="grid gap-5 rounded-[var(--radius-lg)] bg-paper p-5 ring-1 ring-line sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="c-name">Campaign name</Label>
          <input id="c-name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className={cn(field, "h-10")} placeholder="e.g. Spring refresh" />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="c-idea">Idea (optional)</Label>
          <textarea id="c-idea" maxLength={1000} rows={3} value={idea} onChange={(e) => setIdea(e.target.value)} className={cn(field, "py-2")} placeholder="What are you promoting or celebrating? Include real details only. Anything you leave out becomes a [placeholder]." />
        </div>
        <div>
          <Label htmlFor="c-obj">Objective</Label>
          <select id="c-obj" value={objective} onChange={(e) => setObjective(e.target.value as Objective)} className={cn(field, "h-10")}>{OBJECTIVES.map((o) => <option key={o}>{o}</option>)}</select>
        </div>
        <div>
          <Label htmlFor="c-aud">Audience (optional)</Label>
          <input id="c-aud" maxLength={300} value={audience} onChange={(e) => setAudience(e.target.value)} className={cn(field, "h-10")} placeholder="Defaults to your brand audience" />
        </div>
        <div>
          <Label htmlFor="c-dur">Duration</Label>
          <select id="c-dur" value={duration} onChange={(e) => setDuration(Number(e.target.value) as 7 | 15 | 30)} className={cn(field, "h-10")}>{DURATIONS.map((d) => <option key={d} value={d}>{d} days</option>)}</select>
        </div>
        <div>
          <Label htmlFor="c-ppw">Posts per week</Label>
          <select id="c-ppw" value={perWeek} onChange={(e) => setPerWeek(Number(e.target.value))} className={cn(field, "h-10")}>{[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n}>{n}</option>)}</select>
        </div>
        <div>
          <Label htmlFor="c-start">Start date</Label>
          <input id="c-start" type="date" required value={start} onChange={(e) => setStart(e.target.value)} className={cn(field, "h-10")} />
        </div>
        <fieldset>
          <legend className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-ink-muted">Platforms</legend>
          <div className="flex gap-2">
            {PLATFORMS.map((p) => (
              <button key={p} type="button" aria-pressed={platforms.includes(p)} onClick={() => togglePlatform(p)} className={cn("inline-flex h-10 items-center gap-2 rounded-[var(--radius-sm)] px-3 text-sm ring-1 transition-colors", platforms.includes(p) ? "bg-navy text-canvas ring-navy" : "bg-paper text-ink-soft ring-line-strong hover:bg-sand-soft")}>
                {p === "instagram" ? "Instagram" : "Facebook"}
              </button>
            ))}
          </div>
        </fieldset>
        {error && <p role="alert" className="rounded-[var(--radius-sm)] bg-coral-tint px-3 py-2 text-sm text-coral-deep sm:col-span-2">{error}</p>}
        <div className="sm:col-span-2">
          <Button type="submit" variant="primary" disabled={pending || noBrand || !name.trim() || (live && !canEdit)}>
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}Build plan
          </Button>
          {live && !canEdit && <p className="mt-2 text-xs text-ink-muted">Viewers can&rsquo;t plan campaigns.</p>}
          {noBrand && <p className="mt-2 text-xs text-ink-muted">Create a brand first in Brand Studio.</p>}
        </div>
      </form>
    </div>
  );
}
