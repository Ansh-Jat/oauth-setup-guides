import apps from "@/data/apps.json";

export interface AppEntry { name: string; slug: string; website: string; category: string }
export const APPS = apps as AppEntry[];

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * Map free-text input ("Airtable", "airtable.com", "https://www.airtable.com/x") to likely guide slugs,
 * best first. Uses the 100-app index for websites, then falls back to simple normalization.
 */
export function candidateSlugs(input: string): string[] {
  const raw = input.trim().toLowerCase();
  const host = raw.replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0];
  const out: string[] = [];
  const byName = APPS.find((a) => a.name.toLowerCase() === raw || a.slug === slugify(raw));
  if (byName) out.push(byName.slug);
  const byHost = APPS.find((a) => a.website.replace(/^https:\/\//, "").split("/")[0] === host);
  if (byHost) out.push(byHost.slug);
  out.push(slugify(raw));
  if (host.includes(".")) out.push(slugify(host.split(".").slice(0, -1).join(".")));
  return [...new Set(out.filter(Boolean))];
}
