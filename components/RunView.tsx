"use client";
import { useState } from "react";

export const STEPS = ["Identify the app", "Research the docs", "Write the guide", "Check evidence", "Probe live endpoints", "Publish"];

function host(u: string) {
  try { const x = new URL(u); return x.hostname.replace(/^www\./, "") + x.pathname.replace(/\/$/, ""); } catch { return u; }
}

export function RunView({
  app, events, status, error, elapsed, activity, runId, compact,
}: {
  app: string;
  events: any[];
  status: "running" | "done" | "error";
  error?: string;
  elapsed: number;
  activity?: string;
  runId?: string;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  // Every number on this screen is derived from the same event list, so counters can't disagree with the log.
  const step = Math.max(1, ...events.filter((e) => e.type === "step").map((e) => e.step));
  const searches = events.filter((e) => e.type === "search").length;
  const reads = events.filter((e) => e.type === "read").length;
  const checks = events.filter((e) => e.type === "check");
  const link = runId && typeof window !== "undefined" ? `${window.location.origin}/run/${runId}` : "";
  const mm = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`;

  return (
    <div className={compact ? "running compact" : "running"}>
      {!compact && (
        <>
          <p className="kicker">Live research agent</p>
          <h1>Researching <em>{app}</em></h1>
          <p className="muted">
            The agent reads the provider's docs, writes the guide, then code checks every citation and quote and probes the provider's live OAuth endpoint.
            Usually 1–2 minutes.
          </p>
        </>
      )}

      <ol className="stepper" aria-label="Progress">
        {STEPS.map((s, i) => {
          const n = i + 1;
          const state = status === "done" || n < step ? "done" : n === step ? (status === "error" ? "failed" : "now") : "todo";
          return (
            <li key={s} className={`st st-${state}`} aria-current={state === "now" ? "step" : undefined}>
              <span className="st-dot" aria-hidden="true">{state === "done" ? "✓" : n}</span>
              <span>{s}</span>
            </li>
          );
        })}
      </ol>

      <p className="counters">
        <span>{mm} elapsed</span>
        <span>{searches} {searches === 1 ? "search" : "searches"}</span>
        <span>{reads} {reads === 1 ? "page" : "pages"} read</span>
        <span>{checks.length} checks</span>
      </p>

      {status === "running" && activity && <p className="activity">{activity}</p>}
      {status === "running" && <div className="pulse" />}
      {status === "error" && (
        <div className="error"><strong>Couldn't finish:</strong> {error} <a href={`/generate?app=${encodeURIComponent(app)}&fresh=1`}>Try again</a></div>
      )}

      {link && status === "running" && (
        <div className="resume">
          You can close this tab; the run keeps going. Come back with this link:
          <code>{link}</code>
          <button type="button" onClick={async () => { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      )}

      <ol className="feed">
        {events.map((e, i) => {
          if (e.type === "finding") return <li key={i} className="f-finding"><strong>{e.text}</strong>{e.detail && <span>{e.detail}</span>}</li>;
          if (e.type === "search") return <li key={i} className="f-search"><span className="f-tag">Search</span>{e.query}</li>;
          if (e.type === "read") return <li key={i} className="f-read"><span className="f-tag">Read</span><a href={e.url} target="_blank" rel="noreferrer">{host(e.url)}</a></li>;
          if (e.type === "check") return <li key={i} className="f-check"><span className={`chk chk-${e.result}`}>{e.result}</span> <strong>{e.label}.</strong> {e.detail}</li>;
          if (e.type === "status") return <li key={i} className="f-status">{e.message}</li>;
          return null;
        })}
      </ol>
    </div>
  );
}
