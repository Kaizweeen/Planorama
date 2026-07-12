// Static content from the TECHNO100 deck (illustrative data that isn't
// user-editable), plus small calendar date helpers. Client-safe.

export const MON = ["January","February","March","April","May","June","July","August","September","October","November","December"];
export const DOWS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
export const DOWL = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

export type ChipClass = "chip-green" | "chip-blue" | "chip-purple" | "chip-yellow" | "chip-red";
export interface CalEvent { y: number; m: number; d: number; cls: ChipClass; t: string; meta: string; }

// The deck's fixed timetable (classes, deadlines) across both of its date worlds.
export const CAL_EVENTS: CalEvent[] = [
  // June 2026 (calendar slide)
  { y: 2026, m: 5, d: 1, cls: "chip-green", t: "Accounting Class", meta: "8:00 AM" },
  { y: 2026, m: 5, d: 4, cls: "chip-blue", t: "Library Study", meta: "11:00 AM" },
  { y: 2026, m: 5, d: 12, cls: "chip-yellow", t: "Research Discussion", meta: "2:00 PM" },
  { y: 2026, m: 5, d: 14, cls: "chip-green", t: "Gym", meta: "5:00 PM" },
  { y: 2026, m: 5, d: 17, cls: "chip-red", t: "Financial Report", meta: "Due" },
  // May 2024 (dashboard world)
  { y: 2024, m: 4, d: 15, cls: "chip-green", t: "Accounting Class", meta: "8:00 AM" },
  { y: 2024, m: 4, d: 15, cls: "chip-blue", t: "Library Study", meta: "11:00 AM" },
  { y: 2024, m: 4, d: 15, cls: "chip-purple", t: "Research Meeting", meta: "2:00 PM" },
  { y: 2024, m: 4, d: 15, cls: "chip-green", t: "Gym", meta: "5:00 PM" },
  { y: 2024, m: 4, d: 16, cls: "chip-blue", t: "Research Meeting", meta: "2:00 PM" },
  { y: 2024, m: 4, d: 17, cls: "chip-green", t: "Marketing Class", meta: "8:00 AM" },
  { y: 2024, m: 4, d: 18, cls: "chip-yellow", t: "Study Group", meta: "10:00 AM" },
  { y: 2024, m: 4, d: 20, cls: "chip-purple", t: "Project Discussion", meta: "11:00 AM" },
  // June 2024 deadlines (dashboard "Upcoming Deadlines")
  { y: 2024, m: 5, d: 15, cls: "chip-red", t: "Research Proposal", meta: "Due" },
  { y: 2024, m: 5, d: 18, cls: "chip-red", t: "Financial Report", meta: "Due" },
  { y: 2024, m: 5, d: 20, cls: "chip-red", t: "Marketing Plan", meta: "Due" },
  { y: 2024, m: 5, d: 25, cls: "chip-red", t: "Case Study Analysis", meta: "Due" },
];

// "Today" markers (kept as in the deck — the two worlds differ).
export const CAL_TODAY = { y: 2026, m: 5, d: 10 };
export const MINI_TODAY = { y: 2024, m: 4, d: 15 };

export const DASH_SCHEDULE = [
  { time: "8:00 AM", dot: "var(--blue)", title: "Accounting Class", loc: "Room 204" },
  { time: "11:00 AM", dot: "var(--green)", title: "Library Study", loc: "Main Library" },
  { time: "2:00 PM", dot: "var(--primary-mid)", title: "Research Meeting", loc: "Online" },
  { time: "5:00 PM", dot: "var(--blue)", title: "Gym", loc: "Fitness Center" },
];

export const DASH_DEADLINES = [
  { ico: "var(--red)", n: "Research Proposal", d: "Jun 15", y: 2024, m: 5, dd: 15 },
  { ico: "var(--amber)", n: "Financial Report", d: "Jun 18", y: 2024, m: 5, dd: 18 },
  { ico: "var(--green)", n: "Marketing Plan", d: "Jun 20", y: 2024, m: 5, dd: 20 },
  { ico: "var(--blue)", n: "Case Study Analysis", d: "Jun 25", y: 2024, m: 5, dd: 25 },
];

export const GMS = {
  best: { d: "Thursday, May 16", t: "2:00 PM – 4:00 PM", a: "4/4 members available" },
  alts: [
    { dot: "var(--amber)", d: "Tuesday, May 21", t: "1:00 PM – 3:00 PM", a: "3/4 members available" },
    { dot: "var(--blue)", d: "Friday, May 17", t: "10:00 AM – 12:00 PM", a: "2/4 members available" },
  ],
};

export type IconName = "video" | "book" | "users" | "chat";
export const UE: { bar: string; date: string; time: string; n: string; l: string; icon: IconName; y: number; m: number; dd: number }[] = [
  { bar: "var(--blue)", date: "May 16, Thu", time: "2:00 PM", n: "Research Meeting", l: "Online", icon: "video", y: 2024, m: 4, dd: 16 },
  { bar: "var(--green)", date: "May 17, Fri", time: "8:00 AM", n: "Marketing Class", l: "Room 301", icon: "book", y: 2024, m: 4, dd: 17 },
  { bar: "var(--amber)", date: "May 18, Sat", time: "10:00 AM", n: "Study Group", l: "Library Room 2", icon: "users", y: 2024, m: 4, dd: 18 },
  { bar: "var(--primary-mid)", date: "May 20, Mon", time: "11:00 AM", n: "Project Discussion", l: "Online", icon: "chat", y: 2024, m: 4, dd: 20 },
];

// ---------- Availability matrix (Create → Analysis) ----------
export type Avail = "a" | "p" | "b" | "n";
export const BASE_AVAIL: Record<string, Avail[]> = {
  EJ: ["b", "a", "a", "p", "a"],
  JS: ["a", "a", "b", "a", "b"],
  SW: ["b", "p", "a", "a", "b"],
  MB: ["n", "a", "b", "a", "a"],
};
export const MDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
export const COL_META = [
  { d: "Monday, June 9", t: "2:00 PM – 4:00 PM", date: "Monday, June 9, 2026", day: 9 },
  { d: "Tuesday, June 10", t: "3:00 PM – 5:00 PM", date: "Tuesday, June 10, 2026", day: 10 },
  { d: "Wednesday, June 11", t: "2:00 PM – 4:00 PM", date: "Wednesday, June 11, 2026", day: 11 },
  { d: "Thursday, June 12", t: "2:00 PM – 4:00 PM", date: "Thursday, June 12, 2026", day: 12 },
  { d: "Friday, June 13", t: "1:00 PM – 3:00 PM", date: "Friday, June 13, 2026", day: 13 },
];
// Verbatim deck suggestions (shown for the original 4-member group, unedited).
export const SLIDE_SUGGESTIONS = [
  { rank: "rank-green", d: "Tuesday, June 10", t: "3:00 PM – 5:00 PM", a: "4/4 members", date: "Tuesday, June 10, 2026", avail: "4/4 members available", day: 10, perfect: true },
  { rank: "rank-green", d: "Thursday, June 12", t: "2:00 PM – 4:00 PM", a: "4/4 members", date: "Thursday, June 12, 2026", avail: "4/4 members available", day: 12, perfect: true },
  { rank: "rank-orange", d: "Friday, June 13", t: "1:00 PM – 3:00 PM", a: "2/4 members", date: "Friday, June 13, 2026", avail: "2/4 members available", day: 13, perfect: false },
];

// ---------- date helpers (UTC to avoid TZ drift) ----------
export const sameYMD = (y: number, m: number, d: number, o: { y: number; m: number; d: number }) => y === o.y && m === o.m && d === o.d;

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
