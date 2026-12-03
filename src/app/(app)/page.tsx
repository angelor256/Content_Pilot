import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { getSession } from "@/lib/auth/session";
import { listDesigns } from "@/lib/studio/queries";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  const session = await getSession();
  const firstName = session.mode === "anonymous" ? "there" : session.user.firstName;
  // Signed-in accounts see their real designs; demo mode keeps the sample ones.
  const designs = session.mode === "live" && session.workspace ? await listDesigns(session.workspace.id, { limit: 24 }) : null;
  return <DashboardView firstName={firstName} realDesigns={designs} />;
}
