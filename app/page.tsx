import { listGuides } from "@/lib/guides";
import { SearchBox } from "@/components/SearchBox";

export default function Home() {
  const guides = listGuides();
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
        <h2 className="section-title">Ready-made guides</h2>
        <div className="cards">
          {guides.map((g) => (
            <a key={g.slug} href={`/guides/${g.slug}`} className="card">
              <div className="card-top">
                <strong>{g.app_name}</strong>
                <span className={`diff diff-${g.verdict.difficulty}`}>{g.verdict.difficulty}</span>
              </div>
              <dl className="mini">
                <div><dt>Works for you</dt><dd>{g.verdict.time_to_testing}</dd></div>
                <div><dt>Works for every user</dt><dd>{g.verdict.time_to_production}</dd></div>
              </dl>
            </a>
          ))}
        </div>
        <p className="muted small">Not listed? Type it in the search box and an agent will research it live.</p>
      </section>
    </>
  );
}
