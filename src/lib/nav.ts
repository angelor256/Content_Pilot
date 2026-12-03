import {
  CalendarDays,
  LayoutDashboard,
  LayoutTemplate,
  Library,
  Megaphone,
  Palette,
  PenTool,
  Sparkles,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Roadmap phase in which the module becomes functional. */
  phase: number;
  blurb: string;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Overview", icon: LayoutDashboard, phase: 1, blurb: "Your marketing at a glance." },
  { href: "/brand-studio", label: "Brand Studio", icon: Palette, phase: 3, blurb: "Identity, voice and assets — the memory behind every AI result." },
  { href: "/content-studio", label: "Content Studio", icon: PenTool, phase: 4, blurb: "Design posts and stories with an editor made for non-designers." },
  { href: "/copywriter", label: "AI Copywriter", icon: Sparkles, phase: 5, blurb: "Captions, hashtags and ideas in your brand’s voice." },
  { href: "/campaigns", label: "Campaign Planner", icon: Megaphone, phase: 6, blurb: "Turn one idea into a complete, scheduled campaign." },
  { href: "/calendar", label: "Content Calendar", icon: CalendarDays, phase: 7, blurb: "See and move everything you plan to publish." },
  { href: "/library", label: "Content Library", icon: Library, phase: 7, blurb: "Every design, caption and asset in one searchable place." },
  { href: "/templates", label: "Templates", icon: LayoutTemplate, phase: 4, blurb: "Start from professionally art-directed layouts." },
  { href: "/settings", label: "Settings", icon: Settings, phase: 2, blurb: "Profile, workspace, language and plan." },
];

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}
