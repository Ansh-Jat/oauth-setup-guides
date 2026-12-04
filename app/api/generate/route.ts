import { runAgent, type AgentEvent } from "@/lib/agent";
import { saveGuide } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 300; // research takes 1–3 minutes
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { app } = await req.json().catch(() => ({ app: "" }));
  const input = String(app || "").trim().slice(0, 120);
  if (!input) return Response.json({ error: "Enter an app name or website." }, { status: 400 });
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "Live generation is not configured on this deployment (missing ANTHROPIC_API_KEY)." }, { status: 503 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (e: AgentEvent | { type: "saved"; id: string | null }) =>
        controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      // keep-alive so proxies don't drop a quiet connection
      const ping = setInterval(() => controller.enqueue(encoder.encode("\n")), 15000);
      try {
        const guide = await runAgent(input, send);
        send({ type: "guide", guide });
        let id: string | null = null;
        try { id = await saveGuide(guide); } catch { id = null; }
        send({ type: "saved", id });
      } catch (e: any) {
        send({ type: "error", message: e?.message || "Something went wrong." });
      } finally {
        clearInterval(ping);
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
