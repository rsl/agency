---
title: Agent model assignments and skill-to-agent candidates
status: active
summary: Model assignments for every opencode agent and subagent after the GLM lane-swap benches, plus which skills could become agents; the oQ3h ablit build gates the jr repoints.
---

# Agent model assignments and skill-to-agent candidates

Written 2026-12-01, after the vaultai-vs-sr Intelligence benches. Facts first, then the recommended assignments, then the skill-to-agent candidates.

## Bench verdict that drives the assignments

**CORRECTED 2026-12-01 (later the same day):** the Intelligence scores below are contaminated — the bench ran at `max_tokens: 128`, truncating 40–70% of answers on both models. On answers that *finished*, both models score 92–100% with mixed winners (vaultai leads mmlu_pro and bbq). The "sr wins 8 of 9, code −14.6" verdict was a truncation artifact, not capability. Corrected re-runs with `max_tokens_override: 1024` (MCQ benches) / 8192 (code benches) are the real comparison — see the session handoff. Performance-leg conclusions stand.

| leg | result |
|---|---|
| Performance (Code Mixed, both models) | wash — same TG/PP/TPOT, same KV curve; vaultai wins the 2x regime (1.05x vs sr's 0.90x), sr wins 8x (2.43x vs 1.99x) |
| Intelligence (nine benches, deterministic, thinking off) | sr oQ4e wins 8 of 9; code is the gap: humaneval 93.3 vs 78.7, livecodebench 80.0 vs 64.0 |
| Conclusion | sr stays the brain; vaultai's 4-bit does not earn the jr seat on accuracy |

Full scorecards: sr — mmlu 67.2, mmlu_pro 82.3, hellaswag 36.0, winogrande 61.3, truthfulqa 61.2, humaneval 93.3, livecodebench 80.0, bbq 84.7, safetybench 60.3. jr vaultai — mmlu 60.9, mmlu_pro 79.7, hellaswag 39.5, winogrande 52.0, truthfulqa 52.5, humaneval 78.7, livecodebench 64.0, bbq 77.3, safetybench 52.7.

## Lane design

| lane | role | tenants |
|---|---|---|
| sr (:8888) | pure GLM 4-bit brain | langafile, comrade slow lane, opencode main; nothing experimental |
| jr (:8890) | utility/experiment lane | oQ3h ablit (~138 GB) + Inkling 2 Mini (~20 GB) ≈ 311 GB total with sr |

## Agent model assignments

| agent | type | model now | recommended | why |
|---|---|---|---|---|
| primary (pair/yolo main) | file | sr `#high` | keep | brain; 93.3 humaneval |
| review | jsonc pin | glm-jr#high (vaultai) | **sr #high** | code gap −14.6 pts; correctness-critical; move now |
| explore | jsonc pin | glm-jr#low | **Inkling 2 Mini** after gates | volume, low stakes, no tool calls |
| title | jsonc pin | glm-jr#low | **Inkling 2 Mini** after gates | pure fast generation |
| general | jsonc, no model pin | sr #high by default | **oQ3h #low** after gates | multi-step tool use; not an Inkling fit |
| doop | jsonc pin | sr #low | keep | pinned low deliberately |
| plan | jsonc, hidden | default | keep | built-in plan-mode shortcut |
| pair | file, no pin | sr #high by default | keep | attended primary; correctness-critical |
| yolo | file, no pin | sr #high by default | keep | unattended runs need reliability |
| yolo-sub | file, no pin | sr #high by default | keep (or sr #low) | write-capable delegate |
| planning | file, no pin | sr #high by default | keep | correctness-critical |
| scout-sub | file, no pin | sr #high by default | keep sr (maybe #low) | conclusions feed decisions |
| triage-sub | file, no pin | sr #high by default | **Inkling or oQ3h** after gates | read-only sweep; volume work |
| rails-views-sub | file, no pin | sr #high by default | keep sr | writes ERB/Tailwind; correctness matters |

Sequencing: move review to sr now; repoint explore/title/triage-sub/general to jr's tenants only after the oQ3h passes its gates and Inkling 2 Mini is loaded and probe-tested.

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
| trello-sync | strong — defined reconciliation, clear end state | build first | oQ3h or Inkling | card questions are lookups, not syncs; boundary goes in the brief |
| weekly-review | good — defined procedure | agent as drafter, RSL decides | oQ3h or sr #low | reviews are interactive; agent assembles and proposes |
| report | moderate — defined pipeline | agent drafts, RSL fires | oQ3h | publishes externally; wants a confirmation gate |
| quality / red | low | keep as skills | — | reactive and session-bound; standalone agent loses context |
| pr-review | none needed | covered by review agent | — | — |
| tightening | low | keep as skill | — | edits personal config; wants judgment and consent per edit |
| styleguide | possible | keep as skill for now | — | low frequency |
| rex, windows-box, chrome-shot, handoff, handoff-read, kickoff, dojo, git, specs, dojo, missing-tool, opencode, agent-notes, ruby-idioms, tailwind-components | none | session-context skills or references | — | — |

## Quantization ladder on the Derisked master (estimates, preserve_mtp)

| quant | effective bpw | size | note |
|---|---|---|---|
| oQ3h-mtp | 3.69 | 138.2 GB | building now (task fd88b498); ablit + vision, coexists with sr at ~311 GB total |
| oQ4 | 4.64 | 173.6 GB | the missing 2x2 cell (own oQ4e of the Derisked) if the tax-vs-quant-job question ever needs settling |
| oQ5 | 5.61 | 209.9 GB | Derisked-solo rung for a 512 box |
| oQ6 | 6.58 | 246.2 GB | does not fit a 256 box; marginal even solo on 512 |

Suffix key (oq.py line 2076): `h` = Hadamard rotation build, `e` = enhanced calibration; when both flags are set, `h` names the output. The M5-256 endgame uses the **base** master (zai-org, to be downloaded), not the Derisked one — oQ5 of base ≈ 210 GB is that box's max-quality GLM.
