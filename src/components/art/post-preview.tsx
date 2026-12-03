import { cn } from "@/lib/cn";
import { FORMAT_RATIO } from "@/lib/format";
import { cssFontFamily } from "@/lib/brand/constants";
import type { Brand, DesignFormat, PreviewSpec } from "@/lib/types";
import { Scene, type ScenePalette } from "./scenes";

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const readableOn = (bg: string, ink: string, light: string) => (luminance(bg) > 0.38 ? ink : light);

function palette(brand: Brand, variant: 0 | 1 | 2): ScenePalette {
  const c = brand.colors;
  const light = "#FFFDF9";
  if (variant === 1) return { bg: c.secondary, bg2: c.surface, fg: c.primary, accent: c.accent, ink: c.ink, light };
  if (variant === 2) return { bg: c.primary, bg2: c.accent, fg: c.surface, accent: c.secondary, ink: c.ink, light };
  return { bg: c.surface, bg2: c.secondary, fg: c.primary, accent: c.accent, ink: c.ink, light };
}

interface Props {
  spec: PreviewSpec;
  brand: Brand;
  format?: DesignFormat;
  /** Hide small text — for thumbnails where copy would be illegible anyway. */
  compact?: boolean;
  className?: string;
}

/**
 * Renders a design preview from a structured spec. Text is real HTML scaled with
 * container-query units, mirroring how the editor will keep text editable
 * and separate from imagery (Phase 4).
 */
export function PostPreview({ spec, brand, format = "instagram-post", compact = false, className }: Props) {
  const v = spec.variant ?? 0;
  const pal = palette(brand, v);
  const wide = format === "facebook-post";
  const tall = format === "instagram-story";
  const k = tall ? 1.22 : wide ? 0.72 : 1;
  const layout = wide && spec.layout === "overlay" ? "editorial" : spec.layout;
  const display = "tracking-tight";
  const headingFont = cssFontFamily(brand.fonts.heading);
  const serifWeight = brand.headingStyle === "serif" ? 500 : 800;

  const wrapper = {
    aspectRatio: FORMAT_RATIO[format],
    containerType: "inline-size" as const,
    background: pal.bg,
  };

  const Eyebrow = ({ color }: { color: string }) =>
    spec.eyebrow && !compact ? (
      <p style={{ color, fontSize: `${2.7 * k + 0.4}cqw` }} className="font-semibold uppercase tracking-[0.16em] opacity-80">
        {spec.eyebrow}
      </p>
    ) : null;

  const Cta = ({ bg, color }: { bg: string; color: string }) =>
    spec.cta && !compact ? (
      <span
        style={{ background: bg, color, fontSize: `${2.6 * k + 0.5}cqw`, padding: "1.4cqw 3cqw" }}
        className="mt-[3cqw] inline-block rounded-full font-semibold"
      >
        {spec.cta}
      </span>
    ) : null;

  if (layout === "overlay") {
    const tc = readableOn(pal.bg, pal.ink, pal.light);
    return (
      <div className={cn("relative overflow-hidden", className)} style={wrapper}>
        <Scene kind={spec.scene} palette={pal} variant={v} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-x-[8%] top-[7%]">
          <Eyebrow color={tc} />
          <p
            className={cn("mt-[1.6cqw] leading-[1.03]", display)}
            style={{ color: tc, fontFamily: headingFont, fontSize: `${6.6 * k + 0.6}cqw`, fontWeight: serifWeight }}
          >
            {spec.headline}
          </p>
          <Cta bg={tc} color={pal.bg} />
        </div>
      </div>
    );
  }

  if (layout === "editorial") {
    const panelBg = v === 1 ? brand.colors.primary : v === 2 ? brand.colors.secondary : brand.colors.surface;
    const tc = readableOn(panelBg, brand.colors.ink, pal.light);
    const text = (
      <div className="flex flex-col justify-center" style={{ background: panelBg, padding: wide ? "6cqw" : "6.5cqw 7cqw 7cqw" }}>
        <Eyebrow color={tc} />
        <p
          className={cn("mt-[1.6cqw] leading-[1.05]", display)}
          style={{ color: tc, fontFamily: headingFont, fontSize: `${6 * k + 0.4}cqw`, fontWeight: serifWeight }}
        >
          {spec.headline}
        </p>
        <Cta bg={brand.colors.accent} color={readableOn(brand.colors.accent, brand.colors.ink, pal.light)} />
      </div>
    );
    return (
      <div
        className={cn("grid overflow-hidden", wide ? "grid-cols-[1.05fr_1fr]" : "grid-rows-[1.35fr_1fr]", className)}
        style={wrapper}
      >
        {wide ? (
          <>
            {text}
            <Scene kind={spec.scene} palette={pal} variant={v} className="h-full w-full" />
          </>
        ) : (
          <>
            <Scene kind={spec.scene} palette={pal} variant={v} className="h-full w-full" />
            {text}
          </>
        )}
      </div>
    );
  }

  // "type": headline-led, scene cropped into a circle
  const tc = readableOn(pal.bg, pal.ink, pal.light);
  return (
    <div className={cn("relative overflow-hidden", className)} style={wrapper}>
      <div className="absolute inset-x-[8%] top-[8%]" style={{ right: wide ? "42%" : undefined }}>
        <Eyebrow color={tc} />
        <p
          className={cn("mt-[1.6cqw] leading-[1.02]", display)}
          style={{ color: tc, fontFamily: headingFont, fontSize: `${8.4 * k + 0.4}cqw`, fontWeight: serifWeight }}
        >
          {spec.headline}
        </p>
        <Cta bg={brand.colors.accent} color={readableOn(brand.colors.accent, brand.colors.ink, pal.light)} />
      </div>
      <div
        className="absolute overflow-hidden rounded-full"
        style={{
          width: wide ? "38%" : "64%",
          aspectRatio: "1",
          right: wide ? "5%" : "-10%",
          bottom: wide ? "50%" : "-12%",
          transform: wide ? "translateY(50%)" : undefined,
          background: pal.bg2,
        }}
      >
        <Scene kind={spec.scene} palette={{ ...pal, bg: pal.bg2, bg2: pal.bg }} variant={v} className="h-full w-full" />
      </div>
    </div>
  );
}
