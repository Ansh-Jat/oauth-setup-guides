import data from "@/data/composio.json";
import type { Guide } from "./types";

export type ComposioStatus = "managed" | "byo" | "unlisted" | "unknown";
export const COMPOSIO_SOURCE = (data as any).source as string;
export const COMPOSIO_CHECKED = (data as any).checked as string;

/** Directory status for an index slug (from Composio's managed OAuth directory). */
export function composioStatus(slug: string): ComposioStatus {
  return ((data as any).apps[slug] as ComposioStatus) ?? "unknown";
}

/** For a guide: prefer the official directory; fall back to what the guide's research found. */
export function guideComposioStatus(g: Guide): ComposioStatus {
  const dir = composioStatus(g.slug);
  if (dir !== "unknown") return dir;
  return g.composio.managed_oauth === "yes" ? "managed" : g.composio.managed_oauth === "no" ? "byo" : "unknown";
}

export const COMPOSIO_LABEL: Record<ComposioStatus, string> = {
  managed: "Composio-managed app available",
  byo: "Bring your own OAuth app",
  unlisted: "Not in Composio's OAuth list",
  unknown: "Composio status unknown",
};
