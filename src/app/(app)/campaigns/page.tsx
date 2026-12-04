import type { Metadata } from "next";
import { CampaignsList } from "@/components/campaigns/campaigns-list";
import { getSession } from "@/lib/auth/session";
import { listCampaigns } from "@/lib/campaigns/queries";
import type { CampaignDTO } from "@/lib/campaigns/schema";
import { demoCampaigns } from "@/lib/demo/data";

export const metadata: Metadata = { title: "Campaign Planner" };

export default async function CampaignsPage() {
  const session = await getSession();
  if (session.mode === "live" && session.workspace) return <CampaignsList campaigns={await listCampaigns(session.workspace.id)} demo={false} />;
  const sample: CampaignDTO[] = demoCampaigns.map((c) => ({
    id: c.id, brandId: c.brandId, name: c.name, idea: c.concept, objective: c.objective, audience: null, status: c.status,
    startDate: c.startDate, endDate: c.endDate, platforms: c.platforms, total: c.piecesTotal, ready: c.piecesReady,
  }));
  return <CampaignsList campaigns={sample} demo />;
}
