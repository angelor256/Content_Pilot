import { redirect } from "next/navigation";
import { BrandProvider } from "@/components/shell/brand-context";
import { getSession } from "@/lib/auth/session";
import { getWorkspaceBrands } from "@/lib/brand/queries";
import { listBrands } from "@/lib/data/repository";

/** Full-screen layout for the editor: same auth + brand context as the app shell, without the sidebar. */
export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (session.mode === "anonymous") redirect("/login");
  if (session.mode === "live" && !session.workspace) redirect("/onboarding");

  const live = session.mode === "live";
  const brands = session.mode === "live" ? await getWorkspaceBrands(session.workspace!.id) : listBrands();
  if (live && brands.length === 0) redirect("/brand-studio/new");

  return (
    <BrandProvider brands={brands} live={live} workspaceId={live ? session.workspace!.id : null} role={session.mode === "live" ? session.role : null}>
      <main id="main">{children}</main>
    </BrandProvider>
  );
}
