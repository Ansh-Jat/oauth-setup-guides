// JSON schema for the `submit_guide` tool the research agent must call at the end.

const evidence = {
  type: "object",
  properties: {
    type: {
      type: "string",
      enum: ["sourced", "reported", "inferred"],
      description:
        "sourced = an OFFICIAL provider page you actually opened says this (list it in sources). reported = community forums, blogs or third-party posts say it (list them). inferred = your own reasoning, no direct source.",
    },
    sources: { type: "array", items: { type: "string" }, description: "Exact URLs you opened that support the claim." },
    quote: {
      type: "string",
      description: "Required for sourced: copy 8–25 consecutive words VERBATIM from the cited page that support the claim. Code checks this text is on the page; paraphrases fail the check.",
    },
    note: { type: "string", description: "Why uncertain, or a nuance about the source (e.g. sources conflict)." },
  },
  required: ["type"],
};

const claim = {
  type: "object",
  properties: { text: { type: "string" }, evidence },
  required: ["text", "evidence"],
};

export const guideToolSchema = {
  type: "object",
  properties: {
    app_name: { type: "string" },
    website: { type: "string" },
    scope_of_guide: {
      type: "string",
      description: "Exactly what this guide covers, e.g. 'Gmail API via a Google Cloud OAuth client' or 'Slack app with public (unlisted) distribution'.",
    },
    verdict: {
      type: "object",
      properties: {
        difficulty: {
          type: "string",
          enum: ["easy", "medium", "hard", "gated"],
          description:
            "easy = self-serve, no review needed for any user. medium = works quickly but a review/limit applies before broad production use. hard = mandatory review/verification of weeks, or paid assessment. gated = provider must approve you (partner program / access request) before the API works at all.",
        },
        headline: { type: "string", description: "One plain-English sentence a developer can act on." },
        time_to_testing: { type: "string", description: "Time until the developer can connect their own account. e.g. '15 minutes'" },
        time_to_production: { type: "string", description: "Time until any user can connect without warnings/caps, including waiting. e.g. '4–8 weeks (Google review + security assessment)'" },
        hands_on_effort: { type: "string", description: "Active human work, excluding waiting. e.g. '~1 hour' or '2–3 days (policy, video, assessment)'" },
        cost: { type: "string", description: "Fees, paid plans or assessments required. 'None found' if none." },
        evidence,
      },
      required: ["difficulty", "headline", "time_to_testing", "time_to_production", "hands_on_effort", "cost", "evidence"],
    },
    summary: { type: "string", description: "2–3 sentences: what the path looks like and the main thing that decides difficulty." },
    composio: {
      type: "object",
      properties: {
        managed_oauth: { type: "string", enum: ["yes", "no", "unknown"] },
        note: { type: "string" },
      },
      required: ["managed_oauth", "note"],
    },
    portal_url: { type: "string", description: "Developer console URL where the OAuth app is created." },
    authorize_url: { type: "string", description: "The provider's OAuth 2.0 authorization endpoint URL, if found." },
    paths: {
      type: "array",
      description:
        "2–3 genuinely different ways to ship (e.g. internal/single-workspace app, unlisted/unverified app with caps, reviewed/listed app; or self-serve scopes vs a vetted API). Mark the one a commercial AI agent product should take as recommended. The steps below must follow the recommended path.",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          recommended: { type: "boolean" },
          difficulty: { type: "string", enum: ["easy", "medium", "hard", "gated"] },
          who_can_connect: { type: "string", description: "Who can connect on this path, e.g. 'Only your own workspace', 'Up to 100 test users', 'Anyone'." },
          wait: { type: "string", description: "Provider wait on this path, e.g. 'None' or '~6 weeks'." },
          note: { type: "string", description: "One sentence: when to choose it and its main catch." },
        },
        required: ["name", "difficulty", "who_can_connect", "wait", "note"],
      },
    },
    drafts: {
      type: "array",
      description:
        "1–2 ready-to-paste texts the developer will need for THIS provider's setup or review, written by you now: e.g. scope justification, reviewer test instructions, admin-consent email to customers, access-request use-case description. Use [Your product] style placeholders for unknown details.",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          purpose: { type: "string", description: "Where to paste it / what it's for." },
          content: { type: "string" },
        },
        required: ["title", "purpose", "content"],
      },
    },
    steps: {
      type: "array",
      description: "Ordered steps from zero to production for the recommended path. 5–12 steps.",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          detail: { type: "string", description: "Concrete: which page, which field, what value." },
          owner: {
            type: "string",
            enum: ["agent", "you", "wait"],
            description: "agent = an AI agent can do it (research, drafting text, filling non-sensitive fields, checking config). you = needs a human (log in, accept terms, pay, verify identity/domain, record video, handle secrets). wait = waiting on the provider.",
          },
          stage: { type: "string", enum: ["testing", "production"] },
          est_time: { type: "string" },
          evidence,
        },
        required: ["title", "detail", "owner", "stage", "evidence"],
      },
    },
    requirements: { type: "array", items: claim, description: "What you must have: account types, verified domain, privacy policy, company entity, paid plan..." },
    gotchas: {
      type: "array",
      items: {
        type: "object",
        properties: {
          text: { type: "string" },
          severity: { type: "string", enum: ["blocker", "warning", "info"] },
          evidence,
        },
        required: ["text", "severity", "evidence"],
      },
    },
    blockers: {
      type: "array",
      items: {
        type: "object",
        properties: { problem: { type: "string" }, what_to_do: { type: "string" }, evidence },
        required: ["problem", "what_to_do", "evidence"],
      },
    },
    agent_can_do: { type: "array", items: { type: "string" } },
    you_must_do: { type: "array", items: { type: "string" } },
    open_questions: { type: "array", items: { type: "string" }, description: "What you could not verify and how the developer can find out." },
    sources: {
      type: "array",
      items: { type: "object", properties: { title: { type: "string" }, url: { type: "string" } }, required: ["title", "url"] },
    },
  },
  required: [
    "app_name", "scope_of_guide", "verdict", "summary", "composio", "paths", "drafts", "steps", "requirements",
    "gotchas", "blockers", "agent_can_do", "you_must_do", "open_questions", "sources",
  ],
} as const;
