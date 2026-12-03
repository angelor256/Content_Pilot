"use client";

import { Check, Copy, FlaskConical, Loader2, Lightbulb, PenLine, RefreshCw, Save, Sparkles, Trash2, Wand2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { useBrand } from "@/components/shell/brand-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/misc";
import { cn } from "@/lib/cn";
import { deleteDraft, generateCopy, saveDraft } from "@/lib/ai/actions";
import type { AiUsage, DraftDTO } from "@/lib/ai/queries";
import { CAPTION_LENGTHS, LANGUAGES, PLATFORMS, REWRITE_ACTIONS, type CopyData, type CopyInput, type Language } from "@/lib/ai/schema";
import { relativeTime } from "@/lib/format";

type Tab = "caption" | "rewrite" | "ideas";
const TABS: { id: Tab; label: string; icon: typeof PenLine; blurb: string }[] = [
  { id: "caption", label: "Captions", icon: PenLine, blurb: "Three caption options with hashtags." },
  { id: "rewrite", label: "Rewrite", icon: Wand2, blurb: "Improve, shorten, warm up or translate your own text." },
  { id: "ideas", label: "Ideas", icon: Lightbulb, blurb: "Six content ideas tailored to your business." },
];

const field = "w-full rounded-[var(--radius-sm)] border border-line-strong bg-paper px-3 text-sm text-navy outline-none transition-shadow focus:border-navy focus:ring-2 focus:ring-navy/10";
const Label = ({ children }: { children: React.ReactNode }) => <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-ink-muted">{children}</span>;

export function CopywriterStudio({ mode, defaultLanguage, usage, drafts }: { mode: "ai" | "sample"; defaultLanguage: Language; usage: AiUsage | null; drafts: DraftDTO[] }) {
  const router = useRouter();
  const { active, live, canEdit } = useBrand();
  const formRef = useRef<HTMLDivElement>(null);

  const [tab, setTab] = useState<Tab>("caption");
  const [language, setLanguage] = useState<Language>(defaultLanguage);
  const [platform, setPlatform] = useState<(typeof PLATFORMS)[number]>("instagram");
  const [topic, setTopic] = useState("");
  const [length, setLength] = useState<(typeof CAPTION_LENGTHS)[number]>("medium");
  const [emojis, setEmojis] = useState(true);
  const [cta, setCta] = useState(true);
  const [text, setText] = useState("");
  const [action, setAction] = useState<string>("fix");
  const [focus, setFocus] = useState("");

  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [out, setOut] = useState<{ result: CopyData; sample: boolean } | null>(null);
  const [used, setUsed] = useState<{ used: number; limit: number } | null>(usage ? { used: usage.used, limit: usage.limit } : null);
  const [copied, setCopied] = useState<string | null>(null);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [note, setNote] = useState<string | null>(null);

  const noBrand = active.id === "none";
  const valid = tab === "caption" ? topic.trim().length >= 3 : tab === "rewrite" ? text.trim().length >= 1 : true;
  const brandId = active.id;

  const run = () => {
    setError(null);
    setNote(null);
    const input: CopyInput =
      tab === "caption"
        ? { kind: "caption", brandId, language, platform, topic, length, emojis, cta }
        : tab === "rewrite"
          ? { kind: "rewrite", brandId, language, action, text }
          : { kind: "ideas", brandId, language, focus: focus || undefined };
    start(async () => {
      const r = await generateCopy(input);
      if (!r.ok) return setError(r.error);
      setOut({ result: r.result, sample: r.sample });
      if (r.usage) setUsed(r.usage);
    });
  };

  const copy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1800);
    } catch {
      setNote("Your browser blocked copying. Select the text and copy it manually.");
    }
  };

  const save = (key: string, caption: string) =>
    start(async () => {
      const r = await saveDraft({ brandId, platform, caption });
      if (!r.ok) return setNote(r.error);
      setSaved((s) => new Set(s).add(key));
      setNote("Saved to your drafts below.");
      router.refresh();
    });

  const remove = (id: string) =>
    start(async () => {
      const r = await deleteDraft(id);
      if (!r.ok) return setNote(r.error);
      router.refresh();
    });

  const brandDrafts = drafts.filter((d) => d.brandId === active.id);
  const pct = used && used.limit > 0 ? (used.used / used.limit) * 100 : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <header className="animate-[var(--animate-rise)]">
        <p className="eyebrow mb-3">AI Copywriter</p>
        <h1 className="font-display text-[clamp(2rem,4vw,3rem)] font-medium leading-tight text-navy">Words that sound like {active.name}</h1>
        <p className="mt-3 max-w-xl text-ink-soft">Everything is written using your brand profile — voice, audience and what you sell. Review before you post: AI can get details wrong.</p>
      </header>

      {mode === "sample" ? (
        <div role="note" className="flex gap-3 rounded-[var(--radius-md)] bg-coral-tint px-4 py-3 text-sm text-navy ring-1 ring-coral-soft">
          <FlaskConical className="mt-0.5 size-4 shrink-0 text-coral-deep" aria-hidden />
          <p>
            <strong className="font-semibold">Sample mode.</strong>{" "}
            {live ? "No AI provider key is configured on the server, so results come from simple templates — not AI. Add OPENAI_API_KEY in your deployment settings to switch on real generation." : "The public demo shows template-based samples, not real AI. Sign in with an account that has AI connected to generate real copy."}{" "}
            Samples never use your monthly credits. Rewrite needs real AI.
          </p>
        </div>
      ) : (
        used && (
          <div className="flex items-center gap-4 rounded-[var(--radius-md)] bg-paper px-4 py-3 ring-1 ring-line">
            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex justify-between text-xs text-ink-soft">
                <span>AI generations this month</span>
                <span className="tabular-nums font-medium text-navy">{used.used} / {used.limit}</span>
              </div>
              <ProgressBar value={pct} label="AI generations used this month" />
            </div>
            {pct >= 80 && <Badge tone="warn">{pct >= 100 ? "Limit reached" : "Almost out"}</Badge>}
          </div>
        )
      )}

      <div ref={formRef} className="grid gap-8 lg:grid-cols-[minmax(0,380px)_1fr]">
        {/* Form */}
        <section aria-label="Generator" className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div role="tablist" aria-label="What do you want to write?" className="flex rounded-[var(--radius-md)] bg-sand-soft p-1">
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} type="button" onClick={() => { setTab(t.id); setError(null); }} className={cn("flex flex-1 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] py-2 text-sm font-medium transition-colors", tab === t.id ? "bg-paper text-navy shadow-soft" : "text-ink-muted hover:text-navy")}>
                <t.icon className="size-4" aria-hidden /> {t.label}
              </button>
            ))}
          </div>
          <p className="text-sm text-ink-soft">{TABS.find((t) => t.id === tab)!.blurb}</p>

          {tab === "caption" && (
            <>
              <label className="block">
                <Label>What is the post about?</Label>
                <textarea value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={600} rows={4} placeholder="e.g. We’re launching our spring menu this Friday with three new vegetarian dishes" className={cn(field, "resize-y py-2.5")} />
                <span className="mt-1 block text-right text-[11px] text-ink-muted">{topic.length}/600</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block"><Label>Platform</Label>
                  <select value={platform} onChange={(e) => setPlatform(e.target.value as typeof platform)} className={cn(field, "h-10")}><option value="instagram">Instagram</option><option value="facebook">Facebook</option></select>
                </label>
                <label className="block"><Label>Length</Label>
                  <select value={length} onChange={(e) => setLength(e.target.value as typeof length)} className={cn(field, "h-10")}>{CAPTION_LENGTHS.map((l) => <option key={l} value={l}>{l[0].toUpperCase() + l.slice(1)}</option>)}</select>
                </label>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-navy">
                <label className="flex items-center gap-2"><input type="checkbox" checked={emojis} onChange={(e) => setEmojis(e.target.checked)} className="accent-[var(--color-navy)]" /> Emojis</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={cta} onChange={(e) => setCta(e.target.checked)} className="accent-[var(--color-navy)]" /> Call to action</label>
              </div>
            </>
          )}

          {tab === "rewrite" && (
            <>
              <label className="block">
                <Label>Your text</Label>
                <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} rows={6} placeholder="Paste a caption or message you already wrote" className={cn(field, "resize-y py-2.5")} />
                <span className="mt-1 block text-right text-[11px] text-ink-muted">{text.length}/2000</span>
              </label>
              <label className="block"><Label>What should change?</Label>
                <select value={action} onChange={(e) => setAction(e.target.value)} className={cn(field, "h-10")}>{REWRITE_ACTIONS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</select>
              </label>
            </>
          )}

          {tab === "ideas" && (
            <label className="block">
              <Label>Focus (optional)</Label>
              <input value={focus} onChange={(e) => setFocus(e.target.value)} maxLength={200} placeholder="e.g. Mother’s Day, new customers, summer" className={cn(field, "h-10")} />
            </label>
          )}

          <label className="block">
            <Label>{tab === "rewrite" && action === "translate" ? "Translate into" : "Output language"}</Label>
            <select value={language} onChange={(e) => setLanguage(e.target.value as Language)} className={cn(field, "h-10")}>{LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select>
          </label>

          {noBrand ? (
            <p className="text-sm text-ink-muted">Create a brand first — <Link href="/brand-studio/new" className="underline underline-offset-4">Brand Studio</Link>.</p>
          ) : live && !canEdit ? (
            <p className="text-sm text-ink-muted">Viewers can’t generate copy.</p>
          ) : (
            <Button size="lg" className="w-full" onClick={run} disabled={pending || !valid}>
              {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
              {pending ? "Writing…" : out ? "Generate again" : mode === "ai" ? "Generate" : "Generate sample"}
            </Button>
          )}
          {error && <p role="alert" className="rounded-[var(--radius-sm)] bg-coral/15 px-3 py-2 text-sm text-navy">{error}</p>}
        </section>

        {/* Results */}
        <section aria-label="Results" aria-live="polite" className="min-w-0">
          {!out ? (
            <div className="flex h-full min-h-64 flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-paper/60 px-6 py-12 text-center">
              <span className="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-sand text-navy"><Sparkles className="size-5" aria-hidden /></span>
              <p className="font-display text-xl text-navy">Your results will appear here</p>
              <p className="mt-1 max-w-xs text-sm text-ink-muted">Describe what you want on the left. Nothing is saved until you choose to.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {out.sample && <Badge tone="coral">Sample — not written by AI</Badge>}
              {out.result.kind === "caption" &&
                out.result.data.variations.map((v, i) => {
                  const tags = v.hashtags.map((h) => `#${h}`).join(" ");
                  const full = tags ? `${v.caption}\n\n${tags}` : v.caption;
                  const key = `c${i}-${v.caption.slice(0, 20)}`;
                  return (
                    <article key={key} className="rounded-[var(--radius-lg)] bg-paper p-5 ring-1 ring-line">
                      <p className="eyebrow mb-2">Option {i + 1}</p>
                      <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-navy">{v.caption}</p>
                      {tags && <p className="mt-3 break-words text-sm text-coral-deep">{tags}</p>}
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button size="sm" variant="secondary" onClick={() => copy(key, full)}>{copied === key ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />} {copied === key ? "Copied" : "Copy"}</Button>
                        {live && canEdit && !out.sample && (
                          <Button size="sm" variant="ghost" disabled={pending || saved.has(key)} onClick={() => save(key, full)}><Save className="size-4" aria-hidden /> {saved.has(key) ? "Saved" : "Save draft"}</Button>
                        )}
                      </div>
                    </article>
                  );
                })}
              {out.result.kind === "rewrite" && (
                <article className="rounded-[var(--radius-lg)] bg-paper p-5 ring-1 ring-line">
                  <p className="eyebrow mb-2">Rewritten</p>
                  <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-navy">{out.result.data.text}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" onClick={() => copy("rw", (out.result.data as { text: string }).text)}>{copied === "rw" ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />} {copied === "rw" ? "Copied" : "Copy"}</Button>
                    <Button size="sm" variant="ghost" onClick={() => setText((out.result.data as { text: string }).text)}><RefreshCw className="size-4" aria-hidden /> Use as input</Button>
                  </div>
                </article>
              )}
              {out.result.kind === "ideas" && (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {out.result.data.ideas.map((idea, i) => (
                    <li key={i} className="flex flex-col rounded-[var(--radius-lg)] bg-paper p-5 ring-1 ring-line">
                      <Badge tone="neutral" className="mb-3 self-start capitalize">{idea.format}</Badge>
                      <p className="font-display text-lg leading-snug text-navy">{idea.title}</p>
                      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-soft">{idea.angle}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button size="sm" variant="secondary" onClick={() => { setTab("caption"); setTopic(`${idea.title}. ${idea.angle}`.slice(0, 600)); setOut(null); formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Write captions</Button>
                        <Link href={`/content-studio/new?brand=${encodeURIComponent(brandId)}`} className="inline-flex h-8 items-center rounded-[var(--radius-md)] px-3 text-[13px] font-medium text-ink-soft hover:bg-sand-soft hover:text-navy">Design it</Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {note && <p role="status" className="text-sm text-ink-soft">{note}</p>}
            </div>
          )}
        </section>
      </div>

      {live && (
        <section aria-labelledby="drafts-h">
          <h2 id="drafts-h" className="mb-4 font-display text-2xl text-navy">Saved captions</h2>
          {brandDrafts.length === 0 ? (
            <p className="rounded-[var(--radius-md)] border border-dashed border-line-strong bg-paper/60 px-5 py-8 text-center text-sm text-ink-muted">Captions you save for {active.name} will be kept here. They’ll also show up in your Content Library when it arrives.</p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {brandDrafts.map((d) => (
                <li key={d.id} className="flex flex-col rounded-[var(--radius-md)] bg-paper p-4 ring-1 ring-line">
                  <p className="line-clamp-5 flex-1 whitespace-pre-wrap text-sm leading-relaxed text-navy">{d.caption}</p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-xs capitalize text-ink-muted">{d.platform} · <span suppressHydrationWarning>{relativeTime(d.createdAt)}</span></span>
                    <span className="flex">
                      <button type="button" aria-label="Copy caption" title="Copy" onClick={() => copy(d.id, d.caption)} className="inline-flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-sand-soft hover:text-navy">{copied === d.id ? <Check className="size-4" /> : <Copy className="size-4" />}</button>
                      {canEdit && <button type="button" aria-label="Delete saved caption" title="Delete" disabled={pending} onClick={() => remove(d.id)} className="inline-flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-coral/20 hover:text-navy"><Trash2 className="size-4" /></button>}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
