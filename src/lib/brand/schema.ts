import { z } from "zod";
import { FONT_PAIRING_IDS, INDUSTRY_IDS, MAX_VOICE_TRAITS, VISUAL_STYLE_IDS, VOICE_IDS } from "./constants";
import { HEX } from "./colors";

const optionalText = (max: number) =>
  z.string().trim().max(max, `Use at most ${max} characters.`).transform((v) => v || null).nullable().optional();

const hex = z.string().regex(HEX, "Pick a valid color.").transform((v) => v.toUpperCase());

/** http(s) URL only — blocks javascript:/data: links. Bare domains get https:// prepended. */
const urlOrNull = z
  .string()
  .trim()
  .max(200, "Use at most 200 characters.")
  .transform((v, ctx) => {
    if (!v) return null;
    const withScheme = /^https?:\/\//i.test(v) ? v : `https://${v}`;
    try {
      const u = new URL(withScheme);
      if (!["http:", "https:"].includes(u.protocol) || !u.hostname.includes(".")) throw new Error();
      return u.toString();
    } catch {
      ctx.addIssue({ code: "custom", message: "Enter a valid web address." });
      return z.NEVER;
    }
  })
  .nullable()
  .optional();

const social = z
  .string()
  .trim()
  .max(120, "Use at most 120 characters.")
  .regex(/^[^<>\s"'`]*$/, "Use a handle or a link without spaces.")
  .transform((v) => v || null)
  .nullable()
  .optional();

export const createBrandSchema = z.object({
  name: z.string().trim().min(1, "Give your brand a name.").max(80, "Use at most 80 characters."),
  industry: z.enum(INDUSTRY_IDS, "Choose an industry."),
  description: optionalText(1000),
});

export const brandInputSchema = z.object({
  name: z.string().trim().min(1, "Brand name can’t be empty.").max(80, "Use at most 80 characters."),
  industry: z.enum(INDUSTRY_IDS, "Choose an industry."),
  tagline: optionalText(120),
  description: optionalText(1000),
  audience: optionalText(500),
  website: urlOrNull,
  instagram: social,
  facebook: social,
  productsServices: optionalText(1000),
  voice: z.array(z.enum(VOICE_IDS)).max(MAX_VOICE_TRAITS, `Pick up to ${MAX_VOICE_TRAITS} traits.`),
  voiceNotes: optionalText(500),
  primary: hex,
  secondary: hex,
  accent: hex,
  extraColors: z.array(hex).max(3, "Up to 3 extra colors."),
  fontPairing: z.enum(FONT_PAIRING_IDS),
  visualStyle: z.enum(VISUAL_STYLE_IDS).nullable().optional(),
});
export type BrandInput = z.input<typeof brandInputSchema>;

export const assetInputSchema = z.object({
  brandId: z.string().uuid(),
  path: z.string().max(300),
  assetType: z.enum(["logo", "product", "promo", "background", "other"]),
  name: z.string().trim().max(120).default("image"),
  size: z.number().int().positive().max(5 * 1024 * 1024),
  mime: z.enum(["image/png", "image/jpeg", "image/webp"]),
});
