"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/ui";
import {
  MON, DOWS, DASH_SCHEDULE, DASH_DEADLINES, GMS, UE, MINI_TODAY, CAL_EVENTS, monthCells, sameYMD,
} from "@/lib/deck";

function MiniCalendar() {
  const { user } = useApp();
  const router = useRouter();
  const [ym, setYm] = useState({ y: 2024, m: 4 });
  const ws = user.week_start;
  const cells = useMemo(() => monthCells(ym.y, ym.m, ws), [ym, ws]);
  const shift = (n: number) => setYm(({ y, m }) => {
    const nm = m + n;
    return { y: y + Math.floor(nm / 12), m: ((nm % 12) + 12) % 12 };
  });
  const rows: typeof cells[] = [];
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
                const today = sameYMD(c.y, c.m, c.d, MINI_TODAY);
                return (
                  <td key={ci}>
                    <button
                      className={`mini-day ${c.inMonth ? "" : "out"} ${today ? "today" : ""}`}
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
      <div className="mini-foot"><Icon name="calendar" size={15} /> Wednesday, May 15, 2024</div>
    </div>
  );
}

export default function DashboardPage() {
  const { user, tasks, toggleTask } = useApp();
  const router = useRouter();

  const first = user.full_name.split(" ")[0];
  const part = (() => { const h = new Date().getHours(); return h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"; })();

  const preview = useMemo(() => [...tasks.filter((t) => !t.completed), ...tasks.filter((t) => t.completed)].slice(0, 5), [tasks]);
  const done = tasks.filter((t) => t.completed).length;
  const openDay = (y: number, m: number, d: number) => router.push(`/dashboard/calendar?view=day&y=${y}&m=${m}&d=${d}`);

  return (
    <section className="screen" aria-labelledby="dash-title">
      <div className="page-head">
        <div>
          <h1 id="dash-title" tabIndex={-1}>Good {part}, {first}! 👋</h1>
          <p className="sub">Here&apos;s what&apos;s happening today.</p>
        </div>
        <Link className="btn btn-primary" href="/dashboard/meetings/new">
          <Icon name="plus" size={15} strokeWidth={2.5} /> New Event
        </Link>
      </div>

      <div className="row-3">
        <div className="card card-pad">
          <div className="card-head">
            <span className="card-title"><Icon name="calendar" size={16} /> Today&apos;s Schedule</span>
            <Link className="link" href="/dashboard/calendar">View full calendar</Link>
          </div>
          <ul className="sched-list">
            {DASH_SCHEDULE.map((s, i) => (
              <li className="sched-item" key={i}>
                <span className="tm">{s.time}</span>
                <span className="dot" style={{ background: s.dot }} />
                <span className="ti"><div className="t">{s.title}</div><div className="l">{s.loc}</div></span>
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
            {DASH_DEADLINES.map((d, i) => (
              <li key={i}>
                <button className="dl-item" onClick={() => openDay(d.y, d.m, d.dd)}>
                  <span className="dl-ico" style={{ background: d.ico }}><Icon name="flag" size={14} strokeWidth={2.4} /></span>
                  <span className="n">{d.n}</span><span className="d">{d.d}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <MiniCalendar />
      </div>

      <div className="row-2">
        <div className="card card-pad">
          <div className="card-head" style={{ marginBottom: 8 }}>
            <span className="card-title"><Icon name="users" size={16} /> Group Meeting Suggestions</span>
          </div>
          <p className="gms-sub">Planorama has found the best times for your group.</p>
          <div className="gms-body">
            <div>
              <div className="gms-best">
                <span className="star"><Icon name="star" size={18} /></span>
                <span>
                  <div className="d">{GMS.best.d}</div>
                  <div className="t">{GMS.best.t}</div>
                  <div className="a">{GMS.best.a}</div>
                </span>
                <span className="badge-green">Best Match</span>
              </div>
              <div className="gms-alts">
                {GMS.alts.map((a, i) => (
                  <div className="gms-alt" key={i}>
                    <span className="dot" style={{ background: a.dot }} />
                    <span><div className="d">{a.d}</div><div className="t">{a.t}</div><div className="a">{a.a}</div></span>
                  </div>
                ))}
              </div>
            </div>
            <svg className="gms-illus" viewBox="0 0 150 170" aria-hidden="true">
              <rect x="30" y="8" width="92" height="94" rx="12" fill="#EDE7FB" stroke="#C9B8F0" strokeWidth="3" />
              <rect x="30" y="8" width="92" height="24" rx="10" fill="#7C3AED" />
              <g fill="#D8CCF4"><rect x="44" y="44" width="18" height="14" rx="4" /><rect x="67" y="44" width="18" height="14" rx="4" fill="#7C3AED" /><rect x="90" y="44" width="18" height="14" rx="4" /><rect x="44" y="64" width="18" height="14" rx="4" fill="#A78BFA" /><rect x="67" y="64" width="18" height="14" rx="4" /><rect x="90" y="64" width="18" height="14" rx="4" /></g>
              <path d="m71 47 4 6 8-9" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M18 166c0-20 13-30 28-30s28 10 28 30z" fill="#7C3AED" />
              <circle cx="46" cy="118" r="15" fill="#F3D4C2" />
              <path d="M31 116c0-10 7-16 15-16s15 6 15 16c0 0-5-6-15-6s-15 6-15 6z" fill="#2B2140" />
              <path d="M74 140l14-18" stroke="#7C3AED" strokeWidth="9" strokeLinecap="round" />
              <path d="M78 166c0-18 12-27 25-27s25 9 25 27z" fill="#2EC566" />
              <circle cx="103" cy="122" r="14" fill="#E8B294" />
              <path d="M89 120c0-9 6-15 14-15s14 6 14 15c0 0-4-5-14-5s-14 5-14 5z" fill="#1E1730" />
              <path d="M96 141l-10-16" stroke="#2EC566" strokeWidth="8" strokeLinecap="round" />
            </svg>
          </div>
          <Link className="btn btn-soft gms-cta" href="/dashboard/meetings/new">View all suggestions</Link>
        </div>

        <div className="card card-pad">
          <div className="card-head">
            <span className="card-title"><Icon name="check-square" size={16} /> My Tasks</span>
            <Link className="link" href="/dashboard/tasks">View all tasks</Link>
          </div>
          <ul className="task-list">
            {preview.map((t) => (
              <li className={`task ${t.completed ? "done" : ""}`} key={t.id}>
                <input type="checkbox" checked={t.completed} onChange={() => toggleTask(t)} aria-label={t.title} />
                <span className="n">{t.title}</span>
                <span className={`d ${t.is_today ? "today" : ""}`}>{t.due_label}</span>
              </li>
            ))}
            {tasks.length === 0 && <li className="empty-note">No tasks yet.</li>}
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
        <div className="ue-grid">
          {UE.map((u, i) => (
            <button className="ue-card" style={{ ["--bar" as string]: u.bar }} key={i} onClick={() => openDay(u.y, u.m, u.dd)}>
              <span className="bd">
                <span className="row1"><span>{u.date}</span><span>{u.time}</span></span>
                <div className="n">{u.n}</div>
                <div className="l">{u.l} <Icon name={u.icon} size={16} /></div>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
