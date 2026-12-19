---
id: notes-cleanup
description: Use when the user asks to audit, clean up, or verify .agent-notes/ docs — stale claims, status drift, broken pointers, superseded or conflicting docs, restatement drift.
---

# Notes cleanup

`agency notes stale` measures age, not truth. This pass audits information staleness in the durable layer: root notes, `plans/`, `research/`, `design/`, the registry, and the design index. Ephemeral layers (`handoffs/`, `sessions/`, `personal/`) are out of scope.

## Finding staleness

Delegate the sweep to the `notes-audit-sub` subagent (read-only; returns a categorized list with file:line evidence and a `tmp/` report path). It never edits, deletes, or resolves anything. The candidate list comes from the durable layer, not age.

Categories it reports:

- False claims — doc says X, tree says otherwise; every claim needs a positive probe (open the file, run the read, check the branch).
- Status drift — `status: active` on shipped work; resolved registry items still listed.
- Broken pointers — paths, branches, index entries that no longer exist.
- Superseded or conflicting docs — reported as triples (doc A says X, doc B says Y, tree says Z) with no verdict.
- Restatement drift — live docs duplicating decision records (live surfaces carry pointers, never re-statements).

## Walk and edits

- Report the findings to the developer and settle them through the question tool — judgment calls are flagged for the walk, never silently fixed.
- Apply approved edits per item, tightly: fix the claim, status, pointer, or restatement in place; leave deletions and archiving to the developer.
- Conflicts get no automatic verdict: show the triple, let the developer decide which side is true.
- Every durable-note write ends with `agency notes format` then `agency notes lint` (per the agent-notes skill).
