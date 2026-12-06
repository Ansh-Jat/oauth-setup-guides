"use client";
import { useEffect, useRef, useState } from "react";
import LZString from "lz-string";
import type { Guide } from "@/lib/types";
import { GuideView } from "@/components/GuideView";

type LogLine = { kind: string; text: string; t: number };

export default function Generate() {
  const [app, setApp] = useState("");
  const [log, setLog] = useState<LogLine[]>([]);
  const [guide, setGuide] = useState<Guide | null>(null);
  const [shareUrl, setShareUrl] = useState<string>();
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [activity, setActivity] = useState("Starting…");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const params = new URLSearchParams(window.location.search);
    const a = params.get("app")?.trim() || "";
    setApp(a);
    if (!a) return;
    const fresh = params.get("fresh") === "1";
    const t0 = Date.now();
    const timer = setInterval(() => setElapsed(Math.round((Date.now() - t0) / 1000)), 1000);
    const add = (kind: string, text: string) => setLog((l) => [...l, { kind, text, t: Math.round((Date.now() - t0) / 1000) }]);

    (async () => {
      try {
        if (!fresh) {
          // Reuse a guide generated in the last 30 days instead of paying for a new run.
          setActivity("Checking for a recent guide…");
          const r = await fetch(`/api/recent?app=${encodeURIComponent(a)}`).then((x) => x.json()).catch(() => ({ id: null }));
          if (r.id) { window.location.replace(`/g/${r.id}`); return; }
        }
        const res = await fetch("/api/generate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ app: a }) });
        if (!res.ok || !res.body) {
          const j = await res.json().catch(() => ({}));
          throw new Error(j.error || `Request failed (${res.status})`);
        }
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        let g: Guide | null = null;
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          const lines = buf.split("\n");
          buf = lines.pop() || "";
          for (const line of lines) {
            if (!line.trim()) continue;
            const e = JSON.parse(line);
            if (e.type === "activity") setActivity(e.message);
            else if (e.type === "status") { add("status", e.message); setActivity(e.message); }
            else if (e.type === "search") add("search", `Searching: ${e.query}`);
            else if (e.type === "results") add("results", `${e.count} results`);
            else if (e.type === "read") add("read", `Reading: ${e.url}`);
            else if (e.type === "check") add("check", `${e.result.toUpperCase()} · ${e.label}`);
            else if (e.type === "error") throw new Error(e.message);
            else if (e.type === "guide") { g = e.guide; setGuide(e.guide); add("done", "Guide ready"); }
            else if (e.type === "saved") {
              let url: string;
              if (e.id) {
                url = `${window.location.origin}/g/${e.id}`;
                window.history.replaceState(null, "", `/g/${e.id}`);
              } else {
                url = `${window.location.origin}/s#${LZString.compressToEncodedURIComponent(JSON.stringify(g))}`;
              }
              setShareUrl(url);
            }
          }
        }
      } catch (err: any) {
        setError(err.message || "Something went wrong");
      } finally {
        clearInterval(timer);
      }
    })();
  }, []);

  if (!app) {
    return <div className="center"><p>Enter an app on the <a href="/">home page</a>.</p></div>;
  }

  if (guide) {
    return (
      <>
        <details className="runlog done">
          <summary>Agent run: {log.filter((l) => l.kind === "search").length} searches, {log.filter((l) => l.kind === "read").length} pages read, {elapsed}s</summary>
          <ul>{log.map((l, i) => <li key={i} className={`log-${l.kind}`}><span>{l.t}s</span> {l.text}</li>)}</ul>
        </details>
        <GuideView g={guide} shareUrl={shareUrl} />
      </>
    );
  }

  return (
    <div className="running">
      <h1>Researching <em>{app}</em></h1>
      <p className="muted">
        The agent searches the provider's docs, opens the pages that matter, writes the guide, then audits its own citations and probes the provider's live OAuth endpoint. Usually 1–3 minutes. {elapsed}s elapsed.
      </p>
      {error ? (
        <div className="error">
          <strong>Couldn't finish:</strong> {error}{" "}
          <a href={`/generate?app=${encodeURIComponent(app)}`}>Try again</a>
        </div>
      ) : (
        <>
          <div className="pulse" />
          <p className="activity">{activity}</p>
        </>
      )}
      <ul className="runlog-live">
        {log.map((l, i) => <li key={i} className={`log-${l.kind}`}><span>{l.t}s</span> {l.text}</li>)}
      </ul>
    </div>
  );
}
