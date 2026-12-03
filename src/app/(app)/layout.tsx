import { redirect } from "next/navigation";
import { AppShell } from "@/components/shell/app-shell";
import { getSession } from "@/lib/auth/session";
import { listBrands } from "@/lib/data/repository";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (session.mode === "anonymous") redirect("/login");
  if (session.mode === "live" && !session.workspace) redirect("/onboarding");
  const workspace = session.mode === "demo" ? session.workspace : session.workspace!;

  return (
    // Brands are still sample data until Brand Studio (Phase 3), even for signed-in users.
    <AppShell brands={listBrands()} user={session.user} workspace={workspace} live={session.mode === "live"}>
      {children}
    </AppShell>
  );
}
