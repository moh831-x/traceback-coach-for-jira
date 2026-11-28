# Traceback Coach for Jira: data handling

Last updated November 28, 2026. Maintainer: Mohammed Hossain, hossain6944@gmail.com.

Traceback Coach is an Atlassian Forge app. Its interface and resolver run on Atlassian infrastructure. The app reads Jira information as the current user and respects that user's Jira permissions.

## Information used

When you open the panel, the app reads the current work item's summary, description, status, project, assignee display name, versions, explicit issue links, and up to 20 recent comments, including comment author display names and dates. When you analyze a trace, it uses the selected description or comment, or the text you paste, and searches up to 30 matching work items in the same project. Related results include summaries, descriptions, status, assignee display names, and fix-version names.

This information is used to extract stack-frame evidence, compute a similarity fingerprint, show related work, and prepare a diagnostic handoff. The app does not execute submitted code and does not call an external AI or analytics service.

## Storage and sharing

The app has no application database and does not intentionally persist or log issue bodies or pasted tracebacks. Atlassian controls the underlying Forge and Jira infrastructure and its operational logging and retention.

A Jira comment is created only after you review a preview and explicitly confirm posting. That comment is retained in Jira and is visible according to the work item's access controls. It contains a stack fingerprint, selected filename/function and line evidence, diagnostic instructions, related-issue references, search limitations, and a verification checklist. The raw traceback and source-code excerpts are excluded from the comment.

An evidence JSON file is downloaded only when you request an export. It can include a redacted traceback and related Jira information. Redaction is heuristic and can miss sensitive values; review the file before sharing it. Exported files stay on your device unless you share them.

## Controls

You can close or uninstall the app to stop using it. Existing Jira source information and posted comments remain subject to Jira's retention, permission, editing, and deletion controls. Downloaded files can be deleted from your device. The app does not automatically change a work item's status, assignee, links, or source code.

For questions about this app's handling of information, contact the maintainer above. Atlassian's own policies govern its services and infrastructure.
