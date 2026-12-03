import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/auth-form";
import { NotConfigured } from "@/components/auth/not-configured";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { safeNext } from "@/lib/auth/validation";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  if (!isSupabaseConfigured && !sp.error) redirect("/");
  return (
    <AuthShell title="Welcome back." subtitle="Sign in to pick up where you left off.">
      {sp.error === "link" && (
        <p role="alert" className="mb-5 rounded-[var(--radius-md)] bg-coral-tint px-3.5 py-2.5 text-sm text-coral-deep">
          That confirmation link is invalid or expired. Sign in, or create your account again.
        </p>
      )}
      {isSupabaseConfigured ? <LoginForm next={safeNext(sp.next)} /> : <NotConfigured />}
    </AuthShell>
  );
}
