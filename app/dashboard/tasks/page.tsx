"use client";

import { useMemo, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/ui";
import type { Task } from "@/lib/types";

const STATUS = ["all", "active", "done"] as const;
type Status = (typeof STATUS)[number];
const STATUS_LABEL: Record<Status, string> = { all: "All", active: "Active", done: "Completed" };

// Scope is "all", "personal", or a group id.
type Scope = "all" | "personal" | number;

export default function TasksPage() {
  const { tasks, groups, addTask, toggleTask, deleteTask, toast } = useApp();
  const [status, setStatus] = useState<Status>("all");
  const [scope, setScope] = useState<Scope>("all");
  const [name, setName] = useState("");
  const [due, setDue] = useState("");
  const [target, setTarget] = useState<string>("personal"); // "personal" | group id (string)
  const [busy, setBusy] = useState(false);

  const inScope = (t: Task) =>
    scope === "all" ? true : scope === "personal" ? t.group_id === null : t.group_id === scope;
  const list = tasks.filter(inScope).filter((t) => (status === "all" ? true : status === "done" ? t.completed : !t.completed));
  const scoped = tasks.filter(inScope);
  const done = scoped.filter((t) => t.completed).length;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!name.trim()) { toast("Type a task name first."); return; }
    setBusy(true);
    const groupId = target === "personal" ? null : Number(target);
    try {
      await addTask(name, due || null, groupId);
      setName(""); setDue("");
    } catch (e) {
      toast((e as Error).message || "Couldn't add task.");
    } finally { setBusy(false); }
  }

  // When you switch to a group scope, default new tasks to that group.
  function pickScope(s: Scope) {
    setScope(s);
    if (s === "personal") setTarget("personal");
    else if (typeof s === "number") setTarget(String(s));
  }

  const scopeChips = useMemo(
    () => [{ key: "all" as Scope, label: "All" }, { key: "personal" as Scope, label: "Personal" }, ...groups.map((g) => ({ key: g.id as Scope, label: g.name }))],
    [groups]
  );

  return (
    <section className="screen" aria-labelledby="tasks-title">
      <div className="page-head">
        <div>
          <h1 id="tasks-title" tabIndex={-1}>Tasks</h1>
          <p className="sub">Your personal to-dos and shared group tasks.</p>
        </div>
        <div className="filters">
          {STATUS.map((f) => (
            <button key={f} className={`filter-chip ${status === f ? "active" : ""}`} aria-pressed={status === f} onClick={() => setStatus(f)}>{STATUS_LABEL[f]}</button>
          ))}
        </div>
      </div>

      <div className="tabrow" role="tablist" aria-label="Task scope">
        {scopeChips.map((c) => (
          <button key={String(c.key)} role="tab" aria-selected={scope === c.key} className={`filter-chip ${scope === c.key ? "active" : ""}`} onClick={() => pickScope(c.key)}>
            {c.label}
          </button>
        ))}
      </div>

      <div className="card card-pad" style={{ maxWidth: 860 }}>
        <form className="add-task-row" onSubmit={submit}>
          <input className="f-input" type="text" placeholder="Add a new task..." aria-label="New task name" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="f-input due-in" type="date" aria-label="Due date" value={due} onChange={(e) => setDue(e.target.value)} />
          <select className="f-input" aria-label="Task list" value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="personal">Personal</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
          <button type="submit" className="btn btn-primary" disabled={busy}>Add Task</button>
        </form>

        <ul className="task-list">
          {list.length === 0 && <li className="empty-note">Nothing here — add a task above!</li>}
          {list.map((t) => (
            <li className={`task ${t.completed ? "done" : ""}`} key={t.id}>
              <input type="checkbox" checked={t.completed} onChange={() => toggleTask(t)} aria-label={t.title} />
              <span className="n">
                {t.title}
                {t.group_id !== null && <span className="tbadge grp" title="Group task">{t.group_name}</span>}
              </span>
              <span className={`d ${t.is_today ? "today" : ""}`}>{t.due_label}</span>
              <button className="del" aria-label={`Delete task: ${t.title}`} onClick={() => deleteTask(t.id)}><Icon name="trash" size={15} /></button>
            </li>
          ))}
        </ul>

        <div className="tasks-foot"><span>Tasks Completed</span><span>{done} / {scoped.length}</span></div>
        <div className="progress"><div style={{ width: `${scoped.length ? (done / scoped.length) * 100 : 0}%` }} /></div>
      </div>
    </section>
  );
}
