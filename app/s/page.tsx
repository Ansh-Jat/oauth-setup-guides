"use client";
import { useEffect, useState } from "react";
import LZString from "lz-string";
import type { Guide } from "@/lib/types";
import { GuideView } from "@/components/GuideView";

// Fallback share links: the whole guide is compressed into the URL fragment (used when no storage is configured).
export default function Shared() {
  const [g, setG] = useState<Guide | null>(null);
  const [bad, setBad] = useState(false);
  useEffect(() => {
    try {
      const raw = LZString.decompressFromEncodedURIComponent(window.location.hash.slice(1));
      if (!raw) throw new Error();
      setG(JSON.parse(raw));
    } catch {
      setBad(true);
    }
  }, []);
  if (bad) return <div className="center"><p>This share link is incomplete. Ask for the link again, or <a href="/">look the app up</a>.</p></div>;
  if (!g) return null;
  return <GuideView g={g} />;
}
