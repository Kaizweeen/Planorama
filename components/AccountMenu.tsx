"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "./AppProvider";
import { Icon, Pav } from "./ui";
import { api } from "@/lib/api";

const ITEMS = [
  { href: "/dashboard/settings", icon: "user", label: "View profile", note: "Name, course & photo" },
  { href: "/dashboard/settings", icon: "camera", label: "Change photo", note: "Upload a new picture" },
  { href: "/dashboard/settings", icon: "gear", label: "Settings", note: "Week start & notifications" },
] as const;

// The dropdown behind the avatar in the topbar and the kebab in the sidebar.
// `up` flips it above the trigger (the sidebar sits at the bottom of the page).
export default function AccountMenu({ up = false, onClose }: { up?: boolean; onClose: () => void }) {
  const { user } = useApp();
  const router = useRouter();

  async function logout() {
    onClose();
    await api("/api/auth/logout", "POST");
    router.push("/login");
    router.refresh();
  }

  return (
    <div className={`menu ${up ? "up" : ""}`.trim()} role="menu" aria-label="Account">
      <Link className="menu-head" href="/dashboard/settings" role="menuitem" onClick={onClose}>
        <Pav name={user.full_name} src={user.avatar_url} size="lg" decorative />
        <span className="mh-id">
          <span className="nm">{user.full_name}</span>
          <span className="em">{user.email}</span>
        </span>
      </Link>

      <div className="menu-list">
        {ITEMS.map((it) => (
          <Link key={it.label} href={it.href} role="menuitem" onClick={onClose}>
            <span className="mi-ic"><Icon name={it.icon} size={16} /></span>
            <span className="mi-tx"><span className="l">{it.label}</span><span className="n">{it.note}</span></span>
          </Link>
        ))}
        <div className="sep" />
        <button className="danger" role="menuitem" onClick={logout}>
          <span className="mi-ic"><Icon name="logout" size={16} /></span>
          <span className="mi-tx"><span className="l">Log out</span></span>
        </button>
      </div>
    </div>
  );
}
