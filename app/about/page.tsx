export const metadata = { title: "How it works — OAuth Runway" };

export default function About() {
  return (
    <div className="prose">
      <h1>How it works</h1>
      <p>
        A developer adding an integration to their agent has one planning question: <b>can I launch next week, or is this a two-month project?</b> Provider docs are written as reference
        material and blur two very different milestones. OAuth Runway answers that question first, then gives the steps.
      </p>

      <h2>Product decisions</h2>
      <ul>
        <li><b>Two milestones, not one.</b> Every guide separates <i>working for you</i> (testing) from <i>working for every user</i> (production). Most surprises live in the gap between them: Google's 100-user cap, Slack's throttle for unlisted apps, HubSpot's 25-install cap, Microsoft's consent block for unverified publishers.</li>
        <li><b>Verdict first.</b> Difficulty, time to each milestone, hands-on effort and cost sit at the top, so a PM can plan from the first screen.</li>
        <li><b>Difficulty means the gate, not the number of clicks.</b> Easy = self-serve. Medium = works now, a review or limit applies before broad launch. Hard = mandatory multi-week verification. Gated = the provider must approve you before the API works.</li>
        <li><b>Agent vs you on every step.</b> Steps are labelled <i>Agent</i>, <i>You</i> or <i>Wait</i>. Agents can research, draft policies and justifications, choose minimal scopes and check configs. Humans must log in, accept terms, verify identity, pay, and record videos.</li>
        <li><b>Composio-aware.</b> Each guide says whether a managed OAuth app exists (so you can launch today and switch later) and where Composio's redirect URI goes.</li>
        <li><b>Paths, not one answer.</b> Difficulty depends on how you ship: an internal Slack app is easy, a Marketplace listing is hard. Each guide compares 2–3 paths by who can connect and the provider wait, and the headline rating is the recommended path's rating.</li>
        <li><b>Drafts, not just advice.</b> Each guide includes text an agent wrote for the hardest step (scope justification, reviewer test steps, admin-consent email), ready to paste.</li>
        <li><b>A 100-app index that gets cheaper over time.</b> Checked guides open instantly; agent guides are reused for 30 days and clearly marked unreviewed; anything else is researched on demand.</li>
        <li><b>Shareable.</b> Every guide has a link plus Copy-as-Markdown, so it can go into a Slack thread, Notion page or Jira ticket.</li>
      </ul>

      <h2 id="evidence">Evidence labels</h2>
      <table>
        <thead><tr><th>Label</th><th>Means</th></tr></thead>
        <tbody>
          <tr><td><span className="ev ev-tested"><span className="ev-label">Tested</span></span></td><td>We did it: a hands-on setup attempt in a real account, or an automated probe of the provider's live endpoint.</td></tr>
          <tr><td><span className="ev ev-sourced"><span className="ev-label">Documented</span></span></td><td>The provider's official docs say so; the link is attached. For live guides, code checks that the agent actually opened every page it cites. Otherwise the claim is automatically downgraded to Inferred.</td></tr>
          <tr><td><span className="ev ev-reported"><span className="ev-label">Reported</span></span></td><td>From community forums, blogs or third-party posts. Useful for real-world wait times; not official.</td></tr>
          <tr><td><span className="ev ev-inferred"><span className="ev-label">Inferred</span></span></td><td>Our reasoning or an estimate, with no direct source (e.g. effort hours). Treat as a hypothesis; the note says why.</td></tr>
        </tbody>
      </table>

      <h2>The live agent</h2>
      <ol>
        <li><b>Research.</b> Claude with web search and web fetch looks for the provider's app-registration, scopes, distribution, review, partner-program and rate-limit docs, guided by a checklist of the things that change timelines.</li>
        <li><b>Structured output.</b> The agent must submit the guide through a strict schema: every claim carries evidence, and every step has an owner and a stage.</li>
        <li><b>Quote check (code, not the model).</b> Every "Documented" claim must carry a short verbatim quote from the page it cites. Code looks for that quote in the text of the page the agent actually fetched; if it isn't there, the claim is downgraded to Inferred. Other tools ask the same model to fact-check itself; this check can't be talked into a pass.</li>
        <li><b>Runs survive a closed tab.</b> Each run gets a link. The work continues on the server after you leave, saving progress at every stage, and the link opens the finished guide.</li>
        <li><b>Citation audit (deterministic code, not the model).</b> Every "sourced" claim is matched against the pages the agent actually opened. Claims citing pages it never saw are downgraded to inferred.</li>
        <li><b>Live probes.</b> The server calls the provider's authorization endpoint with a fake client ID (a live endpoint rejects it with an error), looks for an OAuth discovery document, and checks that source links resolve.</li>
        <li><b>Save and share.</b> The guide gets a permanent link.</li>
      </ol>
      <p>
        The agent deliberately does <i>not</i> create accounts or apps at providers on the developer's behalf. That needs the developer's logins and acceptance of legal terms, which are the steps guides mark as <i>You</i>.
      </p>

      <h2>Benchmark</h2>
      <p>We compared our guides with Composio&apos;s own setup guides in both directions. <a href="/benchmark">See the results and caveats</a>.</p>

      <h2 id="verification">What we verified, corrected, and couldn't verify</h2>
      <p>Library guides were researched with agents against official docs and then checked by hand. Notable findings:</p>
      <table>
        <thead><tr><th>Finding</th><th>What we did</th></tr></thead>
        <tbody>
          <tr><td><b>Checking the checker (Salesforce).</b> On the first real run, the quote check confirmed 12 of 19 quotes and downgraded 7. We opened the real Salesforce Help page: 2 of the downgraded quotes were really there, but the page loads its text with JavaScript, so the agent's fetch saw an empty shell. A third quote wasn't on the page at all, so that downgrade was right.</td><td>Pages that return almost no readable text now count as "not checkable" (claim keeps its label with a note to open the link) instead of failing. Paraphrased quotes on readable pages are still downgraded.</td></tr>
          <tr><td><b>Hands-on: the live agent's Calendly guide held up.</b> We created a real Production app: no review (as the agent said), one redirect URI, HTTPS for Production, scopes mandatory, PKCE mandatory, secret shown once.</td><td>Promoted it to the library as the first agent-written, human-checked guide. Added what the agent missed: new accounts must finish onboarding first; missing PKCE gives a vague server error; the consent screen promises your Terms and Privacy Policy.</td></tr>
          <tr><td><b>Hands-on: Notion changed its product.</b> "Integrations" are now "connections"; the form has four fields and asks for no company info or privacy policy; OAuth is described as user-scoped.</td><td>Removed an inferred requirement and updated names and behaviour.</td></tr>
          <tr><td><b>Hands-on: LinkedIn needs a company Page first.</b> The create-app form requires a Page (permanent link, approved by a Page super admin within 30 days), a logo, and API Terms agreement.</td><td>Added as a tested requirement and warning. We stopped before creating a Page under the user's name.</td></tr>
          <tr><td><b>Calibration: one rule for the headline rating.</b> Slack was "medium" while its recommended path (Marketplace, needed by channel-reading agents) is hard; LinkedIn looked "easy" in lists though company Pages are gated.</td><td>The headline rating now always equals the recommended path's rating (Slack → hard), and list cards show the full range, e.g. "easy → gated".</td></tr>
          <tr><td><b>The live agent corrected our Slack guide.</b> Given only "slack.com", it found three 2026 changelogs we had missed, including that Marketplace review now requires 10+ active workspace installs, and that low-usage submissions get a 30-day lockout.</td><td>Added a step, a blocker-level chicken-and-egg gotcha and a new blocker fix. It's also our best evidence that the agent is useful: it beat the hand-written version on recency.</td></tr>
          <tr><td><b>Live agent spot-check (Zoom).</b> We checked its claim that Composio offers managed Zoom OAuth against Composio's Zoom toolkit page: confirmed. It marked Zoom's review duration (not published) as unofficial, citing DevForum posts, which is the right call.</td><td>No correction needed. The citation audit showed 27/28 sourced claims backed by pages the agent opened.</td></tr>
          <tr><td><b>Agent robustness.</b> In 2 of our first 3 live runs the model returned part of the guide in the wrong format (lists as text strings, once broken markup).</td><td>Added server-side repair and validation; a malformed guide is sent back to the agent with the error to fix instead of crashing.</td></tr>
          <tr><td><b>Hands-on: GitHub's docs are behind its product.</b> Docs say OAuth Apps get one callback URL; registering a real app showed a form accepting up to 10 redirect URIs, wildcard matching and expiring tokens.</td><td>Corrected the guide to match the live form; the docs-vs-product conflict is marked tested.</td></tr>
          <tr><td><b>Hands-on: white-labeling isn't complete.</b> With our own GitHub app the consent screen showed our name, but also "redirects to backend.composio.dev" and "created less than a day ago · fewer than 10 users".</td><td>Added as a warning: users still see Composio's domain unless you proxy the callback.</td></tr>
          <tr><td><b>Hands-on: the redirect mismatch is real.</b> Sending Composio's legacy v1 callback to an app registered with the v3 callback produced GitHub's "redirect_uri is not associated" page.</td><td>Added as a tested blocker with the fix.</td></tr>
          <tr><td><b>Hands-on: Google's "Internal" shortcut isn't available to most.</b> With a personal account the wizard disables Internal; Finish requires agreeing to the User Data Policy.</td><td>Updated the Gmail guide; agreeing to the policy is marked as a human step.</td></tr>
          <tr><td><b>Slack review timeline conflicts.</b> Older api.slack.com says ~1 week + up to 8 weeks; current docs.slack.dev says up to 10 business days + up to 10 weeks.</td><td>Used the current figures, noted the conflict on the step, and pointed to the estimate on the app's submission page as the source of truth.</td></tr>
          <tr><td><b>Slack's real blocker isn't the review.</b> Since May 2025, unlisted commercial apps get 1 req/min and 15 messages on conversations.history/replies.</td><td>Promoted to a blocker-level gotcha. For a channel-reading agent this changes the plan from "launch now" to "Marketplace first".</td></tr>
          <tr><td><b>Composio's callback URL appears in three forms</b> across its docs (…/api/v1/auth-apps/add, …/api/v3/toolkits/auth/callback, …/api/v3.1/…).</td><td>Guides tell developers to copy the exact value from their auth config form instead of hard-coding one.</td></tr>
          <tr><td><b>Composio's auth-guide index vs toolkit docs.</b> composio.dev/auth titles suggest GitHub/Notion/LinkedIn are bring-your-own; the toolkit docs say managed OAuth is available.</td><td>Trusted the toolkit docs (they describe auth methods directly). HubSpot left as unknown.</td></tr>
          <tr><td><b>Notion docs disagree on review.</b> One page says public integrations need review "before publishing"; newer pages say review is only for Marketplace listing.</td><td>Trusted the newer authorization docs; flagged the conflict in the guide.</td></tr>
          <tr><td><b>LinkedIn isn't uniformly gated.</b> Composio's default scopes are self-serve; only organization scopes need the vetted Community Management API.</td><td>Reframed the guide around which scopes you need.</td></tr>
          <tr><td><b>Durations that providers don't publish</b>: CASA assessment, LinkedIn tiers, HubSpot listing, Microsoft Partner verification.</td><td>Shown as "Not published" or as community ranges marked Reported, never as firm numbers.</td></tr>
        </tbody>
      </table>

      <h2>Limitations</h2>
      <ul>
        <li>Library guides cover 7 apps chosen for variety, not 100. The live agent covers the long tail.</li>
        <li>Live guides are only as current as the docs the agent finds; the citation audit catches made-up sources, not outdated ones.</li>
        <li>Nothing here completes a provider review; review durations are estimates.</li>
        <li>No rate limiting or caching of live runs yet; each run costs a few cents of API usage.</li>
      </ul>
    </div>
  );
}
