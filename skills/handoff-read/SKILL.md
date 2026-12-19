---
id: handoff-read
description: Use when the user says "read handoff", "read the handoff", "pick up on the handoff", or when a session starts and should consume the current branch's handoff.
---

# Handoff — reading (opening act)

Ephemeral session state lives in the working project's `.agent-notes/` — the public tree never contains it. Design-tool sessions carry their own `handoffs/<tool>/<topic>.md` briefs (see the handoff skill), read only when that session asks for them by name. Do not collapse back to a single file without new information.

## The layout

- `.agent-notes/handoffs/<branch>/<topic>.md` — live handoffs for that branch (gitignored). One file per in-flight topic; a branch can carry several. `main` counts as a branch. A branch name containing `/` keeps the name with `/` replaced by `-`. The directory is an exact lookup — no filename parsing, no prefix collisions.
- `.agent-notes/handoffs/<tool>/<topic>.md` — design-session briefs (e.g. `handoffs/doop/run-ui.md`, gitignored). Not branch handoffs: intent for an off-context design session, not build state. Their close-out outcome (canvas URL, canonical frames) lands back in the same file; the build session reads that one file for decisions plus visual spec.
- `.agent-notes/sessions/` — the graveyard (`YYYY-MM-DD-<slug>.md`, gitignored). Dead handoffs only: moved here when their branch merges or dies, never as a routing step. Pruning closed branches is checking `handoffs/<branch>/` against live branches.
- `.agent-notes/personal/` — scratch, gitignored.
- Root notes — tracked living docs, frontmatter contract per the agent-notes skill.

Legacy: a project may still carry a root `handoff.md` (single-file protocol) or `handoff-<branch>.md` files. On first touch, `mv` the file into `handoffs/<branch>/<topic>.md` for the branch and topic it describes.

## The opening act (session starting)

1. `git branch --show-current`, then `ls .agent-notes/handoffs/<branch>/`. No directory or no files means fresh territory for this branch — or a clean-boundary branch whose state lives in its PR and the registry. A null result is an answer, not a hunt — and only a positive probe makes it one; when challenged, re-probe, never defend a null with a mechanism story. One file: read it. Several: pick by topic or ask. Never widen the search: no directory sweeps, no other repos' `.agent-notes/`. A topic request ("the handoff about X") is legitimate and may land on any branch: one listing of `handoffs/*/*.md`, match topic to branch from dirs or filenames or the registry, read exactly that file. If two files plausibly match, ask which one — never read the nearest-looking name and call it a match.
2. Verify the handoff's durable claims against the live tree before acting on them — open the file a claim names; that read is the check. Open items stay open where they live: nothing promotes at session open, and an unpromoted item or decision is not a bug. A bug is a bug on its face — flag it, never investigate it.
3. Read the project's registry and resume where the handoff points.
4. `ls .agent-notes/handoffs/*/` — the other directories are other branches and design tools in flight. Names only — lifecycle awareness, not an invitation to read; the only handoff files a session reads unasked are its own branch's, and a design brief only when its session asks for it by name. Leave them alone: don't read them into this branch's work, don't archive them, don't merge their concerns. If one's branch no longer exists (merged, deleted), archiving its directory is yours to do.
5. Rename this session to the project and branch (`<project> <branch>`; project is the repo directory's basename) via `tools.opencode.session_rename` — open sessions are told apart by project and branch, and a bare or topic-only title hides both. If the tool is unavailable, say so and suggest `/retitle`.