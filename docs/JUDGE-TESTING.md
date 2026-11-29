# Judge installation and testing

Use the public production [installation link](judge-installation.txt). Install into a Jira test site as a site administrator and review the requested `read:jira-work` and `write:jira-work` permissions. No external API key, model service, database, or extra integration is required. Each resolver call uses the current user's Jira permissions.

Create three disposable work items in one project. They are synthetic examples, not customer reports.

## Current issue

Title: Guest checkout fails without email

Description:

```text
Synthetic Codegeist fixture for live app verification.
Scenario: a guest cart is missing its email field.
Traceback (most recent call last):
  File "/srv/shop/api/checkout.py", line 84, in create_order
    contact = build_contact(cart)
  File "/srv/shop/domain/contact.py", line 27, in build_contact
    return {"email": cart["email"].strip()}
KeyError: 'email'
```

Set an owner and fix version if you want to verify those context fields.

## Prior stack match

Create another issue with the same description, changing the two line numbers to 61 and 19. Optionally set its status to Done. That status is test data and does not establish that a real fix was verified.

## Weaker text overlap

Title: Partner import missing email

Description:

```text
Traceback (most recent call last):
  File "jobs/importer.py", line 12, in sync_customer
    return row["email"]
KeyError: 'email'
```

## Exercise the installed app

1. Open the current issue. Select **View app actions → Traceback Coach**.
2. Choose **Issue description → Analyze traceback**. Expect Python / KeyError, `domain/contact.py:27`, `build_contact`, and fingerprint `TC-13B31F0334C86812`.
3. Inspect **Related work**. The prior case should be a **Stack match**; the importer should be weaker **Text overlap**. Match reasons and bounded search coverage stay visible. Explicit links are shown only when they exist in your issue.
4. Open **Handoff**. Leave verification work you have not completed unchecked. Select **Preview diagnostic note** and review its exact text and destination.
5. Confirm posting only to the disposable issue. Reload Jira and verify one new native comment. Preparing and confirming the same note again returns the existing note if it is within the latest 20 comments.
6. Use **Export evidence JSON** if desired, and review the download before sharing.

The current issue's latest 20 comments and up to 20,000 characters per source are inspected. Related search is limited to 30 recently updated matching project issues and uses their descriptions, not their comments. A stack fingerprint is a similarity signal, not a root-cause finding. No pasted code is executed. Unknown write outcomes are not retried automatically.

Production verification on November 28, 2026 used PLAT-33513 on a dedicated demo site. The source and prior cases were synthetic; the Forge deployment, Jira REST calls, saved comment, persistence after reload, and duplicate guard were real.
