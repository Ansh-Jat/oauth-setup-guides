import type { Evidence, EvidenceType, Guide, Step } from "@/lib/types";
import { ShareBar } from "./ShareBar";
import { DraftBlock } from "./DraftBlock";
import { ComposioBadge } from "./ComposioBadge";
import { guideComposioStatus, COMPOSIO_SOURCE, composioWalkthrough } from "@/lib/composio";

/** Display name + CSS key for each evidence type ("uncertain" is legacy → inferred). */
export const EV: Record<EvidenceType, { label: string; key: string }> = {
  tested: { label: "Tested", key: "tested" },
  sourced: { label: "Documented", key: "sourced" },
  reported: { label: "Reported", key: "reported" },
  inferred: { label: "Inferred", key: "inferred" },
  uncertain: { label: "Inferred", key: "inferred" },
};

const DIFF: Record<string, string> = {
  easy: "Self-serve, no review",
  medium: "Quick start, review or limits later",
  hard: "Mandatory multi-week verification",
  gated: "Provider must approve you first",
};

const OWNER = { agent: "Agent", you: "You", wait: "Wait" } as const;

function host(u: string) {
  try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; }
}

/** Compact evidence: one pill + first source. Extra sources and the note fold into "why". */
export function EvidenceChip({ e }: { e?: Evidence }) {
  if (!e) return null;
  const meta = EV[e.type] ?? EV.inferred;
  const [first, ...rest] = e.sources || [];
  const more = Boolean(e.note || rest.length || e.quote);
  return (
    <div className={`ev ev-${meta.key}`}>
      <span className="ev-label">{meta.label}</span>
      {e.quote_verified && <span className="qv" title="Code found this quote on the cited page">✓ quote checked</span>}
      {first && <a href={first} target="_blank" rel="noreferrer" className="ev-src">{host(first)}</a>}
      {more && (
        <details className="ev-more">
          <summary>why</summary>
          {e.quote && <blockquote>“{e.quote}”</blockquote>}
          {e.note && <p>{e.note}</p>}
          {rest.map((s) => <a key={s} href={s} target="_blank" rel="noreferrer">{host(s)}</a>)}
        </details>
      )}
    </div>
  );
}

function StepList({ steps, start }: { steps: Step[]; start: number }) {
  return (
    <ol className="steps">
      {steps.map((s, i) => (
        <li key={i} className={`step owner-${s.owner}`}>
          <span className="num" aria-hidden="true">{start + i}</span>
          <div className="step-body">
            <div className="step-head">
              <strong>{s.title}</strong>
              <span className={`owner owner-${s.owner}`}>{OWNER[s.owner]}</span>
              {s.est_time && <span className="est">{s.est_time}</span>}
            </div>
            <p>{s.detail}</p>
            <EvidenceChip e={s.evidence} />
          </div>
        </li>
      ))}
    </ol>
  );
}

function More({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  if (count === 0) return null;
  return (
    <details className="more">
      <summary>{title}{count !== undefined && <span className="count">{count}</span>}</summary>
      <div className="more-body">{children}</div>
    </details>
  );
}

export function GuideView({ g, shareUrl }: { g: Guide; shareUrl?: string }) {
  const testing = g.steps.filter((s) => s.stage === "testing");
  const prod = g.steps.filter((s) => s.stage === "production");
  const watchOut = g.gotchas.filter((x) => x.severity !== "info");
  const fyi = g.gotchas.filter((x) => x.severity === "info");
  const all = [g.verdict.evidence, ...g.steps.map((s) => s.evidence), ...g.requirements.map((r) => r.evidence), ...g.gotchas.map((r) => r.evidence), ...g.blockers.map((r) => r.evidence)];
  const n = (k: string) => all.filter((e) => e && (EV[e.type] ?? EV.inferred).key === k).length;
  const quotesOk = all.filter((e) => e?.quote_verified).length;
  const cstatus = guideComposioStatus(g);
  const paths = g.paths ?? [];
  const rec = paths.find((p) => p.recommended);

  return (
    <article className="guide">
      <header className="guide-head">
        <p className="kicker">{g.generated_by === "curated" ? "Library guide" : "Generated live by agent"} · checked {g.last_checked}</p>
        <h1>{g.app_name}</h1>
        <p className="scope">{g.scope_of_guide}</p>
        <p className="badges"><ComposioBadge status={cstatus} /></p>
        {composioWalkthrough(g.slug) && (
          <p className="walkthrough">
            This guide is the plan. For screenshots of each screen, use it alongside{" "}
            <a href={composioWalkthrough(g.slug)} target="_blank" rel="noreferrer">Composio&apos;s click-by-click walkthrough for {g.app_name}</a>.
          </p>
        )}
        {g.generated_by === "live-agent" && (
          <p className="unreviewed">
            Written by the research agent on {g.last_checked} and not yet reviewed by a person. Guides are reused for 30 days.{" "}
            <a href={`/generate?app=${encodeURIComponent(g.app_name)}&fresh=1`}>Research again</a>
          </p>
        )}
      </header>

      <section className={`verdict diff-${g.verdict.difficulty}`} aria-label="Verdict">
        <div className="verdict-top">
          <span className={`diff diff-${g.verdict.difficulty}`}>{g.verdict.difficulty}</span>
          <span className="diff-blurb">{DIFF[g.verdict.difficulty]}</span>
        </div>
        <p className="headline">{g.verdict.headline}</p>
        <dl className="stats">
          <div><dt>Works for you</dt><dd>{g.verdict.time_to_testing}</dd></div>
          <div><dt>Works for every user</dt><dd>{g.verdict.time_to_production}</dd></div>
          <div><dt>Your effort</dt><dd>{g.verdict.hands_on_effort}</dd></div>
          <div><dt>Cost</dt><dd>{g.verdict.cost}</dd></div>
        </dl>
        {cstatus === "managed" && (
          <p className="tip"><b>Shortcut:</b> Composio has a managed OAuth app for {g.app_name}. You can launch on it today and switch to your own app later.</p>
        )}
        {cstatus === "byo" && (
          <p className="tip"><b>Note:</b> Composio has no managed OAuth app for {g.app_name}, so you need your own (<a href={COMPOSIO_SOURCE} target="_blank" rel="noreferrer">Composio directory</a>).</p>
        )}
      </section>

      <div className="guide-tools">
        <ShareBar g={g} shareUrl={shareUrl} />
        <p className="evidence-bar">
          {n("tested")} tested · {n("sourced")} documented · {n("reported")} reported · {n("inferred")} inferred{quotesOk > 0 && <> · <b>{quotesOk} quotes checked by code</b></>} <a href="/about#evidence">what's this?</a>
        </p>
      </div>

      {paths.length > 1 && (
        <section>
          <h2>Choose your path</h2>
          <div className="paths">
            {paths.map((p, i) => (
              <div key={i} className={`path${p.recommended ? " rec" : ""}`}>
                <div className="path-top">
                  <strong>{p.name}</strong>
                  {p.recommended && <span className="rec-tag">Recommended</span>}
                  <span className={`diff diff-${p.difficulty}`}>{p.difficulty}</span>
                </div>
                <dl>
                  <div><dt>Who can connect</dt><dd>{p.who_can_connect}</dd></div>
                  <div><dt>Provider wait</dt><dd>{p.wait}</dd></div>
                </dl>
                <p>{p.note}</p>
              </div>
            ))}
          </div>
          {rec && <p className="muted small">The verdict above and the steps below are for the recommended path: <b>{rec.name}</b>.</p>}
        </section>
      )}

      {testing.length > 0 && (
        <section>
          <h2>1. Get it working for you</h2>
          <StepList steps={testing} start={1} />
        </section>
      )}
      {prod.length > 0 && (
        <section>
          <h2>2. Get it working for every user</h2>
          <StepList steps={prod} start={testing.length + 1} />
        </section>
      )}

      {(g.drafts?.length ?? 0) > 0 && (
        <section>
          <h2>Ready-to-use drafts <small className="muted">written by the agent for you</small></h2>
          {g.drafts!.map((d, i) => <DraftBlock key={i} d={d} />)}
        </section>
      )}

      {watchOut.length > 0 && (
        <section>
          <h2>Watch out</h2>
          <ul className="claims">
            {watchOut.map((x, i) => (
              <li key={i} className={`sev-${x.severity}`}>
                <span className={`sev sev-${x.severity}`}>{x.severity}</span> {x.text}
                <EvidenceChip e={x.evidence} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {g.blockers.length > 0 && (
        <section>
          <h2>If you get stuck</h2>
          <div className="blockers">
            {g.blockers.map((b, i) => (
              <div key={i} className="blocker">
                <p className="b-problem">{b.problem}</p>
                <p className="b-fix">{b.what_to_do}</p>
                <EvidenceChip e={b.evidence} />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="details">
        <h2>Details</h2>
        <More title="What an agent can do vs. what you must do">
          <div className="split">
            <div><h3>Agent</h3><ul>{g.agent_can_do.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
            <div><h3>You</h3><ul>{g.you_must_do.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
          </div>
        </More>
        {g.composio.note && (
          <More title="Composio notes">
            <p>{g.composio.note}</p>
          </More>
        )}
        <More title="Requirements" count={g.requirements.length}>
          <ul className="claims">{g.requirements.map((x, i) => <li key={i}>{x.text}<EvidenceChip e={x.evidence} /></li>)}</ul>
        </More>
        <More title="Good to know" count={fyi.length}>
          <ul className="claims">{fyi.map((x, i) => <li key={i}>{x.text}<EvidenceChip e={x.evidence} /></li>)}</ul>
        </More>
        <More title="What we couldn't verify" count={g.open_questions.length}>
          <ul className="plain">{g.open_questions.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </More>
        <More title={g.generated_by === "curated" ? "Hands-on attempts & checks" : "Checks the agent ran"} count={g.checks?.length ?? 0}>
          <ul className="checks">
            {g.checks?.map((c, i) => <li key={i}><span className={`chk chk-${c.result}`}>{c.result}</span> <strong>{c.label}.</strong> {c.detail}</li>)}
          </ul>
        </More>
        <More title="Sources" count={g.sources.length}>
          <ul className="plain">{g.sources.map((s, i) => <li key={i}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> <span className="muted">{host(s.url)}</span></li>)}</ul>
        </More>
      </section>
    </article>
  );
}
