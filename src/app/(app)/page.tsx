import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  const session = await getSession();
  const firstName = session.mode === "anonymous" ? "there" : session.user.firstName;
  return <DashboardView firstName={firstName} />;
}
