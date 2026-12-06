import { getGuide } from "@/lib/guides";
import { loadGuide } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * Machine-readable guide, so coding agents (or Composio itself) can consume the same
 * guidance a human reads: /api/guides/slack (library) or /api/guides/zoom-mx9fk8by (agent-generated).
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  const g = getGuide(id) ?? (await loadGuide(id));
  if (!g) return Response.json({ error: "Guide not found" }, { status: 404 });
  return Response.json(g, { headers: { "access-control-allow-origin": "*" } });
}
