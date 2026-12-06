import { candidateSlugs } from "@/lib/apps";
import { isFresh, listGenerated } from "@/lib/store";

export const dynamic = "force-dynamic";

/** GET /api/recent?app=Airtable → the most recent generated guide for that app if younger than 30 days. */
export async function GET(req: Request) {
  const app = new URL(req.url).searchParams.get("app") || "";
  try {
    const gen = await listGenerated();
    for (const slug of candidateSlugs(app)) {
      const hit = gen.get(slug);
      if (hit && isFresh(hit)) return Response.json({ id: hit.id, uploadedAt: hit.uploadedAt });
    }
  } catch {
    /* storage unavailable: just generate */
  }
  return Response.json({ id: null });
}
