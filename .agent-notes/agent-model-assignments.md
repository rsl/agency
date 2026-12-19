---
title: Agent model assignments and skill-to-agent candidates
status: done
summary: Model assignments for every opencode agent and subagent after the GLM lane-swap benches, plus which skills could become agents; the oQ3h ablit build gates the jr repoints.
---

# Agent model assignments and skill-to-agent candidates

Written 2026-12-01, after the vaultai-vs-sr Intelligence benches. Facts first, then the recommended assignments, then the skill-to-agent candidates.

## Bench verdict that drives the assignments

**CORRECTED 2026-12-01 (later the same day):** the Intelligence scores below are contaminated — the bench ran at `max_tokens: 128`, truncating 40–70% of answers on both models. On answers that *finished*, both models score 92–100% with mixed winners (vaultai leads mmlu_pro and bbq). The "sr wins 8 of 9, code −14.6" verdict was a truncation artifact, not capability. Corrected re-runs with `max_tokens_override: 1024` (MCQ benches) / 8192 (code benches) are the real comparison — see the session handoff. Performance-leg conclusions stand.

| leg | result |
|---|---|
| Performance (Code Mixed, both models) | wash — same TG/PP/TPOT, same KV curve; vaultai wins the 2x regime (1.05x vs sr's 0.90x), sr wins 8x (2.43x vs 1.99x) |
| Intelligence (nine benches, deterministic, thinking off) | contaminated — `max_tokens: 128` truncated 40–70% of answers; unusable (mixed winners on finished answers); corrected re-runs pending |
| Conclusion | performance leg only — the intelligence verdict is withdrawn until corrected re-runs land |

Contaminated scorecards (do not use): sr — mmlu 67.2, mmlu_pro 82.3, hellaswag 36.0, winogrande 61.3, truthfulqa 61.2, humaneval 93.3, livecodebench 80.0, bbq 84.7, safetybench 60.3. jr vaultai — mmlu 60.9, mmlu_pro 79.7, hellaswag 39.5, winogrande 52.0, truthfulqa 52.5, humaneval 78.7, livecodebench 64.0, bbq 77.3, safetybench 52.7.

## Lane design

| lane | role | tenants |
|---|---|---|
| sr (:8888) | brain | ds4-1214 (DeepSeek V4.1 Flash 1214 oQ2.5h MTP, alias on 8888) since 2026-12-16; old glm-sr entry parked (`opencode.jsonc:588-592`); langafile, comrade slow lane, opencode main |
| jr (:8890) | utility/experiment lane | glm-jr (GLM 5.3 Flash oQ3h abliterated / Derisked BF16), qwen4-jr (Qwen4 35B-A3B oQ6h uncensored MTP), Inkling 2 Mini — all loaded on :8890 as of 2026-12-19 |

## Agent model assignments

| agent | type | model now | recommended | why |
|---|---|---|---|---|
Current pins as of 2026-12-19 live in `~/.config/opencode/opencode.jsonc` `agents` (machine-local; tracked agent files stay portable): pair/yolo/planning/review/general/rails-views-sub/yolo-sub → `omlx/ds4-1214#high`; doop/git-sub/notes-audit-sub → `omlx/ds4-1214#low`; scout-sub/explore → `omlx-jr/glm-jr#low`; quality-sub/triage-sub → `omlx-jr/qwen4-jr#low`; title → `omlx-jr/qwen4-jr#off`.

| agent | type | model now (2026-12-19) | recommended | why |
|---|---|---|---|---|
| primary (pair/yolo main) | config pin | ds4-1214 `#high` | keep | brain; correctness-critical |
| review | config pin | ds4-1214 `#high` | keep | correctness-critical |
| explore | config pin | glm-jr `#low` | keep | volume, low stakes, no tool calls |
| title | config pin | qwen4-jr `#off` | keep | pure fast generation, no thinking |
| general | config pin | ds4-1214 `#high` | keep | multi-step tool use |
| doop | config pin | ds4-1214 `#low` | keep | pinned low deliberately |
| plan | jsonc, hidden | default | keep | built-in plan-mode shortcut |
| pair | config pin | ds4-1214 `#high` | keep | attended primary; correctness-critical |
| yolo | config pin | ds4-1214 `#high` | keep | unattended runs need reliability |
| yolo-sub | config pin | ds4-1214 `#high` | keep | write-capable delegate |
| planning | config pin | ds4-1214 `#high` | keep | correctness-critical |
| scout-sub | config pin | glm-jr `#low` | keep | conclusions feed decisions; volume read-only |
| triage-sub | config pin | qwen4-jr `#low` | keep | read-only ops lookups; volume work |
| rails-views-sub | config pin | ds4-1214 `#high` | keep | writes ERB/Tailwind; correctness matters |
| git-sub | config pin | ds4-1214 `#low` | keep | mechanical git landing; lean-run rule |
| quality-sub | config pin | qwen4-jr `#low` | keep | runs runner, groups findings |
| notes-audit-sub | config pin | ds4-1214 `#low` | keep | read-only durable-notes audit |

Subagents without a config pin inherit the invoking primary's model — pin every one (2026-12-19). Sequencing from Dec 1 (review-to-sr, Inkling repoints) is superseded by these pins; the corrected bench re-runs remain pending.

## Inkling 2 Mini settings (when it goes on jr)

| setting | value | why |
|---|---|---|
| provider entry | new `omlx-jr` model key, e.g. `inkling-mini` | ~20 GB at oQ4e; text+image input |
| context limit | cap to 262144 | match the other omlx entries despite the 1M card claim |
| temperature | 1 (card default), not 0 | looped design benchmarked at temperature 1 |
| LoopCD | on (server-side Experimental Features) | +2.3 ARC, +3 HumanEval for 9–13% decode speed; right trade for tool-waiting agents |
| reasoning_effort variants | placeholders | effort is loop count, server-side; not a per-request body field yet |

Inkling 2 Mini agent fits: explore, title, triage-sub, chimera captioning/auto-masks (after vision probe), first-pass triage. Not for: review, long unattended multi-step runs (looped CoT is less legible), safety-adjacent user-facing work.

## Skill-to-agent candidates

| skill | agent potential | verdict | model fit | catch |
|---|---|---|---|---|
| trello-sync | withdrawn 2026-12-18 — skill removed (Things MCP gone) | — | — | — |
| weekly-review | withdrawn 2026-12-18 — skill removed | — | — | — |
| report | moderate — defined pipeline | agent drafts, RSL fires | oQ3h | publishes externally; wants a confirmation gate |
| quality / red | low | keep as skills | — | reactive and session-bound; standalone agent loses context |
| pr-review | none needed | covered by review agent | — | — |
| tightening | low | keep as skill | — | edits personal config; wants judgment and consent per edit |
| styleguide | possible | keep as skill for now | — | low frequency |
| rex, windows-box, screenshot, handoff, handoff-read, kickoff, dojo, git, specs, missing-tool, opencode, agent-notes, ruby-idioms, tailwind-components, rails-idioms, humanize, notes-cleanup, styleguide | none | session-context skills or references | — | — |

## Quantization ladder on the Derisked master (estimates, preserve_mtp)

| quant | effective bpw | size | note |
|---|---|---|---|
| oQ3h-mtp | 3.69 | 138.2 GB | building now (task fd88b498); ablit + vision, coexists with sr at ~311 GB total |
| oQ4 | 4.64 | 173.6 GB | the missing 2x2 cell (own oQ4e of the Derisked) if the tax-vs-quant-job question ever needs settling |
| oQ5 | 5.61 | 209.9 GB | Derisked-solo rung for a 512 box |
| oQ6 | 6.58 | 246.2 GB | does not fit a 256 box; marginal even solo on 512 |

Suffix key (oq.py line 2076): `h` = Hadamard rotation build, `e` = enhanced calibration; when both flags are set, `h` names the output. The M5-256 endgame uses the **base** master (zai-org, to be downloaded), not the Derisked one — oQ5 of base ≈ 210 GB is that box's max-quality GLM.
