import { storageEnabled } from "./store";

/**
 * Run snapshots let a developer close the tab and come back.
 * Each snapshot is a NEW blob (runs/<id>/<seq>.json), so readers never see a stale cached copy,
 * and snapshots are written only when the run changes stage (~6 writes per run).
 */
export interface RunSnapshot {
  id: string;
  app: string;
  startedAt: string;
  status: "running" | "done" | "error";
  step: number;
  events: any[];
  guideId?: string | null;
  error?: string;
}

export function newRunId(app: string) {
  const slug = app.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "app";
  return `${slug}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export async function writeSnapshot(s: RunSnapshot, seq: number) {
  if (!storageEnabled()) return;
  const { put } = await import("@vercel/blob");
  await put(`runs/${s.id}/${String(seq).padStart(3, "0")}.json`, JSON.stringify(s), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
  });
}

export async function readLatest(id: string): Promise<RunSnapshot | null> {
  if (!storageEnabled() || !/^[a-z0-9-]+$/.test(id)) return null;
  const { list } = await import("@vercel/blob");
  const res = await list({ prefix: `runs/${id}/`, limit: 100 });
  if (!res.blobs.length) return null;
  const latest = res.blobs.sort((a, b) => a.pathname.localeCompare(b.pathname)).at(-1)!;
  const r = await fetch(latest.url, { cache: "no-store" });
  return r.ok ? ((await r.json()) as RunSnapshot) : null;
}
