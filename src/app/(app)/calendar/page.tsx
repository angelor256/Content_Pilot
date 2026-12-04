import type { Metadata } from "next";
import { CalendarViewClient } from "@/components/calendar/calendar-view";
import { getSession } from "@/lib/auth/session";
import { addDays, dayKey, parseDayKey, parseView, startOfDay, windowFor } from "@/lib/calendar/dates";
import { listCalendarItems } from "@/lib/calendar/queries";
import type { ContentItemDTO } from "@/lib/calendar/schema";
import { listDemoContent } from "@/lib/data/repository";
import { listDesigns } from "@/lib/studio/queries";

export const metadata: Metadata = { title: "Content Calendar" };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ view?: string; d?: string }> }) {
  const sp = await searchParams;
  const view = parseView(sp.view);
  const focus = parseDayKey(sp.d) ?? startOfDay(new Date());

  const session = await getSession();
  if (session.mode === "live" && session.workspace) {
    // Widen the window by a day each side: the server's time zone may differ from the viewer's.
    const w = windowFor(view, focus);
    const [{ scheduled, unscheduled }, designs] = await Promise.all([
      listCalendarItems(session.workspace.id, addDays(w.from, -1), addDays(w.to, 1)),
      listDesigns(session.workspace.id, { limit: 100 }),
    ]);
    return <CalendarViewClient view={view} focus={dayKey(focus)} scheduled={scheduled} unscheduled={unscheduled} designs={designs} demo={false} />;
  }

  // Demo mode: fictional, read-only sample pieces (clearly labelled in the UI).
  const sample: ContentItemDTO[] = listDemoContent().map((u) => ({
    id: u.id, brandId: u.brandId, platform: u.platform, title: u.title, caption: null, designId: null, status: u.status, scheduledAt: u.scheduledAt, createdAt: u.scheduledAt,
  }));
  return <CalendarViewClient view={view} focus={dayKey(focus)} scheduled={sample} unscheduled={[]} designs={[]} demo />;
}
