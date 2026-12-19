---
name: pr-review
description: Use when a pull request carries review comments to address — reading them, proposing fixes, and landing the changes.
---

# PR review response

## Reading the comments — directly, no subagent

- Review summary: `gh pr view <n> --json reviews` (state, author, submittedAt, commit oid — review bodies are often empty).
- Inline review comments: `gh api repos/<owner>/<repo>/pulls/<n>/comments --paginate` (path, line/original_line, body, pull_request_review_id). `gh pr view --json reviews,comments` does not return inline comments.
- Issue comments: `gh api repos/<owner>/<repo>/issues/<n>/comments --paginate`.
- Compose `gh api` bare — no `--jq` or `--template` containing `|`: the pipe policy blocks any command string with a pipe character, even inside quotes. Read the JSON output directly, or use a pipe-free `--template`.
- Referenced lines: read the file directly, or `git show <sha>:<path>` for the reviewed commit — read-only git probes are the parent's own.
- These reads stay in the parent session: never delegate them to triage-sub (ops lookups only) or git-sub (mutations only).

## Response rules

- Read every comment and every referenced line before proposing anything. A comment names a line but often means a class — grep for the class, report the count, propose the global fix once.
- Establish ground truth per comment before proposing: the reviewer's premise is a hypothesis. Check the config, the code, the gate output — a "shoulda caught" claim is verified, never assumed.
- Classify before proposing: mechanical fixes propose as diffs; policy calls propose as options with a recommendation.
- One plan reply covers all comments, so the reviewer sees the whole shape before any verdict.