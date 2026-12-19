---
id: handoff
description: Use when the user says "handoff", "make a handoff", "handoff doc", "update handoff", "wrap up", or when a session is ending or pausing — write or update the branch's handoff, or seed a design handoff for a design-tool session (doop and friends).
---

# Handoff — writing (close-out)

Ephemeral session state lives in the working project's `.agent-notes/` — the public tree never contains it. Branch handoffs live in `.agent-notes/handoffs/<branch>/<topic>.md` — one live file per in-flight branch topic (a branch can carry several concurrent topics); a branch is never created just to have a handoff slot. One *design* handoff per off-context design session lives in `.agent-notes/handoffs/<tool>/<topic>.md`, described at the end.

## The close-out (session ending or pausing, any state)

1. Open items and decisions land in their durable homes as they're decided — the handoff records where each lives; it doesn't promote. Nothing is a bug for being unpromoted; a bug is a bug on its face. Commits happen on the developer's explicit word only — the handoff names uncommitted state once and never implies consent, standing or otherwise. Untracked `sessions/` or draft files at that point mean the repo's gitignore is missing the ephemeral layer — flag it in one line, don't expand scope.
2. **Routing check** — before writing, ask: does this session's work belong to the working project? If the work spans repos or belongs to none (machine-level setup, harness work), use the question tool: route the handoff to the primary repo involved (the session can move), keep it here, or skip the handoff entirely — the right answer when the work is done and its durable state lives elsewhere; promote any open items and write nothing. Never let "the cwd had an `.agent-notes/`" decide by default.
3. Write or overwrite `.agent-notes/handoffs/<branch>/<topic>.md` for the branch this session worked on (`main` counts; a `/` in the branch name becomes `-`; the topic is a short kebab slug of the work). Every close-out writes it, clean boundary or not — a clean-boundary handoff is short: state sentence, PR pointer, registry pointer. Mid-flight work and unpromoted judgment also earn one registry open-item naming the branch.
4. Rename this session to a short accurate title of the work (max 6 words) via `tools.opencode.session_rename` in Code Mode — titles are how open sessions are found later. If the tool is unavailable, say so and suggest the manual fallback: `/retitle`, then paste the result into ctrl+r.
5. If this session witnessed another branch merge or die, move that branch's handoff files (its `handoffs/<branch>/` directory; design briefs whose work is dead move the same way) into `sessions/` — annotate what the merge proved, cite the work's shas. Never archive on speculation, and never archive your own.

## The close-out is a hard stop

The close-out is the last thing this session does. After the handoff is written: **stop all work immediately.** No resuming the previous task, no "one more thing", no finishing what was mid-flight, no tightening the handoff a second time, no cleanup, no follow-up questions. The moment the handoff doc is written, this session is done — end the turn and stay ended. If more work surfaces in your mind while closing, it goes in the handoff or the registry as text, never as action. A session that writes a handoff and then keeps working has failed the close-out; the handoff is the terminal act, not an intermission.

## Write-only, always

The close-out is write-only work — not just at the context limit. No finishing the current task first, no edits, no fixes, no specs, no quality passes, no fluffing — anything found mid-close-out becomes a registry open item, not an action. The handoff exists so a fresh session can take over.

## Trigger conditions — when to write or update the handoff

- The user signals session end ("wrap up", "that's it for today", "update the handoff") — write it immediately.
- Open items exceed what fits in working memory, or the session will pause across a risky boundary (migration, deploy, long-running job).
- The user goes quiet is NOT a trigger you can wait for — if work is mid-flight, write the handoff BEFORE stopping.
- Maintain the handoff as you go — writing from memory at the end of a long session is how handoffs become fiction.

## Splitting work across sessions

- Punt freely, at any stable point (ideally before commit): code review, quality runs, spec audits, security scans — crisp artifacts (diff in, findings list out) survive the handoff.
- Never split editing, or unplanned refactoring, mid-feature — every boundary across the plan→code interface turns falsified assumptions into round trips.
- Planning and editing stay in one session. The plan doc records rejected alternatives and judgment calls — the next session recovers facts, not judgment.

## Handoff doc template

Dense narrative over bullet fragments. Lead with the state sentence: what shipped, what's in progress with its next step, what's open, where the tree stands (branch, suite counts). Sections that earn their place:

- **Built** — what was made, with design decisions and their WHY, the alternatives rejected, and the scope judgment calls.
- **The open problem** (if any) — symptoms, what's ruled out, the next diagnostic, repro command. Enough that a fresh context can continue the hunt without re-deriving.
- **Planned, not built** — designs agreed in discussion, pointing at their plan docs.
- **The developer's review checklist** — concrete clicks/actions to verify.
- **Open items → registries** — one line confirming every open item's registry location, plus any meta-decisions pending.

Repro commands go in the doc verbatim (tmp/ scratch paths included). Honesty over polish: "verified" means it was run; "should work" is flagged as such.

## Commits never appear

A handoff never mentions commits — not the commit state of the work ("uncommitted pile", "ready to commit"), not a pending commit decision ("commit call is the developer's"), not a suggestion that anything be committed. Committing is the developer's own action, taken on their explicit word, invisible to the handoff and the registry's pending work. Describe the tree by branch and suite counts; record work as what was built, which files it touched, and how it was verified. This law also covers the close-out conversation: no prompting the developer to commit, ever.

## Project parameters (the two lines each project must carry)

The protocol only fires if the project's always-loaded instructions point at it. Each project using handoffs carries, in its AGENTS.md or .agent-notes/README.md:

1. A pointer line: "Session handoffs follow the handoff skill; state lives in .agent-notes/handoffs/<branch>/<topic>.md — one per in-flight branch topic."
2. Its parameters: the **open-items registry path**, and the **notes tracking policy** (what in .agent-notes/ is tracked vs gitignored).

## Design handoffs (a second kind, not a branch handoff)

When a design-tool session (doop canvas, or any off-context design agent) will explore UI before code exists, seed it with `.agent-notes/handoffs/<tool>/<topic>.md` (e.g. `handoffs/doop/run-ui.md`) — keyed to the tool and purpose, NOT the branch, and never a second source of truth for build state. Write it BEFORE the session starts, not after: a fresh design session inherits nothing from this conversation, and a brief written after the fact reverse-engineers decisions from frames while the uncaptured ones get silently re-guessed.

It carries intent, not state — a spec, not a close-out:

- The agreed decisions, as constraints (layout, behavior, what's settled and why in one clause each).
- Only the surface the design agent needs — for UI work, what the relevant views/partials render; none of the code anatomy behind them.
- What's OPEN for the design agent to explore — that is what the tool is for.
- Build-context one-liners so the design translates (styling system, view conventions, dynamic-wiring mechanism) — including enough data-model shape (model names, key associations, what the controller assigns) for the design session to verify its build contract against the tree later.

Two cadence rules: maintain it during the design conversation (same rule as branch handoffs — end-of-session writing becomes fiction), and the design session itself appends its outcome at close-out (canvas URL, canonical frames/ids) so the eventual build session reads ONE file and gets decisions plus visual spec together. Durable outcomes — the decisions that should outlive the work — graduate into the project's `.agent-notes/design/` guides (tracked, indexed in `design/README.md`); the brief stays intent, the guides carry what's binding.

### The outcome carries a build contract

The design session's appended outcome ends with an explicit statement of the model/controller/route changes the design needs to work: the assigns or data the view consumes, the deltas required, and — verified against the actual tree before writing, not assumed — which of those already exist vs. which are missing. Name the model associations or accessors by name. If verification shows the port needs no backend changes, say that explicitly ("views + stylesheet only"); an unverified "no changes needed" is worse than none.

Design agents flag, never edit, logic. Where the design demands a model or controller change the agent isn't allowed to make, it lands in the handoff as a flagged build delta with enough context to implement (what the view needs, why, the shape proposed) — never as a design-agent code edit and never as silence.

The one-file rule stays: the build contract lives in the same `handoffs/<tool>/<topic>.md` — the build session still reads ONE file and gets decisions, visual spec, and the data contract together.

Cadence: verify-and-write the contract when the outcome is appended (at close-out), and re-verify it if the design changes after — a stale contract is the same bug as stale HTML.