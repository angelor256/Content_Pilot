import type { Metadata } from "next";
import { LibraryView } from "@/components/library/library-view";
import { getSession } from "@/lib/auth/session";
import { listCaptionItems } from "@/lib/calendar/queries";
import { listDesigns } from "@/lib/studio/queries";

export const metadata: Metadata = { title: "Content Library" };

export default async function LibraryPage() {
  const session = await getSession();
  if (session.mode === "live" && session.workspace) {
    const [designs, captions] = await Promise.all([listDesigns(session.workspace.id, { limit: 200 }), listCaptionItems(session.workspace.id)]);
    return <LibraryView designs={designs} captions={captions} demo={false} />;
  }
  return <LibraryView designs={[]} captions={[]} demo />;
}
