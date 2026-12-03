"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Brand } from "@/lib/types";

const STORAGE_KEY = "contentpilot.activeBrand";

interface BrandCtx {
  brands: Brand[];
  active: Brand;
  setActive: (id: string) => void;
}
const Ctx = createContext<BrandCtx | null>(null);

/**
 * Holds the active brand. The selection is a per-browser UI preference
 * (localStorage) — it is NOT workspace data and is not synced anywhere.
 */
export function BrandProvider({ brands, children }: { brands: Brand[]; children: React.ReactNode }) {
  const [activeId, setActiveId] = useState(brands[0].id);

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

  const value = useMemo(
    () => ({ brands, active: brands.find((b) => b.id === activeId) ?? brands[0], setActive }),
    [brands, activeId, setActive],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBrand(): BrandCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useBrand must be used inside <BrandProvider>");
  return v;
}
