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

/** Lowercase words only: strips markdown link targets, punctuation and extra whitespace. */
export function words(text: string): string[] {
  return text
    .replace(/\]\([^)]*\)/g, " ")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9']+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Is `quote` on `page`? Exact word-sequence match, or (to survive formatting differences such as
 * table cells or line breaks) at least 70% of the quote's 4-word sequences appear on the page.
 */
export function quoteOnPage(quote: string, page: string): boolean {
  const q = words(quote);
  if (q.length < 5) return false; // too short to prove anything
  const p = " " + words(page).join(" ") + " ";
  if (p.includes(" " + q.join(" ") + " ")) return true;
  const grams: string[] = [];
  for (let i = 0; i + 4 <= q.length; i++) grams.push(" " + q.slice(i, i + 4).join(" ") + " ");
  const hits = grams.filter((gr) => p.includes(gr)).length;
  return grams.length > 0 && hits / grams.length >= 0.7;
}

/**
 * Deterministic evidence audit (code, not the model):
 * 1. a "sourced" claim must cite a page the agent actually opened (or at least saw in search results);
 * 2. if it gives a quote, the quote must appear on one of the cited pages the agent opened.
 * Failing claims are downgraded to "inferred". Mutates the guide.
 */
export function auditCitations(g: Guide, fetched: Set<string>, seen: Set<string>, pages: Map<string, string> = new Map()): Check[] {
  const read = new Set([...fetched].map(norm));
  const glimpsed = new Set([...seen].map(norm));
  const pageText = new Map([...pages].map(([u, t]) => [norm(u), t]));
  let sourced = 0, fullyRead = 0, snippetOnly = 0, downgraded = 0;
  let quoted = 0, quoteOk = 0, quoteBad = 0, noQuote = 0, unchecked = 0;

  for (const ev of allEvidence(g)) {
    if (ev.type !== "sourced") continue;
    sourced++;
    const srcs = (ev.sources || []).map(norm);
    if (srcs.some((s) => read.has(s))) {
      fullyRead++;
      // Pages rendered by JavaScript (e.g. help.salesforce.com) come back as a near-empty shell.
      // Checking a quote against a shell would wrongly fail it, so such pages count as "not checkable".
      const texts = srcs.map((s) => pageText.get(s)).filter((t): t is string => Boolean(t) && words(t!).length >= 250);
      if (!ev.quote) {
        noQuote++;
      } else if (!texts.length) {
        // page was opened but returned no text we can check (e.g. a PDF)
        quoted++; unchecked++;
        ev.note = [ev.note, "Quote not checkable by code: the cited page returned little readable text (often a JavaScript-rendered page). Open the link to confirm."].filter(Boolean).join(" ");
      } else if (texts.some((t) => quoteOnPage(ev.quote!, t))) {
        quoted++; quoteOk++;
        ev.quote_verified = true;
      } else {
        quoted++; quoteBad++; downgraded++;
        ev.quote_verified = false;
        ev.type = "inferred";
        ev.note = [ev.note, "Downgraded automatically: the quoted text was not found on the cited page."].filter(Boolean).join(" ");
      }
    } else if (srcs.some((s) => glimpsed.has(s))) {
      snippetOnly++;
      ev.note = [ev.note, "Backed by a search-result snippet; the agent did not open the full page."].filter(Boolean).join(" ");
    } else {
      downgraded++;
      ev.type = "inferred";
      ev.note = [ev.note, "Downgraded automatically: the cited page was never opened by the agent."].filter(Boolean).join(" ");
    }
  }

  return [
    {
      label: "Citation audit",
      result: downgraded === 0 ? "pass" : "info",
      detail: `${sourced} documented claims: ${fullyRead} cite pages the agent opened, ${snippetOnly} rest on search snippets only, ${downgraded - quoteBad} cited pages never opened (downgraded).`,
    },
    {
      label: "Quote check",
      result: quoteBad === 0 && quoteOk > 0 ? "pass" : "info",
      detail: `${quoteOk} of ${quoted} quotes found word-for-word on the cited page by code; ${quoteBad} not found (claim downgraded to inferred); ${unchecked} not checkable (page had no readable text); ${noQuote} claims gave no quote.`,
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
