// Shared guide schema. Curated guides (data/guides/*.json) and live agent output use the same shape.

export type EvidenceType = "tested" | "sourced" | "uncertain";

export interface Evidence {
  type: EvidenceType;
  /** URLs backing the claim. */
  sources?: string[];
  /** What was tested, or why it is uncertain. */
  note?: string;
}

export type Difficulty = "easy" | "medium" | "hard" | "gated";
export type Owner = "agent" | "you" | "wait";
export type Stage = "testing" | "production";

export interface Step {
  title: string;
  detail: string;
  owner: Owner;
  stage: Stage;
  est_time?: string;
  evidence: Evidence;
}

export interface Claim {
  text: string;
  evidence: Evidence;
}

export interface Gotcha extends Claim {
  severity: "blocker" | "warning" | "info";
}

export interface Blocker {
  problem: string;
  what_to_do: string;
  evidence: Evidence;
}

export interface Check {
  label: string;
  result: "pass" | "fail" | "info";
  detail: string;
}

export interface Guide {
  slug: string;
  app_name: string;
  website?: string;
  /** e.g. "Gmail (via Google Cloud OAuth)" — what exactly the guide covers */
  scope_of_guide: string;
  generated_by: "curated" | "live-agent";
  last_checked: string; // ISO date
  verdict: {
    difficulty: Difficulty;
    headline: string;
    time_to_testing: string;
    time_to_production: string;
    hands_on_effort: string;
    cost: string;
    evidence: Evidence;
  };
  summary: string;
  composio: {
    managed_oauth: "yes" | "no" | "unknown";
    note: string;
  };
  portal_url?: string;
  authorize_url?: string;
  steps: Step[];
  requirements: Claim[];
  gotchas: Gotcha[];
  blockers: Blocker[];
  agent_can_do: string[];
  you_must_do: string[];
  open_questions: string[];
  sources: { title: string; url: string }[];
  /** Automated checks the server ran (live guides) or hands-on notes (curated). */
  checks?: Check[];
}
