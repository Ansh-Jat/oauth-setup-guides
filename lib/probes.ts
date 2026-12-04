import type { Check, Evidence, Guide } from "./types";

function norm(u: string) {
  try {
    const x = new URL(u);
    return (x.hostname.replace(/^www\./, "") + x.pathname.replace(/\/+$/, "")).toLowerCase();
  } catch {
    return u.toLowerCase();
  }
}

function allEvidence(g: Guide): Evidence[] {
  return [
    g.verdict.evidence,
    ...g.steps.map((s) => s.evidence),
    ...g.requirements.map((r) => r.evidence),
    ...g.gotchas.map((r) => r.evidence),
    ...g.blockers.map((r) => r.evidence),
  ].filter(Boolean);
}

/**
 * Deterministic evidence audit: a "sourced" claim must cite a page the agent actually opened
 * (or at least saw in search results). Otherwise it is downgraded to "uncertain".
 * Mutates the guide.
 */
export function auditCitations(g: Guide, fetched: Set<string>, seen: Set<string>): Check[] {
  const read = new Set([...fetched].map(norm));
  const glimpsed = new Set([...seen].map(norm));
  let sourced = 0, fullyRead = 0, snippetOnly = 0, downgraded = 0;

  for (const ev of allEvidence(g)) {
    if (ev.type !== "sourced") continue;
    sourced++;
    const srcs = (ev.sources || []).map(norm);
    if (srcs.some((s) => read.has(s))) {
      fullyRead++;
    } else if (srcs.some((s) => glimpsed.has(s))) {
      snippetOnly++;
      ev.note = [ev.note, "Backed by a search-result snippet; the agent did not open the full page."].filter(Boolean).join(" ");
    } else {
      downgraded++;
      ev.type = "uncertain";
      ev.note = [ev.note, "Downgraded automatically: the cited page was never opened by the agent."].filter(Boolean).join(" ");
    }
  }

  return [
    {
      label: "Citation audit",
      result: downgraded === 0 ? "pass" : "info",
      detail: `${sourced} sourced claims: ${fullyRead} backed by pages the agent read in full, ${snippetOnly} by search snippets only, ${downgraded} downgraded to uncertain because the cited page was never opened.`,
    },
  ];
}

async function probe(url: string, timeoutMs = 7000): Promise<{ status?: number; error?: string; body?: string }> {
  try {
    const res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "user-agent": "oauth-setup-guides-probe/1.0 (+https://github.com)" },
    });
    let body: string | undefined;
    const ct = res.headers.get("content-type") || "";
    if (ct.includes("json")) body = (await res.text()).slice(0, 4000);
    return { status: res.status, body };
  } catch (e: any) {
    return { error: e?.name === "TimeoutError" ? "timeout" : String(e?.message || e) };
  }
}

/** Live, unauthenticated checks the server can actually run against the provider. */
export async function runProbes(g: Guide): Promise<Check[]> {
  const checks: Check[] = [];
  const jobs: Promise<void>[] = [];

  if (g.authorize_url) {
    jobs.push((async () => {
      let u: URL;
      try { u = new URL(g.authorize_url!); } catch { return; }
      const test = new URL(u.toString());
      test.searchParams.set("client_id", "probe-invalid-client");
      test.searchParams.set("response_type", "code");
      test.searchParams.set("redirect_uri", "https://example.com/callback");
      const r = await probe(test.toString());
      checks.push({
        label: "Authorization endpoint is live",
        result: r.status && r.status < 500 ? "pass" : "fail",
        detail: r.status
          ? `GET ${u.origin}${u.pathname} with a fake client_id returned HTTP ${r.status}. A 2xx/3xx/4xx means the endpoint exists and rejects unknown apps as expected.`
          : `Request failed (${r.error}). The URL may be wrong or the provider blocks automated requests.`,
      });

      for (const path of ["/.well-known/openid-configuration", "/.well-known/oauth-authorization-server"]) {
        const d = await probe(u.origin + path);
        if (d.status === 200 && d.body?.includes("authorization_endpoint")) {
          let scopes = "";
          try {
            const j = JSON.parse(d.body);
            if (Array.isArray(j.scopes_supported)) scopes = ` Advertises ${j.scopes_supported.length} scopes.`;
          } catch {}
          checks.push({ label: "OAuth discovery document", result: "pass", detail: `${u.origin}${path} is published.${scopes}` });
          return;
        }
      }
      checks.push({ label: "OAuth discovery document", result: "info", detail: `No discovery document at ${u.origin}/.well-known/… (common; not a problem).` });
    })());
  }

  const links = [g.portal_url, ...g.sources.map((s) => s.url)].filter(Boolean).slice(0, 8) as string[];
  jobs.push((async () => {
    const results = await Promise.all(links.map(async (l) => ({ l, r: await probe(l) })));
    const ok = results.filter((x) => x.r.status && x.r.status < 400).length;
    const blocked = results.filter((x) => x.r.status === 403 || x.r.status === 429).length;
    const dead = results.filter((x) => x.r.status === 404 || x.r.status === 410);
    checks.push({
      label: "Source links resolve",
      result: dead.length ? "fail" : "pass",
      detail: `${ok}/${links.length} links answered OK${blocked ? `, ${blocked} refused automated requests (likely bot protection, not broken)` : ""}${dead.length ? `; dead: ${dead.map((d) => d.l).join(", ")}` : ""}.`,
    });
  })());

  await Promise.all(jobs);
  return checks;
}
