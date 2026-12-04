import type { Evidence, Guide, Step } from "@/lib/types";
import { ShareBar } from "./ShareBar";

const DIFF: Record<string, { label: string; blurb: string }> = {
  easy: { label: "Easy", blurb: "Self-serve. No provider review needed to go live." },
  medium: { label: "Medium", blurb: "Quick to start; a review or limit applies before broad launch." },
  hard: { label: "Hard", blurb: "Mandatory verification of weeks, possibly paid." },
  gated: { label: "Gated", blurb: "The provider must approve you before the API works." },
};

function host(u: string) {
  try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; }
}

export function EvidenceChip({ e }: { e?: Evidence }) {
  if (!e) return null;
  const label = e.type === "tested" ? "Tested" : e.type === "sourced" ? "Sourced" : "Uncertain";
  return (
    <span className={`ev ev-${e.type}`}>
      <span className="ev-label" title={e.note || undefined}>{label}</span>
      {e.sources?.slice(0, 3).map((s) => (
        <a key={s} href={s} target="_blank" rel="noreferrer" className="ev-src">{host(s)}</a>
      ))}
      {e.note && <span className="ev-note">{e.note}</span>}
    </span>
  );
}

const OWNER = {
  agent: { icon: "◆", text: "Agent can do" },
  you: { icon: "●", text: "You" },
  wait: { icon: "◷", text: "Wait on provider" },
} as const;

function StepList({ steps, start }: { steps: Step[]; start: number }) {
  return (
    <ol className="steps" start={start}>
      {steps.map((s, i) => (
        <li key={i} className={`step owner-${s.owner}`}>
          <span className="num">{start + i}</span>
          <div className="step-head">
            <span className={`owner owner-${s.owner}`}>{OWNER[s.owner].icon} {OWNER[s.owner].text}</span>
            <strong>{s.title}</strong>
            {s.est_time && <span className="est">{s.est_time}</span>}
          </div>
          <p>{s.detail}</p>
          <EvidenceChip e={s.evidence} />
        </li>
      ))}
    </ol>
  );
}

export function GuideView({ g, shareUrl }: { g: Guide; shareUrl?: string }) {
  const d = DIFF[g.verdict.difficulty] ?? DIFF.medium;
  const testing = g.steps.filter((s) => s.stage === "testing");
  const prod = g.steps.filter((s) => s.stage === "production");
  const counts = (["tested", "sourced", "uncertain"] as const).map((t) => ({
    t,
    n: [g.verdict.evidence, ...g.steps.map((s) => s.evidence), ...g.requirements.map((r) => r.evidence), ...g.gotchas.map((r) => r.evidence), ...g.blockers.map((r) => r.evidence)]
      .filter((e) => e?.type === t).length,
  }));

  return (
    <article className="guide">
      <header className="guide-head">
        <div className="kicker">
          {g.generated_by === "curated" ? "Library guide · agent-researched, human-checked" : "Generated live by the research agent"} · checked {g.last_checked}
        </div>
        <h1>{g.app_name}</h1>
        <p className="scope">{g.scope_of_guide}</p>
        <ShareBar g={g} shareUrl={shareUrl} />
      </header>

      <section className={`verdict diff-${g.verdict.difficulty}`}>
        <div className="verdict-top">
          <span className={`diff diff-${g.verdict.difficulty}`}>{d.label}</span>
          <span className="diff-blurb">{d.blurb}</span>
        </div>
        <p className="headline">{g.verdict.headline}</p>
        <dl className="stats">
          <div><dt>Working for you</dt><dd>{g.verdict.time_to_testing}</dd></div>
          <div><dt>Working for every user</dt><dd>{g.verdict.time_to_production}</dd></div>
          <div><dt>Your hands-on effort</dt><dd>{g.verdict.hands_on_effort}</dd></div>
          <div><dt>Cost</dt><dd>{g.verdict.cost}</dd></div>
        </dl>
        <EvidenceChip e={g.verdict.evidence} />
      </section>

      <p className="summary">{g.summary}</p>

      <section className="composio">
        <strong>Composio:</strong>{" "}
        {g.composio.managed_oauth === "yes" ? "A managed OAuth app exists, so you can start today and switch to your own app later." : g.composio.managed_oauth === "no" ? "No managed OAuth app — you need your own." : "Managed OAuth availability not confirmed."}{" "}
        {g.composio.note}
      </section>

      <div className="evidence-bar">
        This guide: {counts.map((c) => <span key={c.t} className={`ev ev-${c.t}`}><span className="ev-label">{c.n} {c.t}</span></span>)}
        <a href="/about#evidence">What do these mean?</a>
      </div>

      {testing.length > 0 && (
        <section>
          <h2><span className="stage-num">1</span> Working for you <small>— connect your own account to build and test</small></h2>
          <StepList steps={testing} start={1} />
        </section>
      )}
      {prod.length > 0 && (
        <section>
          <h2><span className="stage-num">2</span> Working for every user <small>— no warnings, caps or degraded limits</small></h2>
          <StepList steps={prod} start={testing.length + 1} />
        </section>
      )}

      <section className="split">
        <div>
          <h3>◆ What an agent can do for you</h3>
          <ul>{g.agent_can_do.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </div>
        <div>
          <h3>● Where you take over</h3>
          <ul>{g.you_must_do.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </div>
      </section>

      {g.gotchas.length > 0 && (
        <section>
          <h2>Gotchas that change your plan</h2>
          <ul className="claims">
            {g.gotchas.map((x, i) => (
              <li key={i} className={`sev-${x.severity}`}>
                <span className={`sev sev-${x.severity}`}>{x.severity}</span> {x.text}
                <EvidenceChip e={x.evidence} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>Requirements</h2>
        <ul className="claims">
          {g.requirements.map((x, i) => <li key={i}>{x.text}<EvidenceChip e={x.evidence} /></li>)}
        </ul>
      </section>

      {g.blockers.length > 0 && (
        <section>
          <h2>If you get blocked</h2>
          <div className="blockers">
            {g.blockers.map((b, i) => (
              <div key={i} className="blocker">
                <div className="b-problem">{b.problem}</div>
                <div className="b-fix">→ {b.what_to_do}</div>
                <EvidenceChip e={b.evidence} />
              </div>
            ))}
          </div>
        </section>
      )}

      {g.open_questions.length > 0 && (
        <section className="unknowns">
          <h2>What we couldn't verify</h2>
          <ul>{g.open_questions.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </section>
      )}

      {g.checks && g.checks.length > 0 && (
        <section>
          <h2>{g.generated_by === "curated" ? "Hands-on attempts & checks" : "Automated checks the agent ran"}</h2>
          <ul className="checks">
            {g.checks.map((c, i) => (
              <li key={i}><span className={`chk chk-${c.result}`}>{c.result}</span> <strong>{c.label}.</strong> {c.detail}</li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>Sources</h2>
        <ul className="sources">
          {g.sources.map((s, i) => <li key={i}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> <span className="muted">{host(s.url)}</span></li>)}
        </ul>
      </section>
    </article>
  );
}
