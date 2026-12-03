import { PostPreview } from "@/components/art/post-preview";
import { Badge } from "@/components/ui/badge";
import { cssFontFamily, VISUAL_STYLES } from "@/lib/brand/constants";
import type { Brand, SceneKind } from "@/lib/types";

const SCENE_BY_INDUSTRY: Record<string, SceneKind> = {
  beauty: "serum",
  restaurant: "cup",
  hospitality: "plates",
  fitness: "kettlebell",
};

/** Live "brand board": everything the user has defined, shown together as one identity. */
export function BrandBoard({ brand }: { brand: Brand }) {
  const heading = cssFontFamily(brand.fonts.heading);
  const body = cssFontFamily(brand.fonts.body);
  const swatches = [
    { name: "Primary", hex: brand.colors.primary },
    { name: "Secondary", hex: brand.colors.secondary },
    { name: "Accent", hex: brand.colors.accent },
    ...(brand.extraColors ?? []).map((hex, i) => ({ name: `Extra ${i + 1}`, hex })),
  ];
  const style = VISUAL_STYLES.find((s) => s.id === brand.visualStyle);

  return (
    <div className="overflow-hidden rounded-[var(--radius-lg)] bg-paper ring-1 ring-line">
      {/* Identity header */}
      <div className="flex items-center gap-4 p-6" style={{ background: brand.colors.surface }}>
        {brand.logoUrl ? (
          // Signed Storage URL — next/image optimisation isn't useful for short-lived private URLs.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={brand.logoUrl} alt={`${brand.name} logo`} className="size-16 shrink-0 rounded-[var(--radius-md)] bg-white object-contain p-1.5 ring-1 ring-black/5" />
        ) : (
          <span aria-hidden className="inline-flex size-16 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-lg font-semibold" style={{ background: brand.colors.primary, color: brand.colors.surface }}>
            {brand.initials}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-[1.7rem] leading-none" style={{ fontFamily: heading, color: brand.colors.ink, fontWeight: brand.headingStyle === "serif" ? 500 : 800 }}>
            {brand.name || "Your brand"}
          </p>
          <p className="mt-2 line-clamp-2 text-sm" style={{ fontFamily: body, color: brand.colors.ink, opacity: 0.75 }}>
            {brand.tagline || "Add a tagline to see it here."}
          </p>
        </div>
      </div>

      <div className="space-y-7 p-6">
        <div>
          <p className="eyebrow mb-3">Colors</p>
          <ul className="flex flex-wrap gap-3">
            {swatches.map((s) => (
              <li key={s.name} className="w-[68px]">
                <span className="block h-12 rounded-[var(--radius-md)] ring-1 ring-black/10" style={{ background: s.hex }} />
                <span className="mt-1.5 block text-[11px] font-medium text-navy">{s.name}</span>
                <span className="block font-mono text-[10px] uppercase text-ink-muted">{s.hex}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="eyebrow mb-3">Typography</p>
          <p className="text-[2rem] leading-[1.05] text-navy" style={{ fontFamily: heading, fontWeight: brand.headingStyle === "serif" ? 500 : 800 }}>
            Aa — {brand.fonts.heading}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft" style={{ fontFamily: body }}>
            {brand.fonts.body}: the quick brown fox jumps over the lazy dog. 0123456789
          </p>
        </div>

        <div>
          <p className="eyebrow mb-3">Personality</p>
          <div className="flex flex-wrap gap-1.5">
            {brand.voice.length ? brand.voice.map((v) => <Badge key={v} tone="neutral">{v}</Badge>) : <span className="text-sm text-ink-muted">Pick up to 4 voice traits.</span>}
            {style && <Badge tone="coral">{style.label} style</Badge>}
          </div>
        </div>

        <div>
          <p className="eyebrow mb-3">In use</p>
          <div className="mx-auto w-full max-w-[280px] overflow-hidden rounded-[var(--radius-md)] shadow-lift ring-1 ring-black/5">
            <PostPreview
              brand={brand}
              format="instagram-post"
              spec={{
                scene: SCENE_BY_INDUSTRY[brand.industry] ?? "botanical",
                layout: "overlay",
                eyebrow: brand.industryLabel,
                headline: brand.tagline || `Meet ${brand.name || "your brand"}.`,
                cta: "Learn more",
              }}
            />
          </div>
          <p className="mt-3 text-center text-xs text-ink-muted">Sample layout using your colors and fonts.</p>
        </div>
      </div>
    </div>
  );
}
