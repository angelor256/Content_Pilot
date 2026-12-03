import { z } from "zod";

/**
 * Design document — the JSON stored in `designs.document`.
 * Every layer stays separate and editable (never a flattened image).
 * Canvas size lives in the design row (canvas_width / canvas_height).
 * Images reference a private Storage `path`; signed URLs are attached at load time, never stored.
 */

export const STUDIO_FONTS = ["Fraunces", "Playfair Display", "Cormorant", "Space Grotesk", "DM Sans", "Inter"] as const;
export type StudioFont = (typeof STUDIO_FONTS)[number];

export const MAX_ELEMENTS = 80;

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a #RRGGBB color");
const num = (min: number, max: number) => z.number().finite().min(min).max(max);

const base = {
  id: z.string().min(1).max(40),
  name: z.string().max(60),
  x: num(-8000, 12000),
  y: num(-8000, 12000),
  width: num(1, 8000),
  height: num(1, 8000),
  rotation: num(-360, 360),
  opacity: num(0, 1),
  locked: z.boolean(),
  hidden: z.boolean(),
};

export const textElementSchema = z.object({
  ...base,
  type: z.literal("text"),
  text: z.string().max(2000),
  fontFamily: z.enum(STUDIO_FONTS),
  fontSize: num(6, 600),
  bold: z.boolean(),
  italic: z.boolean(),
  align: z.enum(["left", "center", "right"]),
  lineHeight: num(0.8, 3),
  letterSpacing: num(-10, 60),
  uppercase: z.boolean(),
  fill: hex,
});

export const shapeElementSchema = z.object({
  ...base,
  type: z.enum(["rect", "ellipse"]),
  fill: hex.nullable(),
  stroke: hex.nullable(),
  strokeWidth: num(0, 100),
  cornerRadius: num(0, 4000),
});

export const imageElementSchema = z.object({
  ...base,
  type: z.literal("image"),
  /** Storage path inside the private `brand-assets` bucket. */
  path: z.string().min(3).max(200),
  fit: z.enum(["cover", "contain"]),
  cornerRadius: num(0, 4000),
});

export const elementSchema = z.discriminatedUnion("type", [textElementSchema, shapeElementSchema, imageElementSchema]);

export const documentSchema = z.object({
  version: z.literal(1),
  background: hex,
  elements: z.array(elementSchema).max(MAX_ELEMENTS),
});

export type TextElement = z.infer<typeof textElementSchema>;
export type ShapeElement = z.infer<typeof shapeElementSchema>;
export type ImageElement = z.infer<typeof imageElementSchema>;
export type DesignElement = TextElement | ShapeElement | ImageElement;
export type DesignDocument = z.infer<typeof documentSchema>;

export const emptyDocument = (background = "#FFFFFF"): DesignDocument => ({ version: 1, background, elements: [] });

let counter = 0;
export const newId = () => `el_${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Parses untrusted JSON (from the DB or the client). Returns null when it isn't a valid document. */
export function parseDocument(raw: unknown): DesignDocument | null {
  const r = documentSchema.safeParse(raw);
  return r.success ? r.data : null;
}

export const imagePaths = (doc: DesignDocument): string[] =>
  [...new Set(doc.elements.filter((e): e is ImageElement => e.type === "image").map((e) => e.path))];

/** Estimated text box height, used for templates before the editor measures real text. */
export function estimateTextHeight(text: string, fontSize: number, width: number, lineHeight: number, uppercase = false): number {
  const charW = fontSize * (uppercase ? 0.68 : 0.56);
  const perLine = Math.max(1, Math.floor(width / charW));
  let lines = 0;
  for (const para of text.split("\n")) {
    let cur = 0;
    let n = 1;
    for (const w of para.split(/\s+/).filter(Boolean)) {
      if (cur === 0) cur = w.length;
      else if (cur + 1 + w.length <= perLine) cur += 1 + w.length;
      else {
        n++;
        cur = w.length;
      }
    }
    lines += n;
  }
  return Math.ceil(lines * fontSize * lineHeight);
}

export function makeText(over: Partial<TextElement> & { text: string }): TextElement {
  return {
    id: newId(),
    name: "Text",
    type: "text",
    x: 0,
    y: 0,
    width: 600,
    height: 80,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    fontFamily: "Inter",
    fontSize: 48,
    bold: false,
    italic: false,
    align: "left",
    lineHeight: 1.15,
    letterSpacing: 0,
    uppercase: false,
    fill: "#17243A",
    ...over,
  };
}

export function makeShape(type: "rect" | "ellipse", over: Partial<ShapeElement> = {}): ShapeElement {
  return {
    id: newId(),
    name: type === "rect" ? "Rectangle" : "Circle",
    type,
    x: 0,
    y: 0,
    width: 300,
    height: 300,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    fill: "#E58C80",
    stroke: null,
    strokeWidth: 0,
    cornerRadius: 0,
    ...over,
  };
}

export function makeImage(path: string, name: string, over: Partial<ImageElement> = {}): ImageElement {
  return {
    id: newId(),
    name: name.slice(0, 60) || "Image",
    type: "image",
    path,
    x: 0,
    y: 0,
    width: 400,
    height: 400,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    fit: "cover",
    cornerRadius: 0,
    ...over,
  };
}

export interface Size {
  width: number;
  height: number;
}

/**
 * Re-lays a document out for a new canvas size.
 * - "fit": positions follow the canvas proportionally, sizes scale uniformly (shapes never distort).
 * - "keep": nothing moves (content may fall outside the new canvas).
 */
export function resizeDocument(doc: DesignDocument, from: Size, to: Size, mode: "fit" | "keep"): DesignDocument {
  if (mode === "keep" || (from.width === to.width && from.height === to.height)) return doc;
  const s = Math.min(to.width / from.width, to.height / from.height);
  const round = (n: number) => Math.round(n * 100) / 100;
  return {
    ...doc,
    elements: doc.elements.map((el) => {
      const w = el.width * s;
      const h = el.height * s;
      const cx = (el.x + el.width / 2) * (to.width / from.width);
      const cy = (el.y + el.height / 2) * (to.height / from.height);
      const next = { ...el, x: round(cx - w / 2), y: round(cy - h / 2), width: Math.max(1, round(w)), height: Math.max(1, round(h)) };
      if (next.type === "text") next.fontSize = Math.max(6, round(next.fontSize * s));
      if (next.type !== "text") next.cornerRadius = round(next.cornerRadius * s);
      if (next.type !== "text" && next.type !== "image") next.strokeWidth = round(next.strokeWidth * s);
      return next;
    }),
  };
}

export type AlignMode = "left" | "center" | "right" | "top" | "middle" | "bottom";

/** Aligns an (unrotated) element to the canvas. */
export function alignElement<T extends DesignElement>(el: T, mode: AlignMode, canvas: Size): T {
  switch (mode) {
    case "left": return { ...el, x: 0 };
    case "center": return { ...el, x: Math.round((canvas.width - el.width) / 2) };
    case "right": return { ...el, x: canvas.width - el.width };
    case "top": return { ...el, y: 0 };
    case "middle": return { ...el, y: Math.round((canvas.height - el.height) / 2) };
    case "bottom": return { ...el, y: canvas.height - el.height };
  }
}

/** Moves a layer within the stack (index 0 = back). Returns the same array when nothing changes. */
export function reorder(list: DesignElement[], id: string, to: "front" | "back" | "forward" | "backward"): DesignElement[] {
  const i = list.findIndex((e) => e.id === id);
  if (i < 0) return list;
  const target = to === "front" ? list.length - 1 : to === "back" ? 0 : to === "forward" ? i + 1 : i - 1;
  if (target < 0 || target >= list.length || target === i) return list;
  const copy = list.slice();
  const [el] = copy.splice(i, 1);
  copy.splice(target, 0, el);
  return copy;
}
