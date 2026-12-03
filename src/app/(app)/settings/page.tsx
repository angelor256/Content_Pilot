import type { Metadata } from "next";
import { ModulePreview } from "@/components/modules/module-preview";
import { ProfileForm, WorkspaceForm } from "@/components/settings/settings-forms";
import { Badge } from "@/components/ui/badge";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await getSession();
  if (session.mode !== "live" || !session.workspace) return <ModulePreview href="/settings" />;
  const ws = session.workspace;
  const canEdit = session.role === "owner" || session.role === "admin";

  return (
    <div className="max-w-[720px] animate-[var(--animate-rise)]">
      <p className="eyebrow mb-3">Settings</p>
      <h1 className="font-display text-[clamp(2.2rem,4.6vw,3.2rem)] font-medium leading-none text-navy">Your account</h1>

      <section aria-labelledby="profile-h" className="mt-12 rounded-[var(--radius-lg)] bg-paper p-6 ring-1 ring-line sm:p-8">
        <h2 id="profile-h" className="mb-6 font-display text-2xl text-navy">Profile</h2>
        <ProfileForm fullName={session.user.fullName} language={session.language} email={session.user.email} />
      </section>

      <section aria-labelledby="ws-h" className="mt-8 rounded-[var(--radius-lg)] bg-paper p-6 ring-1 ring-line sm:p-8">
        <div className="mb-6 flex items-center justify-between gap-3">
          <h2 id="ws-h" className="font-display text-2xl text-navy">Workspace</h2>
          <div className="flex gap-2"><Badge tone="neutral">{ws.plan} plan</Badge><Badge tone="coral">{session.role}</Badge></div>
        </div>
        <WorkspaceForm id={ws.id} name={ws.name} canEdit={canEdit} />
      </section>

      <p className="mt-8 text-sm text-ink-muted">
        Usage, subscription and brand management arrive in later phases — nothing here is billed.
      </p>
    </div>
  );
}
