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
