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

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  // Deliberately generic: don't reveal whether the email exists.
  if (error) return { error: "That email and password don’t match. Please try again." };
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
  if (error) return { error: "We couldn’t create your account. Check your details or try again shortly." };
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
