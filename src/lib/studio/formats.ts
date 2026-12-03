import type { DesignFormat } from "../types";

export interface FormatSpec {
  id: DesignFormat | "custom";
  label: string;
  platform: "Instagram" | "Facebook" | "Any";
  width: number;
  height: number;
  hint: string;
}

/** Export sizes are the real pixel sizes each platform recommends. */
export const FORMATS: FormatSpec[] = [
  { id: "instagram-post", label: "Instagram post", platform: "Instagram", width: 1080, height: 1080, hint: "Square · 1080 × 1080" },
  { id: "instagram-story", label: "Instagram story", platform: "Instagram", width: 1080, height: 1920, hint: "Vertical 9:16 · 1080 × 1920" },
  { id: "instagram-carousel", label: "Instagram carousel slide", platform: "Instagram", width: 1080, height: 1350, hint: "Portrait 4:5 · 1080 × 1350" },
  { id: "facebook-post", label: "Facebook post", platform: "Facebook", width: 1200, height: 630, hint: "Landscape · 1200 × 630" },
  { id: "custom", label: "Custom size", platform: "Any", width: 1080, height: 1080, hint: "Choose your own size" },
];

export const FORMAT_IDS = FORMATS.map((f) => f.id) as [FormatSpec["id"], ...FormatSpec["id"][]];
export const MAX_CANVAS = 4096;
export const MIN_CANVAS = 100;

export const formatSpec = (id: string): FormatSpec => FORMATS.find((f) => f.id === id) ?? FORMATS[4];
export const clampCanvas = (n: number) => Math.min(MAX_CANVAS, Math.max(MIN_CANVAS, Math.round(Number.isFinite(n) ? n : 1080)));
