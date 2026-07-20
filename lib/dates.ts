// Calendar + date helpers. Client-safe (no DB, no secrets). All month math is
// done in UTC to avoid timezone drift when only y/m/d matter.

export const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const DOWS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const DOWL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export type ChipClass = "chip-green" | "chip-blue" | "chip-purple" | "chip-yellow" | "chip-red";

// A calendar event, sourced from a real task or meeting.
export interface CalEvent {
  y: number;
  m: number;
  d: number;
  cls: ChipClass;
  t: string;
  meta: string;
  kind: "task" | "meeting";
  done?: boolean;
}

export type YMD = { y: number; m: number; d: number };

export const sameYMD = (y: number, m: number, d: number, o: YMD) => y === o.y && m === o.m && d === o.d;

// Local "today" — uses the viewer's own clock (what a student expects to see).
export function today(): YMD {
  const n = new Date();
  return { y: n.getFullYear(), m: n.getMonth(), d: n.getDate() };
}

// ISO "YYYY-MM-DD" <-> y/m/d (m is 0-indexed).
export function toISO(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
export function fromISO(iso: string): YMD {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m: m - 1, d };
}
export const ymdKey = (y: number, m: number, d: number) => toISO(y, m, d);

// Whole-day difference between two ISO dates (b - a), in days.
export function diffDays(aIso: string, bIso: string): number {
  const a = fromISO(aIso), b = fromISO(bIso);
  const ms = Date.UTC(b.y, b.m, b.d) - Date.UTC(a.y, a.m, a.d);
  return Math.round(ms / 86400000);
}

// Friendly due label derived from an ISO date, relative to today.
export function dueLabel(iso: string | null): string {
  if (!iso) return "No due date";
  const t = today();
  const delta = diffDays(toISO(t.y, t.m, t.d), iso);
  if (delta === 0) return "Today";
  if (delta === 1) return "Tomorrow";
  if (delta === -1) return "Yesterday";
  const { y, m, d } = fromISO(iso);
  const withYear = y !== t.y;
  return `${MON[m].slice(0, 3)} ${d}${withYear ? `, ${y}` : ""}`;
}

export function isToday(iso: string | null): boolean {
  if (!iso) return false;
  const t = today();
  return iso === toISO(t.y, t.m, t.d);
}

export function longDate(iso: string): string {
  const { y, m, d } = fromISO(iso);
  return `${DOWL[dowOf(y, m, d)]}, ${MON[m]} ${d}, ${y}`;
}

// ---------- month / week grids (UTC) ----------
export function monthCells(y: number, m: number, weekStart: number) {
  const firstDow = (new Date(Date.UTC(y, m, 1)).getUTCDay() - weekStart + 7) % 7;
  const dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const rows = Math.ceil((firstDow + dim) / 7);
  const cells: { y: number; m: number; d: number; inMonth: boolean }[] = [];
  for (let i = 0; i < rows * 7; i++) {
    const dt = new Date(Date.UTC(y, m, 1 - firstDow + i));
    cells.push({ y: dt.getUTCFullYear(), m: dt.getUTCMonth(), d: dt.getUTCDate(), inMonth: dt.getUTCMonth() === m });
  }
  return cells;
}

export function weekDays(y: number, m: number, d: number, weekStart: number) {
  const anchor = new Date(Date.UTC(y, m, d));
  const start = new Date(Date.UTC(y, m, d - ((anchor.getUTCDay() - weekStart + 7) % 7)));
  return [...Array(7)].map((_, i) => {
    const dt = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + i));
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth(), d: dt.getUTCDate(), dow: dt.getUTCDay() };
  });
}

export const dowOf = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).getUTCDay();
