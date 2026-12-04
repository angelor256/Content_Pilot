import { z } from "zod";

export const ITEM_STATUSES = ["draft", "ready", "scheduled"] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number] | "published";

const isoDate = z
  .string()
  .refine((s) => !Number.isNaN(Date.parse(s)), "Invalid date")
  .refine((s) => {
    const y = new Date(s).getUTCFullYear();
    return y >= 2020 && y <= 2099;
  }, "Date out of range");

/** What the dialog sends. `published` is never set from the UI (planning only — nothing is auto-published). */
export const contentItemInput = z
  .object({
    brandId: z.string().uuid(),
    platform: z.enum(["instagram", "facebook"]),
    title: z.string().trim().min(1, "Give this piece a title.").max(120),
    caption: z.string().trim().max(5000).nullable(),
    designId: z.string().uuid().nullable(),
    status: z.enum(ITEM_STATUSES),
    scheduledAt: isoDate.nullable(),
  })
  .refine((v) => v.status !== "scheduled" || v.scheduledAt !== null, { message: "Pick a date to schedule this piece.", path: ["scheduledAt"] });

export type ContentItemInput = z.infer<typeof contentItemInput>;

export interface ContentItemDTO {
  id: string;
  brandId: string;
  platform: "instagram" | "facebook";
  title: string;
  caption: string | null;
  designId: string | null;
  status: ItemStatus;
  scheduledAt: string | null;
  createdAt: string;
}

/** Title shown for items that were saved without one (e.g. captions saved from the Copywriter). */
export const displayTitle = (i: Pick<ContentItemDTO, "title" | "caption">): string =>
  i.title.trim() || (i.caption ?? "").replace(/\s+/g, " ").trim().slice(0, 60) || "Untitled piece";
