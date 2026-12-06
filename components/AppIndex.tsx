"use client";
import { useMemo, useState } from "react";
import { ComposioBadge } from "./ComposioBadge";
import type { ComposioStatus } from "@/lib/composio";

export interface IndexRow {
  name: string;
  category: string;
  status: "ready" | "generated" | "live";
  composio: ComposioStatus;
  href: string;
  difficulty?: string;
  date?: string;
}

const STATUS = {
  ready: "Checked guide",
  generated: "Agent guide",
  live: "Generate live",
} as const;

export function AppIndex({ rows }: { rows: IndexRow[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [status, setStatus] = useState("");
  const [all, setAll] = useState(false);
  const [comp, setComp] = useState("");
  const cats = useMemo(() => [...new Set(rows.map((r) => r.category))].sort(), [rows]);
  const shown = rows.filter(
    (r) =>
      (!q || r.name.toLowerCase().includes(q.toLowerCase())) &&
      (!cat || r.category === cat) &&
      (!status || r.status === status) &&
      (!comp || r.composio === comp),
  );
  const filtering = Boolean(q || cat || status || comp);
  const visible = all || filtering ? shown : shown.slice(0, 20);

  return (
    <>
      <div className="index-tools">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter apps" aria-label="Filter apps by name" />
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {cats.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Guide status">
          <option value="">Any status</option>
          <option value="ready">Checked guide</option>
          <option value="generated">Agent guide (unreviewed)</option>
          <option value="live">Not researched yet</option>
        </select>
        <select value={comp} onChange={(e) => setComp(e.target.value)} aria-label="Composio managed app">
          <option value="">Any Composio status</option>
          <option value="managed">Composio-managed app</option>
          <option value="byo">Bring your own app</option>
          <option value="unlisted">Not on Composio's OAuth list</option>
        </select>
      </div>
      <table className="index">
        <thead>
          <tr><th>App</th><th className="cat">Category</th><th>Composio</th><th>Guide</th></tr>
        </thead>
        <tbody>
          {visible.map((r) => (
            <tr key={r.name}>
              <td>
                <a href={r.href}>{r.name}</a>
                {r.difficulty && <> <span className={`diff diff-${r.difficulty}`}>{r.difficulty}</span></>}
              </td>
              <td className="cat">{r.category}</td>
              <td><ComposioBadge status={r.composio} short /></td>
              <td>
                <a href={r.href} className={`status status-${r.status}`}>
                  {STATUS[r.status]}{r.date ? ` · ${r.date}` : ""}
                </a>
              </td>
            </tr>
          ))}
          {shown.length === 0 && (
            <tr><td colSpan={4} className="muted">No match. Type the app in the search box above and the agent will research it.</td></tr>
          )}
        </tbody>
      </table>
      {visible.length < shown.length && (
        <button type="button" className="show-all" onClick={() => setAll(true)}>Show all {shown.length} apps</button>
      )}
    </>
  );
}
