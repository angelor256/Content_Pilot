"use client";

import { Info, Plus, Upload } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { cn } from "@/lib/cn";
import { deleteBrand, setBrandLogo, updateBrand } from "@/lib/brand/actions";
import { deriveColors, HEX } from "@/lib/brand/colors";
import {
  FONT_PAIRINGS, INDUSTRIES, MAX_VOICE_TRAITS, VISUAL_STYLES, VOICE_TRAITS,
  cssFontFamily, industryLabel, pairingFor,
} from "@/lib/brand/constants";
import { uploadBrandAsset } from "@/lib/brand/upload";
import type { Brand, Industry, VisualStyle, VoiceTrait } from "@/lib/types";
import { Button, LinkButton } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/misc";
import { useBrand } from "@/components/shell/brand-context";
import { NoBrandState } from "@/components/shell/no-brand-state";
const AssetLibrary = dynamic(() => import("./asset-library").then((m) => m.AssetLibrary), {
  ssr: false,
  loading: () => <div className="h-40 animate-pulse rounded-[var(--radius-md)] bg-sand-soft" aria-label="Loading assets" />,
});
import { BrandBoard } from "./brand-board";
import { ColorInput, Section, SelectInput, TextArea, TextInput } from "./inputs";

interface Draft {
  name: string;
  industry: Industry;
  tagline: string;
  description: string;
  audience: string;
  website: string;
  instagram: string;
  facebook: string;
  productsServices: string;
  voice: VoiceTrait[];
  voiceNotes: string;
  primary: string;
  secondary: string;
  accent: string;
  extraColors: string[];
  fontPairing: string;
  visualStyle: VisualStyle | null;
}

const toDraft = (b: Brand): Draft => ({
  name: b.name,
  industry: b.industry,
  tagline: b.tagline ?? "",
  description: b.description ?? "",
  audience: b.audience ?? "",
  website: b.website ?? "",
  instagram: b.social?.instagram ?? "",
  facebook: b.social?.facebook ?? "",
  productsServices: b.productsServices ?? "",
  voice: b.voice,
  voiceNotes: b.voiceNotes ?? "",
  primary: b.colors.primary.toUpperCase(),
  secondary: b.colors.secondary.toUpperCase(),
  accent: b.colors.accent.toUpperCase(),
  extraColors: b.extraColors ?? [],
  fontPairing: pairingFor(b.fonts.heading, b.fonts.body).id,
  visualStyle: b.visualStyle ?? null,
});

/** Builds the preview brand from the in-progress draft (tolerates half-typed hex codes). */
function previewBrand(d: Draft, base: Brand, logoUrl?: string): Brand {
  const ok = (v: string, fallback: string) => (HEX.test(v) ? v : fallback);
  const pairing = FONT_PAIRINGS.find((f) => f.id === d.fontPairing) ?? FONT_PAIRINGS[0];
  return {
    ...base,
    name: d.name,
    initials: (d.name.trim().slice(0, 2) || "?").toUpperCase(),
    industry: d.industry,
    industryLabel: industryLabel(d.industry),
    tagline: d.tagline,
    voice: d.voice,
    colors: deriveColors(ok(d.primary, base.colors.primary), ok(d.secondary, base.colors.secondary), ok(d.accent, base.colors.accent)),
    extraColors: d.extraColors.filter((c) => HEX.test(c)),
    fonts: { heading: pairing.heading, body: pairing.body },
    headingStyle: pairing.style,
    visualStyle: d.visualStyle ?? undefined,
    logoUrl,
  };
}

function missingItems(b: Brand): string[] {
  const out: string[] = [];
  if (!b.logoUrl) out.push("a logo");
  if (!b.description) out.push("a description");
  if (!b.audience) out.push("your audience");
  if (!b.voice.length) out.push("your voice");
  if (!b.productsServices) out.push("products & services");
  return out.slice(0, 3);
}

export function BrandStudio() {
  const ctx = useBrand();
  if (ctx.live && !ctx.hasBrands) return <NoBrandState canCreate={ctx.canEdit} />;
  return <Editor key={ctx.active.id} brand={ctx.active} />;
}

function Editor({ brand }: { brand: Brand }) {
  const router = useRouter();
  const { live, canEdit, canDelete, workspaceId, brands } = useBrand();
  const [draft, setDraft] = useState<Draft>(() => toDraft(brand));
  const [saved, setSaved] = useState<Draft>(draft);
  const [logoUrl, setLogoUrl] = useState(brand.logoUrl);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const [logoBusy, setLogoBusy] = useState(false);
  const [confirmName, setConfirmName] = useState("");
  const [deleting, setDeleting] = useState(false);
  const logoInput = useRef<HTMLInputElement>(null);

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const preview = useMemo(() => previewBrand(draft, brand, logoUrl), [draft, brand, logoUrl]);

  // New server data for the same brand (after save/upload) should refresh the logo preview.
  useEffect(() => setLogoUrl(brand.logoUrl), [brand.logoUrl]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function save() {
    setStatus(null);
    setErrors({});
    start(async () => {
      const res = await updateBrand(brand.id, draft);
      if (res.ok) {
        setSaved(draft);
        setStatus({ kind: "ok", text: "Brand saved." });
      } else {
        setErrors(res.fieldErrors ?? {});
        setStatus({ kind: "error", text: res.error });
      }
    });
  }

  async function uploadLogo(file: File) {
    if (!workspaceId) return;
    setLogoBusy(true); setStatus(null);
    const res = await uploadBrandAsset({ workspaceId, brandId: brand.id, file, assetType: "logo" });
    setLogoBusy(false);
    if (res.ok) { setLogoUrl(res.asset.url); setStatus({ kind: "ok", text: "Logo updated." }); }
    else setStatus({ kind: "error", text: res.error });
    if (logoInput.current) logoInput.current.value = "";
  }

  async function removeLogo() {
    setStatus(null);
    const res = await setBrandLogo(brand.id, null);
    if (res.ok) { setLogoUrl(undefined); setStatus({ kind: "ok", text: "Logo removed." }); }
    else setStatus({ kind: "error", text: res.error });
  }

  async function remove() {
    setDeleting(true);
    const res = await deleteBrand(brand.id);
    if (res.ok) { router.push("/brand-studio"); router.refresh(); }
    else { setStatus({ kind: "error", text: res.error }); setDeleting(false); }
  }

  const toggleVoice = (v: VoiceTrait) =>
    set("voice", draft.voice.includes(v) ? draft.voice.filter((x) => x !== v) : draft.voice.length < MAX_VOICE_TRAITS ? [...draft.voice, v] : draft.voice);

  const readOnlyReason = !live ? "This is a sample brand. Sign in to an account to create and edit your own." : !canEdit ? "You have view-only access to this workspace." : null;
  const missing = missingItems(brand);
  const completion = brand.profileCompletion;

  return (
    <div className="animate-[var(--animate-fade)]">
      <header className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow mb-3">Brand Studio</p>
          <h1 className="font-display text-[clamp(2.2rem,4.6vw,3.4rem)] font-medium leading-none text-navy">{brand.name}</h1>
          <p className="mt-3 max-w-xl text-base text-ink-soft">
            Everything ContentPilot knows about this brand. The more you add, the better your content fits.
          </p>
        </div>
        <div className="w-full max-w-[280px]">
          <div className="mb-2 flex items-baseline justify-between text-sm">
            <span className="font-medium text-navy">Brand profile</span>
            <span className="tabular-nums text-ink-muted">{completion}%</span>
          </div>
          <ProgressBar value={completion} label="Brand profile completion" />
          {completion < 100 && missing.length > 0 && <p className="mt-2 text-xs text-ink-muted">Next: add {missing.join(", ")}.</p>}
        </div>
      </header>

      {readOnlyReason && (
        <p className="mb-8 flex items-start gap-3 rounded-[var(--radius-md)] bg-sand-soft px-4 py-3 text-sm text-ink-soft ring-1 ring-line">
          <Info className="mt-0.5 size-4 shrink-0 text-navy" aria-hidden /> {readOnlyReason}
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] xl:gap-12">
        <div className="space-y-8 pb-24 lg:order-1">
          <fieldset disabled={!!readOnlyReason} className="contents">
            <Section id="identity" eyebrow="01 · Identity" title="About the business" description="Basic facts the AI uses as context for every caption, idea and campaign.">
              <div className="grid gap-5 sm:grid-cols-2">
                <TextInput label="Brand name" value={draft.name} onChange={(v) => set("name", v)} maxLength={80} error={errors.name} autoComplete="organization" />
                <SelectInput label="Industry" value={draft.industry} onChange={(v) => set("industry", v as Industry)} options={INDUSTRIES} error={errors.industry} />
              </div>
              <TextInput label="Tagline" value={draft.tagline} onChange={(v) => set("tagline", v)} maxLength={120} placeholder="A short line that sums you up" error={errors.tagline} />
              <TextArea label="Business description" value={draft.description} onChange={(v) => set("description", v)} maxLength={1000} placeholder="What do you do, and what makes you different?" error={errors.description} />
              <TextArea label="Target audience" value={draft.audience} onChange={(v) => set("audience", v)} maxLength={500} rows={3} placeholder="Who are you talking to? Age, interests, needs…" error={errors.audience} />
              <TextArea label="Products & services" value={draft.productsServices} onChange={(v) => set("productsServices", v)} maxLength={1000} rows={3} placeholder="Your main offers, one per line" error={errors.productsServices} />
              <div className="grid gap-5 sm:grid-cols-3">
                <TextInput label="Website" value={draft.website} onChange={(v) => set("website", v)} maxLength={200} inputMode="url" placeholder="yourbrand.com" error={errors.website} />
                <TextInput label="Instagram" value={draft.instagram} onChange={(v) => set("instagram", v)} maxLength={120} placeholder="@yourbrand" error={errors.instagram} />
                <TextInput label="Facebook" value={draft.facebook} onChange={(v) => set("facebook", v)} maxLength={120} placeholder="facebook.com/yourbrand" error={errors.facebook} />
              </div>
            </Section>

            <Section id="visual" eyebrow="02 · Visual identity" title="Logo, color and type" description="Your look. Previews update as you change things.">
              <div>
                <p className="mb-2 text-sm font-medium text-navy">Logo</p>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex size-24 items-center justify-center overflow-hidden rounded-[var(--radius-md)] bg-sand-soft ring-1 ring-line">
                    {logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={logoUrl} alt={`${brand.name} logo`} className="size-full object-contain p-2" />
                    ) : (
                      <span className="px-2 text-center text-xs text-ink-muted">No logo yet</span>
                    )}
                  </div>
                  {live && canEdit && (
                    <div className="space-y-2">
                      <input ref={logoInput} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => e.target.files?.[0] && void uploadLogo(e.target.files[0])} />
                      <Button variant="secondary" disabled={logoBusy} onClick={() => logoInput.current?.click()}>
                        <Upload className="size-4" aria-hidden /> {logoBusy ? "Uploading…" : logoUrl ? "Replace logo" : "Upload logo"}
                      </Button>
                      {logoUrl && <button type="button" onClick={() => void removeLogo()} className="block text-sm text-ink-muted underline underline-offset-4 hover:text-navy">Remove logo</button>}
                      <p className="text-xs text-ink-muted">PNG, JPG or WebP · up to 5 MB. A transparent PNG works best.</p>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <p className="mb-3 text-sm font-medium text-navy">Brand colors</p>
                <div className="grid gap-4 sm:grid-cols-3">
                  <ColorInput label="Primary" value={draft.primary} onChange={(v) => set("primary", v)} error={errors.primary} />
                  <ColorInput label="Secondary" value={draft.secondary} onChange={(v) => set("secondary", v)} error={errors.secondary} />
                  <ColorInput label="Accent" value={draft.accent} onChange={(v) => set("accent", v)} error={errors.accent} />
                </div>
                {draft.extraColors.length > 0 && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-3">
                    {draft.extraColors.map((c, i) => (
                      <ColorInput key={i} label={`Extra ${i + 1}`} value={c} onChange={(v) => set("extraColors", draft.extraColors.map((x, j) => (j === i ? v : x)))} onRemove={() => set("extraColors", draft.extraColors.filter((_, j) => j !== i))} />
                    ))}
                  </div>
                )}
                {draft.extraColors.length < 3 && (
                  <button type="button" onClick={() => set("extraColors", [...draft.extraColors, "#CCCCCC"])} className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-navy underline-offset-4 hover:underline disabled:opacity-50">
                    <Plus className="size-4" aria-hidden /> Add another color
                  </button>
                )}
              </div>

              <div>
                <p id="type-label" className="mb-3 text-sm font-medium text-navy">Typography</p>
                <div role="radiogroup" aria-labelledby="type-label" className="grid gap-3 sm:grid-cols-2">
                  {FONT_PAIRINGS.map((f) => {
                    const on = draft.fontPairing === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => set("fontPairing", f.id)}
                        className={cn("rounded-[var(--radius-md)] p-4 text-left ring-1 transition-all", on ? "bg-coral-tint ring-2 ring-navy" : "bg-paper ring-line-strong hover:ring-navy")}
                      >
                        <span className="block text-2xl leading-none text-navy" style={{ fontFamily: cssFontFamily(f.heading), fontWeight: f.style === "serif" ? 500 : 800 }}>{f.label}</span>
                        <span className="mt-2 block text-xs text-ink-muted" style={{ fontFamily: cssFontFamily(f.body) }}>{f.heading} + {f.body}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p id="style-label" className="mb-3 text-sm font-medium text-navy">Visual style</p>
                <div role="radiogroup" aria-labelledby="style-label" className="flex flex-wrap gap-2">
                  {VISUAL_STYLES.map((s) => {
                    const on = draft.visualStyle === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        title={s.hint}
                        onClick={() => set("visualStyle", on ? null : s.id)}
                        className={cn("rounded-full px-4 py-2 text-sm font-medium ring-1 transition-colors", on ? "bg-navy text-canvas ring-navy" : "bg-paper text-ink-soft ring-line-strong hover:ring-navy")}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
                {draft.visualStyle && <p className="mt-2 text-[13px] text-ink-muted">{VISUAL_STYLES.find((s) => s.id === draft.visualStyle)?.hint}</p>}
              </div>
            </Section>

            <Section id="voice" eyebrow="03 · Brand voice" title="How you sound" description={`Pick up to ${MAX_VOICE_TRAITS} traits. Captions and copy will follow them.`}>
              <div role="group" aria-label="Voice traits" className="grid gap-2.5 sm:grid-cols-2">
                {VOICE_TRAITS.map((t) => {
                  const on = draft.voice.includes(t.id);
                  const locked = !on && draft.voice.length >= MAX_VOICE_TRAITS;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={on}
                      disabled={locked}
                      onClick={() => toggleVoice(t.id)}
                      className={cn("rounded-[var(--radius-md)] px-4 py-3 text-left ring-1 transition-all disabled:cursor-not-allowed disabled:opacity-45", on ? "bg-coral-tint ring-2 ring-navy" : "bg-paper ring-line-strong hover:ring-navy")}
                    >
                      <span className="block text-sm font-semibold text-navy">{t.id}</span>
                      <span className="block text-xs text-ink-muted">{t.hint}</span>
                    </button>
                  );
                })}
              </div>
              {errors.voice && <p className="text-[13px] text-coral-deep">{errors.voice}</p>}
              <TextArea label="In your own words" value={draft.voiceNotes} onChange={(v) => set("voiceNotes", v)} maxLength={500} rows={3} placeholder="e.g. We never use slang. We speak to customers like trusted friends." error={errors.voiceNotes} />
            </Section>
          </fieldset>

          <Section id="assets" eyebrow="04 · Brand assets" title="Asset library" description="Logos, product photos, promotional images and backgrounds you can reuse in every design.">
            {live && workspaceId ? (
              <AssetLibrary brandId={brand.id} workspaceId={workspaceId} canEdit={canEdit} />
            ) : (
              <p className="rounded-[var(--radius-md)] bg-sand-soft px-4 py-8 text-center text-sm text-ink-muted">Uploads are available once you’re signed in to an account.</p>
            )}
          </Section>

          {canDelete && (
            <section aria-labelledby="danger-h" className="rounded-[var(--radius-lg)] p-6 ring-1 ring-coral-soft sm:p-8">
              <h2 id="danger-h" className="font-display text-xl text-navy">Delete this brand</h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">
                This permanently removes <strong className="text-navy">{brand.name}</strong> and its uploaded assets. Campaigns and designs linked to it will lose their brand. This can’t be undone.
              </p>
              <div className="mt-5 flex flex-wrap items-end gap-3">
                <div className="w-full max-w-xs">
                  <TextInput label={`Type “${brand.name}” to confirm`} value={confirmName} onChange={setConfirmName} />
                </div>
                <Button variant="secondary" disabled={confirmName.trim() !== brand.name || deleting} onClick={() => void remove()} className="!text-coral-deep">
                  {deleting ? "Deleting…" : "Delete brand"}
                </Button>
              </div>
            </section>
          )}
        </div>

        <aside aria-label="Brand preview" className="lg:order-2 lg:sticky lg:top-24 lg:self-start">
          <p className="eyebrow mb-3">Live preview</p>
          <BrandBoard brand={preview} />
          {live && brands.length < 5 && canEdit && (
            <LinkButton href="/brand-studio/new" variant="secondary" className="mt-4 w-full"><Plus className="size-4" aria-hidden /> Add another brand</LinkButton>
          )}
        </aside>
      </div>

      {/* Save bar */}
      {(dirty || status) && !readOnlyReason && (
        <div role="region" aria-label="Save changes" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 backdrop-blur lg:left-[272px]">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
            <p role="status" aria-live="polite" className={cn("text-sm", status?.kind === "error" ? "text-coral-deep" : status?.kind === "ok" && !dirty ? "text-ok" : "text-ink-soft")}>
              {dirty ? (status?.kind === "error" ? status.text : "You have unsaved changes.") : status?.text}
            </p>
            {dirty && (
              <div className="flex gap-2">
                <Button variant="ghost" disabled={pending} onClick={() => { setDraft(saved); setErrors({}); setStatus(null); }}>Discard</Button>
                <Button variant="primary" disabled={pending} onClick={save}>{pending ? "Saving…" : "Save changes"}</Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

