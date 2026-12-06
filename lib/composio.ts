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

/** Composio's own click-by-click setup walkthroughs (composio.dev/auth/*), checked Dec 2026. */
const WALKTHROUGH: Record<string, string> = {
  slack: "https://composio.dev/auth/slack_custom",
  gmail: "https://composio.dev/auth/gmail",
  github: "https://composio.dev/auth/github",
  notion: "https://composio.dev/auth/notion",
  hubspot: "https://composio.dev/auth/hubspot",
  linkedin: "https://composio.dev/auth/linkedin",
  outlook: "https://composio.dev/auth/outlook",
  calendly: "https://composio.dev/auth/calendly",
  salesforce: "https://composio.dev/auth/salesforce",
};
export function composioWalkthrough(slug: string): string | undefined {
  return WALKTHROUGH[slug];
}
