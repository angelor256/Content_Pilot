import { deriveColors } from "./colors";
import { DEFAULT_COLORS, FONT_PAIRINGS, industryLabel, pairingFor } from "./constants";
import type { Brand, Industry, VisualStyle, VoiceTrait } from "../types";

/** Row shape returned by `select *` on public.brands. */
export interface BrandRow {
  id: string;
  name: string;
  industry: string | null;
  description: string | null;
  target_audience: string | null;
  tone_of_voice: unknown;
  colors: unknown;
  typography: unknown;
  logo_url: string | null;
  tagline: string | null;
  website: string | null;
  social_links: unknown;
  products_services: string | null;
  visual_style: string | null;
  voice_notes: string | null;
}

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const str = (v: unknown): string | undefined => (typeof v === "string" && v ? v : undefined);

export function initialsOf(name: string): string {
  const w = name.trim().split(/\s+/).filter(Boolean);
  return ((w[0]?.[0] ?? "?") + (w.length > 1 ? w[1][0] : w[0]?.[1] ?? "")).toUpperCase();
}

/** Weighted share of the profile that is filled in (0–100). */
export function brandCompletion(b: Pick<Brand, "description" | "audience" | "voice" | "logoUrl" | "website" | "social" | "productsServices"> & { hasIndustry: boolean; hasCustomColors: boolean; hasTypography: boolean }): number {
  const parts: [boolean, number][] = [
    [true, 10], // name
    [b.hasIndustry, 10],
    [!!b.description, 15],
    [!!b.audience, 10],
    [b.voice.length > 0, 15],
    [b.hasCustomColors, 10],
    [!!b.logoUrl, 15],
    [b.hasTypography, 5],
    [!!b.productsServices, 5],
    [!!(b.website || b.social?.instagram || b.social?.facebook), 5],
  ];
  return parts.reduce((sum, [ok, w]) => sum + (ok ? w : 0), 0);
}

export function rowToBrand(row: BrandRow, logoUrl?: string): Brand {
  const colors = obj(row.colors);
  const typo = obj(row.typography);
  const social = obj(row.social_links);
  const primary = str(colors.primary) ?? DEFAULT_COLORS.primary;
  const secondary = str(colors.secondary) ?? DEFAULT_COLORS.secondary;
  const accent = str(colors.accent) ?? DEFAULT_COLORS.accent;
  const extra = Array.isArray(colors.extra) ? colors.extra.filter((c): c is string => typeof c === "string") : [];
  const pairing = pairingFor(str(typo.heading), str(typo.body));
  const voice = (Array.isArray(row.tone_of_voice) ? row.tone_of_voice : []).filter((v): v is VoiceTrait => typeof v === "string");
  const industry = (row.industry ?? "other") as Industry;

  const brand: Brand = {
    id: row.id,
    name: row.name,
    initials: initialsOf(row.name),
    industry,
    industryLabel: industryLabel(row.industry),
    location: "",
    tagline: row.tagline ?? "",
    voice,
    colors: deriveColors(primary, secondary, accent),
    headingStyle: pairing.style,
    fonts: { heading: pairing.heading, body: pairing.body },
    profileCompletion: 0,
    description: row.description ?? undefined,
    audience: row.target_audience ?? undefined,
    website: row.website ?? undefined,
    social: { instagram: str(social.instagram), facebook: str(social.facebook) },
    productsServices: row.products_services ?? undefined,
    visualStyle: (row.visual_style as VisualStyle | null) ?? undefined,
    voiceNotes: row.voice_notes ?? undefined,
    extraColors: extra,
    logoUrl,
    isDemo: false,
  };
  brand.profileCompletion = brandCompletion({
    ...brand,
    hasIndustry: !!row.industry,
    hasCustomColors: !!str(colors.primary),
    hasTypography: !!(str(typo.heading) && str(typo.body)),
    logoUrl: row.logo_url ? "set" : undefined,
  });
  return brand;
}

export { FONT_PAIRINGS };
