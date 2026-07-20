"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { Icon, Pav } from "@/components/ui";
import MiniMonth from "@/components/MiniMonth";
import { fromISO, longDate, MON, DOWS, dowOf, today, toISO } from "@/lib/dates";
import type { Group } from "@/lib/types";

const shortDate = (iso: string) => { const { y, m, d } = fromISO(iso); return `${DOWS[dowOf(y, m, d)]}, ${MON[m].slice(0, 3)} ${d}`; };

function fmtTime(v: string): string {
  if (!v) return "";
  const [h, mm] = v.split(":").map(Number);
  const ap = h < 12 ? "AM" : "PM";
  const h12 = ((h + 11) % 12) + 1;
  return `${h12}:${String(mm).padStart(2, "0")} ${ap}`;
}

function MeetingFlowInner() {
  const { groups, scheduleMeeting, user } = useApp();
  const router = useRouter();
  const sp = useSearchParams();

  const initial = (() => { const q = sp.get("group"); const found = q ? groups.find((g) => g.id === +q) : null; return found ?? groups[0] ?? null; })();
  const [groupId, setGroupId] = useState<number | null>(initial?.id ?? null);
  const group: Group | null = groups.find((g) => g.id === groupId) ?? null;

  const [title, setTitle] = useState("");
  const [chosen, setChosen] = useState<string | null>(null);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [notes, setNotes] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const counts = useMemo(() => (group ? Object.fromEntries(group.avail.map((a) => [a.date, a.count])) : {}), [group]);
  const best = useMemo(() => {
    if (!group) return [];
    const iso = (() => { const t = today(); return toISO(t.y, t.m, t.d); })();
    return [...group.avail].filter((a) => a.date >= iso).sort((a, b) => b.count - a.count || a.date.localeCompare(b.date)).slice(0, 3);
  }, [group]);

  if (!group) {
    return <section className="screen"><div className="flow-wrap"><div className="flow-card"><button className="back-arrow" onClick={() => router.push("/dashboard/groups")}><Icon name="arrow-left" size={20} strokeWidth={2.2} /></button><p className="empty-note">Create or join a group first, then schedule a meeting.</p></div></div></section>;
  }

  const total = group.members.length;
  const chosenEntry = chosen ? group.avail.find((a) => a.date === chosen) : undefined;
  const availLabel = chosenEntry ? `${chosenEntry.count}/${total} available` : "";
  const memberNames = chosenEntry && chosenEntry.count > 0 ? chosenEntry.names : group.members.map((m) => m.name);

  async function confirm() {
    if (!title.trim()) { setErr("Give the meeting a title."); return; }
    if (!chosen) { setErr("Pick a date from the calendar."); return; }
    setBusy(true);
    const { y, m, d } = fromISO(chosen);
    const timeLabel = start ? (end ? `${fmtTime(start)} – ${fmtTime(end)}` : fmtTime(start)) : "Time TBD";
    try {
      await scheduleMeeting({
        group_id: group!.id, title: title.trim(), date_label: longDate(chosen),
        time_label: timeLabel, avail_label: availLabel, y, m, d, notes, members: memberNames,
      });
      router.push("/dashboard/calendar");
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  return (
    <section className="screen">
      <div className="flow-wrap" style={{ maxWidth: 860 }}>
        <div className="flow-card">
          <button className="back-arrow" onClick={() => router.push("/dashboard/groups")} aria-label="Back to groups"><Icon name="arrow-left" size={20} strokeWidth={2.2} /></button>
          <h1 style={{ marginTop: -34, paddingLeft: 44 }}>Schedule a Meeting</h1>
          <p className="sub" style={{ paddingLeft: 44 }}>Pick from the times your group overlaps, then confirm the details.</p>

          <div style={{ paddingLeft: 44 }}>
            <div className="group-select-row">
              <label className="f-label" htmlFor="mGroup" style={{ margin: 0 }}>Group</label>
              <select id="mGroup" className="f-input" value={groupId ?? ""} onChange={(e) => { setGroupId(+e.target.value); setChosen(null); }}>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>

            <label className="f-label" htmlFor="mTitle">Meeting title</label>
            <input id="mTitle" className="f-input" style={{ maxWidth: 480, marginBottom: 20 }} placeholder="e.g. Research sync" value={title} onChange={(e) => setTitle(e.target.value)} />

            <div className="analysis-grid" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(240px,300px)" }}>
              <div>
                <div className="f-label">Pick a date <span style={{ fontWeight: 500, color: "var(--text-2)" }}>— greener = more members free</span></div>
                <MiniMonth weekStart={user.week_start} selected={chosen ? [chosen] : []} onToggle={(iso) => { setChosen(iso); setErr(""); }} counts={counts} total={total} />
              </div>
              <div>
                <div className="f-label">Best times</div>
                {best.length === 0 && <p className="empty-note" style={{ padding: "14px 0", textAlign: "left" }}>No availability marked yet. Ask members to set theirs, or just pick any date.</p>}
                <div className="best-chips" style={{ flexDirection: "column" }}>
                  {best.map((b) => (
                    <button key={b.date} type="button" className={`best-chip ${chosen === b.date ? "sel" : ""}`} onClick={() => { setChosen(b.date); setErr(""); }}>
                      {shortDate(b.date)}
                      <span className="c">{b.count}/{total} available</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="group-select-row" style={{ marginTop: 20 }}>
              <label className="f-label" htmlFor="mStart" style={{ margin: 0 }}>Time</label>
              <input id="mStart" className="f-input" type="time" aria-label="Start time" value={start} onChange={(e) => setStart(e.target.value)} />
              <span style={{ color: "var(--text-2)" }}>to</span>
              <input className="f-input" type="time" aria-label="End time" value={end} onChange={(e) => setEnd(e.target.value)} />
            </div>

            {chosen && (
              <div className="cf-box" style={{ marginTop: 20 }}>
                <div className="cf-row"><Icon name="calendar" size={17} /><span>{shortDate(chosen)}{start && ` · ${fmtTime(start)}${end ? ` – ${fmtTime(end)}` : ""}`}</span></div>
                {availLabel && <div className="cf-row"><Icon name="users" size={17} /><span>{availLabel}</span></div>}
                <div className="cf-members">
                  <div className="lbl">Members</div>
                  <div className="mrow">
                    {memberNames.map((n) => (
                      <span className="cf-m" key={n}><Pav name={n} size="lg" /><span>{n}</span></span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div style={{ marginTop: 20 }}>
              <label className="f-label" htmlFor="notes">Notes (optional)</label>
              <textarea id="notes" className="notes-area" placeholder="Agenda or notes for the meeting..." value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            {err && <p className="field-err" style={{ marginTop: 12 }}>{err}</p>}
            <div className="cf-actions">
              <button className="btn btn-ghost" onClick={() => router.push("/dashboard/groups")}>Cancel</button>
              <button className="btn btn-primary" onClick={confirm} disabled={busy}>{busy ? "Scheduling…" : "Schedule Meeting"}</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function MeetingFlowPage() {
  return (
    <Suspense fallback={<section className="screen" />}>
      <MeetingFlowInner />
    </Suspense>
  );
}
