import fs from "node:fs";
import path from "node:path";
import type { Guide } from "./types";

const DIR = path.join(process.cwd(), "data", "guides");

export function listGuides(): Guide[] {
  const order = { easy: 0, medium: 1, hard: 2, gated: 3 } as const;
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")) as Guide)
    .sort((a, b) => order[a.verdict.difficulty] - order[b.verdict.difficulty] || a.app_name.localeCompare(b.app_name));
}

export function getGuide(slug: string): Guide | null {
  const file = path.join(DIR, `${slug}.json`);
  if (!/^[a-z0-9-]+$/.test(slug) || !fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8")) as Guide;
}
