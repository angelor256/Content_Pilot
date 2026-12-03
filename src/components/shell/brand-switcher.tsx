"use client";

import { Check, ChevronsUpDown, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { BrandAvatar } from "./brand-avatar";
import { useBrand } from "./brand-context";

export function BrandSwitcher({ onSelect }: { onSelect?: () => void }) {
  const { brands, active, setActive, hasBrands, live, canEdit } = useBrand();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    root.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  const onListKey = (e: React.KeyboardEvent) => {
    const items = Array.from(root.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
    else if (e.key === "Tab") setOpen(false);
  };

  if (!hasBrands) {
    return (
      <Link
        href="/brand-studio/new"
        onClick={onSelect}
        className="flex w-full items-center gap-3 rounded-[var(--radius-lg)] bg-coral/15 p-2.5 text-left ring-1 ring-coral/30 transition-colors hover:bg-coral/25"
      >
        <span aria-hidden className="inline-flex size-9 items-center justify-center rounded-[var(--radius-md)] bg-coral text-navy-900"><Plus className="size-4" /></span>
        <span className="min-w-0">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-coral">Get started</span>
          <span className="block truncate text-sm font-medium text-white">Create your brand</span>
        </span>
      </Link>
    );
  }

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => { if (e.key === "ArrowDown" && !open) { e.preventDefault(); setOpen(true); } }}
        className="flex w-full items-center gap-3 rounded-[var(--radius-lg)] bg-white/[0.06] p-2.5 text-left ring-1 ring-white/10 transition-colors hover:bg-white/10"
      >
        <BrandAvatar brand={active} />
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-navy-300">Active brand</span>
          <span className="block truncate text-sm font-medium text-white">{active.name}</span>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-navy-300" aria-hidden />
      </button>

      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label="Choose brand"
          onKeyDown={onListKey}
          className="absolute inset-x-0 top-[calc(100%+6px)] z-30 animate-[var(--animate-pop)] rounded-[var(--radius-lg)] bg-paper p-1.5 text-navy shadow-lift ring-1 ring-line"
        >
          {brands.map((b) => {
            const selected = b.id === active.id;
            return (
              <button
                key={b.id}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => { setActive(b.id); setOpen(false); trigger.current?.focus(); onSelect?.(); }}
                className={cn("flex w-full items-center gap-3 rounded-[var(--radius-md)] p-2 text-left transition-colors hover:bg-sand-soft focus-visible:bg-sand-soft", selected && "bg-sand-soft")}
              >
                <span
                  aria-hidden
                  className="inline-flex size-8 items-center justify-center rounded-[var(--radius-sm)] text-[10px] font-semibold"
                  style={{ background: b.colors.primary, color: b.colors.surface }}
                >
                  {b.initials}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{b.name}</span>
                  <span className="block truncate text-xs text-ink-muted">{b.industryLabel}</span>
                </span>
                {selected && <Check className="size-4 text-coral-deep" aria-label="Selected" />}
              </button>
            );
          })}
          {live ? (
            canEdit && brands.length < 5 && (
              <Link href="/brand-studio/new" onClick={() => { setOpen(false); onSelect?.(); }} className="mt-1 flex w-full items-center gap-3 rounded-[var(--radius-md)] border-t border-line p-2 pt-3 text-sm font-medium text-navy hover:bg-sand-soft">
                <span aria-hidden className="inline-flex size-8 items-center justify-center rounded-[var(--radius-sm)] bg-sand text-navy"><Plus className="size-4" /></span>
                New brand
              </Link>
            )
          ) : (
            <p className="px-2 pb-1 pt-2 text-[11px] leading-snug text-ink-muted">
              Sample brands. Sign in to an account to create your own.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
