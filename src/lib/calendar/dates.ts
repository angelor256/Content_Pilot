/**
 * Calendar date helpers. Everything works in the viewer's LOCAL time (items are stored as UTC instants),
 * and weeks start on Monday.
 */

export const DEFAULT_HOUR = 9;

export const startOfDay = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes());
export const isSameDay = (a: Date, b: Date): boolean => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** "2026-12-04" key for a local date. */
export const dayKey = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Parses "YYYY-MM-DD" as a local date. Returns null for anything that isn't a real calendar day. */
export function parseDayKey(s: string | undefined | null): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? "");
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d && y >= 2020 && y <= 2100 ? date : null;
}

/** Monday of the week containing `d`. */
export function startOfWeek(d: Date): Date {
  const day = (d.getDay() + 6) % 7; // Mon=0 … Sun=6
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - day);
}

export const weekDays = (d: Date): Date[] => Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(d), i));

/** Full weeks covering the month of `d` (4–6 rows of 7 days). */
export function monthGrid(d: Date): Date[][] {
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const start = startOfWeek(first);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  const end = addDays(startOfWeek(last), 6);
  const rows: Date[][] = [];
  for (let cur = start; cur <= end; cur = addDays(cur, 7)) rows.push(Array.from({ length: 7 }, (_, i) => addDays(cur, i)));
  return rows;
}

export type CalendarView = "month" | "week" | "list";
export const parseView = (v: string | undefined): CalendarView => (v === "week" || v === "list" ? v : "month");

/** The [from, to) instants the server must load for a view around `focus`. */
export function windowFor(view: CalendarView, focus: Date): { from: Date; to: Date } {
  if (view === "week") {
    const s = startOfWeek(focus);
    return { from: s, to: addDays(s, 7) };
  }
  if (view === "list") return { from: startOfDay(focus), to: addDays(startOfDay(focus), 90) };
  const grid = monthGrid(focus);
  return { from: grid[0][0], to: addDays(grid[grid.length - 1][6], 1) };
}

/** Moves an instant to another local day, keeping its local time of day (or 09:00 when it had none). */
export function moveToDay(iso: string | null, target: Date): Date {
  const prev = iso ? new Date(iso) : null;
  const hasTime = prev && !Number.isNaN(prev.getTime());
  return new Date(target.getFullYear(), target.getMonth(), target.getDate(), hasTime ? prev.getHours() : DEFAULT_HOUR, hasTime ? prev.getMinutes() : 0);
}

/** `datetime-local` input value for an ISO instant (local time, minute precision). */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${dayKey(d)}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** ISO instant for a `datetime-local` value, or null when empty/invalid. */
export function fromLocalInput(v: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function groupByDay<T extends { scheduledAt: string | null }>(items: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const it of items) {
    if (!it.scheduledAt) continue;
    const k = dayKey(new Date(it.scheduledAt));
    map.set(k, [...(map.get(k) ?? []), it]);
  }
  for (const [k, list] of map) map.set(k, list.sort((a, b) => a.scheduledAt!.localeCompare(b.scheduledAt!)));
  return map;
}
