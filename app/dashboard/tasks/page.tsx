"use client";

import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/ui";

const FILTERS = ["all", "active", "done"] as const;
type Filter = (typeof FILTERS)[number];
const LABEL: Record<Filter, string> = { all: "All", active: "Active", done: "Completed" };

export default function TasksPage() {
  const { tasks, addTask, toggleTask, deleteTask } = useApp();
  const [filter, setFilter] = useState<Filter>("all");
  const [name, setName] = useState("");
  const [due, setDue] = useState("");
  const [busy, setBusy] = useState(false);

  const list = tasks.filter((t) => (filter === "all" ? true : filter === "done" ? t.completed : !t.completed));
  const done = tasks.filter((t) => t.completed).length;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    try { await addTask(name, due); setName(""); setDue(""); } finally { setBusy(false); }
  }

  return (
    <section className="screen" aria-labelledby="tasks-title">
      <div className="page-head">
        <div>
          <h1 id="tasks-title" tabIndex={-1}>Tasks</h1>
          <p className="sub">Everything on your plate, in one list.</p>
        </div>
        <div className="filters">
          {FILTERS.map((f) => (
            <button key={f} className={`filter-chip ${filter === f ? "active" : ""}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>{LABEL[f]}</button>
          ))}
        </div>
      </div>

      <div className="card card-pad" style={{ maxWidth: 820 }}>
        <form className="add-task-row" onSubmit={submit}>
          <input className="f-input" type="text" placeholder="Add a new task..." aria-label="New task name" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="f-input due-in" type="text" placeholder="Due (e.g. May 26)" aria-label="Due date" value={due} onChange={(e) => setDue(e.target.value)} />
          <button type="submit" className="btn btn-primary" disabled={busy}>Add Task</button>
        </form>

        <ul className="task-list">
          {list.length === 0 && <li className="empty-note">Nothing here — add a task above!</li>}
          {list.map((t) => (
            <li className={`task ${t.completed ? "done" : ""}`} key={t.id}>
              <input type="checkbox" checked={t.completed} onChange={() => toggleTask(t)} aria-label={t.title} />
              <span className="n">{t.title}</span>
              <span className={`d ${t.is_today ? "today" : ""}`}>{t.due_label}</span>
              <button className="del" aria-label={`Delete task: ${t.title}`} onClick={() => deleteTask(t.id)}><Icon name="trash" size={15} /></button>
            </li>
          ))}
        </ul>

        <div className="tasks-foot"><span>Tasks Completed</span><span>{done} / {tasks.length}</span></div>
        <div className="progress"><div style={{ width: `${tasks.length ? (done / tasks.length) * 100 : 0}%` }} /></div>
      </div>
    </section>
  );
}
