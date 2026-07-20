"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/ui";
import {
  MON, DOWS, DOWL, monthCells, weekDays, dowOf, sameYMD, today, toISO, fromISO,
  type CalEvent, type YMD,
} from "@/lib/dates";

type View = "month" | "week" | "day";

function CalendarInner() {
  const { user, tasks, meetings } = useApp();
  const sp = useSearchParams();
  const ws = user.week_start;
  const T = today();

  const [view, setView] = useState<View>((sp.get("view") as View) || "month");
  const [cur, setCur] = useState<YMD>(() => {
    const y = sp.get("y"), m = sp.get("m"), d = sp.get("d");
    if (y && m && d) return { y: +y, m: +m, d: +d };
    return { ...T };
  });

  const events = useMemo<CalEvent[]>(() => {
    const fromTasks: CalEvent[] = tasks.filter((t) => t.due_date).map((t) => {
      const { y, m, d } = fromISO(t.due_date!);
      return { y, m, d, cls: t.group_id !== null ? "chip-yellow" : "chip-blue", t: t.title, meta: t.group_name ?? "Task", kind: "task", done: t.completed };
    });
    const fromMeetings: CalEvent[] = meetings.map((mt) => ({ y: mt.y, m: mt.m, d: mt.d, cls: "chip-purple", t: mt.title, meta: mt.time_label, kind: "meeting" }));
    return [...fromTasks, ...fromMeetings];
  }, [tasks, meetings]);

  const evOn = (y: number, m: number, d: number) => events.filter((e) => e.y === y && e.m === m && e.d === d);

  const upcoming = useMemo(() => {
    const iso = toISO(T.y, T.m, T.d);
    return events
      .filter((e) => toISO(e.y, e.m, e.d) >= iso && !e.done)
      .sort((a, b) => toISO(a.y, a.m, a.d).localeCompare(toISO(b.y, b.m, b.d)))
      .slice(0, 6);
  }, [events, T]);

  function shift(n: number) {
    setCur((c) => {
      if (view === "month") { const nm = c.m + n; return { y: c.y + Math.floor(nm / 12), m: ((nm % 12) + 12) % 12, d: 1 }; }
      const dt = new Date(Date.UTC(c.y, c.m, c.d + n * (view === "week" ? 7 : 1)));
      return { y: dt.getUTCFullYear(), m: dt.getUTCMonth(), d: dt.getUTCDate() };
    });
  }

  const title = (() => {
    if (view === "month") return `${MON[cur.m]} ${cur.y}`;
    if (view === "week") {
      const wd = weekDays(cur.y, cur.m, cur.d, ws);
      const a = wd[0], b = wd[6];
      return `${MON[a.m].slice(0, 3)} ${a.d} – ${MON[b.m].slice(0, 3)} ${b.d}, ${b.y}`;
    }
    return `${DOWL[dowOf(cur.y, cur.m, cur.d)]}, ${MON[cur.m]} ${cur.d}, ${cur.y}`;
  })();

  return (
    <section className="screen" aria-labelledby="cal-title-h">
      <h1 id="cal-title-h" tabIndex={-1} style={{ position: "absolute", left: -9999 }}>Calendar</h1>
      <div className="card cal-card">
        <div className="cal-toolbar">
          <h2 className="cal-title">{title}</h2>
          <div className="cal-nav">
            <button className="sq" aria-label="Previous" onClick={() => shift(-1)}><Icon name="chevron-left" size={16} strokeWidth={2.4} /></button>
            <button className="sq" aria-label="Next" onClick={() => shift(1)}><Icon name="chevron-right" size={16} strokeWidth={2.4} /></button>
            <button className="today-btn" onClick={() => setCur({ ...T })}>Today</button>
          </div>
          <div className="view-group" role="group" aria-label="Calendar view">
            {(["month", "week", "day"] as View[]).map((v) => (
              <button key={v} className={view === v ? "active" : ""} aria-pressed={view === v} onClick={() => setView(v)}>
                {v[0].toUpperCase() + v.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="cal-layout">
          <div style={{ minWidth: 0 }}>
            {view === "month" && <MonthView cur={cur} ws={ws} evOn={evOn} T={T} />}
            {view === "week" && <WeekView cur={cur} ws={ws} evOn={evOn} T={T} />}
            {view === "day" && <DayView cur={cur} evOn={evOn} />}
          </div>

          <aside className="card up-card" aria-labelledby="up-title" style={{ boxShadow: "none" }}>
            <h2 id="up-title">Upcoming</h2>
            {upcoming.length === 0 && <p className="empty-note" style={{ padding: "14px 0" }}>Nothing coming up. Add a task or schedule a meeting.</p>}
            {upcoming.map((e, i) => (
              <div className="up-item" key={i}>
                <span className="dot" style={{ background: e.kind === "meeting" ? "var(--primary-mid)" : e.cls === "chip-yellow" ? "var(--amber)" : "var(--blue)" }} />
                <span>
                  <div className="n">{e.t}</div>
                  <div className="d">{DOWS[dowOf(e.y, e.m, e.d)]}, {MON[e.m].slice(0, 3)} {e.d}</div>
                  <div className="t">{e.meta}</div>
                </span>
              </div>
            ))}
          </aside>
        </div>
      </div>
    </section>
  );
}

function Chip({ e }: { e: CalEvent }) {
  return <span className={`chip ${e.cls} ${e.done ? "done" : ""}`}><span className="ct">{e.t}</span><span className="cm">{e.meta}</span></span>;
}

function MonthView({ cur, ws, evOn, T }: { cur: YMD; ws: number; evOn: (y: number, m: number, d: number) => CalEvent[]; T: YMD }) {
  const cells = monthCells(cur.y, cur.m, ws);
  return (
    <div className="cal-table">
      <div className="dow-row">{[...Array(7)].map((_, i) => <span className="dow" key={i}>{DOWS[(i + ws) % 7]}</span>)}</div>
      <div className="month-grid">
        {cells.map((c, i) => (
          <div className={`mcell ${c.inMonth ? "" : "out"} ${sameYMD(c.y, c.m, c.d, T) ? "today-cell" : ""}`} key={i}>
            <span className="dnum">{c.d}</span>
            {c.inMonth && evOn(c.y, c.m, c.d).map((e, j) => <Chip key={j} e={e} />)}
          </div>
        ))}
      </div>
    </div>
  );
}

function WeekView({ cur, ws, evOn, T }: { cur: YMD; ws: number; evOn: (y: number, m: number, d: number) => CalEvent[]; T: YMD }) {
  const days = weekDays(cur.y, cur.m, cur.d, ws);
  return (
    <div className="week-grid">
      {days.map((d, i) => {
        const evs = evOn(d.y, d.m, d.d);
        return (
          <div className={`wcol ${sameYMD(d.y, d.m, d.d, T) ? "today-col" : ""}`} key={i}>
            <div className="wcol-head"><div className="dw">{DOWS[d.dow]}</div><div className="dn">{d.d}</div></div>
            {evs.length ? evs.map((e, j) => <Chip key={j} e={e} />) : <span className="empty-day">No events</span>}
          </div>
        );
      })}
    </div>
  );
}

function DayView({ cur, evOn }: { cur: YMD; evOn: (y: number, m: number, d: number) => CalEvent[] }) {
  const evs = evOn(cur.y, cur.m, cur.d);
  return (
    <div className="day-list">
      {evs.length ? evs.map((e, i) => (
        <div className="day-slot" key={i}>
          <span className="dtime">{e.kind === "meeting" ? e.meta.split("–")[0].trim() : "All day"}</span>
          <Chip e={e} />
        </div>
      )) : <div className="day-empty">Nothing scheduled — a free day! 🎈</div>}
    </div>
  );
}

export default function CalendarPage() {
  return (
    <Suspense fallback={<section className="screen" />}>
      <CalendarInner />
    </Suspense>
  );
}
