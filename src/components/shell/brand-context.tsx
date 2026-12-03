"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Brand } from "@/lib/types";

const STORAGE_KEY = "contentpilot.activeBrand";

/** Stand-in so components always have a brand object when a real workspace has none yet. */
export const NO_BRAND: Brand = {
  id: "none",
  name: "No brand yet",
  initials: "+",
  industry: "other",
  industryLabel: "Create your first brand",
  location: "",
  tagline: "",
  voice: [],
  colors: { primary: "#17243A", secondary: "#EDE7DE", accent: "#E58C80", surface: "#F6F2EB", ink: "#17243A" },
  headingStyle: "serif",
  fonts: { heading: "Fraunces", body: "Inter" },
  profileCompletion: 0,
  isDemo: false,
};

interface BrandCtx {
  brands: Brand[];
  active: Brand;
  hasBrands: boolean;
  setActive: (id: string) => void;
  /** Real account (vs. no-login demo). */
  live: boolean;
  workspaceId: string | null;
  /** owner/admin/editor of the workspace. */
  canEdit: boolean;
  canDelete: boolean;
}
const Ctx = createContext<BrandCtx | null>(null);

interface ProviderProps {
  brands: Brand[];
  live: boolean;
  workspaceId: string | null;
  role: string | null;
  children: React.ReactNode;
}

/**
 * Holds the active brand. The selection is a per-browser UI preference
 * (localStorage) — it is NOT workspace data and is not synced anywhere.
 */
export function BrandProvider({ brands, live, workspaceId, role, children }: ProviderProps) {
  const [activeId, setActiveId] = useState(brands[0]?.id ?? NO_BRAND.id);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && brands.some((b) => b.id === saved)) setActiveId(saved);
    } catch {
      /* storage unavailable (private mode): keep default */
    }
  }, [brands]);

  const setActive = useCallback((id: string) => {
    setActiveId(id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo<BrandCtx>(
    () => ({
      brands,
      active: brands.find((b) => b.id === activeId) ?? brands[0] ?? NO_BRAND,
      hasBrands: brands.length > 0,
      setActive,
      live,
      workspaceId,
      canEdit: live && (role === "owner" || role === "admin" || role === "editor"),
      canDelete: live && (role === "owner" || role === "admin"),
    }),
    [brands, activeId, setActive, live, workspaceId, role],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBrand(): BrandCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useBrand must be used inside <BrandProvider>");
  return v;
}
