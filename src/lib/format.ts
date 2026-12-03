const UTC = { timeZone: "UTC" } as const;

export function formatDay(iso: string): { weekday: string; day: string } {
  const d = new Date(iso);
  return {
    weekday: d.toLocaleDateString("en-US", { ...UTC, weekday: "short" }),
    day: d.toLocaleDateString("en-US", { ...UTC, day: "numeric" }),
  };
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", { ...UTC, hour: "numeric", minute: "2-digit" });
}

export function formatRange(startISO: string, endISO: string): string {
  const f = (s: string) => new Date(s).toLocaleDateString("en-US", { ...UTC, month: "short", day: "numeric" });
  return `${f(startISO)} – ${f(endISO)}`;
}

export function relativeTime(iso: string): string {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  const days = Math.round(hrs / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

export const FORMAT_LABEL = {
  "instagram-post": "Instagram post",
  "instagram-story": "Instagram story",
  "instagram-carousel": "Instagram carousel",
  "facebook-post": "Facebook post",
} as const;

/** CSS aspect-ratio for each design format. */
export const FORMAT_RATIO = {
  "instagram-post": "1 / 1",
  "instagram-story": "9 / 16",
  "instagram-carousel": "4 / 5",
  "facebook-post": "1.91 / 1",
} as const;
