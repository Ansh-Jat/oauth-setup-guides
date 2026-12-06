// One-off: adds setup paths + ready-to-use drafts to library guides.
const fs = require("fs");
const path = require("path");

const data = {
  github: {
    paths: [
      { name: "OAuth App", recommended: true, difficulty: "easy", who_can_connect: "Any GitHub user (org repos need org-owner approval)", wait: "None", note: "What Composio's GitHub toolkit uses. Register and go." },
      { name: "GitHub App", difficulty: "easy", who_can_connect: "Any account or org that installs it", wait: "None", note: "Pick this for fine-grained repo permissions and per-installation rate limits; it's a different auth flow." },
    ],
    drafts: [
      { title: "Org approval request (to a customer's org owner)", purpose: "Send when a user connected but the agent can't see their company's repos.", content: "Hi [Org owner],\n\n[Your teammate] connected [Your product] to GitHub so our agent can [what it does, e.g. triage issues in your repos]. Your organization restricts third-party OAuth apps, so it can't see org repositories yet.\n\nTo approve it: GitHub → Your organization → Settings → Third-party access → find \"[Your app name]\" → Grant.\n\nIt requests: [scopes, e.g. repo, read:org]. We use them only to [purpose]. Questions: [support email].\n\nThanks!" },
    ],
  },
  notion: {
    paths: [
      { name: "Internal integration", difficulty: "easy", who_can_connect: "Only your own workspace", wait: "None", note: "Uses a static token, not OAuth. Fine for dogfooding, not for customers." },
      { name: "Public integration (OAuth)", recommended: true, difficulty: "easy", who_can_connect: "Anyone, in any workspace", wait: "None", note: "Choose 'Any workspace' at creation; it can't be changed later." },
      { name: "Marketplace listing", difficulty: "medium", who_can_connect: "Anyone, plus discovery in Notion's Marketplace", wait: "Security review; duration not published", note: "Optional, for distribution only." },
    ],
    drafts: [
      { title: "In-product hint: which pages to share", purpose: "Show right after the user connects Notion, to prevent 'connected but sees nothing'.", content: "Almost done! On the next Notion screen, pick the pages and databases you want [Your product] to work with. It can only see what you select. You can add more later from any page: ••• → Connections → [Your app name]." },
    ],
  },
  slack: {
    paths: [
      { name: "Internal app", difficulty: "easy", who_can_connect: "Only your own workspace", wait: "None", note: "Great for dogfooding; no review, full rate limits." },
      { name: "Unlisted public distribution", difficulty: "medium", who_can_connect: "Any workspace with your install link", wait: "None", note: "Fine for agents that only post. Reading history is throttled to 1 request/min (15 messages)." },
      { name: "Slack Marketplace listing", recommended: true, difficulty: "hard", who_can_connect: "Any workspace, full rate limits", wait: "10+ active installs first, then up to ~10 weeks review", note: "Required in practice for agents that read channels or threads." },
    ],
    drafts: [
      { title: "Reviewer test instructions", purpose: "Paste into the Marketplace submission's test-instructions field.", content: "Test workspace: [workspace URL]. Test user: [email] / password in the secure field.\n\n1. Install [Your app name] from the install link: [link]. Approve the requested scopes.\n2. In #[test-channel], mention @[Your app name] with: \"[example request]\". Expected: [expected reply] within ~10s.\n3. Open the App Home tab: shows connection status and a Disconnect button.\n4. Run /[your-command] help: lists all commands.\n5. Uninstall the app from workspace settings: we delete stored tokens and data within [N] days (see [privacy URL]).\n\nScopes and why: [scope] → [feature that needs it]; [scope] → [feature]." },
    ],
  },
  gmail: {
    paths: [
      { name: "Internal (Google Workspace only)", difficulty: "easy", who_can_connect: "Only users in your own Workspace org", wait: "None", note: "Skips verification, but not available on personal Gmail accounts and useless for customers." },
      { name: "Testing mode", difficulty: "easy", who_can_connect: "Up to 100 named test users", wait: "None", note: "Unverified warning; access expires every 7 days; good for pilots only." },
      { name: "Verified for restricted scopes", recommended: true, difficulty: "hard", who_can_connect: "Anyone", wait: "~6 weeks + yearly security assessment", note: "The only way to let any customer connect Gmail under your name." },
    ],
    drafts: [
      { title: "Restricted-scope justification", purpose: "Paste into Google's verification form, one per restricted scope.", content: "Scope: https://www.googleapis.com/auth/gmail.modify\n\n[Your product] is an AI assistant that [core job, e.g. triages a user's inbox and drafts replies they approve]. The user connects their own Gmail account and explicitly asks the assistant to [action].\n\nWhy this scope: the feature must [read message bodies to summarize them / apply labels / create drafts]. A narrower scope does not work because [gmail.readonly can't apply labels or create drafts; gmail.send can't read].\n\nData handling: message content is processed only to perform the user-requested action, is not used to train models, is not sold or shared, and is deleted within [N] days or when the user disconnects. Our use complies with the Google API Services User Data Policy, including the Limited Use requirements. Demo video: [unlisted YouTube link]." },
    ],
  },
  outlook: {
    paths: [
      { name: "Single-tenant app", difficulty: "easy", who_can_connect: "Only your own Entra organization", wait: "None", note: "For internal use; no publisher verification needed." },
      { name: "Multitenant, unverified", difficulty: "medium", who_can_connect: "Customers only after their admin grants consent", wait: "None from Microsoft; each customer's IT", note: "Works for pilots where you can reach an admin." },
      { name: "Multitenant, publisher-verified", recommended: true, difficulty: "medium", who_can_connect: "Users can consent (unless their tenant restricts it)", wait: "Days to weeks for Partner Program verification", note: "The normal path for a product selling to many companies." },
    ],
    drafts: [
      { title: "Admin-consent email to a customer's IT", purpose: "Send when users see 'Need admin approval'.", content: "Hi [IT admin],\n\nYour team wants to connect Outlook to [Your product], which [what it does, e.g. drafts meeting follow-ups]. Your tenant requires admin approval for new apps.\n\nApprove here (admin consent link): https://login.microsoftonline.com/[tenant-id]/adminconsent?client_id=[your-client-id]\n\nPublisher: [Company], verified Microsoft publisher.\nDelegated permissions: Mail.Read (read messages the user asks about), Mail.Send (send drafts the user approves), Calendars.ReadWrite (create follow-up events), offline_access.\nSecurity & privacy: [security page URL], [privacy URL]. Questions: [support email]." },
    ],
  },
  linkedin: {
    paths: [
      { name: "Member sign-in + posting (self-serve)", difficulty: "easy", who_can_connect: "Any LinkedIn member", wait: "None", note: "Composio's default scopes. Posts as the person, not as a company Page." },
      { name: "Company Pages (Community Management API)", recommended: true, difficulty: "gated", who_can_connect: "Only after LinkedIn approves two access tiers", wait: "Not published; approval not guaranteed", note: "Needed to post as or manage company Pages; must be the only product on its app." },
    ],
    drafts: [
      { title: "Community Management access request: use case", purpose: "Paste into the Development-tier access form.", content: "[Company legal name] ([website]) builds [Your product], an AI assistant for marketing teams at B2B companies. Customers' Page admins connect their LinkedIn Page so the assistant can draft posts for approval, schedule approved posts to the Page, and summarize comments and engagement on those posts.\n\nEvery post is approved by a human Page admin before publishing; the app never posts automatically or on behalf of members. We request: w_organization_social, r_organization_social, r_organization_admin. Data is used only to provide these features to the connecting organization, is not resold, and is deleted on disconnect. Commercial use; we are a registered legal entity in [country]." },
    ],
  },
  hubspot: {
    paths: [
      { name: "Private distribution", difficulty: "easy", who_can_connect: "Up to 10 allowlisted HubSpot accounts", wait: "None", note: "For a handful of design partners." },
      { name: "Marketplace distribution, unlisted", recommended: true, difficulty: "medium", who_can_connect: "Up to 25 customer accounts", wait: "None", note: "Pilot runway; you'll need 3 active installs to apply for listing." },
      { name: "Marketplace listing", difficulty: "medium", who_can_connect: "Unlimited installs", wait: "Ecosystem Quality review; duration not published", note: "Required to grow past 25 customers." },
    ],
    drafts: [
      { title: "Shared-data table starter", purpose: "For the listing's 'Shared data' section; must match your scopes.", content: "Object | HubSpot → [Your product] | [Your product] → HubSpot | Sync\nContacts | name, email, company, lifecycle stage | notes, tasks | Bi-directional\nCompanies | name, domain, owner | — | One-way (HubSpot → app)\nDeals | stage, amount, close date | next-step notes | Bi-directional\n\nScopes: crm.objects.contacts.read, crm.objects.contacts.write, crm.objects.companies.read, crm.objects.deals.read, crm.objects.deals.write" },
    ],
  },
};

const dir = path.join(__dirname, "..", "data", "guides");
for (const [slug, add] of Object.entries(data)) {
  const p = path.join(dir, `${slug}.json`);
  const g = JSON.parse(fs.readFileSync(p, "utf8"));
  const rec = add.paths.find((x) => x.recommended);
  g.paths = add.paths;
  g.drafts = add.drafts;
  // Rule: the headline difficulty is the recommended path's difficulty.
  if (rec && g.verdict.difficulty !== rec.difficulty) {
    console.log(`${slug}: verdict ${g.verdict.difficulty} -> ${rec.difficulty} (recommended path)`);
    g.verdict.difficulty = rec.difficulty;
  }
  // keep key order readable: put paths before steps, drafts after
  const { steps, drafts, paths, ...rest } = g;
  const ordered = {};
  for (const [k, v] of Object.entries(rest)) {
    ordered[k] = v;
    if (k === "authorize_url") { ordered.paths = paths; }
  }
  if (!ordered.paths) ordered.paths = paths;
  ordered.steps = steps;
  ordered.drafts = drafts;
  fs.writeFileSync(p, JSON.stringify(ordered, null, 2) + "\n");
}
console.log("done");
