import type { Metadata } from "next";
import { StudioHub } from "@/components/studio/studio-hub";
import { getSession } from "@/lib/auth/session";
import { listDesigns } from "@/lib/studio/queries";

export const metadata: Metadata = { title: "Content Studio" };

export default async function Page() {
  const session = await getSession();
  const designs = session.mode === "live" && session.workspace ? await listDesigns(session.workspace.id) : [];
  return <StudioHub designs={designs} />;
}
