import type { Guide } from "./types";

/** Saved live guides go to Vercel Blob when BLOB_READ_WRITE_TOKEN is set. Otherwise the client falls back to a link that carries the guide itself. */
export const storageEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

export async function saveGuide(g: Guide): Promise<string | null> {
  if (!storageEnabled()) return null;
  const { put } = await import("@vercel/blob");
  const id = `${g.slug}-${Date.now().toString(36)}`;
  await put(`guides/${id}.json`, JSON.stringify(g), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
  });
  return id;
}

export const REUSE_DAYS = 30;

export interface GeneratedRef { id: string; slug: string; uploadedAt: string }

/** Most recent generated guide per app slug (ids look like `<slug>-<base36 timestamp>`). */
export async function listGenerated(): Promise<Map<string, GeneratedRef>> {
  const latest = new Map<string, GeneratedRef>();
  if (!storageEnabled()) return latest;
  const { list } = await import("@vercel/blob");
  let cursor: string | undefined;
  for (let page = 0; page < 5; page++) {
    const res: any = await list({ prefix: "guides/", cursor, limit: 1000 });
    for (const b of res.blobs) {
      const id = b.pathname.replace(/^guides\//, "").replace(/\.json$/, "");
      const cut = id.lastIndexOf("-");
      if (cut <= 0) continue;
      const slug = id.slice(0, cut);
      const at = new Date(b.uploadedAt).toISOString();
      const prev = latest.get(slug);
      if (!prev || prev.uploadedAt < at) latest.set(slug, { id, slug, uploadedAt: at });
    }
    if (!res.hasMore) break;
    cursor = res.cursor;
  }
  return latest;
}

export const isFresh = (r: GeneratedRef) => Date.now() - new Date(r.uploadedAt).getTime() < REUSE_DAYS * 864e5;

export async function loadGuide(id: string): Promise<Guide | null> {
  if (!storageEnabled() || !/^[a-z0-9-]+$/.test(id)) return null;
  const { head } = await import("@vercel/blob");
  try {
    const meta = await head(`guides/${id}.json`);
    const res = await fetch(meta.url, { cache: "no-store" });
    return res.ok ? ((await res.json()) as Guide) : null;
  } catch {
    return null;
  }
}
