import { listGuides } from "@/lib/guides";
import { APPS } from "@/lib/apps";
import { isFresh, listGenerated } from "@/lib/store";
import { SearchBox } from "@/components/SearchBox";
import { AppIndex, type IndexRow } from "@/components/AppIndex";
import type { Guide } from "@/lib/types";
import { composioStatus, guideComposioStatus, COMPOSIO_SOURCE, COMPOSIO_CHECKED } from "@/lib/composio";
import { ComposioBadge } from "@/components/ComposioBadge";

export const revalidate = 60; // pick up newly generated guides within a minute

const ORDER = ["easy", "medium", "hard", "gated"];

/** "easy → gated" when the paths span several difficulties. */
function range(g: Guide): string[] {
  const ds = (g.paths ?? []).map((p) => p.difficulty);
  if (ds.length < 2) return [g.verdict.difficulty];
  const sorted = ds.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  const lo = sorted[0], hi = sorted[sorted.length - 1];
  return lo === hi ? [lo] : [lo, hi];
}

export default async function Home() {
  const guides = listGuides();
  const generated = await listGenerated().catch(() => new Map());
  const curated = new Map(guides.map((g) => [g.slug, g]));

  const rows: IndexRow[] = APPS.map((a) => {
    const c = curated.get(a.slug);
    const composio = composioStatus(a.slug);
    if (c) return { name: a.name, category: a.category, composio, status: "ready", href: `/guides/${a.slug}`, difficulty: c.verdict.difficulty };
    const gen = generated.get(a.slug);
    if (gen && isFresh(gen)) return { name: a.name, category: a.category, composio, status: "generated", href: `/g/${gen.id}`, date: gen.uploadedAt.slice(0, 10) };
    return { name: a.name, category: a.category, composio, status: "live", href: `/generate?app=${encodeURIComponent(a.name)}` };
  });
  const counts = { ready: rows.filter((r) => r.status === "ready").length, generated: rows.filter((r) => r.status === "generated").length };

  return (
    <>
      <section className="hero">
        <h1>How long until your users can connect <em>this</em> app?</h1>
        <p className="lede">
          To let users connect an app under your name, you need your own OAuth app with that provider, and sometimes their approval.
          Look up any app to see how hard it is, how long it takes, and what to do next.
        </p>
        <SearchBox library={guides.map((g) => ({ slug: g.slug, app_name: g.app_name }))} />
      </section>

      <section id="library">
        <h2 className="section-title">Checked guides</h2>
        <div className="cards">
          {guides.map((g) => {
            const r = range(g);
            return (
              <a key={g.slug} href={`/guides/${g.slug}`} className="card">
                <div className="card-top">
                  <strong>{g.app_name}</strong>
                  <span className="diff-range">
                    {r.map((d, i) => (
                      <span key={d}>{i > 0 && <span className="arrow" aria-label="to"> → </span>}<span className={`diff diff-${d}`}>{d}</span></span>
                    ))}
                  </span>
                </div>
                <ComposioBadge status={guideComposioStatus(g)} short />
                <dl className="mini">
                  <div><dt>Works for you</dt><dd>{g.verdict.time_to_testing}</dd></div>
                  <div><dt>Works for every user</dt><dd>{g.verdict.time_to_production}</dd></div>
                </dl>
              </a>
            );
          })}
        </div>
      </section>

      <section id="all-apps" className="all-apps">
        <h2 className="section-title">All 100 apps</h2>
        <p className="muted small">
          {counts.ready} checked guides, {counts.generated} researched by the agent in the last 30 days (unreviewed), the rest generated on demand.
          Popular apps that offer OAuth; the agent confirms the details when it researches each one.
          Composio status comes from <a href={COMPOSIO_SOURCE} target="_blank" rel="noreferrer">Composio's managed OAuth directory</a> (checked {COMPOSIO_CHECKED}).
        </p>
        <AppIndex rows={rows} />
      </section>
    </>
  );
}
