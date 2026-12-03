import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignupForm } from "@/components/auth/auth-form";
import { NotConfigured } from "@/components/auth/not-configured";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Create your account" };

export default function SignupPage() {
  return (
    <AuthShell title="Start creating." subtitle="Set up your account in under a minute — no design skills needed.">
      {isSupabaseConfigured ? <SignupForm /> : <NotConfigured />}
    </AuthShell>
  );
}
