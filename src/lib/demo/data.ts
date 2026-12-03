/**
 * ══════════════════════════════  DEMO DATA  ══════════════════════════════
 * Everything in this file is fictional sample content used to prototype the
 * product. None of it is stored in a database. It must never be presented as
 * a user's real data — the UI labels it "Demo" and the data layer
 * (src/lib/data/repository.ts) is the only consumer.
 * ═══════════════════════════════════════════════════════════════════════════
 */
import type {
  Brand,
  CampaignSummary,
  DesignSummary,
  Suggestion,
  UpcomingContent,
  UserInfo,
  WorkspaceInfo,
} from "../types";

/** Day offset helpers, anchored to UTC so server and client agree. */
function dayISO(offset: number, hour?: number): string {
  const d = new Date();
  d.setUTCHours(hour ?? 0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offset);
  return hour === undefined ? d.toISOString().slice(0, 10) : d.toISOString();
}
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

export const demoUser: UserInfo = {
  fullName: "Sofía Vargas",
  firstName: "Sofía",
  email: "sofia@demo.contentpilot.app",
  initials: "SV",
};

export const demoWorkspace: WorkspaceInfo = {
  id: "ws-demo",
  name: "Vargas Studio",
  plan: "Business",
  isDemo: true,
  usage: [
    { label: "Designs", used: 62, limit: 100 },
    { label: "AI text", used: 148, limit: 400 },
  ],
};

export const demoBrands: Brand[] = [
  {
    id: "aurea",
    name: "Maison Aurea",
    initials: "MA",
    industry: "beauty",
    industryLabel: "Beauty & aesthetics",
    location: "San José, Costa Rica",
    tagline: "Quiet luxury skincare, rooted in botanicals.",
    voice: ["Elegant", "Educational", "Minimalist"],
    colors: { primary: "#B9825F", secondary: "#E9D8C6", accent: "#6B4A3A", surface: "#F6EEE4", ink: "#3A2A22" },
    headingStyle: "serif",
    fonts: { heading: "Cormorant Garamond", body: "Inter" },
    profileCompletion: 92,
    description: "Small-batch skincare and facial treatments built on Costa Rican botanicals. Calm, science-backed and made to be used daily.",
    audience: "Women 28–55 in Central America who want simple, effective routines and value quiet luxury.",
    productsServices: "Botanical Glow Serum\nRosewater Mist\nSignature facials (by appointment)",
    website: "https://maisonaurea.example",
    social: { instagram: "@maisonaurea", facebook: "facebook.com/maisonaurea" },
    visualStyle: "luxury",
    voiceNotes: "We explain, we never pressure. Short sentences, no slang.",
    extraColors: ["#F6EEE4"],
    isDemo: true,
  },
  {
    id: "tilaran",
    name: "Café Tilarán",
    initials: "CT",
    industry: "restaurant",
    industryLabel: "Restaurants & cafés",
    location: "Tilarán, Guanacaste",
    tagline: "Highland coffee and slow breakfasts by the lake.",
    voice: ["Friendly", "Playful"],
    colors: { primary: "#2F5D50", secondary: "#E8C46A", accent: "#C8553D", surface: "#F5EFE0", ink: "#1E3A32" },
    headingStyle: "serif",
    fonts: { heading: "Fraunces", body: "Inter" },
    profileCompletion: 74,
    description: "A lakeside café serving highland coffee, typical Costa Rican breakfasts and house-baked pastries.",
    audience: "Locals, remote workers and travelers in Guanacaste looking for a slow, friendly morning.",
    productsServices: "Specialty coffee\nDesayuno típico\nBakery & brunch",
    website: "https://cafetilaran.example",
    social: { instagram: "@cafetilaran" },
    visualStyle: "warm",
    voiceNotes: "Warm and a little cheeky. Bilingual EN/ES when speaking to visitors.",
    extraColors: [],
    isDemo: true,
  },
  {
    id: "pulso",
    name: "Pulso Studio",
    initials: "PS",
    industry: "fitness",
    industryLabel: "Fitness & wellness",
    location: "Escazú, Costa Rica",
    tagline: "Strength training for people with busy lives.",
    voice: ["Bold", "Inspirational"],
    colors: { primary: "#1B1F2A", secondary: "#D7F25C", accent: "#FF6B4A", surface: "#ECEBE6", ink: "#1B1F2A" },
    headingStyle: "sans",
    fonts: { heading: "Inter Tight", body: "Inter" },
    profileCompletion: 58,
    description: "A boutique strength studio with small-group coaching for busy professionals.",
    audience: "Adults 25–45 in the Greater Metropolitan Area who want to get stronger without living in a gym.",
    productsServices: "Small-group strength classes\nPersonal coaching\n30-day challenges",
    website: "https://pulsostudio.example",
    social: { instagram: "@pulsostudio", facebook: "facebook.com/pulsostudio" },
    visualStyle: "bold",
    voiceNotes: "Direct, motivating, never shaming.",
    extraColors: ["#FFFFFF"],
    isDemo: true,
  },
];

export const demoDesigns: DesignSummary[] = [
  // ── Maison Aurea
  {
    id: "d-a1", brandId: "aurea", title: "Glow Serum — launch", format: "instagram-post", status: "ready", updatedAt: hoursAgo(3),
    preview: { scene: "serum", layout: "overlay", eyebrow: "New · Botanical Series", headline: "The glow ritual, distilled.", cta: "Shop the serum", variant: 0 },
  },
  {
    id: "d-a2", brandId: "aurea", title: "Skin Notes — hydration", format: "instagram-story", status: "draft", updatedAt: hoursAgo(20),
    preview: { scene: "botanical", layout: "editorial", eyebrow: "Skin notes", headline: "Hydration is a habit, not a product.", cta: "Read more", variant: 1 },
  },
  {
    id: "d-a3", brandId: "aurea", title: "Facial Appointments", format: "instagram-carousel", status: "scheduled", updatedAt: hoursAgo(52),
    preview: { scene: "serum", layout: "type", eyebrow: "By appointment", headline: "Book your winter facial.", cta: "Reserve", variant: 2 },
  },
  {
    id: "d-a4", brandId: "aurea", title: "Rosewater Mist", format: "facebook-post", status: "ready", updatedAt: hoursAgo(80),
    preview: { scene: "botanical", layout: "overlay", eyebrow: "Back in stock", headline: "Rosewater, bottled slowly.", cta: "Discover", variant: 0 },
  },
  // ── Café Tilarán
  {
    id: "d-t1", brandId: "tilaran", title: "Desayuno Típico", format: "instagram-post", status: "ready", updatedAt: hoursAgo(2),
    preview: { scene: "plates", layout: "overlay", eyebrow: "Breakfast, all day", headline: "Gallo pinto, huevos, café.", cta: "See the menu", variant: 0 },
  },
  {
    id: "d-t2", brandId: "tilaran", title: "Latte of the week", format: "instagram-story", status: "draft", updatedAt: hoursAgo(26),
    preview: { scene: "cup", layout: "editorial", eyebrow: "This week only", headline: "Cardamom honey latte.", cta: "Swipe up", variant: 0 },
  },
  {
    id: "d-t3", brandId: "tilaran", title: "Holiday hours", format: "facebook-post", status: "scheduled", updatedAt: hoursAgo(48),
    preview: { scene: "cup", layout: "type", eyebrow: "Holiday hours", headline: "Open every day until New Year.", variant: 1 },
  },
  {
    id: "d-t4", brandId: "tilaran", title: "Bean of the month", format: "instagram-carousel", status: "ready", updatedAt: hoursAgo(96),
    preview: { scene: "plates", layout: "editorial", eyebrow: "Bean of the month", headline: "Tarrazú honey process.", cta: "Learn more", variant: 2 },
  },
  // ── Pulso Studio
  {
    id: "d-p1", brandId: "pulso", title: "January Challenge", format: "instagram-post", status: "ready", updatedAt: hoursAgo(5),
    preview: { scene: "kettlebell", layout: "overlay", eyebrow: "Starts Jan 6", headline: "30 days. Zero excuses.", cta: "Join free", variant: 0 },
  },
  {
    id: "d-p2", brandId: "pulso", title: "Coach spotlight", format: "instagram-story", status: "draft", updatedAt: hoursAgo(30),
    preview: { scene: "kettlebell", layout: "editorial", eyebrow: "Meet your coach", headline: "Strength is a skill.", cta: "Say hi", variant: 1 },
  },
  {
    id: "d-p3", brandId: "pulso", title: "Membership promo", format: "instagram-carousel", status: "scheduled", updatedAt: hoursAgo(60),
    preview: { scene: "kettlebell", layout: "type", eyebrow: "Limited offer", headline: "First month, half price.", cta: "Claim it", variant: 2 },
  },
  {
    id: "d-p4", brandId: "pulso", title: "Mobility Monday", format: "facebook-post", status: "ready", updatedAt: hoursAgo(120),
    preview: { scene: "botanical", layout: "overlay", eyebrow: "Mobility Monday", headline: "10 minutes that change your week.", variant: 1 },
  },
];

export const demoCampaigns: CampaignSummary[] = [
  {
    id: "c-a1", brandId: "aurea", name: "Winter Glow Ritual", concept: "A 15-day education-led launch of the Botanical Serum.",
    objective: "Product launch", status: "active", startDate: dayISO(-6), endDate: dayISO(9),
    piecesTotal: 12, piecesReady: 8, platforms: ["instagram", "facebook"], previewDesignIds: ["d-a1", "d-a2", "d-a4"],
  },
  {
    id: "c-a2", brandId: "aurea", name: "Facial Season Bookings", concept: "Fill January appointments with a gentle reminder series.",
    objective: "Lead generation", status: "planned", startDate: dayISO(12), endDate: dayISO(42),
    piecesTotal: 18, piecesReady: 3, platforms: ["instagram"], previewDesignIds: ["d-a3"],
  },
  {
    id: "c-t1", brandId: "tilaran", name: "Holiday at the Lake", concept: "Warm, festive daily content through New Year.",
    objective: "Seasonal promotion", status: "active", startDate: dayISO(-9), endDate: dayISO(21),
    piecesTotal: 20, piecesReady: 13, platforms: ["instagram", "facebook"], previewDesignIds: ["d-t1", "d-t3", "d-t2"],
  },
  {
    id: "c-t2", brandId: "tilaran", name: "Beans, Explained", concept: "A weekly story series about our growers.",
    objective: "Brand awareness", status: "planned", startDate: dayISO(14), endDate: dayISO(44),
    piecesTotal: 8, piecesReady: 1, platforms: ["instagram"], previewDesignIds: ["d-t4"],
  },
  {
    id: "c-p1", brandId: "pulso", name: "30-Day January Challenge", concept: "A community challenge that converts into memberships.",
    objective: "Sales", status: "active", startDate: dayISO(-3), endDate: dayISO(27),
    piecesTotal: 30, piecesReady: 11, platforms: ["instagram", "facebook"], previewDesignIds: ["d-p1", "d-p3", "d-p2"],
  },
  {
    id: "c-p2", brandId: "pulso", name: "Meet the Coaches", concept: "Short profiles that build trust before the sign-up push.",
    objective: "Engagement", status: "draft", startDate: dayISO(30), endDate: dayISO(45),
    piecesTotal: 6, piecesReady: 0, platforms: ["instagram"], previewDesignIds: ["d-p2"],
  },
];

export const demoUpcoming: UpcomingContent[] = [
  { id: "u-a1", brandId: "aurea", title: "Glow Serum — launch post", platform: "instagram", status: "scheduled", scheduledAt: dayISO(0, 17), campaignName: "Winter Glow Ritual" },
  { id: "u-a2", brandId: "aurea", title: "Hydration habits story", platform: "instagram", status: "ready", scheduledAt: dayISO(1, 15), campaignName: "Winter Glow Ritual" },
  { id: "u-a3", brandId: "aurea", title: "Rosewater restock", platform: "facebook", status: "scheduled", scheduledAt: dayISO(3, 16) },
  { id: "u-a4", brandId: "aurea", title: "Ingredient spotlight: bakuchiol", platform: "instagram", status: "draft", scheduledAt: dayISO(5, 14), campaignName: "Winter Glow Ritual" },
  { id: "u-t1", brandId: "tilaran", title: "Gallo pinto breakfast", platform: "instagram", status: "scheduled", scheduledAt: dayISO(0, 8), campaignName: "Holiday at the Lake" },
  { id: "u-t2", brandId: "tilaran", title: "Cardamom latte story", platform: "instagram", status: "ready", scheduledAt: dayISO(1, 9), campaignName: "Holiday at the Lake" },
  { id: "u-t3", brandId: "tilaran", title: "Holiday hours notice", platform: "facebook", status: "scheduled", scheduledAt: dayISO(2, 10), campaignName: "Holiday at the Lake" },
  { id: "u-t4", brandId: "tilaran", title: "Bean of the month", platform: "instagram", status: "draft", scheduledAt: dayISO(4, 9) },
  { id: "u-p1", brandId: "pulso", title: "Challenge announcement", platform: "instagram", status: "scheduled", scheduledAt: dayISO(0, 18), campaignName: "30-Day January Challenge" },
  { id: "u-p2", brandId: "pulso", title: "Coach spotlight story", platform: "instagram", status: "draft", scheduledAt: dayISO(1, 12) },
  { id: "u-p3", brandId: "pulso", title: "Membership offer", platform: "facebook", status: "ready", scheduledAt: dayISO(2, 11), campaignName: "30-Day January Challenge" },
  { id: "u-p4", brandId: "pulso", title: "Mobility Monday", platform: "instagram", status: "scheduled", scheduledAt: dayISO(4, 7) },
];

export const demoSuggestions: Suggestion[] = [
  { id: "s-a1", brandId: "aurea", kind: "campaign", title: "Before-and-after concept for facial treatments", reason: "Beauty brands with visual proof of results see stronger booking intent in January.", cta: "Plan a campaign", href: "/campaigns" },
  { id: "s-a2", brandId: "aurea", kind: "post", title: "“3 ingredients to look for in winter”", reason: "Educational carousels fit your Elegant · Educational voice.", cta: "Design it", href: "/content-studio" },
  { id: "s-a3", brandId: "aurea", kind: "caption", title: "Gentle appointment reminder", reason: "No booking-focused content is scheduled this week.", cta: "Write caption", href: "/content-studio" },
  { id: "s-t1", brandId: "tilaran", kind: "campaign", title: "New Year’s Day brunch announcement", reason: "Cafés that announce holiday hours early see more walk-ins.", cta: "Plan a campaign", href: "/campaigns" },
  { id: "s-t2", brandId: "tilaran", kind: "post", title: "Behind the bar: how we pour a cardamom latte", reason: "Process content drives saves and shares for food brands.", cta: "Design it", href: "/content-studio" },
  { id: "s-t3", brandId: "tilaran", kind: "caption", title: "Bilingual caption for tourists", reason: "Guanacaste visitors search in English, locals in Spanish.", cta: "Write caption", href: "/content-studio" },
  { id: "s-p1", brandId: "pulso", kind: "campaign", title: "“Day 1” motivation series", reason: "The January Challenge needs momentum content before launch day.", cta: "Plan a campaign", href: "/campaigns" },
  { id: "s-p2", brandId: "pulso", kind: "post", title: "Form-check carousel: the perfect deadlift", reason: "Educational fitness posts earn the most saves.", cta: "Design it", href: "/content-studio" },
  { id: "s-p3", brandId: "pulso", kind: "caption", title: "Member transformation caption", reason: "Social proof is missing from this week’s schedule.", cta: "Write caption", href: "/content-studio" },
];

/** Weekly designs-created history (oldest → newest), per brand. */
export const demoWeekly: Record<string, number[]> = {
  aurea: [3, 5, 4, 7, 6, 9, 8, 11],
  tilaran: [6, 5, 8, 9, 7, 12, 10, 14],
  pulso: [2, 3, 3, 5, 4, 6, 9, 10],
};
