"use client";

import { useFormStatus } from "react-dom";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/lib/auth/validation";

export function Field({
  label, name, type = "text", autoComplete, error, hint, defaultValue, required = true,
}: {
  label: string; name: string; type?: string; autoComplete?: string; error?: string; hint?: string; defaultValue?: string; required?: boolean;
}) {
  const id = `f-${name}`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-navy">{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        className={cn(
          "h-11 w-full rounded-[var(--radius-md)] bg-paper px-3.5 text-[15px] text-navy ring-1 transition-shadow placeholder:text-stone focus:outline-none focus:ring-2",
          error ? "ring-coral-deep focus:ring-coral-deep" : "ring-line-strong focus:ring-navy",
        )}
      />
      {error ? (
        <p id={`${id}-err`} className="mt-1.5 text-[13px] text-coral-deep">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[13px] text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Submit({ children, pendingLabel }: { children: React.ReactNode; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full" aria-busy={pending}>
      {pending ? (
        <>
          <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-canvas/30 border-t-canvas" />
          {pendingLabel}
        </>
      ) : children}
    </Button>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (state.error) {
    return <p role="alert" className="rounded-[var(--radius-md)] bg-coral-tint px-3.5 py-2.5 text-sm text-coral-deep">{state.error}</p>;
  }
  if (state.message) {
    return <p role="status" className="rounded-[var(--radius-md)] bg-ok-tint px-3.5 py-2.5 text-sm text-ok">{state.message}</p>;
  }
  return null;
}
