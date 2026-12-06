import facts from "@/data/benchmark-facts.json";
import results from "@/data/benchmark-results.json";

export const metadata = { title: "How our guides fit with Composio's walkthroughs — OAuth Runway" };

type Code = "C" | "P" | "M" | "X";
const VALUE: Record<Code, number> = { C: 1, P: 0.5, M: 0, X: 0 };
const LABEL: Record<Code, string> = { C: "Covered", P: "Partial", M: "Missing", X: "Contradicts" };
const NAMES: Record<string, string> = {
  slack: "Slack", gmail: "Gmail", github: "GitHub", notion: "Notion", hubspot: "HubSpot",
  linkedin: "LinkedIn", outlook: "Outlook", calendly: "Calendly", salesforce: "Salesforce",
};

function score(s: string) {
  const codes = s.split("") as Code[];
  return { pts: codes.reduce((a, c) => a + VALUE[c], 0), n: codes.length, codes };
}
function pct(pts: number, n: number) {
  return Math.round((pts / n) * 100);
}
function tally(list: string[]) {
  const t = { C: 0, P: 0, M: 0, X: 0 } as Record<Code, number>;
  list.join("").split("").forEach((c) => (t[c as Code] += 1));
  return t;
}

function Dots({ codes }: { codes: Code[] }) {
  return (
    <span className="bm-dots">
      {codes.map((c, i) => (
        <span key={i} className={`bm-dot bm-${c}`} title={`Fact ${i + 1}: ${LABEL[c]}`} />
      ))}
    </span>
  );
}

export default function Benchmark() {
  const apps = Object.keys(results.planning.apps) as (keyof typeof results.planning.apps)[];

  const aRows = apps.map((a) => ({
    app: a,
    c: score(results.planning.apps[a].composio),
    o: score(results.planning.apps[a].ours),
  }));
  const aC = aRows.reduce((s, r) => ({ pts: s.pts + r.c.pts, n: s.n + r.c.n }), { pts: 0, n: 0 });
  const aO = aRows.reduce((s, r) => ({ pts: s.pts + r.o.pts, n: s.n + r.o.n }), { pts: 0, n: 0 });
  const aCt = tally(apps.map((a) => results.planning.apps[a].composio));

  const bRows = apps.map((a) => ({ app: a, o: score(results.setup.apps[a].ours), facts: results.setup.apps[a].facts }));
  const bO = bRows.reduce((s, r) => ({ pts: s.pts + r.o.pts, n: s.n + r.o.n }), { pts: 0, n: 0 });
  const bOt = tally(apps.map((a) => results.setup.apps[a].ours));

  const gaps = bRows.flatMap((r) =>
    r.o.codes.map((c, i) => ({ app: r.app, c, fact: r.facts[i] })).filter((g) => g.c === "M" || g.c === "X"),
  );

  return (
    <div className="prose">
      <h1>How our guides fit with Composio&apos;s walkthroughs</h1>
      <p>
        Composio already publishes a click-by-click setup walkthrough for each app at <code>composio.dev/auth/&lt;app&gt;</code>. Before
        building more, we wanted to know where our guides add something and where they fall short. We compared both for the 9 apps where both
        exist, in both directions, because grading only on our own fact list would be rigged in our favour.
      </p>

      <div className="bm-headline">
        <div className="bm-box">
          <div className="bm-k">Test A · planning facts (our list)</div>
          <div className="bm-v"><b>{pct(aO.pts, aO.n)}%</b> ours · <b>{pct(aC.pts, aC.n)}%</b> Composio</div>
          <div className="muted">{aO.n} facts about limits, reviews, timelines and blockers</div>
        </div>
        <div className="bm-box">
          <div className="bm-k">Test B · setup facts (Composio&apos;s list)</div>
          <div className="bm-v"><b>{pct(bO.pts, bO.n)}%</b> ours · <b>100%</b> Composio</div>
          <div className="muted">{bO.n} key setup facts the judge picked from Composio&apos;s pages</div>
        </div>
      </div>

      <h2>What it means</h2>
      <ul>
        <li>
          <b>The two sets of guides answer different questions.</b> Composio&apos;s guides are click-by-click setup walkthroughs with screenshots: where a field
          is and what to paste. Ours answer the planning question first: will this take a day or two months, and what will block launch.
        </li>
        <li>
          <b>Launch-plan facts are the gap we fill.</b> The walkthroughs are built to get the app configured, so most planning facts are out of
          their scope: of {aC.n}, they fully cover {aCt.C} and partly cover {aCt.P}. Facts like HubSpot&apos;s 25-install cap, Slack&apos;s limit for
          unlisted apps, Google&apos;s 100-user cap and Microsoft&apos;s publisher verification are what turn a weekend integration into a multi-week
          project, so they are what our guides lead with.
        </li>
        <li>
          <b>Our guides cover most of Composio&apos;s setup steps, but not all.</b> Of {bO.n} setup facts we fully cover {bOt.C}, partly
          cover {bOt.P}, miss {bOt.M} and disagree on {bOt.X}. Most of the misses are on the Composio side of the setup (choose OAuth2, tick
          &ldquo;Use your own developer authentication&rdquo;, copy the <code>ac_</code> ID), plus a few sharp details listed below.
        </li>
        <li>
          <b>The two work best together:</b> our guide to decide and plan, Composio&apos;s walkthrough to click through the setup. Each of our guides for these 9 apps now links to the matching walkthrough.
        </li>
      </ul>

      <h2>Test A: planning facts</h2>
      <p className="muted">
        One dot per fact: <span className="bm-dot bm-C" /> covered <span className="bm-dot bm-P" /> partial <span className="bm-dot bm-M" /> missing{" "}
        <span className="bm-dot bm-X" /> contradicts. Hover a dot for its number; the full facts are listed further down.
      </p>
      <table>
        <thead><tr><th>App</th><th>Composio</th><th>Ours</th></tr></thead>
        <tbody>
          {aRows.map((r) => (
            <tr key={r.app}>
              <td>
                <b>{NAMES[r.app]}</b>
                <div className="muted small">
                  <a href={facts.apps[r.app].composio} target="_blank" rel="noreferrer">Composio guide</a> ·{" "}
                  <a href={facts.apps[r.app].ours.replace("https://oauth-setup-guides-ten.vercel.app", "")}>ours</a>
                </div>
              </td>
              <td><Dots codes={r.c.codes} /> {pct(r.c.pts, r.c.n)}%</td>
              <td><Dots codes={r.o.codes} /> {pct(r.o.pts, r.o.n)}%</td>
            </tr>
          ))}
          <tr><td><b>All</b></td><td><b>{pct(aC.pts, aC.n)}%</b></td><td><b>{pct(aO.pts, aO.n)}%</b></td></tr>
        </tbody>
      </table>

      <h2>Test B: Composio&apos;s setup facts, checked in our guides</h2>
      <table>
        <thead><tr><th>App</th><th>Ours</th><th>What we missed or disagree on</th></tr></thead>
        <tbody>
          {bRows.map((r) => (
            <tr key={r.app}>
              <td><b>{NAMES[r.app]}</b></td>
              <td><Dots codes={r.o.codes} /> {pct(r.o.pts, r.o.n)}%</td>
              <td className="small">
                {r.o.codes.map((c, i) => (c === "M" || c === "X") ? <div key={i}>{c === "X" ? "Disagree: " : "Missing: "}{r.facts[i]}</div> : null)}
                {r.o.codes.every((c) => c === "C" || c === "P") && <span className="muted">Nothing missing</span>}
              </td>
            </tr>
          ))}
          <tr><td><b>All</b></td><td><b>{pct(bO.pts, bO.n)}%</b></td><td className="small muted">{gaps.length} gaps to fix</td></tr>
        </tbody>
      </table>

      <h2>Where the guides disagree</h2>
      <ul>
        {results.disagreements.map((d, i) => (
          <li key={i}>
            <b>{NAMES[d.app]}</b>: {d.text}{" "}
            {d.source && <a href={d.source} target="_blank" rel="noreferrer">Salesforce docs</a>}
          </li>
        ))}
      </ul>

      <h2>Method</h2>
      <ol>
        <li><b>Fix the facts before scoring.</b> We wrote the Test A list (5–6 facts per app that change a launch plan, each backed by provider docs or our own hands-on test) and committed it to the repo before judging any page.</li>
        <li><b>Same judge, same prompt.</b> An LLM reader (Claude via web fetch) read each live page and labelled every fact Covered, Partial, Missing or Contradicts. Every page got the identical prompt and fact list.</li>
        <li><b>Reverse the test.</b> For Test B the judge picked the 5 most important setup facts from each Composio page, and we checked our page for them with the same prompt.</li>
        <li><b>Score.</b> Covered = 1, partial = ½, missing or contradicts = 0. Raw labels are in <code>data/benchmark-results.json</code>.</li>
        <li><b>Check disagreements by hand.</b> Where the judge found a contradiction, we checked the provider&apos;s own docs.</li>
      </ol>

      <h2>Caveats</h2>
      <ul>
        <li><b>We wrote the Test A list, from the same research behind our guides.</b> A perfect score there is expected and proves coverage, not superiority. That is why Test B exists.</li>
        <li><b>The judge is an LLM.</b> Labels can be wrong at the edges, especially Partial vs Covered. Each label carries a one-line reason in our run log.</li>
        <li><b>Different goals.</b> Composio&apos;s pages are setup walkthroughs with screenshots, and they don&apos;t try to be planning guides. Test A measures something they weren&apos;t built for.</li>
        <li><b>Dates differ.</b> Our guides were checked in December 2026; some Composio pages were last fetched in November, and two (Slack, Outlook) still show the older v1 redirect URL.</li>
        <li><b>9 apps, about 93 facts.</b> Small sample. Salesforce is our live-agent guide; the other 8 are library guides.</li>
      </ul>

      <h2>The Test A facts</h2>
      {apps.map((a) => (
        <details key={a}>
          <summary>{NAMES[a]}</summary>
          <ol>{facts.apps[a].facts.map((f, i) => <li key={i}>{f}</li>)}</ol>
        </details>
      ))}
    </div>
  );
}
