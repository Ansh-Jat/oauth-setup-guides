import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT } from "./prompt";
import { guideToolSchema } from "./schema";
import { auditCitations, runProbes } from "./probes";
import type { Guide } from "./types";

export type AgentEvent =
  | { type: "status"; message: string }
  | { type: "activity"; message: string }
  | { type: "step"; step: number }
  | { type: "finding"; text: string; detail?: string }
  | { type: "search"; query: string }
  | { type: "read"; url: string }
  | { type: "results"; count: number }
  | { type: "check"; label: string; result: string; detail: string }
  | { type: "guide"; guide: Guide }
  | { type: "error"; message: string };

const MODEL = process.env.CLAUDE_MODEL || "claude-sonnet-5-5";
const MAX_ROUNDS = 8;

export function slugify(s: string) {
  return s.toLowerCase().replace(/^https?:\/\//, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
}

/** Models sometimes return nested arrays/objects as JSON strings. Parse those and fill safe defaults. */
function parseMaybe(v: any) {
  if (typeof v === "string") {
    const t = v.trim();
    if (t.startsWith("[") || t.startsWith("{")) {
      try { return JSON.parse(t); } catch { /* fall through */ }
    }
  }
  return v;
}

const LIST_FIELDS = ["paths", "drafts", "steps", "requirements", "gotchas", "blockers", "agent_can_do", "you_must_do", "open_questions", "sources"];

function fixEvidence(e: any) {
  e = parseMaybe(e);
  if (!e || typeof e !== "object") return { type: "inferred", note: "No evidence given." };
  if (e.type === "uncertain") e.type = "inferred";
  if (e.type === "tested") e.type = "sourced"; // only humans/probes may mark "tested"
  if (!["sourced", "reported", "inferred"].includes(e.type)) e.type = "inferred";
  e.quote = typeof e.quote === "string" && e.quote.trim() ? e.quote.trim().slice(0, 400) : undefined;
  delete e.quote_verified; // only code may set this
  e.sources = Array.isArray(parseMaybe(e.sources)) ? parseMaybe(e.sources).filter((s: any) => typeof s === "string") : [];
  return e;
}

const asObj = (v: any) => {
  const p = parseMaybe(v);
  return p && typeof p === "object" && !Array.isArray(p) ? p : null;
};

export function normalizeGuideInput(raw: any): any {
  const g: any = { ...(asObj(raw) || {}) };
  g.__broken = !asObj(g.verdict); // e.g. model emitted malformed markup instead of an object
  g.verdict = asObj(g.verdict) || {};
  g.composio = asObj(g.composio) || { managed_oauth: "unknown", note: "" };
  for (const f of LIST_FIELDS) {
    let v = parseMaybe(g[f]);
    if (!Array.isArray(v)) v = v ? [v] : [];
    g[f] = v.map(parseMaybe);
  }
  for (const k of ["headline", "time_to_testing", "time_to_production", "hands_on_effort", "cost"]) g.verdict[k] ??= "Not determined";
  if (!["easy", "medium", "hard", "gated"].includes(g.verdict.difficulty)) g.verdict.difficulty = "medium";
  g.verdict.evidence = fixEvidence(g.verdict.evidence);
  g.steps = g.steps.filter((s: any) => s && typeof s === "object").map((s: any) => ({
    ...s,
    owner: ["agent", "you", "wait"].includes(s.owner) ? s.owner : "you",
    stage: s.stage === "production" ? "production" : "testing",
    evidence: fixEvidence(s.evidence),
  }));
  for (const f of ["requirements", "gotchas", "blockers"]) {
    g[f] = g[f].filter((x: any) => x && typeof x === "object").map((x: any) => ({ ...x, evidence: fixEvidence(x.evidence) }));
  }
  g.gotchas = g.gotchas.map((x: any) => ({ ...x, severity: ["blocker", "warning", "info"].includes(x.severity) ? x.severity : "info" }));
  for (const f of ["agent_can_do", "you_must_do", "open_questions"]) g[f] = g[f].map((x: any) => (typeof x === "string" ? x : JSON.stringify(x)));
  g.sources = g.sources.filter((s: any) => s && typeof s.url === "string").map((s: any) => ({ title: s.title || s.url, url: s.url }));
  const D = ["easy", "medium", "hard", "gated"];
  g.paths = g.paths
    .filter((p: any) => p && typeof p === "object" && p.name)
    .slice(0, 4)
    .map((p: any) => ({ ...p, recommended: Boolean(p.recommended), difficulty: D.includes(p.difficulty) ? p.difficulty : "medium", who_can_connect: p.who_can_connect || "—", wait: p.wait || "—", note: p.note || "" }));
  if (g.paths.length && !g.paths.some((p: any) => p.recommended)) g.paths[0].recommended = true;
  g.drafts = g.drafts.filter((d: any) => d && typeof d === "object" && d.content).slice(0, 3).map((d: any) => ({ title: d.title || "Draft", purpose: d.purpose || "", content: String(d.content) }));
  g.summary ??= "";
  g.scope_of_guide ??= "";
  return g;
}

function validate(g: any): string | null {
  if (g.__broken) return "verdict was not a JSON object";
  if (!g.app_name) return "missing app_name";
  if (g.steps.length < 3) return "fewer than 3 steps";
  if (!g.verdict.headline || g.verdict.headline === "Not determined") return "missing verdict";
  return null;
}

export async function runAgent(appInput: string, emit: (e: AgentEvent) => void): Promise<Guide> {
  const client = new Anthropic(); // reads ANTHROPIC_API_KEY
  const fetched = new Set<string>();
  const pages = new Map<string, string>(); // url -> fetched page text, for quote checks
  const seen = new Set<string>();

  const tools: any[] = [
    { type: "web_search_20250305", name: "web_search", max_uses: 8 },
    { type: "web_fetch_20250910", name: "web_fetch", max_uses: 12, max_content_tokens: 12000 },
    {
      name: "submit_guide",
      description: "Submit the finished guide. Call exactly once, at the end.",
      input_schema: guideToolSchema,
    },
  ];

  const messages: any[] = [
    {
      role: "user",
      content: `App the developer wants their users to connect: "${appInput}"\n\nInvestigate and submit the guide.`,
    },
  ];

  emit({ type: "status", message: `Starting investigation of "${appInput}"` });

  let submitted: any = null;
  for (let round = 0; round < MAX_ROUNDS && !submitted; round++) {
    const forceSubmit = round >= MAX_ROUNDS - 2;
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM_PROMPT,
      tools,
      tool_choice: forceSubmit ? { type: "tool", name: "submit_guide" } : { type: "auto" },
      messages,
    } as any);

    // Live "what is it doing right now" signal: fires when a block STARTS streaming.
    stream.on("streamEvent", (ev: any) => {
      if (ev.type !== "content_block_start") return;
      const b = ev.content_block;
      if (b?.type === "server_tool_use") {
        emit({ type: "step", step: 2 });
        emit({ type: "activity", message: b.name === "web_search" ? "Searching the web…" : "Opening a page…" });
      } else if (b?.type === "tool_use" && b.name === "submit_guide") {
        emit({ type: "step", step: 3 });
        emit({ type: "activity", message: "Writing the guide (usually 30–60s)…" });
      }
      else if (b?.type === "text") emit({ type: "activity", message: "Reading and reasoning…" });
    });

    stream.on("contentBlock", (block: any) => {
      if (block.type === "server_tool_use" && block.name === "web_search") {
        emit({ type: "search", query: block.input?.query ?? "" });
      } else if (block.type === "server_tool_use" && block.name === "web_fetch") {
        const url = block.input?.url ?? "";
        emit({ type: "read", url });
      } else if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
        for (const r of block.content) if (r.url) seen.add(r.url);
        emit({ type: "results", count: block.content.length });
      } else if (block.type === "web_fetch_tool_result") {
        const url = block.content?.url;
        if (url && block.content?.type === "web_fetch_result") {
          fetched.add(url);
          const src = block.content?.content?.source;
          if (src?.type === "text" && typeof src.data === "string") pages.set(url, src.data);
        }
      } else if (block.type === "tool_use" && block.name === "submit_guide") {
        emit({ type: "status", message: "Drafting the guide…" });
      }
    });

    const msg: any = await stream.finalMessage();
    messages.push({ role: "assistant", content: msg.content });

    const submit = msg.content.find((b: any) => b.type === "tool_use" && b.name === "submit_guide");
    if (submit) {
      let candidate: any;
      let problem: string | null;
      try {
        candidate = normalizeGuideInput(submit.input);
        problem = validate(candidate);
      } catch (e: any) {
        candidate = null;
        problem = `could not parse the guide (${e?.message || e})`;
      }
      if (!problem) {
        delete candidate.__broken;
        submitted = candidate;
        break;
      }
      if (round >= MAX_ROUNDS - 1) throw new Error(`The agent's guide was malformed (${problem}). Please try again.`);
      emit({ type: "status", message: `Guide was malformed (${problem}); asking the agent to fix it…` });
      messages.push({
        role: "user",
        content: [{ type: "tool_result", tool_use_id: submit.id, is_error: true, content: `Invalid guide: ${problem}. Call submit_guide again; every list field must be a JSON array, not a string.` }],
      });
      continue;
    }
    if (msg.stop_reason === "pause_turn") continue; // server tools still running; resume
    if (msg.stop_reason === "max_tokens") {
      messages.push({ role: "user", content: "You ran out of space. Call submit_guide now with what you have." });
      continue;
    }
    // end_turn without submitting: nudge
    messages.push({ role: "user", content: "Call submit_guide now with the complete guide." });
  }

  if (!submitted) throw new Error("The agent did not produce a guide. Try again.");

  emit({ type: "step", step: 4 });
  emit({ type: "status", message: "Checking every citation and quote against the pages the agent opened…" });
  const guide: Guide = {
    ...submitted,
    slug: slugify(submitted.app_name || appInput),
    generated_by: "live-agent",
    last_checked: new Date().toISOString().slice(0, 10),
  };
  const auditChecks = auditCitations(guide, fetched, seen, pages);

  emit({ type: "step", step: 5 });
  emit({ type: "status", message: "Probing the provider's live OAuth endpoints…" });
  const probeChecks = await runProbes(guide);

  guide.checks = [...auditChecks, ...probeChecks];
  for (const c of guide.checks) emit({ type: "check", label: c.label, result: c.result, detail: c.detail });
  return guide;
}
