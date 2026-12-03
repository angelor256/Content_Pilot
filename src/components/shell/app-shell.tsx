"use client";

import { Menu, Plus, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import type { Brand, UserInfo, WorkspaceInfo } from "@/lib/types";
import { LinkButton } from "@/components/ui/button";
import { Logo } from "@/components/ui/misc";
import { BrandProvider } from "./brand-context";
import { NoBrandState } from "./no-brand-state";
import { DemoPill } from "./demo-pill";
import { Sidebar } from "./sidebar";

interface Props {
  brands: Brand[];
  user: UserInfo;
  workspace: WorkspaceInfo;
  /** true when a real signed-in account is in use (vs. the no-login demo). */
  live: boolean;
  role: string | null;
  children: React.ReactNode;
}

export function AppShell({ brands, user, workspace, live, role, children }: Props) {
  const [drawer, setDrawer] = useState(false);
  const pathname = usePathname();

  // Close the drawer on navigation, lock body scroll and support Escape while open.
  useEffect(() => setDrawer(false), [pathname]);
  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawer]);

  return (
    <BrandProvider brands={brands} live={live} workspaceId={live ? workspace.id : null} role={role}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-navy focus:px-3 focus:py-2 focus:text-sm focus:text-white">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[272px] lg:block">
        <Sidebar user={user} workspace={workspace} live={live} />
      </aside>

      {/* Mobile drawer */}
      <div className={cn("fixed inset-0 z-40 lg:hidden", drawer ? "visible" : "invisible delay-300")} aria-hidden={!drawer}>
        <button
          type="button"
          tabIndex={drawer ? 0 : -1}
          aria-label="Close menu"
          onClick={() => setDrawer(false)}
          className={cn("absolute inset-0 bg-navy-900/50 backdrop-blur-[2px] transition-opacity duration-300", drawer ? "opacity-100" : "opacity-0")}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Navigation"
          className={cn("absolute inset-y-0 left-0 w-[min(86vw,300px)] transition-transform duration-300 ease-[var(--ease-out-soft)]", drawer ? "translate-x-0" : "-translate-x-full")}
        >
          <button
            type="button"
            tabIndex={drawer ? 0 : -1}
            aria-label="Close menu"
            onClick={() => setDrawer(false)}
            className="absolute right-3 top-4 z-10 inline-flex size-9 items-center justify-center rounded-full text-navy-300 hover:bg-white/10 hover:text-white"
          >
            <X className="size-5" aria-hidden />
          </button>
          <Sidebar user={user} workspace={workspace} live={live} onNavigate={() => setDrawer(false)} />
        </aside>
      </div>

      <div className="lg:pl-[272px]">
        <header className="sticky top-0 z-10 border-b border-line/80 bg-canvas/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-3 px-4 sm:px-6 lg:px-10">
            <button
              type="button"
              onClick={() => setDrawer(true)}
              aria-label="Open menu"
              className="-ml-2 inline-flex size-10 items-center justify-center rounded-[var(--radius-md)] text-navy hover:bg-sand-soft lg:hidden"
            >
              <Menu className="size-5" aria-hidden />
            </button>
            <Link href="/" className="lg:hidden" aria-label="ContentPilot — Overview">
              <Logo tone="dark" />
            </Link>
            <div className="ml-auto flex items-center gap-2 lg:ml-0 lg:flex-1">
              <DemoPill live={live} />
              <div className="ml-auto hidden sm:block">
                <LinkButton href="/content-studio" size="md">
                  <Plus className="size-4" aria-hidden /> Create
                </LinkButton>
              </div>
            </div>
            <Link
              href="/settings"
              aria-label={`${user.fullName} — account settings`}
              className="inline-flex size-9 items-center justify-center rounded-full bg-navy text-xs font-semibold text-canvas transition-transform hover:scale-105"
            >
              {user.initials}
            </Link>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto max-w-[1320px] px-4 pb-24 pt-8 outline-none sm:px-6 lg:px-10 lg:pt-12">
          {live && brands.length === 0 && !pathname.startsWith("/brand-studio") && !pathname.startsWith("/settings") ? (
            <NoBrandState canCreate={role !== "viewer"} />
          ) : (
            children
          )}
        </main>
      </div>
    </BrandProvider>
  );
}
