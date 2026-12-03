// Unit tests for pure domain logic. Run: npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { brandInputSchema, createBrandSchema } from "../src/lib/brand/schema";
import { deriveColors, mix } from "../src/lib/brand/colors";
import { rowToBrand, initialsOf, type BrandRow } from "../src/lib/brand/mapper";
import { safeNext } from "../src/lib/auth/validation";
import { alignElement, documentSchema, makeImage, makeShape, makeText, parseDocument, reorder, resizeDocument, MAX_ELEMENTS } from "../src/lib/studio/document";
import { canRedo, canUndo, createHistory, push, redo, replace, undo } from "../src/lib/studio/history";
import { buildTemplate, onColor, TEMPLATES } from "../src/lib/studio/templates";
import { FORMATS, clampCanvas } from "../src/lib/studio/formats";
import { demoBrands } from "../src/lib/demo/data";

const valid = {
  name: "  Maison Aurea ", industry: "beauty", tagline: "", description: "Skincare", audience: null,
  website: "aurea.cr", instagram: "@aurea", facebook: "", productsServices: "", voice: ["Elegant"], voiceNotes: "",
  primary: "#b9825f", secondary: "#e9d8c6", accent: "#6b4a3a", extraColors: ["#ffffff"], fontPairing: "editorial", visualStyle: "warm",
};

test("brand input is trimmed, normalised and bare domains get https", () => {
  const r = brandInputSchema.parse(valid);
  assert.equal(r.name, "Maison Aurea");
  assert.equal(r.website, "https://aurea.cr/");
  assert.equal(r.tagline, null);
  assert.equal(r.primary, "#B9825F");
});
test("rejects dangerous or malformed input", () => {
  assert.equal(brandInputSchema.safeParse({ ...valid, website: "javascript:alert(1)" }).success, false);
  assert.equal(brandInputSchema.safeParse({ ...valid, website: "nodot" }).success, false);
  assert.equal(brandInputSchema.safeParse({ ...valid, instagram: "<script>" }).success, false);
  assert.equal(brandInputSchema.safeParse({ ...valid, primary: "red" }).success, false);
  assert.equal(brandInputSchema.safeParse({ ...valid, industry: "crypto" }).success, false);
  assert.equal(brandInputSchema.safeParse({ ...valid, voice: ["Elegant", "Bold", "Playful", "Friendly", "Minimalist"] }).success, false);
  assert.equal(brandInputSchema.safeParse({ ...valid, extraColors: ["#111111", "#222222", "#333333", "#444444"] }).success, false);
  assert.equal(brandInputSchema.safeParse({ ...valid, name: "   " }).success, false);
  assert.equal(brandInputSchema.safeParse({ ...valid, description: "x".repeat(1001) }).success, false);
  assert.equal(createBrandSchema.safeParse({ name: "A", industry: "nope" }).success, false);
});
test("colors: mix and derived tones", () => {
  assert.equal(mix("#000000", "#ffffff", 0.5), "#808080");
  const d = deriveColors("#B9825F", "#E9D8C6", "#6B4A3A");
  assert.match(d.surface, /^#[0-9a-f]{6}$/);
  assert.notEqual(d.ink, d.primary);
});
test("row → brand mapping with defaults and completion", () => {
  const empty: BrandRow = { id: "1", name: "Casa Verde", industry: null, description: null, target_audience: null, tone_of_voice: [], colors: {}, typography: {}, logo_url: null, tagline: null, website: null, social_links: {}, products_services: null, visual_style: null, voice_notes: null };
  const b = rowToBrand(empty);
  assert.equal(b.initials, "CV");
  assert.equal(b.industryLabel, "Business");
  assert.equal(b.profileCompletion, 10);
  const full = rowToBrand({ ...empty, industry: "retail", description: "d", target_audience: "a", tone_of_voice: ["Bold"], colors: { primary: "#111111", secondary: "#222222", accent: "#333333", extra: ["#444444"] }, typography: { heading: "Fraunces", body: "Inter" }, logo_url: "p", products_services: "x", website: "https://a.io/" }, "https://signed");
  assert.equal(full.profileCompletion, 100);
  assert.deepEqual(full.extraColors, ["#444444"]);
  assert.equal(full.headingStyle, "serif");
});
test("garbage jsonb does not crash the mapper", () => {
  const b = rowToBrand({ id: "1", name: "X", industry: "retail", description: null, target_audience: null, tone_of_voice: "oops", colors: [1, 2], typography: null, logo_url: null, tagline: null, website: null, social_links: "no", products_services: null, visual_style: null, voice_notes: null });
  assert.deepEqual(b.voice, []);
});
test("initials", () => { assert.equal(initialsOf("pilates jime"), "PJ"); assert.equal(initialsOf("Aurea"), "AU"); });
test("safeNext blocks open redirects", () => {
  assert.equal(safeNext("//evil.com"), "/");
  assert.equal(safeNext("https://evil.com"), "/");
  assert.equal(safeNext("/\\evil.com"), "/");
  assert.equal(safeNext("/settings?x=1"), "/settings?x=1");
});

/* ---------------- Content Studio ---------------- */

test("every template builds a valid document for every format and brand", () => {
  assert.equal(TEMPLATES.length, 13);
  for (const brand of demoBrands) {
    for (const f of FORMATS) {
      for (const t of TEMPLATES) {
        const d = buildTemplate(t.id, brand, f.id)!;
        const r = documentSchema.safeParse(d);
        assert.ok(r.success, `${t.id}/${f.id}/${brand.name}: ${r.success ? "" : r.error.issues[0]?.message + " @ " + r.error.issues[0]?.path.join(".")}`);
        assert.ok(d.elements.length >= 3 && d.elements.length <= MAX_ELEMENTS);
        // Nothing starts completely off-canvas.
        for (const e of d.elements) assert.ok(e.x < f.width && e.y < f.height && e.x + e.width > 0 && e.y + e.height > 0, `${t.id} ${e.name} off canvas`);
      }
    }
  }
});
test("templates use the brand colors and fonts", () => {
  const b = demoBrands[0];
  const d = buildTemplate("bold-announcement", b, "instagram-post")!;
  assert.equal(d.background, b.colors.primary);
  assert.ok(d.elements.some((e) => e.type === "text" && e.fontFamily === (b.fonts.heading === "Cormorant Garamond" ? "Cormorant" : b.fonts.heading)));
});
test("onColor picks readable text", () => {
  assert.equal(onColor("#FFFFFF", "#000000"), "#000000");
  assert.equal(onColor("#17243A", "#000000"), "#FFFFFF");
});
test("document schema rejects bad input", () => {
  const ok = { version: 1, background: "#ffffff", elements: [makeText({ text: "hi" })] };
  assert.ok(parseDocument(ok));
  assert.equal(parseDocument({ ...ok, background: "red" }), null);
  assert.equal(parseDocument({ ...ok, elements: [{ ...makeText({ text: "x" }), fontFamily: "Comic Sans" }] }), null);
  assert.equal(parseDocument({ ...ok, elements: [{ ...makeText({ text: "x" }), fontSize: 99999 }] }), null);
  assert.equal(parseDocument({ ...ok, elements: [{ ...makeShape("rect"), type: "script" }] }), null);
  assert.equal(parseDocument({ ...ok, elements: Array.from({ length: MAX_ELEMENTS + 1 }, () => makeShape("rect")) }), null);
  assert.equal(parseDocument("nope"), null);
  assert.ok(parseDocument({ ...ok, elements: [makeImage("ws/brand/a.png", "A")] }));
});
test("resize fits proportionally and keeps shapes undistorted", () => {
  const rect = makeShape("rect", { x: 0, y: 0, width: 540, height: 540 });
  const d = { version: 1 as const, background: "#fff", elements: [rect] };
  const out = resizeDocument(d, { width: 1080, height: 1080 }, { width: 1080, height: 1920 }, "fit");
  const e = out.elements[0];
  assert.equal(e.width, e.height);
  assert.ok(e.y >= 0 && e.y + e.height <= 1920);
  assert.equal(resizeDocument(d, { width: 1080, height: 1080 }, { width: 500, height: 500 }, "keep"), d);
});
test("align and reorder", () => {
  const r = makeShape("rect", { width: 200, height: 100, x: 13, y: 13 });
  assert.equal(alignElement(r, "center", { width: 1000, height: 1000 }).x, 400);
  assert.equal(alignElement(r, "bottom", { width: 1000, height: 1000 }).y, 900);
  const [a, b, c] = [makeShape("rect"), makeShape("rect"), makeShape("rect")];
  assert.deepEqual(reorder([a, b, c], a.id, "front").map((e) => e.id), [b.id, c.id, a.id]);
  assert.deepEqual(reorder([a, b, c], c.id, "backward").map((e) => e.id), [a.id, c.id, b.id]);
  const same = [a, b, c];
  assert.equal(reorder(same, c.id, "front"), same);
});
test("history: undo/redo, branching and coalescing", () => {
  let h = createHistory(0);
  h = push(h, 1, { now: 0 });
  h = push(h, 2, { now: 5000 });
  assert.equal(h.present, 2);
  h = undo(h);
  assert.equal(h.present, 1);
  assert.ok(canRedo(h));
  h = redo(h);
  assert.equal(h.present, 2);
  h = undo(h);
  h = push(h, 9, { now: 9000 }); // new edit clears redo
  assert.ok(!canRedo(h));
  // slider drag: same key within window collapses into one step
  let s = createHistory(0);
  s = push(s, 1, { key: "size", now: 10_000 });
  s = push(s, 2, { key: "size", now: 10_100 });
  s = push(s, 3, { key: "size", now: 10_200 });
  assert.equal(s.past.length, 1);
  s = undo(s);
  assert.equal(s.present, 0);
  assert.ok(!canUndo(s));
  assert.equal(replace(s, s.present), s);
});
test("canvas clamp", () => { assert.equal(clampCanvas(99999), 4096); assert.equal(clampCanvas(3), 100); assert.equal(clampCanvas(NaN), 1080); });
