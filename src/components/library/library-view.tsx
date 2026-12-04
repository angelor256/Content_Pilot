"use client";

import { Check, Copy, FlaskConical, ImageIcon, Loader2, PenTool, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { PostPreview } from "@/components/art/post-preview";
import { DesignCard } from "@/components/studio/design-card";
import { ItemDialog, type DialogTarget } from "@/components/calendar/item-dialog";
import { useBrand } from "@/components/shell/brand-context";
import { LinkButton } from "@/components/ui/button";
import { PlatformMark } from "@/components/ui/misc";
import { cn } from "@/lib/cn";
import { listAssets, type AssetDTO } from "@/lib/brand/actions";
import { displayTitle, type ContentItemDTO } from "@/lib/calendar/schema";
import { getDashboardData } from "@/lib/data/repository";
import { FORMAT_LABEL, relativeTime } from "@/lib/format";
import type { DesignDTO } from "@/lib/studio/types";

type Tab = "designs" | "captions" | "images";
const STATUS_LABEL: Record<string, string> = { draft: "Draft", ready: "Ready", scheduled: "Scheduled", published: "Published" };

export function LibraryView({ designs, captions, demo }: { designs: DesignDTO[]; captions: ContentItemDTO[]; demo: boolean }) {
  const router = useRouter();
  const { active, brands, live, canEdit } = useBrand();
  const [tab, setTab] = useState<Tab>("designs");
  const [q, setQ] = useState("");
  const [brandMode, setBrandMode] = useState<"active" | "all">("active");
  const [sort, setSort] = useState<"new" | "name">("new");
  const [target, setTarget] = useState<DialogTarget | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const brandName = useMemo(() => new Map(brands.map((b) => [b.id, b.name])), [brands]);
  const needle = q.trim().toLowerCase();
  const inBrand = (id: string | null) => brandMode === "all" || id === active.id;

  const shownDesigns = useMemo(() => {
    const list = designs.filter((d) => inBrand(d.brandId) && (!needle || d.title.toLowerCase().includes(needle)));
    return sort === "name" ? [...list].sort((a, b) => a.title.localeCompare(b.title)) : list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [designs, needle, sort, brandMode, active.id]);
  const shownCaptions = useMemo(() => {
    const list = captions.filter((c) => inBrand(c.brandId) && (!needle || `${c.title} ${c.caption ?? ""}`.toLowerCase().includes(needle)));
    return sort === "name" ? [...list].sort((a, b) => displayTitle(a).localeCompare(displayTitle(b))) : list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [captions, needle, sort, brandMode, active.id]);
  const sampleDesigns = useMemo(() => (demo ? getDashboardData(active).designs.filter((d) => !needle || d.title.toLowerCase().includes(needle)) : []), [demo, active, needle]);

  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied((c) => (c === id ? null : c)), 1800);
    } catch {
      setNote("Your browser blocked copying. Select the text and copy it manually.");
    }
  };

  const TABS: { id: Tab; label: string; count?: number }[] = [
    { id: "designs", label: "Designs", count: demo ? sampleDesigns.length : shownDesigns.length },
    { id: "captions", label: "Captions", count: demo ? undefined : shownCaptions.length },
    { id: "images", label: "Images" },
  ];

  return (
    <div className="space-y-8">
      <header className="animate-[var(--animate-rise)]">
        <p className="eyebrow mb-3">Content Library</p>
        <h1 className="font-display text-[clamp(2rem,4vw,3rem)] font-medium leading-tight text-navy">Everything you’ve made, in one place</h1>
        <p className="mt-3 max-w-xl text-ink-soft">Search your designs, captions and brand images for {brandMode === "all" ? "all brands" : active.name}.</p>
      </header>

      {demo && (
        <div role="note" className="flex gap-3 rounded-[var(--radius-md)] bg-coral-tint px-4 py-3 text-sm text-navy ring-1 ring-coral-soft">
          <FlaskConical className="mt-0.5 size-4 shrink-0 text-coral-deep" aria-hidden />
          <p><strong className="font-semibold">Sample library.</strong> The designs below are fictional placeholders. Sign in to build your own library.</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Library sections" className="flex rounded-[var(--radius-md)] bg-sand-soft p-1">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} type="button" onClick={() => setTab(t.id)} className={cn("rounded-[var(--radius-sm)] px-3.5 py-1.5 text-sm font-medium transition-colors", tab === t.id ? "bg-paper text-navy shadow-soft" : "text-ink-muted hover:text-navy")}>
              {t.label}{t.count !== undefined && <span className="ml-1.5 text-xs text-ink-muted">{t.count}</span>}
            </button>
          ))}
        </div>
        <label className="relative min-w-48 flex-1 sm:max-w-xs">
          <span className="sr-only">Search the library</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="h-10 w-full rounded-full border border-line-strong bg-paper pl-9 pr-3 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-navy/10" />
        </label>
        <div role="group" aria-label="Brand filter" className="flex rounded-full bg-sand-soft p-0.5">
          {([["active", active.name], ["all", "All brands"]] as const).map(([m, label]) => (
            <button key={m} type="button" aria-pressed={brandMode === m} onClick={() => setBrandMode(m)} className={cn("max-w-40 truncate rounded-full px-3 py-1.5 text-xs font-medium", brandMode === m ? "bg-paper text-navy shadow-soft" : "text-ink-muted hover:text-navy")}>{label}</button>
          ))}
        </div>
        {tab !== "images" && (
          <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="h-9 rounded-full border border-line-strong bg-paper px-3 text-xs text-navy"><option value="new">Newest first</option><option value="name">Name A–Z</option></select>
        )}
      </div>

      {tab === "designs" &&
        (demo ? (
          sampleDesigns.length === 0 ? <Empty icon={<PenTool className="size-5" />} title="No sample designs match" text="Try a different search." /> : (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 xl:grid-cols-4">
              {sampleDesigns.map((d) => (
                <li key={d.id}>
                  <div className="overflow-hidden rounded-[var(--radius-md)] shadow-soft ring-1 ring-black/5"><PostPreview spec={d.preview} brand={active} format={d.format} /></div>
                  <p className="mt-3 truncate text-sm font-semibold text-navy">{d.title}</p>
                  <p className="text-xs text-ink-muted">{FORMAT_LABEL[d.format]} · Sample</p>
                </li>
              ))}
            </ul>
          )
        ) : shownDesigns.length === 0 ? (
          <Empty icon={<PenTool className="size-5" />} title={needle ? "No designs match" : "No designs yet"} text={needle ? "Try a different search or switch to all brands." : "Designs you save in Content Studio appear here."} action={!needle && <LinkButton href={`/content-studio?brand=${active.id}`}>Open Content Studio</LinkButton>} />
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 xl:grid-cols-4">
            {shownDesigns.map((d) => <DesignCard key={d.id} design={d} brandName={brandMode === "all" && d.brandId ? brandName.get(d.brandId) : undefined} />)}
          </ul>
        ))}

      {tab === "captions" &&
        (demo ? (
          <Empty icon={<Copy className="size-5" />} title="No captions in demo mode" text="Captions you save from the AI Copywriter are kept here once you sign in." />
        ) : shownCaptions.length === 0 ? (
          <Empty icon={<Copy className="size-5" />} title={needle ? "No captions match" : "No captions yet"} text={needle ? "Try a different search." : "Save captions from the AI Copywriter or write them when planning a piece in the calendar."} action={!needle && <LinkButton href="/copywriter">Open AI Copywriter</LinkButton>} />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {shownCaptions.map((c) => (
              <li key={c.id} className="flex flex-col rounded-[var(--radius-md)] bg-paper p-4 ring-1 ring-line">
                <div className="mb-2 flex items-center gap-2">
                  <PlatformMark platform={c.platform} className="size-5 text-[9px]" />
                  <p className="min-w-0 flex-1 truncate text-sm font-semibold text-navy">{displayTitle(c)}</p>
                  <span className="shrink-0 rounded-full bg-sand-soft px-2 py-0.5 text-[11px] text-ink-soft">{STATUS_LABEL[c.status]}</span>
                </div>
                <p className="line-clamp-4 flex-1 whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">{c.caption}</p>
                <div className="mt-3 flex items-center justify-between gap-2 text-xs text-ink-muted">
                  <span suppressHydrationWarning>{brandMode === "all" && brandName.get(c.brandId) ? `${brandName.get(c.brandId)} · ` : ""}{c.scheduledAt ? `Planned ${new Date(c.scheduledAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : relativeTime(c.createdAt)}</span>
                  <span className="flex gap-1">
                    <button type="button" onClick={() => copy(c.id, c.caption ?? "")} className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 font-medium text-navy hover:bg-sand-soft">{copied === c.id ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}{copied === c.id ? "Copied" : "Copy"}</button>
                    <button type="button" onClick={() => setTarget({ item: c })} className="inline-flex h-8 items-center rounded-full px-3 font-medium text-navy hover:bg-sand-soft">{c.scheduledAt || !canEdit || !live ? "Details" : "Schedule"}</button>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        ))}
      {note && <p role="status" className="text-sm text-ink-soft">{note}</p>}

      {tab === "images" && <ImagesTab brandId={active.id} brandName={active.name} usable={live && !active.isDemo && active.id !== "none"} needle={needle} />}

      <ItemDialog target={target} designs={designs} onClose={() => setTarget(null)} onChanged={() => router.refresh()} />
    </div>
  );
}

function Empty({ icon, title, text, action }: { icon: React.ReactNode; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-paper/60 px-6 py-14 text-center">
      <span className="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-sand text-navy">{icon}</span>
      <p className="font-display text-xl text-navy">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-ink-muted">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

function ImagesTab({ brandId, brandName, usable, needle }: { brandId: string; brandName: string; usable: boolean; needle: string }) {
  const [assets, setAssets] = useState<AssetDTO[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!usable) return;
    let alive = true;
    setAssets(null);
    setError(null);
    listAssets(brandId).then((r) => {
      if (!alive) return;
      if (r.ok) setAssets(r.assets);
      else setError(r.error);
    });
    return () => {
      alive = false;
    };
  }, [brandId, usable]);

  if (!usable) return <Empty icon={<ImageIcon className="size-5" />} title="Brand images need an account" text="Photos and logos you upload in Brand Studio show up here. Demo mode has no stored images." />;
  if (error) return <p role="alert" className="rounded-[var(--radius-sm)] bg-coral/15 px-3 py-2 text-sm text-navy">{error}</p>;
  if (assets === null) return <p className="flex items-center gap-2 text-sm text-ink-muted"><Loader2 className="size-4 animate-spin" aria-hidden /> Loading images…</p>;
  const list = assets.filter((a) => !needle || a.name.toLowerCase().includes(needle));
  if (!list.length) return <Empty icon={<ImageIcon className="size-5" />} title={needle ? "No images match" : `No images for ${brandName} yet`} text={needle ? "Try a different search." : "Upload logos and photos in Brand Studio, or directly from the editor."} action={!needle && <LinkButton href="/brand-studio">Open Brand Studio</LinkButton>} />;
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-5">
      {list.map((a) => (
        <li key={a.id}>
          <div className="aspect-square overflow-hidden rounded-[var(--radius-md)] bg-sand-soft ring-1 ring-line">
            {a.url && (
              // eslint-disable-next-line @next/next/no-img-element -- signed private URL
              <img src={a.url} alt={a.name} loading="lazy" className="size-full object-cover" />
            )}
          </div>
          <p className="mt-2 truncate text-xs font-medium text-navy">{a.name}</p>
          <p className="text-[11px] capitalize text-ink-muted">{a.assetType}</p>
        </li>
      ))}
      <li className="col-span-full text-xs text-ink-muted">Manage images in <Link href="/brand-studio" className="underline underline-offset-4">Brand Studio</Link>.</li>
    </ul>
  );
}
