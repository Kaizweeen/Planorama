"use client";

import {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
} from "react";
import { api } from "@/lib/api";
import type { Task, Group, Notification, Meeting, User } from "@/lib/types";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

interface Toast { id: number; msg: string; }

interface Ctx {
  user: User;
  tasks: Task[];
  groups: Group[];
  notifications: Notification[];
  meetings: Meeting[];
  loading: boolean;
  unreadCount: number;
  addTask: (title: string, due: string) => Promise<void>;
  toggleTask: (t: Task) => Promise<void>;
  deleteTask: (id: number) => Promise<void>;
  addGroup: (name: string, description: string, memberKeys: string[]) => Promise<void>;
  deleteGroup: (id: number) => Promise<void>;
  scheduleMeeting: (data: MeetingInput) => Promise<void>;
  markNotifRead: (id: number) => Promise<void>;
  markAllRead: () => Promise<void>;
  saveProfile: (fields: Partial<Pick<User, "full_name" | "email" | "course">>) => Promise<void>;
  saveSetting: (fields: Partial<Pick<User, "week_start" | "notif_email" | "notif_push">>) => Promise<void>;
  toast: (msg: string) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (v: boolean) => void;
}

export interface MeetingInput {
  group_id: number | null;
  title: string;
  date_label: string;
  time_label: string;
  avail_label: string;
  y: number; m: number; d: number;
  notes: string;
  members: string[];
}

const AppCtx = createContext<Ctx | null>(null);
export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp must be used inside AppProvider");
  return c;
}

export default function AppProvider({
  user: initialUser,
  children,
}: {
  user: User;
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User>(initialUser);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [t, g, n, m] = await Promise.all([
          api<Task[]>("/api/tasks"),
          api<Group[]>("/api/groups"),
          api<Notification[]>("/api/notifications"),
          api<Meeting[]>("/api/meetings"),
        ]);
        if (!active) return;
        setTasks(t); setGroups(g); setNotifications(n); setMeetings(m);
      } catch {
        /* surfaced by empty state */
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((p) => [...p, { id, msg }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 2800);
  }, []);

  const refreshNotifs = useCallback(async () => {
    try { setNotifications(await api<Notification[]>("/api/notifications")); } catch { /* ignore */ }
  }, []);

  const addTask = useCallback(async (title: string, due: string) => {
    const t = await api<Task>("/api/tasks", "POST", { title, due_label: due });
    setTasks((p) => [t, ...p]);
    toast("Task added ✓");
  }, [toast]);

  const toggleTask = useCallback(async (t: Task) => {
    const u = await api<Task>(`/api/tasks/${t.id}`, "PATCH", { completed: !t.completed });
    setTasks((p) => p.map((x) => (x.id === t.id ? u : x)));
    toast(u.completed ? "Task completed — nice work! ✓" : "Task reopened");
  }, [toast]);

  const deleteTask = useCallback(async (id: number) => {
    await api(`/api/tasks/${id}`, "DELETE");
    setTasks((p) => p.filter((t) => t.id !== id));
    toast("Task deleted");
  }, [toast]);

  const addGroup = useCallback(async (name: string, description: string, memberKeys: string[]) => {
    const g = await api<Group>("/api/groups", "POST", { name, description, member_keys: memberKeys });
    setGroups((p) => [...p, g]);
    await refreshNotifs();
    toast(`Group “${name}” created 🎉`);
  }, [toast, refreshNotifs]);

  const deleteGroup = useCallback(async (id: number) => {
    await api(`/api/groups/${id}`, "DELETE");
    setGroups((p) => p.filter((g) => g.id !== id));
    toast("Group deleted");
  }, [toast]);

  const scheduleMeeting = useCallback(async (data: MeetingInput) => {
    const m = await api<Meeting>("/api/meetings", "POST", data);
    setMeetings((p) => [m, ...p]);
    await refreshNotifs();
    toast(`Meeting scheduled! Invites sent to ${data.members.length} members ✉️`);
  }, [toast, refreshNotifs]);

  const markNotifRead = useCallback(async (id: number) => {
    setNotifications((p) => p.map((n) => (n.id === id ? { ...n, unread: false } : n)));
    try { await api(`/api/notifications/${id}`, "PATCH", { unread: false }); } catch { /* ignore */ }
  }, []);

  const markAllRead = useCallback(async () => {
    setNotifications((p) => p.map((n) => ({ ...n, unread: false })));
    try { await api("/api/notifications/read-all", "POST"); } catch { /* ignore */ }
    toast("All notifications marked as read");
  }, [toast]);

  const saveProfile = useCallback(async (fields: Partial<User>) => {
    const u = await api<User>("/api/profile", "PATCH", fields);
    setUser(u);
    toast("Profile saved ✓");
  }, [toast]);

  const saveSetting = useCallback(async (fields: Partial<User>) => {
    const u = await api<User>("/api/profile", "PATCH", fields);
    setUser(u);
  }, []);

  const unreadCount = useMemo(() => notifications.filter((n) => n.unread).length, [notifications]);

  const value: Ctx = {
    user, tasks, groups, notifications, meetings, loading, unreadCount,
    addTask, toggleTask, deleteTask, addGroup, deleteGroup, scheduleMeeting,
    markNotifRead, markAllRead, saveProfile, saveSetting, toast,
    sidebarOpen, setSidebarOpen,
  };

  return (
    <AppCtx.Provider value={value}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <div className="app">
        <Sidebar />
        {sidebarOpen && <div className="backdrop" onClick={() => setSidebarOpen(false)} />}
        <main className="app-main">
          <Topbar />
          <div id="main-content">{children}</div>
        </main>
      </div>
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div className="toast" key={t.id}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
            {t.msg}
          </div>
        ))}
      </div>
    </AppCtx.Provider>
  );
}
