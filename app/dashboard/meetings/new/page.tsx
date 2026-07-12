"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { Icon, Pav } from "@/components/ui";
import { BASE_AVAIL, MDAYS, COL_META, SLIDE_SUGGESTIONS, type Avail } from "@/lib/deck";

const CYCLE: Record<Avail, Avail> = { a: "p", p: "b", b: "n", n: "a" };
const GLYPH: Record<Avail, "check" | "x" | "tilde" | "dash"> = { a: "check", b: "x", p: "tilde", n: "dash" };
const LABEL: Record<Avail, string> = { a: "Available", p: "Partial", b: "Busy", n: "No data" };

function genAvail(key: string): Avail[] {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) & 0xffff;
  const pool: Avail[] = ["a", "a", "p", "b", "a"];
  return [...Array(5)].map((_, i) => pool[(h >> i) % 5]);
}

interface Suggestion { rank: string; d: string; t: string; a: string; date: string; avail: string; day: number; perfect: boolean; }

function MeetingFlowInner() {
  const { groups, scheduleMeeting } = useApp();
  const router = useRouter();
  const sp = useSearchParams();

  const initialGroup = (() => {
    const q = sp.get("group");
    const found = q ? groups.find((g) => g.id === +q) : null;
    return found ?? groups[0] ?? null;
  })();

  const [step, setStep] = useState<"create" | "analysis" | "confirm">("create");
  const [groupId, setGroupId] = useState<number | null>(initialGroup?.id ?? null);
  const group = groups.find((g) => g.id === groupId) ?? null;

  const [title, setTitle] = useState("Research Project Meeting");
  const [checked, setChecked] = useState<string[]>(() => initialGroup?.members.map((m) => m.member_key) ?? []);
  const [avail, setAvail] = useState<Record<string, Avail[]>>({});
  const [edited, setEdited] = useState(false);
  const [chosen, setChosen] = useState<Suggestion | null>(null);
  const [notes, setNotes] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  function availFor(key: string): Avail[] {
    return avail[key] ?? BASE_AVAIL[key] ?? genAvail(key);
  }
  function setGroup(id: number) {
    setGroupId(id);
    const g = groups.find((x) => x.id === id);
    setChecked(g?.members.map((m) => m.member_key) ?? []);
    setEdited(false);
    setAvail({});
    setErr("");
  }
  function toggleMember(key: string, isSelf: boolean) {
    if (isSelf) return;
    setChecked((prev) => {
      const has = prev.includes(key);
      if (has && prev.length <= 2) { setErr("Keep at least 2 members (including you) to analyze availability."); return prev; }
      setErr("");
      return has ? prev.filter((k) => k !== key) : [...prev, key];
    });
  }
  // Order members: keep the group's member order, filtered to checked.
  const orderedMembers = useMemo(
    () => (group?.members ?? []).filter((m) => checked.includes(m.member_key)),
    [group, checked]
  );

  function clickCell(key: string, col: number) {
    setAvail((prev) => {
      const base = prev[key] ?? BASE_AVAIL[key] ?? genAvail(key);
      const arr = [...base];
      arr[col] = CYCLE[arr[col]];
      return { ...prev, [key]: arr };
    });
    setEdited(true);
  }

  const slideMode = !edited && checked.length === 4 && ["EJ", "JS", "SW", "MB"].every((k) => checked.includes(k));

  const suggestions = useMemo<Suggestion[]>(() => {
    if (slideMode) return SLIDE_SUGGESTIONS;
    const N = checked.length;
    return MDAYS.map((_, c) => {
      let a = 0, p = 0;
      checked.forEach((k) => { const v = availFor(k)[c]; if (v === "a") a++; else if (v === "p") p++; });
      return { c, a, p, score: a * 2 + p };
    })
      .sort((x, y) => y.score - x.score || y.a - x.a || x.c - y.c)
      .slice(0, 3)
      .map((s) => ({
        rank: s.a === N ? "rank-green" : "rank-orange",
        d: COL_META[s.c].d, t: COL_META[s.c].t, a: `${s.a}/${N} members`,
        date: COL_META[s.c].date, avail: `${s.a}/${N} members available`, day: COL_META[s.c].day, perfect: s.a === N,
      }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slideMode, checked, avail, edited]);

  const perfectCount = slideMode ? 2 : suggestions.filter((s) => s.perfect).length;

  async function confirmSchedule() {
    if (!chosen || busy) return;
    setBusy(true);
    try {
      await scheduleMeeting({
        group_id: groupId, title: title.trim() || "Group Meeting",
        date_label: chosen.date, time_label: chosen.t, avail_label: chosen.avail,
        y: 2026, m: 5, d: chosen.day, notes, members: checked,
      });
      router.push("/dashboard/calendar");
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  if (!group) {
    return <section className="screen"><div className="flow-wrap"><div className="flow-card"><p className="empty-note">Create a group first, then schedule a meeting.</p></div></div></section>;
  }

  // ---------------- CREATE ----------------
  if (step === "create") {
    return (
      <section className="screen">
        <div className="flow-wrap">
          <div className="flow-card">
            <button className="back-arrow" onClick={() => router.push("/dashboard")} aria-label="Back to dashboard"><Icon name="arrow-left" size={20} strokeWidth={2.2} /></button>
            <h1 style={{ marginTop: -40, paddingLeft: 44 }}>Create Group Meeting</h1>
            <p className="sub" style={{ paddingLeft: 44 }}>Invite your group members and let us find the best time!</p>
            <div style={{ paddingLeft: 44 }}>
              <label className="f-label" htmlFor="mTitle">Meeting Title</label>
              <input id="mTitle" className="f-input" style={{ maxWidth: 480, marginBottom: 22 }} value={title} onChange={(e) => setTitle(e.target.value)} />

              <div className="group-select-row">
                <label className="f-label" htmlFor="mGroup" style={{ margin: 0 }}>Group</label>
                <select id="mGroup" className="f-input" value={groupId ?? ""} onChange={(e) => setGroup(+e.target.value)}>
                  {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>

              <div className="f-label">Members</div>
              <div className="member-list">
                {group.members.map((m) => (
                  <label className="member-row" key={m.member_key}>
                    <input type="checkbox" checked={checked.includes(m.member_key)} disabled={m.is_self} onChange={() => toggleMember(m.member_key, m.is_self)} />
                    <Pav name={m.name} /><span className="nm">{m.name}{m.is_self ? " (You)" : ""}</span>
                  </label>
                ))}
              </div>
              {err && <p className="field-err">{err}</p>}
              <button className="btn btn-primary wide-btn" style={{ maxWidth: 490 }} onClick={() => { if (checked.length < 2) { setErr("Keep at least 2 members to analyze availability."); return; } setStep("analysis"); }}>Analyze Availability</button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ---------------- ANALYSIS ----------------
  if (step === "analysis") {
    return (
      <section className="screen">
        <div className="flow-wrap" style={{ maxWidth: 1020 }}>
          <div className="flow-card">
            <button className="back-arrow" onClick={() => setStep("create")} aria-label="Back to create meeting">
              <Icon name="arrow-left" size={20} strokeWidth={2.2} />
              <span style={{ fontFamily: "var(--font-poppins), Poppins, sans-serif", fontWeight: 700, fontSize: 20 }}>Availability Analysis</span>
            </button>
            <p className="anal-intro">We analyzed everyone&apos;s schedules.</p>

            <div className="analysis-grid">
              <div style={{ minWidth: 0, overflowX: "auto" }}>
                <table className="matrix" aria-label="Availability matrix, Monday to Friday">
                  <thead><tr><th></th>{MDAYS.map((d) => <th key={d} scope="col">{d}</th>)}</tr></thead>
                  <tbody>
                    {orderedMembers.map((m) => (
                      <tr key={m.member_key}>
                        <th className="mrow-h" scope="row"><span className="in"><Pav name={m.name} size="sm" />{m.name.split(" ")[0]}</span></th>
                        {availFor(m.member_key).map((v, c) => (
                          <td key={c}>
                            <button className={`mx ${v}`} title={`${m.name} · ${MDAYS[c]}: ${LABEL[v]}`} aria-label={`${m.name}, ${MDAYS[c]}: ${LABEL[v]}. Activate to change.`} onClick={() => clickCell(m.member_key, c)}>
                              <Icon name={GLYPH[v]} size={17} strokeWidth={3.2} />
                            </button>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="legend">
                  <span className="key"><span className="lg-sw" style={{ background: "var(--green)" }}><Icon name="check" size={12} strokeWidth={3.4} /></span>Available</span>
                  <span className="key"><span className="lg-sw" style={{ background: "var(--amber)" }}><Icon name="tilde" size={12} strokeWidth={3.2} /></span>Partial</span>
                  <span className="key"><span className="lg-sw" style={{ background: "var(--red)" }}><Icon name="x" size={12} strokeWidth={3.4} /></span>Busy</span>
                  <span className="key"><span className="lg-sw" style={{ background: "var(--nodata)", color: "var(--nodata-deep)" }}><Icon name="dash" size={12} strokeWidth={3.2} /></span>No Data</span>
                </div>
              </div>

              <div className="bts-card">
                <h2>Best Time Suggestions</h2>
                <div>
                  {suggestions.map((s, i) => (
                    <button className="bts-item" key={i} aria-label={`Choose ${s.d}, ${s.t}, availability ${s.a}`} onClick={() => { setChosen(s); setStep("confirm"); }}>
                      <span className={`bts-rank ${s.rank}`}>{i + 1}</span>
                      <span className="bd">
                        <div className="d">{s.d}</div>
                        <div className="t">{s.t}</div>
                        <div className="a">Availability: {s.a}</div>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="match-banner">
              <Icon name="spark" size={18} />
              <span>{perfectCount > 0 ? <>Planorama found <strong>{perfectCount} perfect match{perfectCount === 1 ? "" : "es"}!</strong></> : <>Planorama ranked <strong>the best available times!</strong></>}</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ---------------- CONFIRM ----------------
  return (
    <section className="screen">
      <div className="flow-wrap">
        <div className="flow-card confirm-card">
          <svg className="confetti" width="150" height="90" viewBox="0 0 150 90" aria-hidden="true">
            <rect x="8" y="26" width="7" height="12" rx="3" fill="#F472B6" transform="rotate(24 11 32)" />
            <rect x="52" y="6" width="7" height="12" rx="3" fill="#FBBF24" transform="rotate(-18 55 12)" />
            <rect x="104" y="18" width="7" height="12" rx="3" fill="#34D399" transform="rotate(40 107 24)" />
            <rect x="132" y="52" width="7" height="12" rx="3" fill="#818CF8" transform="rotate(-30 135 58)" />
            <circle cx="34" cy="62" r="4" fill="#60A5FA" /><circle cx="88" cy="46" r="4" fill="#F472B6" /><circle cx="122" cy="4" r="4" fill="#2EC566" />
          </svg>
          <button className="back-arrow review-line" onClick={() => setStep("analysis")}>
            <Icon name="arrow-left" size={18} strokeWidth={2.2} /> Review and confirm your meeting details.
          </button>

          <div className="cf-box">
            <span className="cf-check" aria-hidden="true"><Icon name="check" size={28} strokeWidth={3} /></span>
            <div className="cf-title">
              <span className="ic"><Icon name="calendar" size={21} /></span>
              <h2>{title.trim() || "Group Meeting"}</h2>
            </div>
            <div className="cf-row"><Icon name="calendar" size={17} /><span>{chosen?.date}</span></div>
            <div className="cf-row"><Icon name="clock" size={17} /><span>{chosen?.t}</span></div>
            <div className="cf-row"><Icon name="users" size={17} /><span>{chosen?.avail}</span></div>
            <div className="cf-members">
              <div className="lbl">Members</div>
              <div className="mrow">
                {orderedMembers.map((m) => {
                  const parts = m.name.split(" ");
                  return (
                    <span className="cf-m" key={m.member_key}>
                      <Pav name={m.name} size="lg" />
                      <span>{parts[0]}<br />{parts.slice(1).join(" ")}{m.is_self && <><br /><span className="yo">(You)</span></>}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          <div style={{ marginTop: 22 }}>
            <label className="f-label" htmlFor="notes">Add Notes (Optional)</label>
            <textarea id="notes" className="notes-area" placeholder="Add agenda or notes for the meeting..." value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          {err && <p className="field-err">{err}</p>}
          <div className="cf-actions">
            <button className="btn btn-ghost" onClick={() => setStep("analysis")}>Back</button>
            <button className="btn btn-primary" onClick={confirmSchedule} disabled={busy}>{busy ? "Scheduling…" : "Schedule Meeting"}</button>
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
