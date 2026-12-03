import { redirect } from "next/navigation";
import { AppShell } from "@/components/shell/app-shell";
import { getSession } from "@/lib/auth/session";
import { getWorkspaceBrands } from "@/lib/brand/queries";
import { listBrands } from "@/lib/data/repository";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (session.mode === "anonymous") redirect("/login");
  if (session.mode === "live" && !session.workspace) redirect("/onboarding");

  // Demo mode shows sample brands; a signed-in workspace shows its own (persisted) brands.
  const live = session.mode === "live";
  const workspace = session.workspace!;
  const brands = session.mode === "live" ? await getWorkspaceBrands(workspace.id) : listBrands();

  return (
    <AppShell
      brands={brands}
      user={session.user}
      workspace={workspace}
      live={live}
      role={session.mode === "live" ? session.role : null}
    >
      {children}
    </AppShell>
  );
}
