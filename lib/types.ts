// Shared guide schema. Curated guides (data/guides/*.json) and live agent output use the same shape.

/**
 * tested     = we observed it (hands-on attempt or live probe)
 * sourced    = official provider documentation says so (shown as "Documented")
 * reported   = community / third-party sources, not official
 * inferred   = reasoned from other facts, no direct source
 * uncertain  = legacy value, treated as "inferred"
 */
export type EvidenceType = "tested" | "sourced" | "reported" | "inferred" | "uncertain";

export interface Evidence {
  type: EvidenceType;
  /** URLs backing the claim. */
  sources?: string[];
  /** What was tested, or why it is uncertain. */
  note?: string;
  /** Short verbatim excerpt from the cited page supporting the claim (live guides). */
  quote?: string;
  /** Set by code: true if the quote was found on a page the agent opened. */
  quote_verified?: boolean;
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

/** A distinct way to ship the integration, e.g. "internal app" vs "Marketplace listing". */
export interface SetupPath {
  name: string;
  recommended?: boolean;
  difficulty: Difficulty;
  who_can_connect: string;
  wait: string;
  note: string;
}

export interface Draft {
  title: string;
  /** What it's for and where to paste it. */
  purpose: string;
  content: string;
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
  /** 2–3 alternative setup paths; the steps below follow the recommended one. */
  paths?: SetupPath[];
  steps: Step[];
  drafts?: Draft[];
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
