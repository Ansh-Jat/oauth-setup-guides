import { after } from "next/server";
import { runAgent, type AgentEvent } from "@/lib/agent";
import { saveGuide } from "@/lib/store";
import { newRunId, writeSnapshot, type RunSnapshot } from "@/lib/runs";
import { APPS, candidateSlugs } from "@/lib/apps";

export const runtime = "nodejs";
export const maxDuration = 300; // research takes 1–3 minutes
export const dynamic = "force-dynamic";

type Ev = AgentEvent | { type: "run"; id: string } | { type: "saved"; id: string | null };

export async function POST(req: Request) {
  const { app } = await req.json().catch(() => ({ app: "" }));
  const input = String(app || "").trim().slice(0, 120);
  if (!input) return Response.json({ error: "Enter an app name or website." }, { status: 400 });
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "Live generation is not configured on this deployment (missing ANTHROPIC_API_KEY)." }, { status: 503 });
  }

  const encoder = new TextEncoder();
  const snap: RunSnapshot = { id: newRunId(input), app: input, startedAt: new Date().toISOString(), status: "running", step: 1, events: [] };
  let seq = 0;
  let clientOpen = true;
  let controller!: ReadableStreamDefaultController;
  let lastStep = 0;

  const persist = () => writeSnapshot(snap, seq++).catch(() => {});

  const send = (e: Ev) => {
    if (e.type !== "activity" && e.type !== "guide") snap.events.push({ ...e, t: Date.now() });
    if (e.type === "step" && e.step > snap.step) snap.step = e.step;
    if (clientOpen) {
      try { controller.enqueue(encoder.encode(JSON.stringify(e) + "\n")); } catch { clientOpen = false; }
    }
    // Save progress at each new stage so a returning visitor sees where the run is.
    if (snap.step !== lastStep) { lastStep = snap.step; void persist(); }
  };

  const stream = new ReadableStream({
    start(c) {
      controller = c;
    },
    cancel() {
      clientOpen = false; // browser left; the run continues in the background
    },
  });

  // The work runs independently of the browser connection: if the developer closes the tab,
  // after() keeps the function alive until the guide is saved.
  const work = (async () => {
    send({ type: "run", id: snap.id });
    send({ type: "step", step: 1 });
    const match = APPS.find((a) => candidateSlugs(input).includes(a.slug));
    send({
      type: "finding",
      text: match ? `Identified: ${match.name}` : `Researching "${input}"`,
      detail: match ? `In our 100-app index (${match.category}).` : "Not in our index; the agent will work out which provider and API you mean.",
    });
    try {
      const guide = await runAgent(input, send);
      send({ type: "guide", guide });
      send({ type: "step", step: 6 });
      let id: string | null = null;
      try { id = await saveGuide(guide); } catch { id = null; }
      snap.status = "done";
      snap.guideId = id;
      send({ type: "saved", id });
    } catch (e: any) {
      snap.status = "error";
      const msg = String(e?.message || "Something went wrong.");
      snap.error = /credit balance|billing/i.test(msg)
        ? "Live research is paused because this demo's API credit ran out. All library guides and earlier agent guides still work."
        : /rate.?limit|429|overloaded|529/i.test(msg)
          ? "The AI service is busy right now. Please try again in a minute."
          : msg;
      send({ type: "error", message: snap.error! });
    } finally {
      await persist();
      if (clientOpen) { try { controller.close(); } catch {} }
    }
  })();
  after(() => work);

  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
