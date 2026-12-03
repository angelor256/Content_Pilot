import type { Metadata } from "next";
import { CopywriterStudio } from "@/components/copywriter/copywriter-studio";
import { getAiConfig } from "@/lib/ai/provider";
import { getAiUsage, listDrafts } from "@/lib/ai/queries";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "AI Copywriter" };

export default async function CopywriterPage() {
  const session = await getSession();
  const live = session.mode === "live" && !!session.workspace;
  const [usage, drafts] = live ? await Promise.all([getAiUsage(session.workspace!.id), listDrafts(session.workspace!.id)]) : [null, []];
  return (
    <CopywriterStudio
      // "ai" only when a signed-in account has a provider key on the server. The public demo is always sample output.
      mode={live && getAiConfig() ? "ai" : "sample"}
      defaultLanguage={session.mode === "live" ? session.language : "en"}
      usage={usage}
      drafts={drafts}
    />
  );
}
