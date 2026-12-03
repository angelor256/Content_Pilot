import { z } from "zod";

/** Isomorphic: shared by the form (client) and the server action. */

export const LANGUAGES = [
  { id: "en", label: "English" },
  { id: "es", label: "Español" },
] as const;
export type Language = (typeof LANGUAGES)[number]["id"];

export const PLATFORMS = ["instagram", "facebook"] as const;
export const CAPTION_LENGTHS = ["short", "medium", "long"] as const;
export const REWRITE_ACTIONS = [
  { id: "shorter", label: "Make it shorter" },
  { id: "longer", label: "Make it longer" },
  { id: "warmer", label: "Warmer and friendlier" },
  { id: "formal", label: "More professional" },
  { id: "playful", label: "More playful" },
  { id: "fix", label: "Fix spelling and grammar" },
  { id: "translate", label: "Translate to the other language" },
] as const;
export const IDEA_FORMATS = ["post", "story", "carousel", "reel"] as const;

const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const brandId = z.string().min(1).max(64);
const language = z.enum(["en", "es"]);

export const captionInput = z.object({
  kind: z.literal("caption"),
  brandId,
  language,
  platform: z.enum(PLATFORMS),
  topic: text(3, 600),
  length: z.enum(CAPTION_LENGTHS),
  emojis: z.boolean(),
  cta: z.boolean(),
});
export const rewriteInput = z.object({
  kind: z.literal("rewrite"),
  brandId,
  language,
  action: z.enum(REWRITE_ACTIONS.map((a) => a.id) as [string, ...string[]]),
  text: text(1, 2000),
});
export const ideasInput = z.object({
  kind: z.literal("ideas"),
  brandId,
  language,
  focus: z.string().trim().max(200).optional(),
});
export const copyInput = z.discriminatedUnion("kind", [captionInput, rewriteInput, ideasInput]);
export type CopyInput = z.infer<typeof copyInput>;
export type CaptionInput = z.infer<typeof captionInput>;
export type RewriteInput = z.infer<typeof rewriteInput>;
export type IdeasInput = z.infer<typeof ideasInput>;

/* ---------------- Outputs (validated again after the provider answers) ---------------- */

const cleanTag = (t: string) => t.replace(/^#+/, "").replace(/\s+/g, "");
const HASHTAG = /^[\p{L}\p{N}_]{2,30}$/u;

export const captionOutput = z.object({
  variations: z
    .array(
      z.object({
        caption: z.string().trim().min(1).max(2200),
        hashtags: z.array(z.string()).transform((tags) => [...new Set(tags.slice(0, 60).map(cleanTag).filter((t) => HASHTAG.test(t)))].slice(0, 12)),
      }),
    )
    .min(1)
    .max(5),
});
export const rewriteOutput = z.object({ text: z.string().trim().min(1).max(3000) });
export const ideasOutput = z.object({
  ideas: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        angle: z.string().trim().min(1).max(400),
        format: z.enum(IDEA_FORMATS),
      }),
    )
    .min(1)
    .max(10),
});

export type CaptionResult = z.infer<typeof captionOutput>;
export type RewriteResult = z.infer<typeof rewriteOutput>;
export type IdeasResult = z.infer<typeof ideasOutput>;

export type CopyData =
  | { kind: "caption"; data: CaptionResult }
  | { kind: "rewrite"; data: RewriteResult }
  | { kind: "ideas"; data: IdeasResult };

/** JSON Schemas for the provider's strict structured output (every property required, no extras). */
export const JSON_SCHEMAS = {
  caption: {
    type: "object",
    additionalProperties: false,
    required: ["variations"],
    properties: {
      variations: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["caption", "hashtags"],
          properties: { caption: { type: "string" }, hashtags: { type: "array", items: { type: "string" } } },
        },
      },
    },
  },
  rewrite: {
    type: "object",
    additionalProperties: false,
    required: ["text"],
    properties: { text: { type: "string" } },
  },
  ideas: {
    type: "object",
    additionalProperties: false,
    required: ["ideas"],
    properties: {
      ideas: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["title", "angle", "format"],
          properties: { title: { type: "string" }, angle: { type: "string" }, format: { type: "string", enum: [...IDEA_FORMATS] } },
        },
      },
    },
  },
} as const;

export const draftInput = z.object({
  brandId: z.string().uuid(),
  platform: z.enum(PLATFORMS),
  caption: text(1, 5000),
});
