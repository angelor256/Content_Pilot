import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { CreateWorkspaceForm } from "@/components/auth/workspace-form";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Create your workspace" };

export default async function OnboardingPage() {
  const session = await getSession();
  if (session.mode === "demo") redirect("/");
  if (session.mode === "anonymous") redirect("/login");
  if (session.workspace) redirect("/");
  return (
    <AuthShell title={`Welcome, ${session.user.firstName}.`} subtitle="Let’s create your workspace — the home for your brands and content.">
      <CreateWorkspaceForm />
    </AuthShell>
  );
}
