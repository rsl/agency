---
title: Checkpoint plugin spec — summarize / compact / refamiliarize
status: done
summary: Plugin spec for an opencode checkpoint command that writes a disposable state doc, replaces the compaction summary with it, and injects a refamiliarize turn; decided and built 2026-12-01, load + end-to-end verified same day.
---

# Checkpoint plugin spec — summarize / compact / refamiliarize

## The flow it replaces

Today: new session + "read handoff" churn, or autocompaction (universally warned against: lossy, unchosen timing, summary written by the confused party). The insight: a handoff is a boundary artifact with close-out semantics; mid-session context management needs a lighter genre — a disposable state doc, not a durable handoff. Handoffs stay for boundaries.

## The flow it builds

One command, `/checkpoint`:

1. Prompt the session to write a state doc — where you are, decisions, mid-flight state, parked items — to `.agent-notes/sessions/<YYYY-MM-DD>-<slug>.md` (gitignored ephemeral layer, decays via `agency notes expire`).
2. Wait for it to land (`ctx.session.wait`).
3. Read the doc back.
4. Fire `ctx.session.compact({ sessionID })` with the `compaction` hook supplying `event.result = { summary: <doc content + pointer line> }` — the model-summarizer is skipped entirely; the compaction summary IS the deliberately written doc.
5. Inject the refamiliarize prompt as the next turn: read the state doc, verify it against reality — restate the plan, re-open the files it names, re-run the command whose output mattered.

The refamiliarize step catches whatever got aggressively summarized: the doc is the map, refamiliarization checks the map against the territory.

## Key API facts (verified against docs 2026-12-01)

- `ctx.session.compact({ sessionID })` exists on the plugin context — compaction is programmatically drivable from a command's `execute`.
- The `compaction` hook intercepts summary generation: setting `event.result = { summary }` records the compaction and **skips the model call**. This is the load-bearing mechanism.
- Command registration via `ctx.command.transform`; `execute` receives `{ sessionID, prompt, delivery }`.
- `ctx.session.prompt` injects turns; `ctx.session.wait` blocks until idle.
- Server part only — no TUI part needed. Local dir under `.opencode/plugins/checkpoint/` or published package in the agency repo. Roughly 150–250 lines of TypeScript.

## Design decisions for the build session

| decision | lean | note |
|---|---|---|
| state doc home | `.agent-notes/sessions/` | disposable layer; never the durable tree |
| summary contents | doc + pointer line | post-compaction context must know the file exists |
| refamiliarize injection | user prompt (visible), not synthetic | steerable; the verification is the point |
| escape hatch | `--no-compact` flag or separate commands | handoff-writing sessions want the doc without compaction |
| compaction hook scope | fall through when no fresh state doc exists | the hook fires for ALL compactions where the plugin loads — including manual `/compact`s that didn't follow a checkpoint; never invent a summary from nothing |
| prompt hook interplay | check | the `prompt` hook runs for `session.prompt` submissions — the checkpoint's own injected prompts pass through it; make sure the plugin's prompts don't trip the developer's other hooks |

## Related decisions from the same conversation

- Manual `/compact` with steering is the fallback when the plugin isn't loaded; post-compact, ask the model to restate state to find what got dropped.
- Handoffs remain the close-out tool; the state doc makes writing them easier (the session has already articulated its state).
- Autocompaction stays off; the checkpoint is the deliberate replacement.

## Built (2026-12-01)

- Source: `.opencode/plugins/checkpoint/index.ts` in the agency repo, bare-file convention (no package.json; opencode provides `@opencode/plugin` itself). Loaded globally via a `plugins` entry in the machine-local `~/.config/opencode/opencode.jsonc`, absolute path.
- Load verified: `/api/plugin` lists it `active`; server log shows entrypoint load + file/directory watchers, no errors.
- End-to-end verified in a scratch session (`opencode api post /api/session/{id}/command {"name":"checkpoint"}`): state doc landed with the exact section headings, the compaction record's summary IS the doc + pointer line (hook-supplied, model summarizer skipped), and the refamiliarize turn ran as a visible user prompt and actually verified — read the doc back, then checked the tree against the doc's file-touched claims.
- Unverified live: `--no-compact` path; behavior inside a genuinely long mid-flight session (the test was a fresh session); compaction-vs-refamiliarize ordering under load (steer delivery during a busy session); interaction with future prompt hooks.
- Notes from the build: `session.get().location.directory` is how the plugin resolves the session's project root; a fresh-doc Map keyed by sessionID plus doc-on-disk existence gates the compaction hook (the 5-min window was removed in the Dec 1 hardening, see Refinements); when the doc fails to land, a synthetic message reports it and compaction is skipped — context unchanged. The refamiliarize turn's step 5 deletes the state doc after verification (added same day after the first live run left it behind) — the doc is consumed by compaction, so it should not linger; `agency notes expire` remains the fallback for docs whose session died before consuming them.

## Refinements (2026-12-01, first real-world run)

From the first genuine post-checkpoint refamiliarize (another agent's session):

- Verification scope: "re-open every file" invited fake thoroughness — listing names without reading contents. Step 2 now asks for existence on each plus actually checking contents behind the one or two load-bearing claims; middle ground over theater.
- Key command: "the one command whose output mattered" was ambiguous and pushed toward the expensive re-run. The doc template gained an explicit `## Key command` section (name it, and give its cheap decisive form when one exists); refamiliarize step 3 now points at it and prefers the cheap form.
- Deletion denials: rm-class denials burning tool calls were a permissions gap, not process. Landed same day: `rm/rmdir *agent-notes/sessions/*` carve-outs in yolo.md and yolo-sub.md (renamed from yolo-worker.md 2026-12-18; mirroring the drafts carve-out), plus scoped global allows (sessions/ any project, agency tmp/) in opencode.jsonc placed before the redirect asks. Deliberately NOT a blanket rm-within-fence grant — the yolo `rm *` deny stands; deletion outside the disposable layers stays RSL's.
- Second run (2026-12-02, arpi): the faithful checks caught real drift, but "existence for each" plus unbounded "verify against reality" invited a post-check frenzy — git status, fleet pids, and directory listings re-derived from a doc written minutes prior, and a smoke re-run over state the doc recorded as just-verified. Steps 2-3 rewritten: the doc's inventory is ground truth (opening the load-bearing files doubles as the existence check), verification is bounded to load-bearing contents, and the Key command became conditional — re-run only when the doc marks the claim unverified/volatile or reality may have moved, else trust it. Rationale: the hook already makes the compaction summary the exact doc, so mandatory re-verification was a leftover from the lossy-summarizer problem the hook solved. Summary pointer line now says consult rather than re-derive.
- Hardening, same day (RSL: land fixable-now items rather than punt them into a future fresh conversation): the 5-minute freshness gate is gone — a pending hit whose doc is still on disk now supplies the summary regardless of age, so a slow wait or busy session can no longer silently drop a checkpoint into the model summarizer (the top reread finding); the hook deletes its pending entry before reading, so nothing lingers; doc names carry a sessionID slice (TOCTOU between concurrent sessions in one project) and the local calendar day, not UTC; --no-compact detection scans the whole prompt payload, not just a .text cast. Accepted tradeoff: an interrupted checkpoint whose doc was never consumed lets a much-later manual compact summarize from the stale doc — deliberate, it beats the lossy summarizer and `agency notes expire` cleans orphans. Watch item: injected turns vs prompt hooks (first live run has since occurred, Dec 1-2; see Refinements above).
- Structural note kept: checkpoint holds volatile state, deferred-asks holds durable blockers, handoff holds the boundary — the division worked, unchanged.
