/**
 * Domain types shared by UI and the data layer.
 * They mirror the planned Supabase schema (see docs/ROADMAP.md) so the demo
 * repository can be swapped for real persistence without touching components.
 */

export type Industry =
  | "beauty"
  | "restaurant"
  | "fitness"
  | "retail"
  | "real_estate"
  | "professional"
  | "education"
  | "hospitality"
  | "ecommerce"
  | "other";

export type VoiceTrait =
  | "Professional"
  | "Friendly"
  | "Playful"
  | "Elegant"
  | "Minimalist"
  | "Inspirational"
  | "Bold"
  | "Educational";

export interface BrandColors {
  primary: string;
  secondary: string;
  accent: string;
  surface: string;
  ink: string;
}

export type VisualStyle = "minimal" | "warm" | "bold" | "playful" | "luxury" | "natural";

export interface Brand {
  id: string;
  name: string;
  initials: string;
  industry: Industry;
  industryLabel: string;
  location: string;
  tagline: string;
  voice: VoiceTrait[];
  colors: BrandColors;
  /** Display style for headlines in previews. Real font loading arrives with Brand Studio. */
  headingStyle: "serif" | "sans";
  fonts: { heading: string; body: string };
  /** 0–100, share of the brand profile that is filled in. */
  profileCompletion: number;
  // Fields below are filled for real (persisted) brands; demo brands may omit them.
  description?: string;
  audience?: string;
  website?: string;
  social?: { instagram?: string; facebook?: string };
  productsServices?: string;
  visualStyle?: VisualStyle;
  voiceNotes?: string;
  extraColors?: string[];
  /** Short-lived signed URL for the logo (private Storage). */
  logoUrl?: string;
  /** true for sample brands that are not stored in the database. */
  isDemo?: boolean;
}

export type Platform = "instagram" | "facebook";
export type ContentStatus = "draft" | "ready" | "scheduled" | "published";
export type DesignFormat = "instagram-post" | "instagram-story" | "instagram-carousel" | "facebook-post";

export type SceneKind = "serum" | "cup" | "plates" | "kettlebell" | "botanical";
export type PreviewLayout = "overlay" | "editorial" | "type";

/** Visual spec for a rendered post preview (placeholder art, not user uploads). */
export interface PreviewSpec {
  scene: SceneKind;
  layout: PreviewLayout;
  eyebrow?: string;
  headline: string;
  cta?: string;
  /** Scene composition variant, keeps similar scenes from looking identical. */
  variant?: 0 | 1 | 2;
}

export interface DesignSummary {
  id: string;
  brandId: string;
  title: string;
  format: DesignFormat;
  status: Exclude<ContentStatus, "published">;
  updatedAt: string; // ISO
  preview: PreviewSpec;
}

export type CampaignStatus = "active" | "planned" | "completed" | "draft";
export type CampaignObjective =
  | "Brand awareness"
  | "Sales"
  | "Engagement"
  | "Product launch"
  | "Seasonal promotion"
  | "Lead generation"
  | "Customer retention";

export interface CampaignSummary {
  id: string;
  brandId: string;
  name: string;
  concept: string;
  objective: CampaignObjective;
  status: CampaignStatus;
  startDate: string; // ISO date
  endDate: string; // ISO date
  piecesTotal: number;
  piecesReady: number;
  platforms: Platform[];
  previewDesignIds: string[];
}

export interface UpcomingContent {
  id: string;
  brandId: string;
  title: string;
  platform: Platform;
  status: Exclude<ContentStatus, "published">;
  scheduledAt: string; // ISO datetime
  campaignName?: string;
}

export interface Suggestion {
  id: string;
  brandId: string;
  kind: "campaign" | "post" | "caption";
  title: string;
  reason: string;
  cta: string;
  href: string;
}

export interface NextAction {
  id: string;
  label: string;
  hint: string;
  href: string;
  done: boolean;
}

export interface StatPoint {
  label: string;
  value: number;
}

export interface DashboardStats {
  designsThisMonth: number;
  designsDelta: number; // vs last month
  captionsThisMonth: number;
  scheduled: number;
  weekly: StatPoint[]; // last 8 weeks, designs created
}

export interface DashboardData {
  brand: Brand;
  designs: DesignSummary[];
  campaigns: CampaignSummary[];
  upcoming: UpcomingContent[];
  suggestions: Suggestion[];
  nextActions: NextAction[];
  stats: DashboardStats;
}

export interface WorkspaceInfo {
  id: string;
  name: string;
  plan: "Free" | "Creator" | "Business" | "Business Plus";
  /** true while workspace + usage are sample data (no signed-in account). */
  isDemo: boolean;
  usage: { label: string; used: number; limit: number }[];
}

export interface UserInfo {
  fullName: string;
  firstName: string;
  email: string;
  initials: string;
}
