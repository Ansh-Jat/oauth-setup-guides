"use client";
import { useState } from "react";
import { candidateSlugs } from "@/lib/apps";

export function SearchBox({ library }: { library: { slug: string; app_name: string }[] }) {
  const [q, setQ] = useState("");
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const v = q.trim();
    if (!v) return;
    const slugs = candidateSlugs(v);
    const hit = library.find((g) => g.app_name.toLowerCase() === v.toLowerCase() || slugs.includes(g.slug));
    window.location.href = hit ? `/guides/${hit.slug}` : `/generate?app=${encodeURIComponent(v)}`;
  };
  return (
    <form className="search" onSubmit={go}>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="App name or website — e.g. Zoom, airtable.com, Xero" aria-label="App name or website" />
      <button type="submit">Get the guide</button>
      <p className="hint">Apps in the library open instantly. Anything else takes 1–3 minutes while an agent researches it.</p>
    </form>
  );
}
