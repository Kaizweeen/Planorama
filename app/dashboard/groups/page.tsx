"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { Icon, Pav } from "@/components/ui";
import MiniMonth from "@/components/MiniMonth";
import { fromISO, MON, DOWS, dowOf, today, toISO } from "@/lib/dates";
import type { Group, AvailDay } from "@/lib/types";

const shortDate = (iso: string) => { const { y, m, d } = fromISO(iso); return `${DOWS[dowOf(y, m, d)]}, ${MON[m].slice(0, 3)} ${d}`; };

function futureBest(g: Group): AvailDay[] {
  const t = today(); const iso = toISO(t.y, t.m, t.d);
  return [...g.avail].filter((a) => a.date >= iso).sort((a, b) => b.count - a.count || a.date.localeCompare(b.date));
}

export default function GroupsPage() {
  const { groups, leaveGroup, toast } = useApp();
  const router = useRouter();
  const [openMembers, setOpenMembers] = useState<number | null>(null);
  const [menu, setMenu] = useState<number | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [availFor, setAvailFor] = useState<Group | null>(null);
  const [confirmDel, setConfirmDel] = useState<Group | null>(null);
  const menuWrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (menuWrap.current && !menuWrap.current.contains(e.target as Node)) setMenu(null); };
    document.addEventListener("click", h);
    return () => document.removeEventListener("click", h);
  }, []);

  const schedule = (id: number) => router.push(`/dashboard/meetings/new?group=${id}`);
  function copyCode(code: string) {
    navigator.clipboard?.writeText(code).then(() => toast(`Code ${code} copied ✓`)).catch(() => toast(`Code: ${code}`));
  }

  return (
    <section className="screen" aria-labelledby="groups-title">
      <div className="page-head">
        <div>
          <h1 id="groups-title" tabIndex={-1}>Groups</h1>
          <p className="sub">Create a group and share its code, or join one.</p>
        </div>
        <div className="filters">
          <button className="btn btn-ghost" onClick={() => setShowJoin(true)}>
            <Icon name="plus" size={15} strokeWidth={2.5} /> Join Group
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <Icon name="plus" size={15} strokeWidth={2.5} /> Create Group
          </button>
        </div>
      </div>

      <div className="groups-grid" ref={menuWrap}>
        {groups.length === 0 && <div className="empty-note">No groups yet — create one and share the code, or join with a code.</div>}
        {groups.map((g) => {
          const best = futureBest(g);
          const top = best[0];
          return (
            <div className="card card-pad group-card" key={g.id}>
              <span className="menu-anchor">
                <button className="group-kebab" aria-label={`Options for ${g.name}`} aria-expanded={menu === g.id} onClick={() => setMenu(menu === g.id ? null : g.id)}>
                  <Icon name="kebab" size={16} />
                </button>
                {menu === g.id && (
                  <div className="menu" role="menu">
                    <button role="menuitem" onClick={() => { setMenu(null); setAvailFor(g); }}>Set my availability</button>
                    <button role="menuitem" onClick={() => { setMenu(null); schedule(g.id); }}>Schedule meeting</button>
                    <button role="menuitem" onClick={() => { setMenu(null); setOpenMembers(openMembers === g.id ? null : g.id); }}>View members</button>
                    <div className="sep" />
                    <button className="danger" role="menuitem" onClick={() => { setMenu(null); setConfirmDel(g); }}>{g.is_owner ? "Delete group" : "Leave group"}</button>
                  </div>
                )}
              </span>

              <div>
                <div className="gname">{g.name}</div>
                <div className="gdesc">{g.description || "Study group"}</div>
              </div>

              <span className="pav-stack">{g.members.map((m) => <Pav key={m.user_id} name={m.name} src={m.avatar_url} size="sm" />)}</span>
              <div className="gmeta">
                <Icon name="users" size={14} /> {g.members.length} member{g.members.length === 1 ? "" : "s"}
              </div>

              <div className="code-box">
                <span><span className="lbl">Join code</span><div className="code">{g.join_code}</div></span>
                <button className="copy" aria-label="Copy join code" onClick={() => copyCode(g.join_code)}><Icon name="check-square" size={16} /></button>
              </div>

              <div className="gbest">
                <Icon name="star" size={14} />
                {top ? <span className="hot">Best: {shortDate(top.date)} · {top.count}/{g.members.length} free</span> : <span>No availability marked yet</span>}
              </div>

              <div className="group-actions">
                <button className="btn btn-primary btn-sm" onClick={() => schedule(g.id)}>Schedule Meeting</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setAvailFor(g)}>My Availability</button>
              </div>

              {openMembers === g.id && (
                <div className="gmembers">
                  {g.members.map((m) => (
                    <span className="gmember" key={m.user_id}>
                      <Pav name={m.name} src={m.avatar_url} size="sm" />{m.name}
                      {m.is_owner && <span className="you">· owner</span>}
                      {m.is_self && <span className="you">(You)</span>}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showCreate && <CreateGroupModal onClose={() => setShowCreate(false)} />}
      {showJoin && <JoinGroupModal onClose={() => setShowJoin(false)} />}
      {availFor && <AvailabilityModal group={availFor} onClose={() => setAvailFor(null)} />}
      {confirmDel && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setConfirmDel(null); }}>
          <div className="modal" role="dialog" aria-modal="true">
            <h2>{confirmDel.is_owner ? `Delete “${confirmDel.name}”?` : `Leave “${confirmDel.name}”?`}</h2>
            <p className="msub">{confirmDel.is_owner ? "This deletes the group for everyone, including its tasks and meetings." : "You'll stop seeing this group's tasks and meetings."}</p>
            <div className="modal-actions">
              <button className="btn btn-ghost btn-sm" onClick={() => setConfirmDel(null)}>Cancel</button>
              <button className="btn btn-danger btn-sm" onClick={() => { leaveGroup(confirmDel); setConfirmDel(null); }}>{confirmDel.is_owner ? "Delete group" : "Leave group"}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// ---------- Create ----------
function CreateGroupModal({ onClose }: { onClose: () => void }) {
  const { user, createGroup } = useApp();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [dates, setDates] = useState<string[]>([]);
  const [created, setCreated] = useState<Group | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const toggle = (iso: string) => setDates((p) => (p.includes(iso) ? p.filter((d) => d !== iso) : [...p, iso]));

  async function submit() {
    if (!name.trim()) { setErr("Please give the group a name."); return; }
    setBusy(true);
    try { setCreated(await createGroup(name, desc, dates)); }
    catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  return (
    <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true">
        {created ? (
          <>
            <h2>Group created 🎉</h2>
            <p className="msub">Share this code so others can join “{created.name}”.</p>
            <div className="code-box" style={{ marginBottom: 18 }}>
              <span><span className="lbl">Join code</span><div className="code">{created.join_code}</div></span>
              <button className="copy" aria-label="Copy join code" onClick={() => navigator.clipboard?.writeText(created.join_code)}><Icon name="check-square" size={16} /></button>
            </div>
            <div className="modal-actions"><button className="btn btn-primary btn-sm" onClick={onClose}>Done</button></div>
          </>
        ) : (
          <>
            <h2>Create Group</h2>
            <p className="msub">Name your group, then mark the dates you&apos;re free. We&apos;ll generate a code for others to join.</p>
            <label className="f-label" htmlFor="mgName">Group name</label>
            <input id="mgName" className="f-input" style={{ marginBottom: 14 }} placeholder="e.g. Thesis Writing Circle" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
            <label className="f-label" htmlFor="mgDesc">Description</label>
            <input id="mgDesc" className="f-input" style={{ marginBottom: 16 }} placeholder="e.g. TECHNO100 · Research" value={desc} onChange={(e) => setDesc(e.target.value)} />
            <div className="f-label">Your availability <span style={{ fontWeight: 500, color: "var(--text-2)" }}>— tap the dates you&apos;re free</span></div>
            <MiniMonth weekStart={user.week_start} selected={dates} onToggle={toggle} />
            {err && <p className="field-err" style={{ marginTop: 12 }}>{err}</p>}
            <div className="modal-actions">
              <button className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
              <button className="btn btn-primary btn-sm" onClick={submit} disabled={busy}>Create group</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ---------- Join ----------
function JoinGroupModal({ onClose }: { onClose: () => void }) {
  const { user, joinGroup } = useApp();
  const [code, setCode] = useState("");
  const [dates, setDates] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const toggle = (iso: string) => setDates((p) => (p.includes(iso) ? p.filter((d) => d !== iso) : [...p, iso]));

  async function submit() {
    if (!code.trim()) { setErr("Enter the group code."); return; }
    setBusy(true);
    try { await joinGroup(code.trim(), dates); onClose(); }
    catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  return (
    <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true">
        <h2>Join Group</h2>
        <p className="msub">Enter the code you were given, then mark the dates you&apos;re free.</p>
        <label className="f-label" htmlFor="jgCode">Group code</label>
        <input id="jgCode" className="f-input" style={{ marginBottom: 16, letterSpacing: ".12em", fontWeight: 700 }} placeholder="e.g. K7Q2MP" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoFocus />
        <div className="f-label">Your availability <span style={{ fontWeight: 500, color: "var(--text-2)" }}>— tap the dates you&apos;re free</span></div>
        <MiniMonth weekStart={user.week_start} selected={dates} onToggle={toggle} />
        {err && <p className="field-err" style={{ marginTop: 12 }}>{err}</p>}
        <div className="modal-actions">
          <button className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary btn-sm" onClick={submit} disabled={busy}>Join group</button>
        </div>
      </div>
    </div>
  );
}

// ---------- Set availability ----------
function AvailabilityModal({ group, onClose }: { group: Group; onClose: () => void }) {
  const { user, updateAvailability } = useApp();
  const [dates, setDates] = useState<string[]>(group.my_dates);
  const [busy, setBusy] = useState(false);

  const counts = useMemo(() => Object.fromEntries(group.avail.map((a) => [a.date, a.count])), [group.avail]);
  const toggle = (iso: string) => setDates((p) => (p.includes(iso) ? p.filter((d) => d !== iso) : [...p, iso]));

  async function save() {
    setBusy(true);
    try { await updateAvailability(group.id, dates); onClose(); }
    catch { setBusy(false); }
  }

  return (
    <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true">
        <h2>My availability · {group.name}</h2>
        <p className="msub">Tap the dates you&apos;re free. Greener days are when more members overlap.</p>
        <MiniMonth weekStart={user.week_start} selected={dates} onToggle={toggle} counts={counts} total={group.members.length} />
        <div className="avhint">
          <span className="k"><span className="sw" style={{ background: "var(--primary)" }} /> You&apos;re free</span>
          <span className="k"><span className="sw" style={{ background: "var(--green)" }} /> Most members free</span>
        </div>
        <div className="modal-actions">
          <button className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary btn-sm" onClick={save} disabled={busy}>Save availability</button>
        </div>
      </div>
    </div>
  );
}
