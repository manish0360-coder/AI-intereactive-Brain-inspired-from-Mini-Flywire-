# M18 correction ledger: Gemini's review (round 1) → revision 1

**Inputs:**
- the review: `GEMINI_REVIEW.md` (SHA-256 `c923b9cf…`), byte-identical to the owner's file;
- what was reviewed: revision 0, verbatim in `REVIEW_PACKAGE.md` (SHA-256 `cce85df1…`). Both are kept unchanged.

**The pass:** one bounded correction pass, 2026-12-01. Every finding was checked against the source at commit `eeaa5d0`,
not taken on the review's word.

**Status words:**
- **ACCEPT:** corrected or declared.
- **REJECT WITH REASONS.**
- **BLOCK:** cannot be resolved in this pass.

**Nothing is BLOCKED.**

## Material findings and blocking reasons

| # | Finding | Checked against | Status | Correction and evidence |
|---|---|---|---|---|
| M1 / B1 | Moves between adjacent same-token places are recorded as failed moves | `v3/world_model.mjs` `update`: `const moved = s2 !== s;`. The outcome is counted only `if (moved)`, and the arrival reward table is updated only `if (moved)`. `admission/agent.mjs`: `const moved = next.node !== obs.node`. **Confirmed, and worse than stated:** a goal entered from a same-token place would never have its reward learned | **ACCEPT** | `AliasEnv` exposes `moved` (proprioception, not identity). The wrapper appends a `*` marker when a real move leaves the key unchanged, so the frozen models see a different key after every real move and the same key after a failed one. Gate G5 checks it on every transition (see `gate_result.json`), along with no change and no archive. Structural frequency: 6.3% / 7.6% of edges join same-token places (`m18_prescreen_v2.out`) |
| M2 / B2 | With `goal: null`, the reward and done models are polluted across aliased keys; IDENTITY is unpolluted | `admission/agent.mjs` `planOpts`: with a null cue, `rewardOf`/`doneOf` fall back to `model.rewardProb`/`doneProb`; `v3` `rewardProb` is keyed by state. Confirmed | **ACCEPT** | The goal is perceptibly distinct for every arm (token `G`, unique in every world; G6, test). IDENTITY's allowed information is defined in PROPOSAL §5: the label as key, nothing else. The remaining merge of *non-goal* places under aliased keys is the aliasing cost under test, not a reward artefact. G6 checks that the reward is recorded at every goal arrival |
| M3 / B3 | False H3 claim: `m18_prescreen_local.mjs` skips route positions j < k | Line 47, `if (j < k) return;`. Confirmed | **ACCEPT** | New `m18_prescreen_v2.mjs` and `.out` measure every route position, anchored and as a plain window. Anchored H3 identifies r0–r4 = 1.00 at 96 nodes; a plain window gives r0 0.000, r1 0.580. PROPOSAL §0 and §2.3 are rewritten. The original script and output are kept as reviewed |
| M4 / B3 | Missing simple baselines: REPLAY of the shortest sequence; anti-backtracking / Trémaux | Revision 0 §4 | **ACCEPT** (REPLAY); **REJECT WITH REASONS** (anti-backtracking, Trémaux, loop erasure) | REPLAY_m, m ∈ {1, 2, 3}, replays the shortest successful sequence after m exploration episodes (G2, test). The exclusions need place identity, which is the capability under test, or are covered by the planner's count-based optimism (PROPOSAL §4 table) |

## Item-by-item and minor findings

| Item | Review | Status | Disposition |
|---|---|---|---|
| 1 | Drops VALID; caveat that the "switch rule" for B is unchecked | **ACCEPT** | The caveat is stated in §2.1; the drop rests on the oracle argument alone |
| 2 | Structural measurements FLAWED (route-own history) | **ACCEPT** | as M3 |
| 3 | Local perception VALID; withholding the goal cue is an extra choice | **ACCEPT** | §2.3 and §5 state both choices: the goal is perceptibly distinct, and there is no cue |
| 4 | IDENTITY FLAWED (unpolluted reward; resolves unattainable cases) | **ACCEPT** | reward: as M2. Unattainable cases: declared as an upper bound, with T3 a necessary condition (§5). No attainable oracle exists that is not itself a mechanism |
| 5 | Baselines FLAWED | **ACCEPT / REJECT WITH REASONS** | as M4. H3 as the maximum is kept (the review agreed) |
| 6 | Confounds FLAWED (reward pollution); ceiling, no warm-up and fixed start valid | **ACCEPT** | as M2 |
| 7 | Statistics VALID; heavy-tail caveat | **ACCEPT** | power table recomputed for 2 cells; caveat stated (§6) |
| 8 | G2 and G4 unverifiable | **ACCEPT** | REPLAY built; G2 and G4 are now gate checks (G4: draw-for-draw equality with `makeAdoptedAgent`, no cue). The next package excerpts `v6/agent.mjs` in full |
| 9a | Self-loop artefact | **ACCEPT** | as M1 |
| 9b | Reward pollution | **ACCEPT** | as M2 |
| 9c | The 100-sweep budget on PATH trees | **ACCEPT** | the PATH key is dropped (§4); the horizon limit for long first episodes is declared as part of the frozen agents (§9) |
| 10 | AL96 budget optimistic | **ACCEPT** | timing measured (`m18_timing.out`); budgets revised to 8 h / 48 h on 6 workers (§8) |
| minor: dead code in `m18_prescreen_local.mjs` (the unused `ends`; `plan` assumed non-null) | **ACCEPT** | the reviewed script is kept as reviewed. The new `m18_prescreen_v2.mjs` has no dead state and throws if a route is missing |
| could not check: unshown v3/v6 internals; `task_a2`/`AliasEnv` not yet written | **ACCEPT** | built in this pass; the next package carries v3, v6, the agent loop, task A2, the wrapper, the library, the gate and the tests in full |

**Unchanged:** the thresholds T1–T3, the both-baselines rule, the bounds, NOT ADMITTED as terminal, the frozen agents
and models, and M13–M17.

## Verification in this pass

**Gate** (`gate/verify_gate.mjs` → `gate_result.json`, `verify_gate.out`; test labels `m18adm|test|0..4`): **PASSED, 16
of 16.**

| Check | AL24 (5 labels × 16 worlds) | AL96 (3 labels × 4 worlds) |
|---|---|---|
| G1: ORACLE 4 steps every episode | 80 of 80 worlds | 12 of 12 |
| G2: REPLAY_m replays the shortest successful sequence | 3,826 of 3,826 replay episodes | 575 of 575 |
| G3: IDENTITY arms key-independent and deterministic | 240 of 240 | 36 of 36 |
| G4: IDENTITY(plain) = the adopted agent with no cue, draw for draw | 80 of 80 | 12 of 12 |
| G5: real move ⇔ changed key | 172,943 transitions, 0 violations | 81,904, 0 violations |
| G5: no change, no archive | 0 and 0 | 0 and 0 |
| G5: marker exercised | 4,596 | 1,768 |
| G6: goal token unique; reward recorded at the arrival key | 3,774 of 3,774 arrivals | 571 of 571 |

**Tests:** `cognitive/tests/test_m18_aliased.mjs` 7/7. The full suite `node scripts/test_discover.mjs` passes **246/246**
(the previous 239 plus 7).

**Isolation:** `cognitive/aliased/` holds only `agent.mjs`, which imports only the frozen admission agent and touches no
environment, label, oracle or forbidden API (test). `AliasEnv` exposes exactly `{node, nActions, goal, moved}` (test).

**Frozen records:** M13, M14, M15 and M17 pins match; M17's SPEC.sha256 and results SHA256SUMS verify; no tracked file
changed.

**Structural and timing:**
- `m18_prescreen_v2.out`: corrected route measurement, hazards and the goal token;
- `m18_timing.out`: planner cost by model size. The run stopped at its 500-s limit while building the 1,000-state model,
  which is consistent with update cost linear in model size.

## Remaining limitations (declared, not resolved)

1. **IDENTITY is an upper bound,** so T3 is a necessary condition only (§5).
2. **The planner's 100-sweep budget may not propagate values through long first episodes at 96 nodes.** This is part of
   the frozen agents, the same for every arm.
3. **Power under heavy tails** relies on a normal approximation. NOT ADMITTED means "not detected".
4. **AL96's runtime is extrapolated, not measured end to end.** The 48-h budget may still end AL96 as NOT RUN.
5. **The excluded simple rules rest on argument (§4), not on runs.**

## Round 2 (second independent review, 2026-12-01)

`GEMINI_REVIEW_R2.md` (SHA-256 `9a6e7f83…`, byte-identical to the owner's file) reviewed `REVIEW_PACKAGE_R2.md`
(`453ee29a…`).

**Verdict: SOUND, proceed to the freeze.** No material finding; all nine items VALID; M1–M4 confirmed resolved in code.
The owner approved the freeze.

**Minor findings and their disposition:**

| Finding | Status | Disposition |
|---|---|---|
| G3's `key` parameter is dead: it tests determinism, not key-invariance (`gate/verify_gate.mjs`) | **ACCEPT** | Fixed in the build, openly: G3 now builds each IDENTITY arm through the library (`identityOf`) from configurations that differ only in their history key (H0–H3), and requires identical traces. Gate re-run on the final pins (SPEC §8) |
| "Unused `s` in H3 header / m18_prescreen_v2.mjs; no functional issues" | **noted** | no functional effect; the structural scripts are design evidence and unchanged |
| Could not check `m17_lib.mjs` and `numerics.mjs` | **noted** | both frozen (M17 freeze `1917978`; v3, AD-13 era); pinned in M18's PINS by the import closure |
| Could not check PINS (none yet) | **noted** | generated at the freeze (SPEC §8) |
