"use client";

import { FlaskConical } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** Always-visible reminder that what's on screen is sample data, with a short explanation. */
export function DemoPill() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-8 items-center gap-2 rounded-full bg-coral-tint px-3 text-xs font-medium text-coral-deep ring-1 ring-coral-soft transition-colors hover:bg-coral-soft"
      >
        <FlaskConical className="size-3.5" aria-hidden />
        Demo data
      </button>
      {open && (
        <div role="dialog" aria-label="About demo data" className="absolute left-0 top-10 z-30 w-[300px] animate-[var(--animate-pop)] rounded-[var(--radius-lg)] bg-paper p-4 shadow-lift ring-1 ring-line">
          <p className="mb-1 text-sm font-semibold text-navy">You’re viewing sample content</p>
          <p className="text-[13px] leading-relaxed text-ink-soft">
            The brands, designs, campaigns and numbers shown here are fictional and nothing you do is saved to a database yet.
            Real accounts, persistence and AI arrive in the next phases.
          </p>
        </div>
      )}
    </div>
  );
}
