"use client";

import { CalendarDays, ChevronLeft, ChevronRight, FlaskConical, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DocumentPreview } from "@/components/studio/document-preview";
import { useBrand } from "@/components/shell/brand-context";
import { Button } from "@/components/ui/button";
import { PlatformMark } from "@/components/ui/misc";
import { cn } from "@/lib/cn";
import { moveContentItem } from "@/lib/calendar/actions";
import { addDays, dayKey, groupByDay, isSameDay, monthGrid, moveToDay, parseDayKey, startOfDay, weekDays, type CalendarView } from "@/lib/calendar/dates";
import { displayTitle, type ContentItemDTO } from "@/lib/calendar/schema";
import type { DesignDTO } from "@/lib/studio/types";
import { ItemDialog, type DialogTarget } from "./item-dialog";

const STATUS_STYLE: Record<string, { label: string; dot: string; chip: string }> = {
  draft: { label: "Draft", dot: "bg-stone", chip: "bg-sand-soft ring-line" },
  ready: { label: "Ready", dot: "bg-warn", chip: "bg-warn-tint ring-warn/20" },
  scheduled: { label: "Scheduled", dot: "bg-ok", chip: "bg-ok-tint ring-ok/20" },
  published: { label: "Published", dot: "bg-navy", chip: "bg-paper ring-line-strong" },
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const monthTitle = (d: Date) => d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const longDay = (d: Date) => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

interface Props {
  view: CalendarView;
  focus: string;
  scheduled: ContentItemDTO[];
  unscheduled: ContentItemDTO[];
  designs: DesignDTO[];
  demo: boolean;
}

export function CalendarViewClient({ view, focus, scheduled, unscheduled, designs, demo }: Props) {
  const router = useRouter();
  const { active, brands, canEdit } = useBrand();
  const editable = canEdit && !demo;

  // Dates depend on the viewer's time zone, so the grid renders only after mount (avoids server/client mismatch).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [items, setItems] = useState<ContentItemDTO[]>([...scheduled, ...unscheduled]);
  useEffect(() => setItems([...scheduled, ...unscheduled]), [scheduled, unscheduled]);

  const [brandMode, setBrandMode] = useState<"active" | "all">("active");
  const [platform, setPlatform] = useState<"all" | "instagram" | "facebook">("all");
  const [status, setStatus] = useState<"all" | "draft" | "ready" | "scheduled">("all");
  const [target, setTarget] = useState<DialogTarget | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const focusDate = useMemo(() => parseDayKey(focus) ?? startOfDay(new Date()), [focus]);
  const today = useMemo(() => startOfDay(new Date()), []);
  const designById = useMemo(() => new Map(designs.map((d) => [d.id, d])), [designs]);
  const brandName = useMemo(() => new Map(brands.map((b) => [b.id, b.name])), [brands]);

  const visible = useMemo(
    () => items.filter((i) => (brandMode === "all" || i.brandId === active.id) && (platform === "all" || i.platform === platform) && (status === "all" || i.status === status)),
    [items, brandMode, active.id, platform, status],
  );
  const dated = useMemo(() => groupByDay(visible), [visible]);
  const undated = visible.filter((i) => !i.scheduledAt);

  const go = useCallback((v: CalendarView, d: Date) => router.push(`/calendar?view=${v}&d=${dayKey(d)}`), [router]);
  const step = (dir: 1 | -1) =>
    go(view, view === "month" ? new Date(focusDate.getFullYear(), focusDate.getMonth() + dir, 1) : addDays(focusDate, dir * (view === "week" ? 7 : 30)));

  const title =
    view === "month" ? monthTitle(focusDate) : view === "week" ? `${weekDays(focusDate)[0].toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${weekDays(focusDate)[6].toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}` : "Coming up";

  const openNew = (day?: Date) => setTarget({ item: null, defaults: { brandId: active.id, scheduledAt: day ? moveToDay(null, day).toISOString() : null } });
  const refresh = () => router.refresh();

  /* ---- drag & drop ---- */
  const drop = async (e: React.DragEvent, day: Date) => {
    e.preventDefault();
    setOverKey(null);
    const id = e.dataTransfer.getData("text/plain");
    const it = items.find((i) => i.id === id);
    if (!it || !editable) return;
    const next = moveToDay(it.scheduledAt, day).toISOString();
    if (next === it.scheduledAt) return;
    const before = items;
    setNotice(null);
    setItems((cur) => cur.map((i) => (i.id === id ? { ...i, scheduledAt: next, status: i.status === "draft" ? "scheduled" : i.status } : i)));
    const r = await moveContentItem(id, next);
    if (!r.ok) {
      setItems(before);
      setNotice(r.error);
    } else refresh();
  };

  const chip = (it: ContentItemDTO, compact?: boolean) => {
    const s = STATUS_STYLE[it.status] ?? STATUS_STYLE.draft;
    return (
      <button
        key={it.id}
        type="button"
        draggable={editable}
        onDragStart={(e) => { e.dataTransfer.setData("text/plain", it.id); e.dataTransfer.effectAllowed = "move"; }}
        onClick={() => setTarget({ item: it })}
        title={`${displayTitle(it)} — ${s.label}`}
        className={cn("flex w-full items-center gap-1.5 truncate rounded-[var(--radius-sm)] px-1.5 py-1 text-left text-[11px] leading-tight text-navy ring-1 transition-shadow hover:shadow-soft", s.chip, editable && "cursor-grab active:cursor-grabbing")}
      >
        <span className={cn("size-1.5 shrink-0 rounded-full", s.dot)} aria-hidden />
        {!compact && it.scheduledAt && <span className="shrink-0 tabular-nums text-ink-muted">{timeOf(it.scheduledAt)}</span>}
        <span className="truncate font-medium">{displayTitle(it)}</span>
        <span className="sr-only"> — {s.label}, {it.platform}</span>
      </button>
    );
  };

  const card = (it: ContentItemDTO) => {
    const s = STATUS_STYLE[it.status] ?? STATUS_STYLE.draft;
    const d = it.designId ? designById.get(it.designId) : undefined;
    return (
      <button
        key={it.id}
        type="button"
        draggable={editable}
        onDragStart={(e) => { e.dataTransfer.setData("text/plain", it.id); e.dataTransfer.effectAllowed = "move"; }}
        onClick={() => setTarget({ item: it })}
        className="flex w-full gap-3 rounded-[var(--radius-md)] bg-paper p-3 text-left ring-1 ring-line transition-shadow hover:shadow-soft"
      >
        {d ? (
          <div className="w-14 shrink-0 self-start overflow-hidden rounded-[var(--radius-sm)] ring-1 ring-black/10"><DocumentPreview doc={d.document} width={d.width} height={d.height} imageUrls={d.imageUrls} /></div>
        ) : (
          <div className="flex size-14 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-sand-soft text-ink-muted"><CalendarDays className="size-5" aria-hidden /></div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-navy">{displayTitle(it)}</p>
          <p className="mt-0.5 truncate text-xs text-ink-muted">{it.scheduledAt ? timeOf(it.scheduledAt) : "No date yet"}{brandMode === "all" && brandName.get(it.brandId) ? ` · ${brandName.get(it.brandId)}` : ""}</p>
          {it.caption && <p className="mt-1 line-clamp-2 text-xs text-ink-soft">{it.caption}</p>}
          <div className="mt-2 flex items-center gap-2">
            <PlatformMark platform={it.platform} className="size-5 text-[9px]" />
            <span className="inline-flex items-center gap-1.5 text-xs text-ink-soft"><span className={cn("size-1.5 rounded-full", s.dot)} aria-hidden />{s.label}</span>
          </div>
        </div>
      </button>
    );
  };

  /* ---- views ---- */
  const dayCell = (day: Date, inMonth: boolean) => {
    const key = dayKey(day);
    const list = dated.get(key) ?? [];
    const isToday = isSameDay(day, today);
    return (
      <div
        key={key}
        onDragOver={(e) => { if (editable) { e.preventDefault(); setOverKey(key); } }}
        onDragLeave={() => setOverKey((k) => (k === key ? null : k))}
        onDrop={(e) => drop(e, day)}
        className={cn("group relative flex min-h-28 flex-col gap-1 border-b border-r border-line p-1.5", !inMonth && "bg-sand-soft/50", overKey === key && "bg-coral-tint ring-2 ring-inset ring-coral")}
      >
        <div className="flex items-center justify-between">
          <span className={cn("inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums", isToday ? "bg-navy font-semibold text-canvas" : inMonth ? "text-navy" : "text-ink-muted")} aria-label={isToday ? `${longDay(day)}, today` : longDay(day)}>{day.getDate()}</span>
          {editable && <button type="button" onClick={() => openNew(day)} aria-label={`Add content on ${longDay(day)}`} className="inline-flex size-6 items-center justify-center rounded-full text-ink-muted opacity-0 transition-opacity hover:bg-sand focus:opacity-100 group-hover:opacity-100"><Plus className="size-3.5" /></button>}
        </div>
        {list.slice(0, 3).map((it) => chip(it, true))}
        {list.length > 3 && <button type="button" onClick={() => go("week", day)} className="px-1 text-left text-[11px] font-medium text-ink-soft underline-offset-2 hover:underline">+{list.length - 3} more</button>}
      </div>
    );
  };

  const agenda = (days: Date[]) => {
    const filled = days.filter((d) => (dated.get(dayKey(d)) ?? []).length > 0);
    if (!filled.length) return <p className="rounded-[var(--radius-md)] border border-dashed border-line-strong bg-paper/60 px-5 py-10 text-center text-sm text-ink-muted">Nothing planned in this period{editable ? " — add a piece or drag one from the tray." : "."}</p>;
    return (
      <ol className="space-y-6">
        {filled.map((d) => (
          <li key={dayKey(d)}>
            <h3 className={cn("mb-2 text-sm font-semibold", isSameDay(d, today) ? "text-coral-deep" : "text-navy")}>{longDay(d)}{isSameDay(d, today) && " · Today"}</h3>
            <ul className="space-y-2">{(dated.get(dayKey(d)) ?? []).map((it) => <li key={it.id}>{card(it)}</li>)}</ul>
          </li>
        ))}
      </ol>
    );
  };

  const grid = monthGrid(focusDate);
  const wk = weekDays(focusDate);
  const listDays = Array.from({ length: 90 }, (_, i) => addDays(focusDate, i));
  const monthDays = grid.flat();

  return (
    <div className="space-y-6">
      <header className="animate-[var(--animate-rise)]">
        <p className="eyebrow mb-3">Content Calendar</p>
        <h1 className="font-display text-[clamp(2rem,4vw,3rem)] font-medium leading-tight text-navy">Plan what goes out, and when</h1>
        <p className="mt-3 max-w-xl text-ink-soft">A planning view for {brandMode === "all" ? "all your brands" : active.name}. ContentPilot doesn’t publish for you — it keeps your plan, captions and designs together.</p>
      </header>

      {demo && (
        <div role="note" className="flex gap-3 rounded-[var(--radius-md)] bg-coral-tint px-4 py-3 text-sm text-navy ring-1 ring-coral-soft">
          <FlaskConical className="mt-0.5 size-4 shrink-0 text-coral-deep" aria-hidden />
          <p><strong className="font-semibold">Sample calendar.</strong> These pieces are fictional and read-only. Sign in to plan your own content.</p>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1" role="group" aria-label="Navigate">
          <Button variant="secondary" size="sm" onClick={() => step(-1)} aria-label="Previous"><ChevronLeft className="size-4" /></Button>
          <Button variant="secondary" size="sm" onClick={() => go(view, new Date())}>Today</Button>
          <Button variant="secondary" size="sm" onClick={() => step(1)} aria-label="Next"><ChevronRight className="size-4" /></Button>
        </div>
        <h2 className="mx-2 font-display text-xl text-navy" aria-live="polite">{mounted ? title : " "}</h2>
        <div role="tablist" aria-label="Calendar view" className="ml-auto flex rounded-[var(--radius-md)] bg-sand-soft p-1">
          {(["month", "week", "list"] as const).map((v) => (
            <button key={v} role="tab" aria-selected={view === v} type="button" onClick={() => go(v, focusDate)} className={cn("rounded-[var(--radius-sm)] px-3 py-1.5 text-sm font-medium capitalize transition-colors", view === v ? "bg-paper text-navy shadow-soft" : "text-ink-muted hover:text-navy")}>{v}</button>
          ))}
        </div>
        {editable && <Button size="sm" onClick={() => openNew()}><Plus className="size-4" aria-hidden /> New</Button>}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <div role="group" aria-label="Brand filter" className="flex rounded-full bg-sand-soft p-0.5">
          {([["active", active.name], ["all", "All brands"]] as const).map(([m, label]) => (
            <button key={m} type="button" aria-pressed={brandMode === m} onClick={() => setBrandMode(m)} className={cn("max-w-40 truncate rounded-full px-3 py-1 text-xs font-medium", brandMode === m ? "bg-paper text-navy shadow-soft" : "text-ink-muted hover:text-navy")}>{label}</button>
          ))}
        </div>
        <select aria-label="Platform filter" value={platform} onChange={(e) => setPlatform(e.target.value as typeof platform)} className="h-8 rounded-full border border-line-strong bg-paper px-3 text-xs text-navy"><option value="all">All platforms</option><option value="instagram">Instagram</option><option value="facebook">Facebook</option></select>
        <select aria-label="Status filter" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="h-8 rounded-full border border-line-strong bg-paper px-3 text-xs text-navy"><option value="all">All statuses</option><option value="draft">Draft</option><option value="ready">Ready</option><option value="scheduled">Scheduled</option></select>
        <ul className="ml-auto hidden items-center gap-3 text-xs text-ink-muted sm:flex" aria-label="Legend">{["draft", "ready", "scheduled"].map((k) => <li key={k} className="flex items-center gap-1.5"><span className={cn("size-2 rounded-full", STATUS_STYLE[k].dot)} aria-hidden />{STATUS_STYLE[k].label}</li>)}</ul>
      </div>
      {notice && <p role="alert" className="rounded-[var(--radius-sm)] bg-coral/15 px-3 py-2 text-sm text-navy">{notice}</p>}

      {!mounted ? (
        <div className="h-96 animate-pulse rounded-[var(--radius-lg)] bg-sand-soft" aria-hidden />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_260px] lg:items-start">
          <div className="min-w-0">
            {view === "month" && (
              <>
                <div className="hidden overflow-hidden rounded-[var(--radius-lg)] border-l border-t border-line bg-paper md:block">
                  <div className="grid grid-cols-7 border-b border-r border-line bg-sand-soft/60">{WEEKDAYS.map((w) => <div key={w} className="px-2 py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{w}</div>)}</div>
                  <div className="grid grid-cols-7">{grid.flat().map((d) => dayCell(d, d.getMonth() === focusDate.getMonth()))}</div>
                </div>
                <div className="md:hidden">{agenda(monthDays.filter((d) => d.getMonth() === focusDate.getMonth()))}</div>
              </>
            )}
            {view === "week" && (
              <div className="grid gap-3 lg:grid-cols-7">
                {wk.map((d) => {
                  const key = dayKey(d);
                  return (
                    <section
                      key={key}
                      aria-label={longDay(d)}
                      onDragOver={(e) => { if (editable) { e.preventDefault(); setOverKey(key); } }}
                      onDragLeave={() => setOverKey((k) => (k === key ? null : k))}
                      onDrop={(e) => drop(e, d)}
                      className={cn("min-h-32 rounded-[var(--radius-md)] bg-paper p-2.5 ring-1 ring-line", overKey === key && "bg-coral-tint ring-2 ring-coral")}
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <h3 className={cn("text-xs font-semibold", isSameDay(d, today) ? "text-coral-deep" : "text-navy")}>{d.toLocaleDateString("en-US", { weekday: "short", day: "numeric" })}</h3>
                        {editable && <button type="button" onClick={() => openNew(d)} aria-label={`Add content on ${longDay(d)}`} className="inline-flex size-6 items-center justify-center rounded-full text-ink-muted hover:bg-sand"><Plus className="size-3.5" /></button>}
                      </div>
                      <ul className="space-y-2">{(dated.get(key) ?? []).map((it) => <li key={it.id}>{chip(it)}</li>)}</ul>
                    </section>
                  );
                })}
              </div>
            )}
            {view === "list" && agenda(listDays)}
          </div>

          {/* Unscheduled tray */}
          <aside aria-label="Unscheduled content" className="rounded-[var(--radius-lg)] bg-sand-soft p-4 ring-1 ring-line lg:sticky lg:top-24">
            <h2 className="font-display text-lg text-navy">Unscheduled <span className="text-sm text-ink-muted">({undated.length})</span></h2>
            <p className="mt-1 text-xs text-ink-muted">{editable ? "Drag a piece onto a day to schedule it, or open it to pick a date." : "Pieces without a date."}</p>
            {undated.length === 0 ? (
              <p className="mt-4 text-sm text-ink-muted">Nothing waiting. Captions you save from the AI Copywriter land here.</p>
            ) : (
              <ul className="mt-3 space-y-1.5">{undated.map((it) => <li key={it.id}>{chip(it, true)}</li>)}</ul>
            )}
          </aside>
        </div>
      )}

      <ItemDialog target={target} designs={designs} onClose={() => setTarget(null)} onChanged={refresh} />
    </div>
  );
}
