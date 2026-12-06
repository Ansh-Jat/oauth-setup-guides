"use client";
import { useEffect, useRef, useState } from "react";
import LZString from "lz-string";
import type { Guide } from "@/lib/types";
import { GuideView } from "@/components/GuideView";
import { RunView } from "@/components/RunView";

export default function Generate() {
  const [app, setApp] = useState("");
  const [events, setEvents] = useState<any[]>([]);
  const [guide, setGuide] = useState<Guide | null>(null);
  const [shareUrl, setShareUrl] = useState<string>();
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [activity, setActivity] = useState("Starting…");
  const [runId, setRunId] = useState<string>();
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
            if (e.type === "activity") { setActivity(e.message); continue; }
            if (e.type === "run") {
              setRunId(e.id);
              // A refresh or a shared link now resumes this run instead of starting a new one.
              window.history.replaceState(null, "", `/run/${e.id}`);
              continue;
            }
            if (e.type === "error") throw new Error(e.message);
            if (e.type === "guide") { g = e.guide; setGuide(e.guide); continue; }
            if (e.type === "saved") {
              let url: string;
              if (e.id) {
                url = `${window.location.origin}/g/${e.id}`;
                window.history.replaceState(null, "", `/g/${e.id}`);
              } else {
                url = `${window.location.origin}/s#${LZString.compressToEncodedURIComponent(JSON.stringify(g))}`;
              }
              setShareUrl(url);
              continue;
            }
            if (e.type === "status") setActivity(e.message);
            setEvents((list) => [...list, e]);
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
    const searches = events.filter((e) => e.type === "search").length;
    const reads = events.filter((e) => e.type === "read").length;
    return (
      <>
        <details className="runlog done">
          <summary>Agent run: {searches} searches, {reads} pages read, {elapsed}s</summary>
          <RunView app={app} events={events} status="done" elapsed={elapsed} compact />
        </details>
        <GuideView g={guide} shareUrl={shareUrl} />
      </>
    );
  }

  return <RunView app={app} events={events} status={error ? "error" : "running"} error={error} elapsed={elapsed} activity={activity} runId={runId} />;
}
