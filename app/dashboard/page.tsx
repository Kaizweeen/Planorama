"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/ui";
import { MON, DOWS, monthCells, sameYMD, today, toISO, fromISO, dowOf } from "@/lib/dates";

const shortDate = (iso: string) => { const { y, m, d } = fromISO(iso); return `${DOWS[dowOf(y, m, d)]}, ${MON[m].slice(0, 3)} ${d}`; };

function MiniCalendar({ eventDates }: { eventDates: Set<string> }) {
  const { user } = useApp();
  const router = useRouter();
  const T = today();
  const [ym, setYm] = useState({ y: T.y, m: T.m });
  const ws = user.week_start;
  const cells = useMemo(() => monthCells(ym.y, ym.m, ws), [ym, ws]);
  const shift = (n: number) => setYm(({ y, m }) => { const nm = m + n; return { y: y + Math.floor(nm / 12), m: ((nm % 12) + 12) % 12 }; });
  const rows: (typeof cells)[] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));

  return (
    <div className="card card-pad">
      <div className="mini-head">
        <span className="m">{MON[ym.m]} {ym.y}</span>
        <span className="mini-nav">
          <button aria-label="Previous month" onClick={() => shift(-1)}><Icon name="chevron-left" size={15} strokeWidth={2.4} /></button>
          <button aria-label="Next month" onClick={() => shift(1)}><Icon name="chevron-right" size={15} strokeWidth={2.4} /></button>
        </span>
      </div>
      <table className="mini-cal" aria-label="Mini calendar">
        <thead><tr>{[...Array(7)].map((_, i) => <th key={i} scope="col">{DOWS[(i + ws) % 7]}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri}>
              {row.map((c, ci) => {
                const isToday = sameYMD(c.y, c.m, c.d, T);
                const hasEv = eventDates.has(toISO(c.y, c.m, c.d));
                return (
                  <td key={ci}>
                    <button
                      className={`mini-day ${c.inMonth ? "" : "out"} ${isToday ? "today" : ""} ${hasEv ? "has-ev" : ""}`}
                      aria-label={`${MON[c.m]} ${c.d}`}
                      onClick={() => router.push(`/dashboard/calendar?view=day&y=${c.y}&m=${c.m}&d=${c.d}`)}
                    >{c.d}</button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mini-foot"><Icon name="calendar" size={15} /> {shortDate(toISO(T.y, T.m, T.d))}, {T.y}</div>
    </div>
  );
}

export default function DashboardPage() {
  const { user, tasks, meetings, groups, toggleTask } = useApp();
  const router = useRouter();
  const T = today();
  const todayIso = toISO(T.y, T.m, T.d);

  const first = user.full_name.split(" ")[0];
  const part = (() => { const h = new Date().getHours(); return h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"; })();
  const openDay = (y: number, m: number, d: number) => router.push(`/dashboard/calendar?view=day&y=${y}&m=${m}&d=${d}`);

  const todaySchedule = useMemo(() => {
    const items: { time: string; title: string; sub: string; dot: string }[] = [];
    meetings.filter((m) => sameYMD(m.y, m.m, m.d, T)).forEach((m) => items.push({ time: m.time_label.split("–")[0].trim(), title: m.title, sub: m.group_name ?? "Meeting", dot: "var(--primary-mid)" }));
    tasks.filter((t) => t.due_date === todayIso && !t.completed).forEach((t) => items.push({ time: "Due", title: t.title, sub: t.group_name ?? "Personal task", dot: t.group_id !== null ? "var(--amber)" : "var(--blue)" }));
    return items;
  }, [meetings, tasks, T, todayIso]);

  const deadlines = useMemo(
    () => tasks.filter((t) => !t.completed && t.due_date).sort((a, b) => a.due_date!.localeCompare(b.due_date!)).slice(0, 4),
    [tasks]
  );

  const suggestions = useMemo(() => {
    const all: { group: string; date: string; count: number; total: number }[] = [];
    groups.forEach((g) => g.avail.filter((a) => a.date >= todayIso).forEach((a) => all.push({ group: g.name, date: a.date, count: a.count, total: g.members.length })));
    return all.sort((a, b) => b.count / b.total - a.count / a.total || b.count - a.count || a.date.localeCompare(b.date)).slice(0, 3);
  }, [groups, todayIso]);

  const upcoming = useMemo(() => {
    const evs: { iso: string; y: number; m: number; d: number; title: string; meta: string; bar: string }[] = [];
    meetings.forEach((m) => { const iso = toISO(m.y, m.m, m.d); if (iso >= todayIso) evs.push({ iso, y: m.y, m: m.m, d: m.d, title: m.title, meta: m.time_label, bar: "var(--primary-mid)" }); });
    tasks.filter((t) => t.due_date && !t.completed).forEach((t) => { if (t.due_date! >= todayIso) { const { y, m, d } = fromISO(t.due_date!); evs.push({ iso: t.due_date!, y, m, d, title: t.title, meta: t.group_name ?? "Task", bar: t.group_id !== null ? "var(--amber)" : "var(--blue)" }); } });
    return evs.sort((a, b) => a.iso.localeCompare(b.iso)).slice(0, 4);
  }, [meetings, tasks, todayIso]);

  const eventDates = useMemo(() => {
    const s = new Set<string>();
    meetings.forEach((m) => s.add(toISO(m.y, m.m, m.d)));
    tasks.forEach((t) => { if (t.due_date) s.add(t.due_date); });
    return s;
  }, [meetings, tasks]);

  const preview = useMemo(() => [...tasks.filter((t) => !t.completed), ...tasks.filter((t) => t.completed)].slice(0, 5), [tasks]);
  const done = tasks.filter((t) => t.completed).length;
  const best = suggestions[0];

  return (
    <section className="screen" aria-labelledby="dash-title">
      <div className="page-head">
        <div>
          <h1 id="dash-title" tabIndex={-1}>Good {part}, {first}! 👋</h1>
          <p className="sub">Here&apos;s what&apos;s happening today.</p>
        </div>
        <Link className="btn btn-primary" href="/dashboard/meetings/new">
          <Icon name="plus" size={15} strokeWidth={2.5} /> New Meeting
        </Link>
      </div>

      <div className="row-3">
        <div className="card card-pad">
          <div className="card-head">
            <span className="card-title"><Icon name="calendar" size={16} /> Today&apos;s Schedule</span>
            <Link className="link" href="/dashboard/calendar">View full calendar</Link>
          </div>
          <ul className="sched-list">
            {todaySchedule.length === 0 && <li className="empty-note">Nothing scheduled today.</li>}
            {todaySchedule.map((s, i) => (
              <li className="sched-item" key={i}>
                <span className="tm">{s.time}</span>
                <span className="dot" style={{ background: s.dot }} />
                <span className="ti"><div className="t">{s.title}</div><div className="l">{s.sub}</div></span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card card-pad">
          <div className="card-head">
            <span className="card-title"><Icon name="check-square" size={16} /> Upcoming Deadlines</span>
            <Link className="link" href="/dashboard/tasks">View all</Link>
          </div>
          <ul className="dl-list">
            {deadlines.length === 0 && <li className="empty-note">No deadlines yet.</li>}
            {deadlines.map((t) => {
              const { y, m, d } = fromISO(t.due_date!);
              return (
                <li key={t.id}>
                  <button className="dl-item" onClick={() => openDay(y, m, d)}>
                    <span className="dl-ico" style={{ background: t.group_id !== null ? "var(--amber)" : "var(--blue)" }}><Icon name="flag" size={14} strokeWidth={2.4} /></span>
                    <span className="n">{t.title}</span><span className="d">{t.due_label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <MiniCalendar eventDates={eventDates} />
      </div>

      <div className="row-2">
        <div className="card card-pad">
          <div className="card-head" style={{ marginBottom: 8 }}>
            <span className="card-title"><Icon name="users" size={16} /> Group Meeting Suggestions</span>
          </div>
          {groups.length === 0 ? (
            <p className="gms-sub">Create or join a group, then mark your availability to see the best times to meet.</p>
          ) : !best ? (
            <p className="gms-sub">Mark availability in your groups to unlock best-time suggestions.</p>
          ) : (
            <>
              <p className="gms-sub">Planorama found the times your groups overlap most.</p>
              <div className="gms-body">
                <div>
                  <div className="gms-best">
                    <span className="star"><Icon name="star" size={18} /></span>
                    <span>
                      <div className="d">{shortDate(best.date)}</div>
                      <div className="t">{best.group}</div>
                      <div className="a">{best.count}/{best.total} members available</div>
                    </span>
                    <span className="badge-green">Best Match</span>
                  </div>
                  <div className="gms-alts">
                    {suggestions.slice(1).map((a, i) => (
                      <div className="gms-alt" key={i}>
                        <span className="dot" style={{ background: "var(--amber)" }} />
                        <span><div className="d">{shortDate(a.date)}</div><div className="t">{a.group}</div><div className="a">{a.count}/{a.total} available</div></span>
                      </div>
                    ))}
                  </div>
                </div>
                <svg className="gms-illus" viewBox="0 0 150 170" aria-hidden="true">
                  <rect x="30" y="8" width="92" height="94" rx="12" fill="#EDE7FB" stroke="#C9B8F0" strokeWidth="3" />
                  <rect x="30" y="8" width="92" height="24" rx="10" fill="#7C3AED" />
                  <g fill="#D8CCF4"><rect x="44" y="44" width="18" height="14" rx="4" /><rect x="67" y="44" width="18" height="14" rx="4" fill="#7C3AED" /><rect x="90" y="44" width="18" height="14" rx="4" /><rect x="44" y="64" width="18" height="14" rx="4" fill="#A78BFA" /><rect x="67" y="64" width="18" height="14" rx="4" /><rect x="90" y="64" width="18" height="14" rx="4" /></g>
                  <path d="m71 47 4 6 8-9" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </>
          )}
          <Link className="btn btn-soft gms-cta" href="/dashboard/groups">Go to groups</Link>
        </div>

        <div className="card card-pad">
          <div className="card-head">
            <span className="card-title"><Icon name="check-square" size={16} /> My Tasks</span>
            <Link className="link" href="/dashboard/tasks">View all tasks</Link>
          </div>
          <ul className="task-list">
            {tasks.length === 0 && <li className="empty-note">No tasks yet — add one to get started.</li>}
            {preview.map((t) => (
              <li className={`task ${t.completed ? "done" : ""}`} key={t.id}>
                <input type="checkbox" checked={t.completed} onChange={() => toggleTask(t)} aria-label={t.title} />
                <span className="n">{t.title}{t.group_id !== null && <span className="tbadge grp">{t.group_name}</span>}</span>
                <span className={`d ${t.is_today ? "today" : ""}`}>{t.due_label}</span>
              </li>
            ))}
          </ul>
          <div className="tasks-foot"><span>Tasks Completed</span><span>{done} / {tasks.length}</span></div>
          <div className="progress"><div style={{ width: `${tasks.length ? (done / tasks.length) * 100 : 0}%` }} /></div>
        </div>
      </div>

      <div className="card card-pad row-full">
        <div className="card-head">
          <span className="card-title"><Icon name="calendar" size={16} /> Upcoming Events</span>
          <Link className="link" href="/dashboard/calendar">View calendar</Link>
        </div>
        {upcoming.length === 0 ? (
          <p className="empty-note">Nothing upcoming yet.</p>
        ) : (
          <div className="ue-grid">
            {upcoming.map((u, i) => (
              <button className="ue-card" style={{ ["--bar" as string]: u.bar }} key={i} onClick={() => openDay(u.y, u.m, u.d)}>
                <span className="bd">
                  <span className="row1"><span>{shortDate(u.iso)}</span></span>
                  <div className="n">{u.title}</div>
                  <div className="l">{u.meta}</div>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
