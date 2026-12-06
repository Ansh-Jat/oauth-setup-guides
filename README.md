# OAuth Runway

**Live:** https://oauth-setup-guides-ten.vercel.app · Example live-generated guide: [Zoom](https://oauth-setup-guides-ten.vercel.app/g/zoom-mx9fk8by)

**How long until your users can connect this app?** Look up an app and get a shareable plan for creating your own OAuth app with the provider and getting it approved: difficulty, time to each milestone, hands-on effort, cost, blockers, and which steps an agent can do for you. Every claim is marked **Tested**, **Documented**, **Reported** or **Inferred**.

- Index: 100 OAuth apps. 8 hand-checked guides (5 with hands-on tests) chosen to cover every kind of setup path: GitHub and Notion (easy), Slack, HubSpot and Microsoft Outlook (medium), Gmail (hard), LinkedIn company Pages (gated).
- Live: type any other app name or website, and a research agent investigates it in 1–3 minutes, streaming its progress, then publishes a guide with a permanent link.

## Who it's for

**A small team building an AI agent on Composio** (one or two engineers) whose customers now want the agent to act in Gmail, Slack or Salesforce *under the team's own name*. They started on Composio's managed OAuth app, and now an enterprise customer wants their brand on the consent screen, or they need their own rate limits. They have to decide this week: *do we promise this integration for next month's launch?*

The pain is real and recent:
- Google developers report verification stuck "under review" for 8+ weeks, past the stated 4 to 6 weeks, with customers waiting ([Google Developer forum](https://discuss.google.dev/t/oauth-data-access-verification-stuck-under-review-for-8-weeks-sensitive-scope-only-spreadsheets-no-trust-safety-contact/375352), [another thread](https://discuss.google.dev/t/oauth-verification-stuck-on-privacy-policy-phase-for-over-6-weeks/350271)).
- Agent builders on Slack discovered in March 2026 that their non-Marketplace apps can read only 15 messages a minute, after the grace period for older installs ended ([DEV Community](https://dev.to/helen_mireille_47b02db70c/slack-just-throttled-your-openclaw-agent-you-probably-havent-noticed-yet-d4)).
- Composio's own migration guide tells developers to submit for Google verification *before* switching and keep users on the managed app until approved ([Composio docs](https://docs.composio.dev/docs/migration-guide/managed-to-own-app)). The timeline decides the plan.

## The problem, as I understood it

A developer building an agent on Composio can start on Composio's managed OAuth app, but will usually need their **own** OAuth app: to show their brand on the consent screen, use custom scopes, get their own rate limits, or because no managed app exists. Registering one is often 10 minutes of work. Getting it approved for *every* user can be 10 weeks. Provider docs describe the steps but hide the timeline, so developers can't plan a launch.

## Scope I chose, and why

The developer's real question is a planning one: *can I launch next week, or is this a two-month project?* So I focused on the **approval path**, not on the OAuth code. Every guide answers that question first, then gives the steps.

- **In scope:** difficulty, time to each milestone, effort, cost, blockers and fixes, the agent/human split, ready-to-paste drafts, and evidence labels on every claim.
- **8 library guides chosen for variety, not popularity:** every kind of gate is covered once. Self-serve (GitHub, Notion, Calendly), a review or install cap before broad launch (Slack, HubSpot, Outlook), mandatory multi-week verification (Gmail) and partner approval (LinkedIn company Pages).
- **Live generation for everything else**, because no library of 100 stays fresh. The agent fills the gaps on demand.
- **Out of scope:** writing the developer's OAuth code (Composio already handles it), and completing approvals, which take weeks and need the developer's legal identity.

## Key decisions

1. **Two milestones.** Every guide separates *working for you* (testing) from *working for every user* (production). The surprises live in between: Google's lifetime 100-user cap and 7-day token expiry, Slack's 1-request/minute throttle for unlisted apps, HubSpot's 25-install cap before listing, Microsoft blocking user consent for unverified publishers.
2. **Verdict first.** Difficulty is defined by the *gate*, not the click count: easy = self-serve; medium = works now, a review or limit applies before broad launch; hard = mandatory multi-week verification; gated = the provider must approve you first.
3. **Agent / You / Wait on every step.** This shows what can be delegated (research, drafting policies and scope justifications, choosing minimal scopes, checking config) and what can't (logins, legal terms, identity verification, payments, videos).
4. **Quotes are checked by code.** Every "Documented" claim in a live guide carries a short verbatim quote; code confirms the quote is on the page the agent fetched, or downgrades the claim. Runs also survive a closed tab: each has a link, and work continues server-side with progress saved at every stage.
5. **Evidence is checked by code, not trusted from the model.** The live agent must cite URLs. The server then checks each "sourced" claim against the pages the agent actually opened and downgrades the rest to "uncertain". It also probes the provider's live authorization endpoint with a fake client ID and checks source links.
6. **Agents attempt the setup; a human signs in.** For the library, a browser agent (Claude in Chrome) went through the real setup flows on GitHub, Google Cloud, Notion, LinkedIn and Calendly in my accounts. I did only the logins and accepted the legal terms. What it found changed the guides (see below). The live web agent researches and probes but does not register apps, because that needs the developer's logins and legal acceptance. Guides mark those steps as *You*.
7. **Setup paths.** Difficulty depends on how you ship (internal app vs. unlisted vs. Marketplace; self-serve scopes vs. a vetted API). Guides compare 2–3 paths by who can connect and the provider wait; the headline rating is the recommended path's rating.
8. **Four evidence labels:** Tested, Documented (official docs), Reported (community / third-party), Inferred (our reasoning or estimates).
9. **Ready-to-paste drafts** for the hardest step of each setup (scope justifications, reviewer test steps, admin-consent emails).
10. **100-app index.** Checked guides open instantly; agent guides are reused for 30 days (marked unreviewed, with "Research again"); the rest are generated on demand. The list is popular OAuth apps; the agent confirms details when it researches one.
11. **Composio-aware.** Each guide says whether a managed app exists (launch today, switch later) and warns that the redirect URI must be copied from the auth config, because Composio's docs show three different callback URLs.

## Trade-offs I made

- **8 deep guides over 30 shallow ones.** A wrong timeline costs a developer weeks, so depth and correctness came first. Breadth comes from the live agent.
- **The agent researches but doesn't register apps.** It could fill some forms, but registering needs the developer's login and their acceptance of legal terms. I kept a human on those steps and used a browser agent only for my own test accounts.
- **Honest labels over confident answers.** Showing "Inferred" on an unpublished timeline makes a guide look less certain, but a confident wrong answer is worse for planning.
- **Live runs take 1 to 3 minutes and cost money.** Faster, cheaper runs would mean fewer pages read. I chose accuracy, and reuse each generated guide for 30 days to cut repeat cost.

## How I'd measure success

- **North star:** the share of developers who choose the right setup path on their first try (for example, start on Composio's managed app and submit for Google verification in parallel), measured by a one-question follow-up a week later.
- **Supporting:** time from search to verdict (target under 10 seconds for library apps), live-run completion rate, how often guides are shared or copied, and verdict accuracy when a guide is spot-checked hands-on.
- **Guardrails:** cost per live run, the share of claims labelled Inferred, and the share of guides older than 90 days.

## What I verified, corrected, and couldn't verify

See `/about#verification` in the app for the full table. Highlights:

- **The agent beat the hand-written guide:** run on "slack.com", it found 2026 Slack changelogs I had missed. Marketplace review now requires 10+ active workspace installs, which creates a chicken-and-egg with the rate limit for unlisted apps. I corrected the library guide.
- **Agent guide checked hands-on, then promoted (Calendly):** the live agent's guide was right on 7 checkable claims (no review, PKCE mandatory, one redirect URI, scopes required…). Hands-on added 3 things it missed (forced onboarding, a vague error when PKCE is missing, the consent screen's Terms/Privacy promise).
- **Hands-on (Notion, LinkedIn):** Notion's create form no longer asks for company info or a privacy policy (we had inferred it did); LinkedIn requires a company Page, approved by a Page admin within 30 days, before you can create an app at all.
- **Hands-on (GitHub):** registered a real OAuth App. GitHub's docs say one callback URL; the live form allows 10. The consent screen still shows "redirects to backend.composio.dev" even with your own app. Reproduced the redirect-mismatch error with Composio's legacy callback URL.
- **Hands-on (Google Cloud):** the "Internal" (no verification) option is disabled for non-Workspace accounts, and finishing setup requires agreeing to Google's User Data Policy (a human step).
- **Agent robustness:** 2 of the first 3 live runs returned malformed structured output. Added repair, validation, and retry-with-error.

- **Corrected:** Slack review time. Old docs say 1 + 8 weeks; current docs say 10 business days + up to 10 weeks. Used the current figures and flagged the conflict.
- **Learned:** for a channel-reading agent, Slack's real blocker is the 2025 rate limit for non-Marketplace apps, not the review.
- **Corrected:** LinkedIn is not uniformly gated. Composio's default scopes are self-serve; only company-Page scopes need the vetted API.
- **Conflict flagged:** Notion's older vs newer docs disagree on whether public integrations need review.
- **Couldn't verify:** durations providers don't publish (CASA assessment, LinkedIn tiers, HubSpot listing review, Microsoft Partner verification). These are shown as "not published" or as community ranges marked uncertain.

## How our guides fit with Composio's walkthroughs

Composio already has click-by-click setup walkthroughs at composio.dev/auth/*. Before building more, I checked where our guides add something and where they fall short, for the 9 apps where both exist, in both directions, with the same LLM reader and prompt ([details and caveats](https://oauth-setup-guides-ten.vercel.app/benchmark)):

- **Launch-plan facts** (install caps, review timelines, publisher verification) are mostly outside the walkthroughs' scope; that is the gap our guides fill.
- **Setup details** from the walkthroughs: our guides cover about 60%. The misses are mostly Composio-dashboard steps (choose OAuth2, "Use your own developer authentication", copy the `ac_` ID) plus details like Slack's Verification Token.
- So the two work best together: our guide to decide and plan, the walkthrough to click through. Each of our guides for these apps now links to the matching walkthrough.
- One walkthrough instruction looks out of date: Salesforce's docs say re-enabling Connected App creation now needs a Support request, not a settings toggle.

## What I'd do next (in order)

1. **Add a "Was this accurate?" button** on every claim, so developers report when a provider changes something. This is the cheapest way to keep 100 guides fresh.
2. **Add the Composio-side steps** to every guide (auth config, OAuth2, own credentials, the `ac_` ID), closing the gap found above.
3. **Run the agent on all 100 apps** and have a person review each guide, starting with the apps Composio users connect most.
4. **Let the agent do more of the setup** with the developer watching in their own browser (fill forms, stop at logins and legal terms).
5. **Alert developers when a provider changes its rules**, for example the next Slack or Google policy change, for guides they've saved.

## Run it locally

```bash
npm install
cp .env.example .env.local   # add your ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
```

Library pages work without a key. Live generation needs `ANTHROPIC_API_KEY`.

## Deploy (Vercel)

1. Import the repo in Vercel.
2. Settings → Environment Variables → `ANTHROPIC_API_KEY`.
3. Optional, for permanent links to live guides: Storage → create a **Blob** store and connect it (adds `BLOB_READ_WRITE_TOKEN`). Without it, live guides are shared with a self-contained link that carries the guide in the URL.

No credentials are committed to this repo.

## How it's built

- Next.js (App Router) on Vercel. Library guides are JSON files in `data/guides/`, using the same schema as live output (`lib/types.ts`).
- `lib/agent.ts`: Claude (`claude-sonnet-5-5`, configurable with `CLAUDE_MODEL`) with server-side `web_search` and `web_fetch`, and a `submit_guide` tool with a strict schema (`lib/schema.ts`). The research checklist and evidence rules are in `lib/prompt.ts`.
- `lib/probes.ts`: deterministic citation audit and live endpoint probes.
- `app/api/generate`: streams agent progress as NDJSON to the browser.

## Limitations

- 8 hand-checked guides, not 100. The other apps in the 100-app index get a live agent guide, reused for 30 days and marked as not reviewed. The next step is running the agent on the whole list and having a human review each guide.
- The quote check catches invented or misquoted sources, not outdated ones. Guides show a "checked" date.
- Review durations providers don't publish are estimates or community reports, labelled as such. No approvals were completed.
- Pages that load their text with JavaScript can't be quote-checked; those claims keep their label with a note to open the link.
- A live run costs roughly $0.30 to $1 in Claude API usage (web search and page reads). There is no per-user rate limit yet.
- Hands-on tests were done once, in December 2026. Provider forms change, so tested claims carry that date.
