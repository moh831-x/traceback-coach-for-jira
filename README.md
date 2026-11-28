# Traceback Coach for Jira

An Atlassian Forge issue panel that connects a traceback to Jira context and turns it into one testable diagnostic handoff. Built for Codegeist 2026, Apps for Software Teams.

**Current status:** the local application is built and tested, and Forge CLI sign-in is verified. App registration is awaiting consent to create a Developer Space and accept Atlassian's required developer and usage-billing terms. Installation, live Jira verification, a public YouTube demonstration, and the final Devpost submission remain pending. The local preview uses clearly marked synthetic Jira data and simulates posting. It is not evidence of a live installation.

## What it does

1. Read the current Jira issue, its latest 20 comments, owner, target releases, and explicit issue links as the current user.
2. Select a description or comment, or paste a Python, JavaScript, or JVM traceback.
3. Extract exception and frame evidence. Produce a stable fingerprint that ignores line numbers and exception values.
4. Search up to 30 visible matching issues in the current project. Distinguish an equal normalized fingerprint from a looser text overlap. Show match reasons, status, owner, and fix versions.
5. Suggest one diagnostic experiment using deterministic exception-family rules. Root causes and fixes are not asserted.
6. Review a verification checklist, refresh the evidence, and inspect the exact note before creating one Jira comment. Export the evidence as JSON if needed.

There is no external AI integration, API key, analytics endpoint, backend database, or code execution. Jira reads and comments use `api.asUser()` and remain subject to the caller's Jira permissions. The app only writes a comment after the user explicitly confirms its preview. It does not change assignees, statuses, source code, or linked issues.

## Local preview

```sh
npm ci
npm test
npm run dev -- --port 4173
```

Open <http://127.0.0.1:4173/>. The yellow banner identifies the synthetic-data preview. Select **Analyze traceback**, inspect **Related work**, then open **Handoff** and preview a note. **Simulate posting** never writes to Jira.

`npm run build` produces the production Custom UI assets in `static/dist`. Production builds use the Forge bridge; the preview middleware and synthetic fixtures are only used by Vite's local development server.

## Forge setup and deployment

The project includes Forge CLI 16 and Node.js 24.22.1, which satisfies its supported runtime requirement. Commands invoked through npm use that project-local Node binary.

Create a Forge-scoped Atlassian API token in your account and enter it only at the CLI's hidden prompt:

```sh
npm run forge -- login --email hossain6944@gmail.com
```

For a local helper that also works when Forge detects a non-interactive environment, open `scripts/Forge Login.command` in Finder. It opens a hidden token prompt, passes the credential to the CLI over stdin, and leaves the result visible. The token is never put in command arguments or source files. Forge saves successful credentials in its protected local credential store.

Then register, deploy, and install on a dedicated demo development site:

```sh
npm run forge -- register
npm run build
npm run forge -- lint
npm run forge -- deploy
npm run forge -- install --demo-site
```

After live verification, deploy to production and enable distribution in the Atlassian developer console to obtain the judge installation link. `manifest.yml` deliberately has no invented application ID; registration adds the real ID. Do not submit until the production installation link works and the public YouTube demo shows the app functioning in Jira.

Forge requests the classic `read:jira-work` and `write:jira-work` scopes. The implemented write endpoint only creates a comment on the issue from Forge's trusted resolver context; caller-provided destination IDs are ignored.

## Verification

`npm test` runs 12 meaningful tests covering supported stacks and chained JVM errors, stable fingerprints, malformed input, redaction, evidence ranking, unchecked checklist items, trusted write destinations, changed-preview rejection, ambiguous writes, duplicate-note detection, and unavailable-search disclosure. Tests use synthetic Jira responses and no network calls.

The local browser workflow has been exercised through analysis, related matches, note preview, and simulated posting. Live Jira integration remains unverified until deployment.

The backend also compiles without errors or warnings using the installed Forge bundler's webpack configuration, and the bundled entry exports a handler function. This account-independent check does not replace Forge registration, manifest validation, or live Jira verification.

## Limits

- Fingerprints group similar stacks, not proven duplicates. Source filenames and functions can collide across repositories.
- Exception-family diagnostics are broad rules, not AI findings or verified root causes.
- Sources are limited to 20,000 characters, the latest 20 comments, and 30 recently updated matching project issues. Related candidates use descriptions; their comments are not fetched.
- Input is not persisted by the app. An explicitly posted note persists in Jira. Downloaded evidence includes redacted input and should be reviewed before sharing; heuristic redaction cannot identify every sensitive value.
- A changed note preview is rejected before posting. Network failures after a write produce an unknown outcome and are not retried automatically. Exact duplicate detection inspects the latest 20 comments and is not an account-wide idempotency guarantee.

## Original work and disclosure

This is a new JavaScript/React Forge implementation created on November 28, 2026. It develops the evidence-first debugging idea of Mohammed Hossain's earlier standalone Muse Ember Traceback Coach into a Jira-native workflow. It does not include that project's Meta API integration, generated research catalog, or API credentials. OpenAI Codex assisted implementation; this application does not call OpenAI or another external model. Demo fixtures are synthetic. The live Zip1 store is not part of this project.

MIT license. See [LICENSE](LICENSE).
