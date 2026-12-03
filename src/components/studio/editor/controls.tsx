"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

export function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-ink-muted">{label}</span>
      {children}
    </label>
  );
}

const input =
  "h-9 w-full rounded-[var(--radius-sm)] border border-line-strong bg-paper px-2.5 text-sm text-navy outline-none transition-shadow focus:border-navy focus:ring-2 focus:ring-navy/10 disabled:opacity-50";
export const inputClass = input;
export const textareaClass = input.replace("h-9 ", "");

/** Number input that only commits valid values (on blur / Enter) so typing never produces NaN layers. */
export function NumberField({ label, value, onChange, min, max, step = 1, suffix }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; suffix?: string }) {
  const [text, setText] = useState(String(Math.round(value * 100) / 100));
  useEffect(() => setText(String(Math.round(value * 100) / 100)), [value]);
  const commit = () => {
    const n = Number(text);
    if (!Number.isFinite(n) || text.trim() === "") return setText(String(Math.round(value * 100) / 100));
    const clamped = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));
    setText(String(clamped));
    if (clamped !== value) onChange(clamped);
  };
  return (
    <Field label={label}>
      <div className="relative">
        <input
          type="number"
          inputMode="decimal"
          step={step}
          min={min}
          max={max}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && (e.currentTarget.blur(), e.preventDefault())}
          className={cn(input, suffix && "pr-7")}
        />
        {suffix && <span aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-ink-muted">{suffix}</span>}
      </div>
    </Field>
  );
}

/** Color swatches (brand colors first) + native picker + hex field. */
export function ColorField({ label, value, onChange, swatches, allowNone }: { label: string; value: string | null; onChange: (c: string | null) => void; swatches: string[]; allowNone?: boolean }) {
  const [text, setText] = useState(value ?? "");
  useEffect(() => setText(value ?? ""), [value]);
  const tryHex = (v: string) => {
    setText(v);
    const full = v.startsWith("#") ? v : `#${v}`;
    if (/^#[0-9a-fA-F]{6}$/.test(full)) onChange(full.toUpperCase());
  };
  return (
    <div>
      <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-ink-muted">{label}</span>
      <div className="flex flex-wrap items-center gap-1.5">
        {allowNone && (
          <button
            type="button"
            aria-label={`${label}: none`}
            aria-pressed={value === null}
            onClick={() => onChange(null)}
            className={cn("relative size-7 rounded-full border bg-paper", value === null ? "border-navy ring-2 ring-navy/20" : "border-line-strong")}
          >
            <span className="absolute inset-1 rotate-45 border-t border-coral" aria-hidden />
          </button>
        )}
        {swatches.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`${label}: ${c}`}
            aria-pressed={value?.toLowerCase() === c.toLowerCase()}
            onClick={() => onChange(c)}
            className={cn("size-7 rounded-full border border-black/10", value?.toLowerCase() === c.toLowerCase() && "ring-2 ring-navy ring-offset-1")}
            style={{ background: c }}
          />
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={value ?? "#000000"}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="size-9 shrink-0 cursor-pointer rounded-[var(--radius-sm)] border border-line-strong bg-paper p-0.5"
        />
        <input aria-label={`${label} hex`} value={text} placeholder={allowNone ? "None" : "#RRGGBB"} onChange={(e) => tryHex(e.target.value)} className={cn(input, "font-mono uppercase")} maxLength={7} />
      </div>
    </div>
  );
}

export function IconButton({ label, active, onClick, children, disabled, className }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean; className?: string }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] text-ink-soft transition-colors hover:bg-sand-soft hover:text-navy disabled:pointer-events-none disabled:opacity-40",
        active && "bg-navy text-canvas hover:bg-navy hover:text-canvas",
        className,
      )}
    >
      {children}
    </button>
  );
}
