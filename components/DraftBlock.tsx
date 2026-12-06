"use client";
import { useState } from "react";
import type { Draft } from "@/lib/types";

export function DraftBlock({ d }: { d: Draft }) {
  const [copied, setCopied] = useState(false);
  return (
    <details className="draft">
      <summary>
        <span className="draft-title">{d.title}</span>
        <span className="draft-purpose">{d.purpose}</span>
      </summary>
      <div className="draft-body">
        <pre>{d.content}</pre>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(d.content);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? "Copied" : "Copy text"}
        </button>
        <span className="muted small"> Replace the [bracketed] parts before using it.</span>
      </div>
    </details>
  );
}
