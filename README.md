# Traceback Coach for Jira

An Atlassian Forge issue panel that connects a traceback to Jira context and turns it into one testable diagnostic handoff. Built for Codegeist 2026, Apps for Software Teams.

**Current status:** registered on Forge, deployed to production, and installed on a dedicated Jira demo site. The live workflow has been verified through analysis, related matches, exact note preview, comment creation, persistence after reload, and evidence export. Public judge distribution is enabled. The public YouTube demonstration is available, and the entry has been submitted to Codegeist 2026. The local preview remains a separate, clearly marked simulation.

[Install the production app](https://developer.atlassian.com/console/install/d81e6463-f3a8-4f6c-b84d-21388502d282?signature=AYABeCTNw%2BDPRzWNE6vekjPagIgAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBg589TSu8pn8tyLS12FpWxwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDGw2hlADpzq5SlK4YAIBEIA7StYzG%2Bn1xgH7Ue5gP%2BPT21HFBCYqBnkprjR7rw5PFmPndCLAx%2B%2BwK7V0%2FQAaootkvLEL6WpJ0ZCa8OcAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEsUXlcm0bKW4%2BIOcnf%2FkhOAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMWKElfOdgw8h4vQuEAgEQgDsp%2BSsiNqwYsukZkrFWiZ3tMzv57SBCrYm8HBQcBkvebEkJKrtWRn0jET4ujElfJNNaUMedg1af5N%2FXBAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAVhmmqf851DcE5LPfp2UjiQAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxwU%2BFwNZLkmZ46g7sCARCAOxAdVUJM71IOHJJWylucj9W4OvKDuQ3AcoE3GSjYoT0FxpOW07qss3KVwhcK7jwC0JtNg7qxpWushXhhAgAAAAAMAAAQAAAAAAAAAAAAAAAAAF4WatzVsVnLPzUam0NYi47%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADI3hTU6jFJfBevOHHERiYKpWuuTTddOBbtK8egn8zzi8rcJQqXFOsByXvfNjD5TCGtWO5SfbUF9NX6xAs7%2F2WU2Xeo%3D&product=jira) · [Judge testing instructions](docs/JUDGE-TESTING.md) · [Privacy](docs/PRIVACY.md)

[Codegeist entry](https://devpost.com/software/traceback-coach-for-jira) · [Watch the 3:22 production demonstration](https://www.youtube.com/watch?v=3Jo4WWaAZY4)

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
npm run forge -- login --email you@example.com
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

The registered application ID is `d81e6463-f3a8-4f6c-b84d-21388502d282`. Production version 2.0.0 is installed on the dedicated demo site. To deploy your own fork, register it under your own Developer Space before deploying. Public distribution for this app is enabled in the Atlassian developer console.

Forge requests the classic `read:jira-work` and `write:jira-work` scopes. The implemented write endpoint only creates a comment on the issue from Forge's trusted resolver context; caller-provided destination IDs are ignored.

## Verification

`npm test` runs 12 meaningful tests covering supported stacks and chained JVM errors, stable fingerprints, malformed input, redaction, evidence ranking, unchecked checklist items, trusted write destinations, changed-preview rejection, ambiguous writes, duplicate-note detection, and unavailable-search disclosure. Tests use synthetic Jira responses and no network calls.

The live Jira workflow has been exercised in both development and production using synthetic checkout issues. Production issue PLAT-33513 produced fingerprint `TC-13B31F0334C86812`, distinguished two equal stack fingerprints from one weaker text overlap, and saved one diagnostic comment that persisted after reload. Repeating the same reviewed note returned the existing note instead of creating a duplicate. Uncompleted business-code verification items remained unchecked. The development installation was removed after production verification.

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
