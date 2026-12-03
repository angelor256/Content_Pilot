import type { Industry, VisualStyle, VoiceTrait } from "../types";

export const INDUSTRIES: { id: Industry; label: string }[] = [
  { id: "beauty", label: "Beauty & aesthetics" },
  { id: "restaurant", label: "Restaurants & cafés" },
  { id: "fitness", label: "Fitness & wellness" },
  { id: "retail", label: "Retail & boutiques" },
  { id: "real_estate", label: "Real estate" },
  { id: "professional", label: "Professional services" },
  { id: "education", label: "Education" },
  { id: "hospitality", label: "Hospitality" },
  { id: "ecommerce", label: "E-commerce" },
  { id: "other", label: "Other" },
];
export const INDUSTRY_IDS = INDUSTRIES.map((i) => i.id) as [Industry, ...Industry[]];
export const industryLabel = (id?: string | null) => INDUSTRIES.find((i) => i.id === id)?.label ?? "Business";

export const VOICE_TRAITS: { id: VoiceTrait; hint: string }[] = [
  { id: "Professional", hint: "Clear, credible, polished" },
  { id: "Friendly", hint: "Warm and approachable" },
  { id: "Playful", hint: "Light, witty, fun" },
  { id: "Elegant", hint: "Refined and understated" },
  { id: "Minimalist", hint: "Few words, high impact" },
  { id: "Inspirational", hint: "Motivating and uplifting" },
  { id: "Bold", hint: "Confident and direct" },
  { id: "Educational", hint: "Helpful and informative" },
];
export const VOICE_IDS = VOICE_TRAITS.map((v) => v.id) as [VoiceTrait, ...VoiceTrait[]];
export const MAX_VOICE_TRAITS = 4;

export const VISUAL_STYLES: { id: VisualStyle; label: string; hint: string }[] = [
  { id: "minimal", label: "Minimal", hint: "Clean, airy, lots of space" },
  { id: "warm", label: "Warm", hint: "Earthy, inviting, human" },
  { id: "bold", label: "Bold", hint: "High contrast, strong shapes" },
  { id: "playful", label: "Playful", hint: "Colorful and energetic" },
  { id: "luxury", label: "Luxury", hint: "Refined, premium, editorial" },
  { id: "natural", label: "Natural", hint: "Organic, soft, botanical" },
];
export const VISUAL_STYLE_IDS = VISUAL_STYLES.map((v) => v.id) as [VisualStyle, ...VisualStyle[]];

export interface FontPairing {
  id: string;
  label: string;
  heading: string;
  body: string;
  style: "serif" | "sans";
}
/** Curated pairings — every font here is self-hosted by the app (see layout.tsx). */
export const FONT_PAIRINGS: FontPairing[] = [
  { id: "editorial", label: "Editorial", heading: "Fraunces", body: "Inter", style: "serif" },
  { id: "classic", label: "Classic", heading: "Playfair Display", body: "DM Sans", style: "serif" },
  { id: "refined", label: "Refined", heading: "Cormorant", body: "Inter", style: "serif" },
  { id: "modern", label: "Modern", heading: "Space Grotesk", body: "Inter", style: "sans" },
  { id: "clean", label: "Clean", heading: "DM Sans", body: "DM Sans", style: "sans" },
  { id: "strong", label: "Strong", heading: "Inter", body: "Inter", style: "sans" },
];
export const FONT_PAIRING_IDS = FONT_PAIRINGS.map((f) => f.id) as [string, ...string[]];

const CSS_FAMILY: Record<string, string> = {
  Fraunces: '"Fraunces Variable", Georgia, serif',
  "Playfair Display": '"Playfair Display Variable", Georgia, serif',
  Cormorant: '"Cormorant Variable", Georgia, serif',
  "Cormorant Garamond": '"Cormorant Variable", Georgia, serif',
  "Space Grotesk": '"Space Grotesk Variable", system-ui, sans-serif',
  "DM Sans": '"DM Sans Variable", system-ui, sans-serif',
  Inter: '"Inter Variable", system-ui, sans-serif',
  "Inter Tight": '"Inter Variable", system-ui, sans-serif',
};
export const cssFontFamily = (name: string) => CSS_FAMILY[name] ?? CSS_FAMILY.Inter;
export const pairingFor = (heading?: string, body?: string) =>
  FONT_PAIRINGS.find((f) => f.heading === heading && f.body === body) ?? FONT_PAIRINGS[0];

export const ASSET_TYPES = [
  { id: "logo", label: "Logos" },
  { id: "product", label: "Product photos" },
  { id: "promo", label: "Promotional" },
  { id: "background", label: "Backgrounds" },
  { id: "other", label: "Other" },
] as const;
export type AssetType = (typeof ASSET_TYPES)[number]["id"] | "generated";

export const ASSET_MAX_BYTES = 5 * 1024 * 1024;
export const ASSET_MIME_EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
export const BUCKET = "brand-assets";

export const DEFAULT_COLORS = { primary: "#17243A", secondary: "#EDE7DE", accent: "#E58C80" };
