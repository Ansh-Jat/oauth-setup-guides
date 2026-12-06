import { readLatest } from "@/lib/runs";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const snap = await readLatest((await params).id).catch(() => null);
  if (!snap) return Response.json({ error: "Run not found" }, { status: 404 });
  return Response.json(snap, { headers: { "cache-control": "no-store" } });
}
