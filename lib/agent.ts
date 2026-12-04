import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT } from "./prompt";
import { guideToolSchema } from "./schema";
import { auditCitations, runProbes } from "./probes";
import type { Guide } from "./types";

export type AgentEvent =
  | { type: "status"; message: string }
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

export async function runAgent(appInput: string, emit: (e: AgentEvent) => void): Promise<Guide> {
  const client = new Anthropic(); // reads ANTHROPIC_API_KEY
  const fetched = new Set<string>();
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
        if (url && block.content?.type === "web_fetch_result") fetched.add(url);
      } else if (block.type === "tool_use" && block.name === "submit_guide") {
        emit({ type: "status", message: "Drafting the guide…" });
      }
    });

    const msg: any = await stream.finalMessage();
    messages.push({ role: "assistant", content: msg.content });

    const submit = msg.content.find((b: any) => b.type === "tool_use" && b.name === "submit_guide");
    if (submit) {
      submitted = submit.input;
      break;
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

  emit({ type: "status", message: "Checking every citation against pages the agent actually opened…" });
  const guide: Guide = {
    ...submitted,
    slug: slugify(submitted.app_name || appInput),
    generated_by: "live-agent",
    last_checked: new Date().toISOString().slice(0, 10),
  };
  const auditChecks = auditCitations(guide, fetched, seen);

  emit({ type: "status", message: "Probing the provider's live endpoints…" });
  const probeChecks = await runProbes(guide);

  guide.checks = [...auditChecks, ...probeChecks];
  for (const c of guide.checks) emit({ type: "check", label: c.label, result: c.result, detail: c.detail });
  return guide;
}
