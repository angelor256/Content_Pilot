/**
 * Data access layer.
 *
 * Phase 1: every function reads from in-memory DEMO data (src/lib/demo).
 * Phase 2+: swap these implementations for Supabase queries scoped by
 * workspace membership (enforced by RLS). Components must only import from
 * this file, never from src/lib/demo directly.
 */
import {
  demoBrands,
  demoCampaigns,
  demoDesigns,
  demoSuggestions,
  demoUpcoming,
  demoUser,
  demoWeekly,
  demoWorkspace,
} from "../demo/data";
import type { Brand, DashboardData, NextAction, UserInfo, WorkspaceInfo } from "../types";

/** True while the app runs on sample data. Drives the "Demo" labelling in the UI. */
export const IS_DEMO_DATA = true;

export function listBrands(): Brand[] {
  return demoBrands;
}

export function getBrand(id: string): Brand {
  return demoBrands.find((b) => b.id === id) ?? demoBrands[0];
}

export function getCurrentUser(): UserInfo {
  return demoUser;
}

export function getWorkspace(): WorkspaceInfo {
  return demoWorkspace;
}

function nextActionsFor(brand: Brand, scheduledCount: number): NextAction[] {
  return [
    {
      id: "brand",
      label: brand.profileCompletion >= 90 ? "Brand profile complete" : "Finish your brand profile",
      hint: brand.profileCompletion >= 90 ? "AI uses it as context for everything." : `${brand.profileCompletion}% complete — add the missing details in Brand Studio.`,
      href: "/brand-studio",
      done: brand.profileCompletion >= 90,
    },
    {
      id: "week",
      label: "Fill this week’s schedule",
      hint: scheduledCount >= 4 ? "You have a full week lined up." : `Only ${scheduledCount} posts planned for the next 7 days.`,
      href: "/calendar",
      done: scheduledCount >= 4,
    },
    {
      id: "campaign",
      label: "Launch your next campaign",
      hint: "Turn one idea into 15 days of content.",
      href: "/campaigns",
      done: false,
    },
  ];
}

/**
 * Dashboard content for a brand. Designs, campaigns and schedule are still demo data keyed
 * by the sample brand ids, so a real (persisted) brand correctly gets empty lists.
 */
export function getDashboardData(brand: Brand): DashboardData {
  const designs = demoDesigns
    .filter((d) => d.brandId === brand.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const campaigns = demoCampaigns.filter((c) => c.brandId === brand.id);
  const upcoming = demoUpcoming
    .filter((u) => u.brandId === brand.id)
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  const suggestions = demoSuggestions.filter((s) => s.brandId === brand.id);
  const history = demoWeekly[brand.id] ?? [0, 0, 0, 0, 0, 0, 0, 0];
  const month = history.slice(-4).reduce((a, b) => a + b, 0);
  const prevMonth = history.slice(0, 4).reduce((a, b) => a + b, 0);

  return {
    brand,
    designs,
    campaigns,
    upcoming,
    suggestions,
    nextActions: nextActionsFor(brand, upcoming.length),
    stats: {
      designsThisMonth: month,
      designsDelta: prevMonth ? Math.round(((month - prevMonth) / prevMonth) * 100) : 0,
      captionsThisMonth: Math.round(month * 1.6),
      scheduled: upcoming.filter((u) => u.status === "scheduled").length,
      weekly: history.map((value, i) => ({ label: `W${i + 1}`, value })),
    },
  };
}

/** Sample scheduled content for every demo brand (demo mode only; read-only in the UI). */
export function listDemoContent() {
  return demoUpcoming;
}
