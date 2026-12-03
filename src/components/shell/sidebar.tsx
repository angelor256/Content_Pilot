"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS, isActive } from "@/lib/nav";
import { cn } from "@/lib/cn";
import type { UserInfo, WorkspaceInfo } from "@/lib/types";
import { Logo, ProgressBar } from "@/components/ui/misc";
import { signOut } from "@/lib/auth/actions";
import { LogOut } from "lucide-react";
import { BrandSwitcher } from "./brand-switcher";

export function Sidebar({ user, workspace, live, onNavigate }: { user: UserInfo; workspace: WorkspaceInfo; live: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col bg-navy px-4 pb-4 pt-5 text-canvas">
      <Link href="/" onClick={onNavigate} aria-label="ContentPilot — Overview" className="mb-6 block px-1.5">
        <Logo />
      </Link>

      <BrandSwitcher onSelect={onNavigate} />

      <nav aria-label="Main" className="mt-6 flex-1 overflow-y-auto">
        <p className="eyebrow mb-2 px-3 !text-navy-300">Workspace</p>
        <ul className="space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm transition-colors",
                    active ? "bg-white/10 font-medium text-white" : "text-[#c3cbd9] hover:bg-white/[0.06] hover:text-white",
                  )}
                >
                  {active && <span aria-hidden className="absolute -left-4 top-2 bottom-2 w-[3px] rounded-r-full bg-coral" />}
                  <Icon className={cn("size-[18px] shrink-0 transition-colors", active ? "text-coral" : "text-navy-300 group-hover:text-white")} strokeWidth={1.75} aria-hidden />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-4 space-y-3">
        <div className="rounded-[var(--radius-lg)] bg-white/[0.06] p-3.5 ring-1 ring-white/10">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-medium text-white">{workspace.plan} plan</span>
            {workspace.isDemo && <span className="rounded-full bg-coral/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-coral">Demo</span>}
          </div>
          {workspace.usage.length === 0 && <p className="text-[11px] leading-snug text-navy-300">Plan limits and billing arrive in Phase 8.</p>}
          <div className="space-y-2.5">
            {workspace.usage.map((u) => (
              <div key={u.label}>
                <div className="mb-1 flex justify-between text-[11px] text-navy-300">
                  <span>{u.label}</span>
                  <span className="tabular-nums">{u.used} / {u.limit}</span>
                </div>
                <ProgressBar value={u.limit > 0 ? (u.used / u.limit) * 100 : 0} label={`${u.label} used`} className="!bg-white/10 [&>div]:!bg-canvas" />
              </div>
            ))}
          </div>
        </div>

        <Link
          href="/settings"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-[var(--radius-md)] p-2 transition-colors hover:bg-white/[0.06]"
        >
          <span aria-hidden className="inline-flex size-9 items-center justify-center rounded-full bg-coral text-xs font-semibold text-navy-900">
            {user.initials}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-white">{user.fullName}</span>
            <span className="block truncate text-xs text-navy-300">{workspace.name}</span>
          </span>
        </Link>
        {live && (
          <form action={signOut}>
            <button type="submit" className="flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm text-navy-300 transition-colors hover:bg-white/[0.06] hover:text-white">
              <LogOut className="size-4" aria-hidden /> Sign out
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
