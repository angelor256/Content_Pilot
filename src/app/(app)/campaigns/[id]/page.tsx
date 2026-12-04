import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CampaignDetail } from "@/components/campaigns/campaign-detail";
import { getSession } from "@/lib/auth/session";
import { getCampaign } from "@/lib/campaigns/queries";

export const metadata: Metadata = { title: "Campaign" };

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (session.mode !== "live" || !session.workspace) notFound();
  const found = await getCampaign(session.workspace.id, id);
  if (!found) notFound();
  return <CampaignDetail campaign={found.campaign} pieces={found.pieces} />;
}
