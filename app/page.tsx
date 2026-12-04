import { listGuides } from "@/lib/guides";
import { SearchBox } from "@/components/SearchBox";

export default function Home() {
  const guides = listGuides();
  return (
    <>
      <section className="hero">
        <h1>How long until your users can connect <em>this</em> app?</h1>
        <p className="lede">
          Before your agent's users can connect Gmail, Slack or HubSpot under <b>your</b> name, you need your own OAuth app with that provider, and sometimes the provider's approval.
          That can take ten minutes or ten weeks. Look up an app and get a plan you can share: how hard it is, how long it takes, what can block you, and which steps an agent can do for you.
        </p>
        <SearchBox library={guides.map((g) => ({ slug: g.slug, app_name: g.app_name }))} />
      </section>

      <section className="explain">
        <div><span className="stage-num">1</span><h3>Working for you</h3><p>You can connect your own account. Usually minutes.</p></div>
        <div><span className="stage-num">2</span><h3>Working for every user</h3><p>Any customer can connect without warning screens, user caps or throttled APIs. This is where reviews and waiting happen.</p></div>
        <div><span className="stage-num">✓</span><h3>Evidence on every claim</h3><p>Each line is marked <span className="ev ev-tested"><span className="ev-label">Tested</span></span> <span className="ev ev-sourced"><span className="ev-label">Sourced</span></span> or <span className="ev ev-uncertain"><span className="ev-label">Uncertain</span></span>.</p></div>
      </section>

      <section id="library">
        <h2 className="section-title">Library <small>{guides.length} apps, picked to cover every kind of setup path</small></h2>
        <div className="cards">
          {guides.map((g) => (
            <a key={g.slug} href={`/guides/${g.slug}`} className={`card diff-${g.verdict.difficulty}`}>
              <div className="card-top">
                <strong>{g.app_name}</strong>
                <span className={`diff diff-${g.verdict.difficulty}`}>{g.verdict.difficulty}</span>
              </div>
              <p>{g.verdict.headline}</p>
              <dl className="mini">
                <div><dt>You</dt><dd>{g.verdict.time_to_testing}</dd></div>
                <div><dt>Every user</dt><dd>{g.verdict.time_to_production}</dd></div>
              </dl>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
