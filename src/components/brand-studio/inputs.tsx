"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";
import { HEX } from "@/lib/brand/colors";

const control =
  "w-full rounded-[var(--radius-md)] bg-paper px-3.5 text-[15px] text-navy ring-1 transition-shadow placeholder:text-stone focus:outline-none focus:ring-2 disabled:bg-sand-soft disabled:text-ink-muted";
const ringFor = (error?: string) => (error ? "ring-coral-deep focus:ring-coral-deep" : "ring-line-strong focus:ring-navy");

interface BaseProps {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
}

function Wrap({ id, label, hint, error, className, count, children }: BaseProps & { id: string; count?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-navy">{label}</label>
        {count && <span className="text-xs tabular-nums text-ink-muted">{count}</span>}
      </div>
      {children}
      {error ? (
        <p id={`${id}-err`} className="mt-1.5 text-[13px] text-coral-deep">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[13px] text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}
const describedBy = (id: string, e?: string, h?: string) => (e ? `${id}-err` : h ? `${id}-hint` : undefined);

export function TextInput({ label, hint, error, className, value, onChange, maxLength, placeholder, autoComplete, inputMode }: BaseProps & {
  value: string; onChange: (v: string) => void; maxLength?: number; placeholder?: string; autoComplete?: string; inputMode?: "url" | "text";
}) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} error={error} className={className}>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(control, "h-11", ringFor(error))}
      />
    </Wrap>
  );
}

export function TextArea({ label, hint, error, className, value, onChange, maxLength, placeholder, rows = 4 }: BaseProps & {
  value: string; onChange: (v: string) => void; maxLength: number; placeholder?: string; rows?: number;
}) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} error={error} className={className} count={`${value.length}/${maxLength}`}>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={maxLength}
        placeholder={placeholder}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(control, "resize-y py-3 leading-relaxed", ringFor(error))}
      />
    </Wrap>
  );
}

export function SelectInput({ label, hint, error, className, value, onChange, options, placeholder }: BaseProps & {
  value: string; onChange: (v: string) => void; options: { id: string; label: string }[]; placeholder?: string;
}) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} error={error} className={className}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(control, "h-11", ringFor(error))}
      >
        {placeholder && <option value="" disabled>{placeholder}</option>}
        {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    </Wrap>
  );
}

/** Native color picker + hex field kept in sync. */
export function ColorInput({ label, value, onChange, onRemove, error }: { label: string; value: string; onChange: (v: string) => void; onRemove?: () => void; error?: string }) {
  const id = useId();
  const valid = HEX.test(value);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-navy">{label}</label>
      <div className="flex items-center gap-2">
        <label className="relative block size-11 shrink-0 cursor-pointer overflow-hidden rounded-[var(--radius-md)] ring-1 ring-line-strong focus-within:ring-2 focus-within:ring-navy">
          <span className="sr-only">{label} color picker</span>
          <input
            type="color"
            value={valid ? value : "#000000"}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            className="absolute -inset-2 size-[calc(100%+16px)] cursor-pointer border-0 bg-transparent p-0"
          />
        </label>
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value.startsWith("#") ? e.target.value.toUpperCase() : "#" + e.target.value.toUpperCase())}
          maxLength={7}
          spellCheck={false}
          aria-invalid={!valid || error ? true : undefined}
          className={cn(control, "h-11 font-mono text-sm uppercase", ringFor(!valid ? "x" : error))}
        />
        {onRemove && (
          <button type="button" onClick={onRemove} aria-label={`Remove ${label}`} className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-sand-soft hover:text-navy">
            ×
          </button>
        )}
      </div>
      {(!valid || error) && <p className="mt-1.5 text-[13px] text-coral-deep">{error ?? "Use a 6-digit hex code like #17243A."}</p>}
    </div>
  );
}

export function Section({ id, eyebrow, title, description, children }: { id: string; eyebrow: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`${id}-h`} className="scroll-mt-24 rounded-[var(--radius-lg)] bg-paper p-6 ring-1 ring-line sm:p-8">
      <p className="eyebrow mb-2">{eyebrow}</p>
      <h2 id={`${id}-h`} className="font-display text-[1.65rem] leading-none text-navy">{title}</h2>
      {description && <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">{description}</p>}
      <div className="mt-7 space-y-6">{children}</div>
    </section>
  );
}
