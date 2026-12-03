// Unit tests for pure domain logic. Run: npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { brandInputSchema, createBrandSchema } from "../src/lib/brand/schema";
import { deriveColors, mix } from "../src/lib/brand/colors";
import { rowToBrand, initialsOf, type BrandRow } from "../src/lib/brand/mapper";
import { safeNext } from "../src/lib/auth/validation";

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
