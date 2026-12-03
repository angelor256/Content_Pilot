"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  fieldErrors,
  loginSchema,
  profileSchema,
  safeNext,
  signupSchema,
  workspaceSchema,
  type FormState,
} from "./validation";

const NOT_CONFIGURED: FormState = { error: "Accounts aren’t configured on this deployment yet." };

async function siteUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured) return configured.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

/**
 * Turns a Supabase Auth error into a safe, useful message. The raw error is logged
 * server-side (Vercel logs) — never shown to the user, never contains secrets.
 */
function signupErrorMessage(error: { name?: string; status?: number; code?: string; message?: string }): string {
  console.error("[auth:signup]", { name: error.name, status: error.status, code: error.code, message: error.message });
  switch (error.code) {
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many sign-up attempts right now. Wait a few minutes and try again.";
    case "weak_password":
      return "That password is too easy to guess. Try a longer one with letters and numbers.";
    case "signup_disabled":
    case "email_provider_disabled":
      return "New sign-ups are turned off for this project. Enable the Email provider in Supabase → Authentication → Providers.";
    case "email_address_not_authorized":
      return "Supabase’s built-in email service only sends to your own project team. Use the email you signed up to Supabase with, or configure a custom SMTP provider (Authentication → SMTP Settings).";
    case "email_address_invalid":
      return "That email address isn’t accepted. Try a different one.";
    case "validation_failed":
      return "Check your email and password and try again.";
  }
  if (error.name === "AuthRetryableFetchError" || error.status === 0 || error.status === undefined) {
    return "We couldn’t reach the account service. If this keeps happening, check the Supabase URL and key configured for this site.";
  }
  if (/database error/i.test(error.message ?? "")) {
    return "The account service couldn’t save your profile. Check the database setup (migration) in Supabase.";
  }
  const ref = [error.status, error.code].filter(Boolean).join(" ");
  return `We couldn’t create your account${ref ? ` (error ${ref})` : ""}. Please try again in a moment.`;
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    console.error("[auth:login]", { status: error.status, code: error.code });
    // Only reveal "not confirmed" (needed to unblock the user); everything else stays generic
    // so the form can't be used to discover which emails have accounts.
    if (error.code === "email_not_confirmed") {
      return { error: "Please confirm your email first — open the link we sent you, then sign in." };
    }
    if (error.code === "over_request_rate_limit") return { error: "Too many attempts. Wait a few minutes and try again." };
    return { error: "That email and password don’t match. Please try again." };
  }
  redirect(safeNext(formData.get("next")));
}

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const parsed = signupSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName, preferred_language: "en" },
      emailRedirectTo: `${await siteUrl()}/auth/callback?next=/onboarding`,
    },
  });
  if (error) return { error: signupErrorMessage(error) };
  if (data.session) redirect("/onboarding"); // email confirmation disabled
  return { ok: true, message: "Check your inbox — we sent a link to confirm your email." };
}

export async function signOut() {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}

export async function createWorkspace(_: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const parsed = workspaceSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  // Membership is established inside the database function — never trusted from the client.
  const { error } = await supabase.rpc("create_workspace", { p_name: parsed.data.name });
  if (error) {
    return { error: error.message.includes("limit") ? "You’ve reached the workspace limit." : "We couldn’t create the workspace. Please try again." };
  }
  redirect("/");
}

export async function updateProfile(_: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const parsed = profileSchema.safeParse({ fullName: formData.get("fullName"), language: formData.get("language") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { error: "Your session expired. Please sign in again." };

  // RLS also restricts this to the caller's own row; the filter just makes intent explicit.
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, preferred_language: parsed.data.language })
    .eq("id", auth.user.id);
  if (error) return { error: "We couldn’t save your profile. Please try again." };
  revalidatePath("/", "layout");
  return { ok: true, message: "Profile saved." };
}

export async function renameWorkspace(_: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const parsed = workspaceSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const id = formData.get("workspaceId");
  if (typeof id !== "string") return { error: "Missing workspace." };

  const supabase = await createClient();
  // RLS: only owners/admins of this workspace can update it; otherwise zero rows come back.
  const { data, error } = await supabase.from("workspaces").update({ name: parsed.data.name }).eq("id", id).select("id");
  if (error) return { error: "We couldn’t rename the workspace. Please try again." };
  if (!data?.length) return { error: "Only workspace owners and admins can rename it." };
  revalidatePath("/", "layout");
  return { ok: true, message: "Workspace renamed." };
}
