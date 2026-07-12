"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { Icon, Pav } from "@/components/ui";
import { PEOPLE } from "@/lib/people";
import type { Group } from "@/lib/types";

export default function GroupsPage() {
  const { groups, meetings, addGroup, deleteGroup } = useApp();
  const router = useRouter();
  const [openMembers, setOpenMembers] = useState<number | null>(null);
  const [menu, setMenu] = useState<number | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [confirmDel, setConfirmDel] = useState<Group | null>(null);
  const menuWrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (menuWrap.current && !menuWrap.current.contains(e.target as Node)) setMenu(null); };
    document.addEventListener("click", h);
    return () => document.removeEventListener("click", h);
  }, []);

  const primary = meetings[0];
  const schedule = (id: number) => router.push(`/dashboard/meetings/new?group=${id}`);

  return (
    <section className="screen" aria-labelledby="groups-title">
      <div className="page-head">
        <div>
          <h1 id="groups-title" tabIndex={-1}>Groups</h1>
          <p className="sub">Your study and project groups.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Icon name="plus" size={15} strokeWidth={2.5} /> Create Group
        </button>
      </div>

      <div className="groups-grid" ref={menuWrap}>
        {groups.length === 0 && <div className="empty-note">No groups yet — create one to get started.</div>}
        {groups.map((g) => (
          <div className="card card-pad group-card" key={g.id}>
            <span className="menu-anchor">
              <button className="group-kebab" aria-label={`Options for ${g.name}`} aria-expanded={menu === g.id} onClick={() => setMenu(menu === g.id ? null : g.id)}>
                <Icon name="kebab" size={16} />
              </button>
              {menu === g.id && (
                <div className="menu" role="menu">
                  <button role="menuitem" onClick={() => { setMenu(null); schedule(g.id); }}>Schedule meeting</button>
                  <button role="menuitem" onClick={() => { setMenu(null); setOpenMembers(openMembers === g.id ? null : g.id); }}>View members</button>
                  <div className="sep" />
                  <button className="danger" role="menuitem" onClick={() => { setMenu(null); setConfirmDel(g); }}>Delete group</button>
                </div>
              )}
            </span>

            <div>
              <div className="gname">{g.name}</div>
              <div className="gdesc">{g.description}</div>
            </div>
            <span className="pav-stack">{g.members.map((m) => <Pav key={m.member_key} name={m.name} size="sm" />)}</span>
            <div className="gmeta">
              <Icon name="users" size={14} /> {g.members.length} members
              {primary && primary.group_id === g.id && (
                <>&nbsp;·&nbsp;<Icon name="clock" size={14} /> Next: {primary.date_label.replace(/,\s*\d{4}$/, "")}</>
              )}
            </div>
            <div className="group-actions">
              <button className="btn btn-primary btn-sm" onClick={() => schedule(g.id)}>Schedule Meeting</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setOpenMembers(openMembers === g.id ? null : g.id)}>Members</button>
            </div>
            {openMembers === g.id && (
              <div className="gmembers">
                {g.members.map((m) => (
                  <span className="gmember" key={m.member_key}>
                    <Pav name={m.name} size="sm" />{m.name}{m.is_self && <span className="you">(You)</span>}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {showCreate && <CreateGroupModal onClose={() => setShowCreate(false)} onCreate={addGroup} />}
      {confirmDel && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setConfirmDel(null); }}>
          <div className="modal" role="dialog" aria-modal="true">
            <h2>Delete “{confirmDel.name}”?</h2>
            <p className="msub">This removes the group from your list. Members keep their own schedules.</p>
            <div className="modal-actions">
              <button className="btn btn-ghost btn-sm" onClick={() => setConfirmDel(null)}>Cancel</button>
              <button className="btn btn-danger btn-sm" onClick={() => { deleteGroup(confirmDel.id); setConfirmDel(null); }}>Delete group</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function CreateGroupModal({ onClose, onCreate }: { onClose: () => void; onCreate: (n: string, d: string, keys: string[]) => Promise<void> }) {
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const toggle = (k: string) => setPicked((p) => { const n = new Set(p); n.has(k) ? n.delete(k) : n.add(k); return n; });

  async function create() {
    if (!name.trim()) { setErr("Please give the group a name."); return; }
    if (picked.size === 0) { setErr("Pick at least one member besides you."); return; }
    setBusy(true);
    try { await onCreate(name, desc, [...picked]); onClose(); }
    catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  return (
    <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true">
        <h2>Create Group</h2>
        <p className="msub">Name your group and pick members — you&apos;re included automatically.</p>
        <label className="f-label" htmlFor="mgName">Group name</label>
        <input id="mgName" className="f-input" style={{ marginBottom: 14 }} placeholder="e.g. Thesis Writing Circle" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        <label className="f-label" htmlFor="mgDesc">Description</label>
        <input id="mgDesc" className="f-input" style={{ marginBottom: 16 }} placeholder="e.g. TECHNO100 · Research" value={desc} onChange={(e) => setDesc(e.target.value)} />
        <div className="f-label">Members</div>
        <div className="member-list" style={{ marginBottom: 4 }}>
          {Object.entries(PEOPLE).map(([key, p]) => (
            <label className="member-row" key={key}>
              <input type="checkbox" checked={picked.has(key)} onChange={() => toggle(key)} />
              <Pav name={p.name} /><span className="nm">{p.name}</span>
            </label>
          ))}
        </div>
        {err && <p className="field-err">{err}</p>}
        <div className="modal-actions">
          <button className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary btn-sm" onClick={create} disabled={busy}>Create group</button>
        </div>
      </div>
    </div>
  );
}
