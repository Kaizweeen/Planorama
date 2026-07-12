"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "./AppProvider";
import { Icon, initials } from "./ui";
import { api } from "@/lib/api";

type Result = { t: string; s: string; group: string; icon: "calendar" | "check-square" | "users" | "chevron-right"; href: string };

export default function Topbar() {
  const { user, tasks, groups, meetings, unreadCount, setSidebarOpen } = useApp();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setOpen(false);
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("click", h);
    return () => document.removeEventListener("click", h);
  }, []);

  const index = useMemo<Result[]>(() => {
    const list: Result[] = [];
    meetings.forEach((m) => list.push({ t: m.title, s: `${m.date_label} · ${m.time_label}`, group: "Meetings", icon: "calendar", href: "/dashboard/calendar" }));
    tasks.forEach((t) => list.push({ t: t.title, s: `Task · ${t.due_label}${t.completed ? " · done" : ""}`, group: "Tasks", icon: "check-square", href: "/dashboard/tasks" }));
    groups.forEach((g) => list.push({ t: g.name, s: `Group · ${g.members.length} members`, group: "Groups", icon: "users", href: "/dashboard/groups" }));
    (["dashboard", "calendar", "groups", "tasks", "notifications", "settings"] as const).forEach((sc) =>
      list.push({ t: sc[0].toUpperCase() + sc.slice(1), s: "Go to screen", group: "Screens", icon: "chevron-right", href: sc === "dashboard" ? "/dashboard" : `/dashboard/${sc}` }));
    return list;
  }, [tasks, groups, meetings]);

  const results = useMemo(() => {
    const ql = q.trim().toLowerCase();
    if (!ql) return [];
    return index.filter((r) => r.t.toLowerCase().includes(ql) || r.s.toLowerCase().includes(ql)).slice(0, 8);
  }, [q, index]);

  function pick(r: Result | undefined) {
    if (!r) return;
    setQ(""); setOpen(false);
    router.push(r.href);
  }

  async function logout() {
    await api("/api/auth/logout", "POST");
    router.push("/login");
    router.refresh();
  }

  let lastGroup = "";
  const first = user.full_name.split(" ")[0];

  return (
    <header className="topbar">
      <button className="hamburger" aria-label="Open navigation" onClick={() => setSidebarOpen(true)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
      </button>

      <div className="search-wrap" ref={searchRef}>
        <label className="search">
          <Icon name="search" size={16} strokeWidth={2.2} />
          <input
            type="search" placeholder="Search events, tasks, or groups..." aria-label="Search Planorama"
            value={q} autoComplete="off"
            onChange={(e) => { setQ(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => { if (e.key === "Enter") pick(results[0]); if (e.key === "Escape") setOpen(false); }}
          />
        </label>
        {open && q.trim() && (
          <div className="search-drop" role="listbox">
            {results.length === 0 ? (
              <div className="sd-empty">No results for “{q}”</div>
            ) : (
              results.map((r, i) => {
                const showGroup = r.group !== lastGroup;
                lastGroup = r.group;
                return (
                  <div key={i}>
                    {showGroup && <div className="sd-group">{r.group}</div>}
                    <button className="sd-item" role="option" onClick={() => pick(r)}>
                      <span className="ic"><Icon name={r.icon} size={15} /></span>
                      <span><div className="t">{r.t}</div><div className="s">{r.s}</div></span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      <div className="topbar-right">
        <Link className="bell-btn" href="/dashboard/notifications" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}>
          <Icon name="bell" size={19} />
          {unreadCount > 0 && <span className="bell-badge" aria-hidden="true">{unreadCount}</span>}
        </Link>
        <span className="menu-anchor" ref={menuRef}>
          <button className="topbar-user" aria-label="Account menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            <span className="pav" style={{ width: 34, height: 34 }} data-init={initials(user.full_name)} aria-hidden="true" />
            <span className="hi">Hi, {first}!</span>
            <Icon name="chevron-down" size={15} strokeWidth={2.4} />
          </button>
          {menu && (
            <div className="menu" role="menu">
              <Link href="/dashboard/settings" role="menuitem" onClick={() => setMenu(false)}><Icon name="user" size={15} />View Profile</Link>
              <Link href="/dashboard/settings" role="menuitem" onClick={() => setMenu(false)}><Icon name="gear" size={15} />Settings</Link>
              <div className="sep" />
              <button className="danger" role="menuitem" onClick={logout}><Icon name="logout" size={15} />Log out</button>
            </div>
          )}
        </span>
      </div>
    </header>
  );
}
