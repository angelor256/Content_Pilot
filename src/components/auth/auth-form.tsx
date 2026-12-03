"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, signup } from "@/lib/auth/actions";
import type { FormState } from "@/lib/auth/validation";
import { Field, FormMessage, Submit } from "./fields";

const EMPTY: FormState = {};

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(login, EMPTY);
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next ?? "/"} />
      <FormMessage state={state} />
      <Field label="Email" name="email" type="email" autoComplete="email" error={state.fieldErrors?.email} />
      <Field label="Password" name="password" type="password" autoComplete="current-password" error={state.fieldErrors?.password} />
      <Submit pendingLabel="Signing in…">Sign in</Submit>
      <p className="text-center text-sm text-ink-muted">
        New to ContentPilot? <Link href="/signup" className="font-medium text-navy underline underline-offset-4">Create an account</Link>
      </p>
    </form>
  );
}

export function SignupForm() {
  const [state, action] = useActionState(signup, EMPTY);
  if (state.ok) {
    return (
      <div role="status" className="rounded-[var(--radius-lg)] bg-ok-tint p-6 text-ok">
        <p className="mb-1 font-display text-xl">Almost there</p>
        <p className="text-sm">{state.message}</p>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <Field label="Your name" name="fullName" autoComplete="name" error={state.fieldErrors?.fullName} />
      <Field label="Email" name="email" type="email" autoComplete="email" error={state.fieldErrors?.email} />
      <Field label="Password" name="password" type="password" autoComplete="new-password" hint="At least 8 characters." error={state.fieldErrors?.password} />
      <Submit pendingLabel="Creating account…">Create account</Submit>
      <p className="text-center text-sm text-ink-muted">
        Already have an account? <Link href="/login" className="font-medium text-navy underline underline-offset-4">Sign in</Link>
      </p>
    </form>
  );
}
