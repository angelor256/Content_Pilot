import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { getSession } from "@/lib/auth/session";
import { listUpcoming } from "@/lib/calendar/queries";
import { displayTitle } from "@/lib/calendar/schema";
import type { UpcomingContent } from "@/lib/types";
import { listCampaigns } from "@/lib/campaigns/queries";
import type { CampaignSummary, CampaignObjective } from "@/lib/types";
import { listDesigns } from "@/lib/studio/queries";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  const session = await getSession();
  const firstName = session.mode === "anonymous" ? "there" : session.user.firstName;
  // Signed-in accounts see their real designs; demo mode keeps the sample ones.
  const real = session.mode === "live" && session.workspace;
  const [designs, upcomingRows, campaignRows] = real ? await Promise.all([listDesigns(session.workspace!.id, { limit: 24 }), listUpcoming(session.workspace!.id, 20), listCampaigns(session.workspace!.id)]) : [null, null, null];
  const campaigns: CampaignSummary[] | null = campaignRows
    ? campaignRows.filter((c) => c.status !== "completed").map((c) => ({ id: c.id, brandId: c.brandId, name: c.name, concept: c.idea ?? "", objective: (c.objective ?? "Brand awareness") as CampaignObjective, status: c.status, startDate: c.startDate ?? "", endDate: c.endDate ?? "", piecesTotal: c.total, piecesReady: c.ready, platforms: c.platforms, previewDesignIds: [] }))
    : null;
  const upcoming: UpcomingContent[] | null = upcomingRows
    ? upcomingRows.flatMap((i) => (i.scheduledAt && i.status !== "published" ? [{ id: i.id, brandId: i.brandId, title: displayTitle(i), platform: i.platform, status: i.status, scheduledAt: i.scheduledAt }] : []))
    : null;
  return <DashboardView firstName={firstName} realDesigns={designs} realUpcoming={upcoming} realCampaigns={campaigns} />;
}
