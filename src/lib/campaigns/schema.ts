import { z } from "zod";

/** Must match the check constraint in supabase/migrations/0006_campaigns.sql. */
export const OBJECTIVES = ["Brand awareness", "Sales", "Engagement", "Product launch", "Seasonal promotion", "Lead generation", "Customer retention"] as const;
export const DURATIONS = [7, 15, 30] as const;
export const CAMPAIGN_STATUSES = ["draft", "planned", "active", "completed"] as const;
export const PLATFORMS = ["instagram", "facebook"] as const;
export type Objective = (typeof OBJECTIVES)[number];
export type PlanPlatform = (typeof PLATFORMS)[number];

const dayKeyRe = /^\d{4}-\d{2}-\d{2}$/;

export const planInput = z.object({
  brandId: z.string().min(1),
  name: z.string().trim().min(1, "Give the campaign a name.").max(120),
  idea: z.string().trim().max(1000).default(""),
  objective: z.enum(OBJECTIVES),
  audience: z.string().trim().max(300).default(""),
  durationDays: z.union([z.literal(7), z.literal(15), z.literal(30)]),
  postsPerWeek: z.number().int().min(1).max(7),
  platforms: z.array(z.enum(PLATFORMS)).min(1, "Pick at least one platform.").max(2),
  startDate: z.string().regex(dayKeyRe, "Pick a start date."),
  language: z.enum(["en", "es"]).default("en"),
});
export type PlanInput = z.infer<typeof planInput>;

/** One planned piece. dayOffset is days after the start date. */
export const planPiece = z.object({
  dayOffset: z.number().int().min(0).max(120),
  platform: z.enum(PLATFORMS),
  title: z.string().trim().min(1).max(120),
  caption: z.string().trim().max(5000).default(""),
});
export type PlanPiece = z.infer<typeof planPiece>;

/** The client turns dayOffset into a concrete local-time instant (the server doesn't know the viewer's timezone). */
export const createPiece = planPiece.extend({
  scheduledAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)) && new Date(v).getUTCFullYear() >= 2020 && new Date(v).getUTCFullYear() <= 2099, "Invalid date"),
});

export const createInput = planInput.extend({
  pieces: z.array(createPiece).min(1, "A campaign needs at least one piece.").max(120),
});
export type CreateInput = z.infer<typeof createInput>;

/** What the model must return (titles/captions only; structure comes from the skeleton). */
export const aiPlanOutput = z.object({
  pieces: z.array(z.object({ title: z.string(), caption: z.string() })),
});

export const AI_PLAN_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["pieces"],
  properties: {
    pieces: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "caption"],
        properties: { title: { type: "string" }, caption: { type: "string" } },
      },
    },
  },
} as const;

export interface CampaignDTO {
  id: string;
  brandId: string;
  name: string;
  idea: string | null;
  objective: string | null;
  audience: string | null;
  status: (typeof CAMPAIGN_STATUSES)[number];
  startDate: string | null;
  endDate: string | null;
  platforms: PlanPlatform[];
  total: number;
  ready: number;
}
