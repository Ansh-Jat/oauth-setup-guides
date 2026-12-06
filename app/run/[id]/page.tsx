"use client";
import { use, useEffect, useState } from "react";
import { RunView } from "@/components/RunView";

/** Resume page: shows a run started earlier (possibly in a closed tab) and opens the guide when it's ready. */
export default function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [snap, setSnap] = useState<any>(null);
  const [missing, setMissing] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    let stop = false;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const poll = async () => {
      const r = await fetch(`/api/runs/${id}`, { cache: "no-store" });
      if (r.status === 404) { setMissing(true); return; }
      const s = await r.json();
      setSnap(s);
      if (s.status === "done" && s.guideId) { window.location.replace(`/g/${s.guideId}`); return; }
      if (s.status !== "running") return;
      if (!stop) setTimeout(poll, 4000);
    };
    poll();
    return () => { stop = true; clearInterval(tick); };
  }, [id]);

  if (missing) return <div className="center"><p>We couldn't find this run. It may have expired. <a href="/">Look the app up again</a>.</p></div>;
  if (!snap) return <div className="center"><p className="muted">Loading run…</p></div>;

  const elapsed = Math.max(0, Math.round((now - new Date(snap.startedAt).getTime()) / 1000));
  return (
    <RunView
      app={snap.app}
      events={snap.events}
      status={snap.status}
      error={snap.error}
      elapsed={snap.status === "running" ? elapsed : Math.round(((snap.events.at(-1)?.t ?? now) - new Date(snap.startedAt).getTime()) / 1000)}
      activity="Still working. This page updates when each stage finishes."
      runId={id}
    />
  );
}
