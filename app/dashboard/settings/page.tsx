"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { initials } from "@/components/ui";
import { api } from "@/lib/api";

export default function SettingsPage() {
  const { user, saveProfile, saveSetting, toast } = useApp();
  const router = useRouter();
  const [name, setName] = useState(user.full_name);
  const [email, setEmail] = useState(user.email);
  const [course, setCourse] = useState(user.course);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    try { await saveProfile({ full_name: name, email, course }); }
    catch (err) { toast((err as Error).message); }
    finally { setBusy(false); }
  }

  async function logout() {
    await api("/api/auth/logout", "POST");
    router.push("/login");
    router.refresh();
  }

  return (
    <section className="screen" aria-labelledby="settings-title">
      <div className="page-head">
        <div>
          <h1 id="settings-title" tabIndex={-1}>Settings</h1>
          <p className="sub">Profile and preferences.</p>
        </div>
      </div>

      <div className="settings-grid">
        <div className="card card-pad">
          <div className="card-head"><span className="card-title">Profile</span></div>
          <div className="set-profile-head">
            <span className="pav lg" data-init={initials(name || user.full_name)} aria-hidden="true" />
            <div>
              <div style={{ fontWeight: 700 }}>{name || user.full_name}</div>
              <div style={{ color: "var(--text-2)", fontSize: 12.5 }}>{course}</div>
            </div>
          </div>
          <form onSubmit={submit}>
            <label className="f-label" htmlFor="setName">Full name</label>
            <input id="setName" className="f-input" style={{ marginBottom: 14 }} value={name} onChange={(e) => setName(e.target.value)} />
            <label className="f-label" htmlFor="setEmail">Email</label>
            <input id="setEmail" className="f-input" type="email" style={{ marginBottom: 14 }} value={email} onChange={(e) => setEmail(e.target.value)} />
            <label className="f-label" htmlFor="setCourse">Course &amp; year</label>
            <input id="setCourse" className="f-input" style={{ marginBottom: 18 }} value={course} onChange={(e) => setCourse(e.target.value)} />
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>Save profile</button>
          </form>
        </div>

        <div className="card card-pad">
          <div className="card-head"><span className="card-title">Preferences</span></div>
          <div className="set-row">
            <span><div className="sl">Week starts on</div><div className="sd">Affects every calendar in the app.</div></span>
            <select className="f-input" aria-label="Week starts on" value={user.week_start}
              onChange={(e) => { saveSetting({ week_start: Number(e.target.value) }); toast(`Weeks now start on ${Number(e.target.value) === 1 ? "Monday" : "Sunday"}`); }}>
              <option value={0}>Sunday</option>
              <option value={1}>Monday</option>
            </select>
          </div>
          <div className="set-row">
            <span><div className="sl">Email notifications</div><div className="sd">Meeting invites and reminders.</div></span>
            <label className="switch"><input type="checkbox" aria-label="Email notifications" checked={user.notif_email}
              onChange={(e) => { saveSetting({ notif_email: e.target.checked }); toast(`Email notifications ${e.target.checked ? "on" : "off"}`); }} /></label>
          </div>
          <div className="set-row">
            <span><div className="sl">Push notifications</div><div className="sd">Suggestions and schedule changes.</div></span>
            <label className="switch"><input type="checkbox" aria-label="Push notifications" checked={user.notif_push}
              onChange={(e) => { saveSetting({ notif_push: e.target.checked }); toast(`Push notifications ${e.target.checked ? "on" : "off"}`); }} /></label>
          </div>
        </div>

        <div className="card card-pad">
          <div className="card-head"><span className="card-title">Account</span></div>
          <p style={{ color: "var(--text-2)", fontSize: 13, marginBottom: 16 }}>
            Your tasks, groups, meetings, and notifications are saved to your account in Supabase and sync across devices.
          </p>
          <button className="btn btn-ghost btn-sm" onClick={logout}>Log out</button>
        </div>
      </div>
    </section>
  );
}
