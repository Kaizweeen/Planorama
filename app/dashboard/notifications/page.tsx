"use client";

import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/ui";

const TONE: Record<string, string> = {
  green: "var(--green)", purple: "var(--primary-mid)", red: "var(--red)", blue: "var(--blue)", amber: "var(--amber)",
};
const ICON: Record<string, "check" | "spark" | "alert" | "calendar" | "clock"> = {
  check: "check", spark: "spark", alert: "alert", cal: "calendar", clock: "clock",
};

export default function NotificationsPage() {
  const { notifications, unreadCount, markNotifRead, markAllRead } = useApp();

  return (
    <section className="screen" aria-labelledby="notif-title">
      <div className="page-head">
        <div>
          <h1 id="notif-title" tabIndex={-1}>Notifications</h1>
          <p className="sub">{unreadCount ? `You have ${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}.` : "You're all caught up!"}</p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={markAllRead} disabled={unreadCount === 0}>Mark all as read</button>
      </div>

      <div className="notif-list" style={{ maxWidth: 720 }}>
        {notifications.length === 0 && <div className="empty-note">No notifications yet.</div>}
        {notifications.map((n) => (
          <button key={n.id} className={`notif ${n.unread ? "unread" : ""}`} onClick={() => n.unread && markNotifRead(n.id)} aria-label={`${n.text}${n.unread ? " (unread)" : ""}`}>
            <span className="nic" style={{ background: TONE[n.tone] ?? TONE.purple }}>
              <Icon name={ICON[n.icon] ?? "spark"} size={16} strokeWidth={2.3} />
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <div className="nt">{n.text}</div>
              <div className="nm2">{n.ago}</div>
            </span>
            {n.unread && <span className="undot" aria-hidden="true" />}
          </button>
        ))}
      </div>
    </section>
  );
}
