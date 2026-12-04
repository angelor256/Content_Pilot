import type { Metadata } from "next";
import { CampaignWizard } from "@/components/campaigns/campaign-wizard";
import { getAiConfig } from "@/lib/ai/provider";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "New campaign" };

export default async function NewCampaignPage() {
  const session = await getSession();
  const live = session.mode === "live" && !!session.workspace;
  return <CampaignWizard aiConfigured={live && !!getAiConfig()} language={session.mode === "live" ? session.language : "en"} />;
}
