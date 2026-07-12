"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "./AppProvider";
import { Icon, initials } from "./ui";
import { api } from "@/lib/api";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "home", exact: true },
  { href: "/dashboard/calendar", label: "Calendar", icon: "calendar" },
  { href: "/dashboard/groups", label: "Groups", icon: "users" },
  { href: "/dashboard/tasks", label: "Tasks", icon: "check-square" },
  { href: "/dashboard/notifications", label: "Notifications", icon: "bell" },
  { href: "/dashboard/settings", label: "Settings", icon: "gear" },
] as const;

export default function Sidebar() {
  const { user, unreadCount, sidebarOpen, setSidebarOpen } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("click", h);
    return () => document.removeEventListener("click", h);
  }, []);

  async function logout() {
    await api("/api/auth/logout", "POST");
    router.push("/login");
    router.refresh();
  }

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  return (
    <aside className={`sidebar ${sidebarOpen ? "open" : ""}`} aria-label="Primary">
      <div className="side-brand">
        <span className="brand-mark sm" aria-hidden="true"><Icon name="calendar" size={19} strokeWidth={2.1} /></span>
        <span>
          <div className="name">Planorama</div>
          <div className="tag">Plan smarter. Meet better.</div>
        </span>
      </div>

      <nav className="nav" aria-label="Main navigation">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className={`nav-item ${isActive(n.href, "exact" in n && n.exact) ? "active" : ""}`}
            onClick={() => setSidebarOpen(false)}
          >
            <Icon name={n.icon} />
            {n.label}
            {n.label === "Notifications" && unreadCount > 0 && (
              <span className="nav-count" aria-label={`${unreadCount} unread`}>{unreadCount}</span>
            )}
          </Link>
        ))}
      </nav>

      <div className="side-illus-card">
        <p>Stay on track,<br />achieve more.</p>
        <svg viewBox="0 0 180 110" style={{ width: "100%", display: "block" }} aria-hidden="true">
          <ellipse cx="90" cy="100" rx="70" ry="10" fill="#E4DCF6" />
          <rect x="98" y="18" width="62" height="66" rx="10" fill="#EDE7FB" stroke="#C9B8F0" strokeWidth="2.5" />
          <rect x="98" y="18" width="62" height="16" rx="8" fill="#7C3AED" />
          <g fill="#D8CCF4"><rect x="107" y="42" width="12" height="10" rx="3" /><rect x="123" y="42" width="12" height="10" rx="3" fill="#7C3AED" /><rect x="139" y="42" width="12" height="10" rx="3" /><rect x="107" y="58" width="12" height="10" rx="3" fill="#A78BFA" /><rect x="123" y="58" width="12" height="10" rx="3" /><rect x="139" y="58" width="12" height="10" rx="3" /></g>
          <path d="m126 44 3 4 5-6" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M30 100c0-16 12-25 24-25s24 9 24 25z" fill="#7C3AED" />
          <circle cx="54" cy="60" r="14" fill="#F3D4C2" />
          <path d="M40 58c0-9 6-15 14-15s14 6 14 15c0 0-4-5-14-5s-14 5-14 5z" fill="#2B2140" />
          <rect x="38" y="82" width="32" height="16" rx="4" fill="#4C3A6B" />
        </svg>
      </div>

      <div className="side-profile">
        <span className="pav" data-init={initials(user.full_name)} aria-hidden="true" />
        <span>
          <div className="nm">{user.full_name}</div>
          <Link className="link" href="/dashboard/settings" onClick={() => setSidebarOpen(false)}>View Profile</Link>
        </span>
        <span className="menu-anchor" ref={menuRef}>
          <button className="kebab" aria-label="Profile options" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            <Icon name="kebab" size={16} />
          </button>
          {menu && (
            <div className="menu" role="menu" style={{ bottom: "100%", top: "auto", marginBottom: 8 }}>
              <Link href="/dashboard/settings" role="menuitem" onClick={() => { setMenu(false); setSidebarOpen(false); }}><Icon name="user" size={15} />View Profile</Link>
              <Link href="/dashboard/settings" role="menuitem" onClick={() => { setMenu(false); setSidebarOpen(false); }}><Icon name="gear" size={15} />Settings</Link>
              <div className="sep" />
              <button className="danger" role="menuitem" onClick={logout}><Icon name="logout" size={15} />Log out</button>
            </div>
          )}
        </span>
      </div>
    </aside>
  );
}
