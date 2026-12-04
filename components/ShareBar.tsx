"use client";
import { useState } from "react";
import type { Guide } from "@/lib/types";
import { guideToMarkdown } from "@/lib/markdown";

export function ShareBar({ g, shareUrl }: { g: Guide; shareUrl?: string }) {
  const [msg, setMsg] = useState("");
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 2000); };
  const link = () => shareUrl || (typeof window !== "undefined" ? window.location.href : "");

  return (
    <div className="sharebar">
      <button onClick={async () => { await navigator.clipboard.writeText(link()); flash("Link copied"); }}>Copy link</button>
      <button onClick={async () => { await navigator.clipboard.writeText(guideToMarkdown(g, link())); flash("Markdown copied — paste into Slack, Notion or a ticket"); }}>Copy as Markdown</button>
      <button onClick={() => {
        const blob = new Blob([guideToMarkdown(g, link())], { type: "text/markdown" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `${g.slug}-oauth-guide.md`;
        a.click();
      }}>Download .md</button>
      {msg && <span className="flash">{msg}</span>}
    </div>
  );
}
