import { cn } from "@/lib/cn";
import type { Platform, StatPoint } from "@/lib/types";

export function ProgressBar({ value, label, className }: { value: number; label: string; className?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={cn("h-1.5 overflow-hidden rounded-full bg-sand", className)}
    >
      <div className="h-full rounded-full bg-navy transition-[width] duration-700 ease-[var(--ease-out-soft)]" style={{ width: `${pct}%` }} />
    </div>
  );
}

const PLATFORM = {
  instagram: { label: "Instagram", short: "IG", cls: "bg-[#f3e1ea] text-[#8a2a5b]" },
  facebook: { label: "Facebook", short: "FB", cls: "bg-[#dfe7f5] text-[#264a8a]" },
} as const;

export function PlatformMark({ platform, className }: { platform: Platform; className?: string }) {
  const p = PLATFORM[platform];
  return (
    <span
      title={p.label}
      role="img"
      aria-label={p.label}
      className={cn("inline-flex size-6 items-center justify-center rounded-[var(--radius-sm)] text-[10px] font-bold tracking-wide", p.cls, className)}
    >
      {p.short}
    </span>
  );
}

/** Minimal accessible bar chart, no chart dependency needed for the shell. */
export function SparkBars({ data, label }: { data: StatPoint[]; label: string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <figure aria-label={label} className="m-0">
      <div className="flex h-16 items-end gap-1.5">
        {data.map((d, i) => {
          const last = i === data.length - 1;
          return (
            <div key={d.label} className="group relative flex h-full flex-1 items-end">
              <div
                className={cn("w-full rounded-t-[3px] transition-[height,background] duration-500", last ? "bg-coral" : "bg-sand group-hover:bg-navy-300")}
                style={{ height: `${Math.max(8, (d.value / max) * 100)}%` }}
              />
              <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 rounded bg-navy px-1.5 py-0.5 text-[10px] font-medium text-canvas opacity-0 transition-opacity group-hover:opacity-100">
                {d.value}
              </span>
            </div>
          );
        })}
      </div>
      <figcaption className="sr-only">{data.map((d) => `${d.label}: ${d.value}`).join(", ")}</figcaption>
    </figure>
  );
}

export function SectionHeader({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="font-display text-[1.65rem] leading-none text-navy">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function Logo({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="8" fill={tone === "light" ? "#F8F7F4" : "#17243A"} />
        <path d="M8 21.5 24 9l-4.5 15-4-5.2L8 21.5Z" fill={tone === "light" ? "#17243A" : "#F8F7F4"} />
        <path d="m15.5 18.8 8.5-9.8-6.8 11.3-1.7-1.5Z" fill="#E58C80" />
      </svg>
      <span className={cn("font-display text-[1.2rem] font-medium leading-none tracking-tight", tone === "light" ? "text-canvas" : "text-navy")}>
        Content<span className="text-coral">Pilot</span>
      </span>
    </span>
  );
}
