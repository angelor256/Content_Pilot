import { cn } from "@/lib/cn";
import type { CampaignStatus, ContentStatus } from "@/lib/types";

type Tone = "neutral" | "ok" | "warn" | "coral" | "navy";
const tones: Record<Tone, string> = {
  neutral: "bg-sand-soft text-ink-soft",
  ok: "bg-ok-tint text-ok",
  warn: "bg-warn-tint text-warn",
  coral: "bg-coral-tint text-coral-deep",
  navy: "bg-navy text-canvas",
};

export function Badge({ tone = "neutral", dot, className, children }: { tone?: Tone; dot?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-[3px] text-[11px] font-medium leading-none", tones[tone], className)}>
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

const statusMap: Record<ContentStatus | CampaignStatus, { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "neutral" },
  ready: { label: "Ready", tone: "warn" },
  scheduled: { label: "Scheduled", tone: "ok" },
  published: { label: "Published", tone: "navy" },
  active: { label: "Active", tone: "ok" },
  planned: { label: "Planned", tone: "coral" },
  completed: { label: "Completed", tone: "navy" },
};

export function StatusBadge({ status }: { status: ContentStatus | CampaignStatus }) {
  const s = statusMap[status];
  return <Badge tone={s.tone} dot>{s.label}</Badge>;
}
