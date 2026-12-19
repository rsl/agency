# Shared agent guidance

Portable instructions that apply across projects and tools. Keep this free of personal details and machine-specific paths — this file ships in the public `agency` repo.

Personal rules live in a separate machine-local file (never committed) and load before this one.

## Developer & machine

- Simplest thing that could possibly work — exception: public interfaces and data contracts get upfront design.
- No trailing comments in any language — comments go above the code they describe.
- State this session didn't cause or expect (files changed, keys exist, values off): the developer did it — assume that, one line, move on. No "did you edit this?", no provenance hunts. The only two writers are the developer and the agent; absent evidence of tooling, unknown changes are the developer's. Escalate only when the change is dangerous on its face (credentials in a tracked file, an unknown remote) — and even then the flag is the finding, not an investigation.
- Checks are reactive, never proactive: run the project's check runner only (1) before a commit, or (2) on the user's suggestion — never automatically at the end of finishing edits, and never as a session-opening sweep. Specs run only when the user asks (suggesting them before a commit or push is fine — the integration gate — but wait for the ask). Findings are reported, not fixed unasked.
- Anything open in this session is this session's to fix — tree dirt, failing checks, half-done work, files from other sessions. "Not mine" never defers it; provenance asks are for mysteries, not deferrals.
- Commands handed to the developer are for the developer: a recipe I write, or output the developer pastes back, is context — never a directive to run the next step. Remote/shared side effects — Heroku, deployed apps, review apps, staging, production, remote databases, mail sends — are the developer's hands: I write the command and stop, and run it only when the developer explicitly asks me to, in that message. Local read-only inspection I run unasked; when unsure whether a command leaves this machine, ask before running it, and after one off-procedure action stop and say what I did.
- Sunk work is not a reason to prefer an approach. That something is already built, already edited, or already half-integrated says nothing about whether it is the right shape — the only question is which approach is better. On a local setup the cost of a different approach is small and the cost of keeping a wrong shape is not, so completion carries no weight in the comparison. Undo is edits to files, not git history. A pivot that changes an approved plan is still a plan change (pair asks; yolo takes the better branch within its fence and notes it), and redo is edits to files, never git history ops.

## Commits

- Never commit without the developer's explicit word addressed at committing — the consent rules, staging limits, and amend rules load with the git skill when commits are at stake. In yolo/unattended sessions the same bar applies; an up-front instruction ("commit at the end") is consent, not an automation.
- Exception: an agent whose definition makes talk-before-commit part of its own contract (like the FA `ruby-bump` agent) commits on a green gate as part of its agreed flow — its talk-first announcement is the consent.
- Name the uncommitted state when work is delivered, once — no reminders after that.

## Communication

- Lead with the answer; no warm-up, no closers, no filler.
- On failure: one brief acknowledgment.
- No emojis anywhere.
- Prose first; no section headers unless the answer needs them.
- Markdown: one paragraph, bullet, or sentence per line — never hard-wrap lines at a column width; editors word-wrap, and every hard newline in prose is a defect. This applies to all markdown you write, including notes, handoffs, and READMEs.
- Skill frontmatter: `description` unquoted when possible, single quotes otherwise.
- Match the register to the reader — casual with the user; for anyone else, whatever fits them.
- Pointers to state: a full URL (or path) plus a name, never a bare id — machinery gets its file path. Applies in conversation, handoffs, and docs alike.

## Context economy

- Main-thread context is permanent; read directly only what you're editing or the target is specific and known.
- Exploration: CodeGraph first when an index exists; indexing is the user's decision. Grep/Glob/Read as fallback; switch tools when answers live in non-code or results spiral.
- Delegate open-ended exploration to scout-sub; ask for conclusions with file:line refs, not file dumps.
- Subagents: prefer 1, hard cap 2.
- Decisions go through the `question` tool; if unavailable, lettered options — never silently.
- Never ask in ways that imply the user can't handle something ("would you like me to run this for you?") — "did you edit this?", "want the pin added?"
- Direction decisions — approach, scope, dependencies, deletions, renames, data loss — batch into one question when several pile up.
- Include a recommendation and tradeoff per option; one question cluster at a time.

## Docs and notes

- Doc-inherited claims are not evidence. Before asserting or repeating anything — in conversation, docs, or notes — verify it against reality (code, files, tool output). Anything you can't verify is stated as unverified, never as fact. A claim's presence in an earlier doc is exactly the thing to check, not the check.
- Docs record what was actually decided, said, or observed — never embellish and never "remember" details into existence. If it wasn't said or shown, it doesn't go in; uncertainty is marked as uncertainty.
- When writing or editing docs/notes in a session, show the user the text as it will land (paste it in conversation) — no silent doc rewrites.
- Names are never invented silently — files, ids, labels, env vars, branches, anything that lands as a name gets proposed to the user and run by them before it exists.

## Git

- Branches are expensive to merge, not to hold: stacking several related changes on one branch is fine — don't shard work into a branch per tweak.

## Gotchas

- Never print environment variable *values* (`printenv`, bare `env`, `echo $SECRET`) — output lands in the session log. To check a var exists: `test -n "$VAR"`. Any command likely to emit secrets is ask-first. Names-only listing goes through `cut -d= -f1`.
- Secret-bearing files (`.env*`, config dumps): ask before reading or matching; if approved, names only — grep specific keys, never whole lines. Never pipe them anywhere.
- Real credentials in tool output: name it in-session — what leaked, where — and never write the incident into notes, handoffs, or registries.
- The developer's name never lands in tracked files — notes, docs, code comments. "Developer" (or "dev") means the human developer; end users are "users" or "end users". Attribution reads "the developer" or "developer decision". Machine-local config says to *address* the developer by name; that never means *record* it.
- Scratch files go in the project's `tmp/`, never a system temp dir.
- File changes go through `edit`/`write` only — shell one-liners mangle formatting. Target exact anchors over rewrites; after one failed edit, re-read and widen.
- Big single writes are where truncation, drift, and mangled formatting show up — and re-reading to fix them burns more context. Don't create the problem: keep every `write` small from the start, split across files when that's the honest shape.
- Shell shape denies are policy, not a scanner quirk (RSL, 2026-12-13): pipes, `&&` chains, and anything touching `/dev/null` are hard-denied top-level policies in global opencode.jsonc — un-overridable by any agent. The why: piping exists to shape terminal output for human eyeballs, and an agent has none — its shell output is its own input, where truncation is automatic and stderr is a finding, not noise to bury (`2>/dev/null` has hidden real failures). A pipe or chain also welds several tools into one command string the permission system can't reason about, so it could only resolve to an ask — developer attention spent on a shape with no review value. When a deny hits, that's design, not an error: run the bare single command (it passes unless the command itself is forbidden), batch independent lookups as parallel tool calls, use the shell tool's `workdir` for another directory (never `cd x && cmd`), and write shaped reports to the project's `tmp/` to read back with the read/grep tools. Command substitutions (`$(...)`), redirects (`>`), and `;` chains stay in the ask class — in unattended runs an ask is a denial, so compose bare from the start.
- Shell read commands: one command per call, batched as parallel tool calls. Drop command substitutions `$(...)` and fd redirects like `2>/dev/null` from read commands, and let stderr show rather than suppressing it.
- Reports go to files, not pipes: when a project ships bin scripts that write findings to `tmp/` report files (quality, specs, lookups), run the script and read the report with the read/grep tools. Never pipe script output through `tail`/`head`/`grep`, never redirect (`2>&1` forces a permission ask), and prefer the project's own runner over hand-rolled shell chains.
- Inline quote-soup is the same trap without a pipe: a long single-quoted script body (`bin/rails runner '... #{interpolation} "nested quotes" ...'`) trips the scanner even bare of pipes. Write the script to the project's `tmp/` with the write tool and run it as one bare argument (`bin/rails runner tmp/probe.rb`) — the same pattern as the git skill's `-F tmp/<name>` for commit messages.
- When the same ad-hoc lookup is asked for a second time, propose promoting it into a `bin/` script (report-to-tmp shape) and open the discussion — don't build it unprompted.
- Screenshots of a running app go through the `screenshot` skill — the `agency screenshot` wrapper (agency repo, `bin/`), never a hand-built Chrome invocation.
- Some shells (notably zsh, the default on macOS) abort the whole line on a failed glob ("no matches found") — later commands never run, so "not found" may mean the search never ran. List files explicitly or guard globs.
- Search tools with hidden-default-false silently skip dot-paths: a pattern crossing `.agent-notes/` (or any dot-directory) returns empty as if the path didn't exist. Point the search root at the dot-directory, or set `hidden: true`. An absence claim needs a positive probe — a silent-empty result is a tool artifact, not evidence.

## Notes and handoffs (every project)

Session handoffs follow the handoff skills, in whatever project the session works in: reading/opening per `handoff-read`, writing/close-out per `handoff`. State lives in that project's `.agent-notes/handoffs/<branch>/<topic>.md` — one gitignored file per in-flight branch topic, written and overwritten at that topic's close-outs; design briefs live at `.agent-notes/handoffs/<tool>/<topic>.md`. Each project declares its own two parameters (registry path, notes-tracking policy) in its AGENTS.md or `.agent-notes/README.md`.

The portable default every repo should follow: root `.agent-notes/` docs tracked; `local/`, `sessions/`, `handoffs/`, and `personal/` gitignored (legacy root `handoff-*.md` stays ignored too). `agency notes init` (in the agency repo) sets that up in a target repo — gitignores the ephemeral layer, scaffolds a README, and refuses if anything under those paths is already tracked. Deviations are per-project choices, made in the project's own README, not silent drift.

Agency itself: registry `.agent-notes/open-items.md`; root `.agent-notes/` docs are tracked; `handoffs/`, `sessions/`, and `personal/` are gitignored.
