import type { Brand, Industry } from "../types";
import { mix } from "../brand/colors";
import { formatSpec } from "./formats";
import {
  estimateTextHeight,
  makeShape,
  makeText,
  STUDIO_FONTS,
  type DesignDocument,
  type DesignElement,
  type StudioFont,
  type TextElement,
} from "./document";

/** The slice of a brand that templates need (works for demo and saved brands alike). */
export type TemplateBrand = Pick<Brand, "name" | "tagline" | "industry" | "colors" | "fonts">;

export const toStudioFont = (name: string): StudioFont => {
  if (name === "Cormorant Garamond") return "Cormorant";
  if (name === "Inter Tight") return "Inter";
  return (STUDIO_FONTS as readonly string[]).includes(name) ? (name as StudioFont) : "Inter";
};

/* ---------- Sample copy by industry (editable placeholder text, never presented as the user's) ---------- */

interface Copy {
  headline: string;
  eyebrow: string;
  sub: string;
  cta: string;
  offer: string;
  quote: string;
  tip: string;
  event: string;
  product: string;
}

const COPY: Record<Industry, Copy> = {
  beauty: { headline: "Glow, on your terms", eyebrow: "New treatment", sub: "Book this month and feel the difference.", cta: "Book now", offer: "20% off", quote: "I’ve never felt so looked after.", tip: "Cleanse every night — even when you’re tired.", event: "Open house evening", product: "The signature serum" },
  restaurant: { headline: "Fresh from our kitchen", eyebrow: "Today’s special", sub: "Seasonal, local, made with care.", cta: "Reserve a table", offer: "2 for 1", quote: "The best meal we’ve had all year.", tip: "Pair it with something seasonal.", event: "Tasting night", product: "Chef’s tasting menu" },
  fitness: { headline: "Start stronger today", eyebrow: "New classes", sub: "Join a class that fits your week.", cta: "Join today", offer: "First week free", quote: "I’m stronger than I ever thought.", tip: "Sleep is part of the program.", event: "Open training day", product: "12-week program" },
  retail: { headline: "Just landed", eyebrow: "New arrivals", sub: "Small batches, big personality.", cta: "Shop now", offer: "15% off", quote: "I get compliments every single time.", tip: "Layer textures for an easy upgrade.", event: "In-store launch", product: "The new collection" },
  real_estate: { headline: "Find your next home", eyebrow: "Just listed", sub: "Bright, quiet and close to everything.", cta: "Book a viewing", offer: "Open house", quote: "They made moving effortless.", tip: "Declutter before you list.", event: "Open house Sunday", product: "3-bed corner apartment" },
  professional: { headline: "Clear advice, real results", eyebrow: "Our approach", sub: "Practical support for growing businesses.", cta: "Get in touch", offer: "Free consultation", quote: "They simplified everything for us.", tip: "Review your numbers every month.", event: "Free workshop", product: "Starter package" },
  education: { headline: "Learn something new", eyebrow: "Enrolment open", sub: "Small groups. Real progress.", cta: "Enrol today", offer: "Early-bird price", quote: "The best decision I made this year.", tip: "Practice for 15 minutes every day.", event: "Open class", product: "Beginner course" },
  hospitality: { headline: "Stay a little longer", eyebrow: "This season", sub: "A calm place to unwind.", cta: "Book your stay", offer: "3rd night free", quote: "We didn’t want to leave.", tip: "Book midweek for the quietest stays.", event: "Weekend retreat", product: "Garden suite" },
  ecommerce: { headline: "Made for you", eyebrow: "New in store", sub: "Free shipping on every order.", cta: "Shop now", offer: "25% off", quote: "Arrived fast and looks perfect.", tip: "Check the care label before washing.", event: "Launch day", product: "Bestseller restock" },
  other: { headline: "Something good is here", eyebrow: "Announcement", sub: "Tell people what’s new and why it matters.", cta: "Learn more", offer: "Special offer", quote: "A customer’s words, in their own voice.", tip: "Share one useful idea your audience can use today.", event: "Join us", product: "Featured product" },
};
export const copyFor = (industry: Industry): Copy => COPY[industry] ?? COPY.other;

/* ---------- Layout kit ---------- */

const luminance = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
};
/** Readable text color for a given background. */
export const onColor = (bg: string, dark: string, light = "#FFFFFF") => (luminance(bg) > 0.4 ? dark : light);

interface Kit {
  W: number;
  H: number;
  m: number; // margin
  u: number; // type scale
  c: { primary: string; secondary: string; accent: string; surface: string; ink: string };
  heading: StudioFont;
  body: StudioFont;
  copy: Copy;
  brand: TemplateBrand;
  text: (o: Partial<TextElement> & { text: string }) => TextElement;
}

function kit(brand: TemplateBrand, W: number, H: number): Kit {
  const u = Math.min(W / 1080, (H / 1080) * 1.35);
  const heading = toStudioFont(brand.fonts.heading);
  const body = toStudioFont(brand.fonts.body);
  return {
    W, H, u, m: Math.round(W * 0.08),
    c: brand.colors,
    heading, body, brand,
    copy: copyFor(brand.industry),
    text: (o) => {
      const t = makeText({ fontFamily: body, ...o });
      const shown = t.uppercase ? t.text.toUpperCase() : t.text;
      return { ...t, name: t.name === "Text" ? t.text.slice(0, 24) || "Text" : t.name, height: estimateTextHeight(shown, t.fontSize, t.width, t.lineHeight, t.uppercase) };
    },
  };
}

const px = (n: number) => Math.round(n);
const eyebrowOf = (k: Kit, text: string, x: number, y: number, fill: string, align: "left" | "center" = "left", w?: number) =>
  k.text({ text, x, y, width: w ?? k.W - 2 * k.m, fontSize: px(26 * k.u), letterSpacing: 4, uppercase: true, bold: true, fill, align, name: "Eyebrow" });
const pill = (k: Kit, label: string, x: number, y: number, bg: string, fg: string, align: "left" | "center" = "left"): DesignElement[] => {
  const fs = px(30 * k.u);
  const w = px(label.length * fs * 0.62 + 80 * k.u);
  const h = px(fs * 2.1);
  const px0 = align === "center" ? px(x - w / 2) : x;
  return [
    makeShape("rect", { x: px0, y, width: w, height: h, fill: bg, cornerRadius: h / 2, name: "Button shape" }),
    k.text({ text: label, x: px0, y: px(y + (h - fs * 1.15) / 2), width: w, fontSize: fs, bold: true, fill: fg, align: "center", name: "Button label" }),
  ];
};
const brandMark = (k: Kit, fill: string, y?: number, align: "left" | "center" = "left") =>
  k.text({ text: k.brand.name, x: k.m, y: y ?? k.H - k.m - px(28 * k.u), width: k.W - 2 * k.m, fontSize: px(28 * k.u), fontFamily: k.heading, bold: true, fill, align, name: "Brand name" });

export type TemplateCategory = "Announcement" | "Promotion" | "Quote" | "Event" | "Educational" | "Product";

export interface TemplateDef {
  id: string;
  name: string;
  category: TemplateCategory;
  blurb: string;
  build: (k: Kit) => DesignDocument;
}

const doc = (background: string, elements: DesignElement[]): DesignDocument => ({ version: 1, background, elements });

export const TEMPLATES: TemplateDef[] = [
  {
    id: "bold-announcement", name: "Bold announcement", category: "Announcement", blurb: "Big headline on your primary color.",
    build: (k) => {
      const fg = onColor(k.c.primary, k.c.ink);
      const tw = k.W - 2 * k.m;
      const y0 = px(k.H * 0.2);
      const fs = px(112 * k.u);
      const head = k.text({ text: k.copy.headline, x: k.m, y: px(y0 + 70 * k.u), width: tw, fontSize: fs, fontFamily: k.heading, fill: fg, lineHeight: 1.05, name: "Headline" });
      return doc(k.c.primary, [
        makeShape("rect", { x: k.m, y: y0, width: px(120 * k.u), height: px(10 * k.u), fill: k.c.accent, name: "Accent bar" }),
        head,
        k.text({ text: k.copy.sub, x: k.m, y: px(head.y + head.height + 36 * k.u), width: px(tw * 0.8), fontSize: px(38 * k.u), fill: mix(fg, k.c.primary, 0.25), lineHeight: 1.35, name: "Subtitle" }),
        ...pill(k, k.copy.cta, k.m, px(k.H - k.m - 120 * k.u), k.c.accent, onColor(k.c.accent, k.c.ink)),
        { ...brandMark(k, mix(fg, k.c.primary, 0.35), px(k.H - k.m - 60 * k.u)), align: "right" as const },
      ]);
    },
  },
  {
    id: "big-offer", name: "Big offer", category: "Promotion", blurb: "One number that stops the scroll.",
    build: (k) => {
      const bg = k.c.accent;
      const fg = onColor(bg, k.c.ink);
      const tw = k.W - 2 * k.m;
      const cy = px(k.H * 0.3);
      const offer = k.text({ text: k.copy.offer, x: k.m, y: cy, width: tw, fontSize: px(190 * k.u), fontFamily: k.heading, bold: true, fill: fg, lineHeight: 0.95, name: "Offer" });
      return doc(bg, [
        eyebrowOf(k, k.copy.eyebrow, k.m, px(cy - 90 * k.u), fg),
        offer,
        k.text({ text: k.copy.sub, x: k.m, y: px(offer.y + offer.height + 30 * k.u), width: px(tw * 0.8), fontSize: px(40 * k.u), fill: fg, lineHeight: 1.3, name: "Details" }),
        ...pill(k, k.copy.cta, k.m, px(k.H - k.m - 120 * k.u), fg, onColor(fg, k.c.ink)),
        makeShape("ellipse", { x: px(k.W * 0.62), y: px(-k.W * 0.18), width: px(k.W * 0.6), height: px(k.W * 0.6), fill: mix(bg, "#FFFFFF", 0.22), name: "Circle" }),
      ]);
    },
  },
  {
    id: "quote-card", name: "Quote card", category: "Quote", blurb: "A quote in your heading font.",
    build: (k) => {
      const tw = k.W - 2 * k.m;
      const mark = k.text({ text: "“", x: k.m, y: px(k.H * 0.12), width: px(300 * k.u), fontSize: px(300 * k.u), fontFamily: k.heading, fill: k.c.accent, lineHeight: 1, name: "Quote mark" });
      const quote = k.text({ text: k.copy.quote, x: k.m, y: px(k.H * 0.34), width: tw, fontSize: px(76 * k.u), fontFamily: k.heading, fill: k.c.ink, lineHeight: 1.2, name: "Quote" });
      return doc(k.c.surface, [
        mark, quote,
        makeShape("rect", { x: k.m, y: px(quote.y + quote.height + 50 * k.u), width: px(80 * k.u), height: px(6 * k.u), fill: k.c.accent, name: "Divider" }),
        k.text({ text: "— A happy customer", x: k.m, y: px(quote.y + quote.height + 90 * k.u), width: tw, fontSize: px(32 * k.u), fill: mix(k.c.ink, k.c.surface, 0.35), name: "Attribution" }),
        brandMark(k, k.c.primary),
      ]);
    },
  },
  {
    id: "product-spotlight", name: "Product spotlight", category: "Product", blurb: "Leave room for your product photo.",
    build: (k) => {
      const landscape = k.W > k.H;
      const panelW = landscape ? px(k.W * 0.46) : k.W;
      const panelH = landscape ? k.H : px(k.H * 0.5);
      const tx = landscape ? px(k.W * 0.46 + k.m * 0.8) : k.m;
      const tw = landscape ? px(k.W * 0.54 - k.m * 1.6) : k.W - 2 * k.m;
      const ty = landscape ? px(k.H * 0.22) : px(panelH + 60 * k.u);
      const fg = onColor(k.c.primary, k.c.ink);
      const name = k.text({ text: k.copy.product, x: tx, y: px(ty + 50 * k.u), width: tw, fontSize: px(70 * k.u), fontFamily: k.heading, fill: k.c.ink, lineHeight: 1.1, name: "Product name" });
      return doc(k.c.surface, [
        makeShape("rect", { x: 0, y: 0, width: panelW, height: panelH, fill: mix(k.c.secondary, k.c.primary, 0.12), name: "Photo area (add your image on top)" }),
        makeShape("ellipse", { x: px(panelW * 0.2), y: px(panelH * 0.18), width: px(Math.min(panelW, panelH) * 0.6), height: px(Math.min(panelW, panelH) * 0.6), fill: k.c.accent, opacity: 0.85, name: "Accent circle" }),
        eyebrowOf(k, k.copy.eyebrow, tx, ty, k.c.accent, "left", tw),
        name,
        k.text({ text: k.copy.sub, x: tx, y: px(name.y + name.height + 24 * k.u), width: tw, fontSize: px(32 * k.u), fill: mix(k.c.ink, k.c.surface, 0.3), lineHeight: 1.35, name: "Description" }),
        ...pill(k, k.copy.cta, tx, px(name.y + name.height + 120 * k.u), k.c.primary, fg),
      ]);
    },
  },
  {
    id: "event-invite", name: "Event invite", category: "Event", blurb: "Date, place and a clear invitation.",
    build: (k) => {
      const fg = onColor(k.c.primary, k.c.ink);
      const tw = k.W - 2 * k.m;
      const title = k.text({ text: k.copy.event, x: k.m, y: px(k.H * 0.28), width: tw, fontSize: px(104 * k.u), fontFamily: k.heading, fill: fg, lineHeight: 1.05, name: "Event title" });
      return doc(k.c.primary, [
        makeShape("rect", { x: k.m, y: px(k.m), width: px(200 * k.u), height: px(64 * k.u), fill: k.c.accent, cornerRadius: px(8 * k.u), name: "Date tag" }),
        k.text({ text: "SAT 14 JUN", x: k.m, y: px(k.m + 18 * k.u), width: px(200 * k.u), fontSize: px(26 * k.u), bold: true, letterSpacing: 2, fill: onColor(k.c.accent, k.c.ink), align: "center", name: "Date" }),
        title,
        k.text({ text: "7:00 PM  ·  Your address here", x: k.m, y: px(title.y + title.height + 36 * k.u), width: tw, fontSize: px(38 * k.u), fill: mix(fg, k.c.primary, 0.2), name: "Time and place" }),
        ...pill(k, "RSVP", k.m, px(k.H - k.m - 120 * k.u), "#FFFFFF", k.c.primary),
        brandMark(k, mix(fg, k.c.primary, 0.4), px(k.H - k.m - 60 * k.u)),
      ].map((e) => (e.name === "Brand name" ? { ...e, align: "right" as const } : e)));
    },
  },
  {
    id: "quick-tip", name: "Quick tip", category: "Educational", blurb: "Teach one useful idea.",
    build: (k) => {
      const tw = k.W - 2 * k.m;
      const num = k.text({ text: "01", x: k.m, y: px(k.H * 0.12), width: px(400 * k.u), fontSize: px(200 * k.u), fontFamily: k.heading, fill: k.c.accent, lineHeight: 1, name: "Number" });
      const tip = k.text({ text: k.copy.tip, x: k.m, y: px(k.H * 0.4), width: tw, fontSize: px(72 * k.u), fontFamily: k.heading, fill: k.c.ink, lineHeight: 1.2, name: "Tip" });
      return doc(k.c.surface, [
        num,
        eyebrowOf(k, "Quick tip", k.m, px(k.H * 0.34), k.c.primary),
        tip,
        k.text({ text: "Save this for later", x: k.m, y: px(k.H - k.m - 40 * k.u), width: px(tw * 0.6), fontSize: px(28 * k.u), fill: mix(k.c.ink, k.c.surface, 0.4), name: "Footer" }),
        { ...brandMark(k, k.c.primary), align: "right" as const },
      ]);
    },
  },
  {
    id: "testimonial", name: "Testimonial", category: "Quote", blurb: "Social proof with five stars.",
    build: (k) => {
      const tw = k.W - 2 * k.m;
      const q = k.text({ text: k.copy.quote, x: k.m, y: px(k.H * 0.3), width: tw, fontSize: px(66 * k.u), fontFamily: k.heading, fill: k.c.ink, lineHeight: 1.25, align: "center", name: "Testimonial" });
      return doc("#FFFFFF", [
        makeShape("rect", { x: 0, y: 0, width: k.W, height: px(18 * k.u), fill: k.c.accent, name: "Top band" }),
        k.text({ text: "★★★★★", x: k.m, y: px(k.H * 0.18), width: tw, fontSize: px(56 * k.u), fill: k.c.accent, align: "center", letterSpacing: 6, name: "Stars" }),
        q,
        k.text({ text: "— Verified customer", x: k.m, y: px(q.y + q.height + 50 * k.u), width: tw, fontSize: px(30 * k.u), fill: mix(k.c.ink, "#FFFFFF", 0.45), align: "center", name: "Attribution" }),
        { ...brandMark(k, k.c.primary), align: "center" as const },
      ]);
    },
  },
  {
    id: "new-arrival", name: "New arrival", category: "Product", blurb: "Announce something new.",
    build: (k) => {
      const tw = k.W - 2 * k.m;
      const head = k.text({ text: "Just\narrived", x: k.m, y: px(k.H * 0.3), width: tw, fontSize: px(190 * k.u), fontFamily: k.heading, fill: k.c.primary, lineHeight: 0.95, name: "Headline" });
      return doc(k.c.secondary, [
        makeShape("ellipse", { x: px(k.W * 0.5), y: px(k.H * 0.45), width: px(k.W * 0.62), height: px(k.W * 0.62), fill: k.c.accent, opacity: 0.9, name: "Circle" }),
        eyebrowOf(k, k.copy.eyebrow, k.m, px(k.m), k.c.primary),
        head,
        k.text({ text: k.copy.product, x: k.m, y: px(head.y + head.height + 30 * k.u), width: px(tw * 0.6), fontSize: px(40 * k.u), fill: k.c.ink, name: "Product" }),
        ...pill(k, k.copy.cta, k.m, px(k.H - k.m - 120 * k.u), k.c.primary, onColor(k.c.primary, k.c.ink)),
      ]);
    },
  },
  {
    id: "minimal-type", name: "Minimal statement", category: "Announcement", blurb: "Just words, beautifully set.",
    build: (k) => {
      const tw = k.W - 2 * k.m;
      const head = k.text({ text: k.copy.headline, x: k.m, y: px(k.H * 0.36), width: tw, fontSize: px(96 * k.u), fontFamily: k.heading, fill: k.c.ink, lineHeight: 1.1, align: "center", name: "Statement" });
      return doc("#FFFFFF", [
        makeShape("rect", { x: px(k.W / 2 - 40 * k.u), y: px(head.y - 70 * k.u), width: px(80 * k.u), height: px(5 * k.u), fill: k.c.accent, name: "Rule" }),
        head,
        { ...brandMark(k, k.c.primary), align: "center" as const },
      ]);
    },
  },
  {
    id: "menu-special", name: "Daily special", category: "Promotion", blurb: "Today’s special on a framed card.",
    build: (k) => {
      const inset = px(k.m * 0.6);
      const tw = k.W - 2 * k.m;
      const fg = onColor(k.c.primary, k.c.ink);
      const head = k.text({ text: k.copy.product, x: k.m, y: px(k.H * 0.34), width: tw, fontSize: px(86 * k.u), fontFamily: k.heading, fill: fg, lineHeight: 1.1, align: "center", name: "Special" });
      return doc(k.c.primary, [
        makeShape("rect", { x: inset, y: inset, width: k.W - 2 * inset, height: k.H - 2 * inset, fill: null, stroke: k.c.accent, strokeWidth: px(4 * k.u), name: "Frame" }),
        eyebrowOf(k, k.copy.eyebrow, k.m, px(k.H * 0.24), k.c.accent, "center"),
        head,
        k.text({ text: k.copy.sub, x: k.m, y: px(head.y + head.height + 30 * k.u), width: tw, fontSize: px(34 * k.u), fill: mix(fg, k.c.primary, 0.25), align: "center", lineHeight: 1.35, name: "Description" }),
        { ...brandMark(k, k.c.accent), align: "center" as const, y: px(k.H - inset - 90 * k.u) },
      ]);
    },
  },
  {
    id: "coming-soon", name: "Coming soon", category: "Announcement", blurb: "Build anticipation.",
    build: (k) => {
      const fg = onColor(k.c.ink, "#FFFFFF");
      const tw = k.W - 2 * k.m;
      const head = k.text({ text: "Coming\nsoon", x: k.m, y: px(k.H * 0.3), width: tw, fontSize: px(190 * k.u), fontFamily: k.heading, fill: fg, lineHeight: 0.95, name: "Headline" });
      return doc(k.c.ink, [
        makeShape("rect", { x: k.m, y: px(k.H * 0.22), width: px(120 * k.u), height: px(10 * k.u), fill: k.c.accent, name: "Accent bar" }),
        head,
        k.text({ text: k.copy.sub, x: k.m, y: px(head.y + head.height + 36 * k.u), width: px(tw * 0.8), fontSize: px(36 * k.u), fill: mix(fg, k.c.ink, 0.35), lineHeight: 1.35, name: "Details" }),
        brandMark(k, k.c.accent),
      ]);
    },
  },
  {
    id: "thank-you", name: "Thank you", category: "Announcement", blurb: "A warm note for your community.",
    build: (k) => {
      const tw = k.W - 2 * k.m;
      const head = k.text({ text: "Thank you", x: k.m, y: px(k.H * 0.34), width: tw, fontSize: px(150 * k.u), fontFamily: k.heading, fill: k.c.primary, align: "center", lineHeight: 1, name: "Headline" });
      return doc(mix(k.c.accent, "#FFFFFF", 0.78), [
        head,
        k.text({ text: "For being part of our story.", x: k.m, y: px(head.y + head.height + 30 * k.u), width: tw, fontSize: px(40 * k.u), fill: k.c.ink, align: "center", name: "Message" }),
        { ...brandMark(k, k.c.primary), align: "center" as const },
      ]);
    },
  },
  {
    id: "split-feature", name: "Split feature", category: "Product", blurb: "Color block with a bold statement.",
    build: (k) => {
      const fg = onColor(k.c.primary, k.c.ink);
      const tw = k.W - 2 * k.m;
      const bandH = px(k.H * 0.42);
      const head = k.text({ text: k.copy.headline, x: k.m, y: px(bandH - 20 * k.u), width: tw, fontSize: px(92 * k.u), fontFamily: k.heading, fill: fg, lineHeight: 1.08, name: "Headline" });
      return doc(k.c.primary, [
        makeShape("rect", { x: 0, y: 0, width: k.W, height: bandH, fill: k.c.accent, name: "Color block" }),
        eyebrowOf(k, k.copy.eyebrow, k.m, px(bandH * 0.45), onColor(k.c.accent, k.c.ink)),
        head,
        k.text({ text: k.copy.sub, x: k.m, y: px(head.y + head.height + 30 * k.u), width: px(tw * 0.85), fontSize: px(34 * k.u), fill: mix(fg, k.c.primary, 0.25), lineHeight: 1.35, name: "Subtitle" }),
        brandMark(k, mix(fg, k.c.primary, 0.35)),
      ]);
    },
  },
];

export const TEMPLATE_CATEGORIES: TemplateCategory[] = ["Announcement", "Promotion", "Quote", "Event", "Educational", "Product"];
export const getTemplate = (id: string) => TEMPLATES.find((t) => t.id === id);

/** Builds a template for a brand at a format size. Everything stays editable text and shapes. */
export function buildTemplate(id: string, brand: TemplateBrand, format: string, size?: { width: number; height: number }): DesignDocument | null {
  const t = getTemplate(id);
  if (!t) return null;
  const s = size ?? formatSpec(format);
  return t.build(kit(brand, s.width, s.height));
}
