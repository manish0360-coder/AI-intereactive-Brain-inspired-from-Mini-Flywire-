### 1. Item-by-Item Assessment

1. **The pre-screen drops (§2) — VALID (with a minor caveat on Family B).**
Family B (context-dependent relation) is validly dropped because the only capability oracle holds the active relation before goal arrival—information no causal agent can obtain on episode 1—though the claim that "switch when stuck" covers the rest is asserted without an agent check. Family C (partial signposts) is validly dropped because a relation-only oracle (`KNOW`) cannot close exploration at the ~50% unsigned steps (`S ≈ 0` by construction). Look-ahead aliasing is validly dropped because `m18_prescreen.out` shows 1-step history already identifies 99.0% (`N = 24`) and 98.6% (`N = 96`) of places.
2. **The structural measurements (`m18_prescreen*.mjs` and `.out`) — FLAWED.**
In `m18_prescreen_local.mjs` line 47 (`if (j < k) return;`), `routeOwn` ("the route's own history") skips `j = 0, 1, 2` for `k = 3`, so the `1.000` figure at `N = 96` (`m18_prescreen_local.out`) covers only the last two route positions (`r_3` and the goal `r_4`), contradicting `PROPOSAL.md` §0 and §2.3 ("a 3-step history identifies every route place") and leaving `r_0, r_1, r_2` at `0.004`, `0.605`, and `0.950`.
3. **Local perception — VALID.**
`nActions` is required to select a valid exit (`env.mjs`, line 73) and `kind` is the minimal place observation, while the look-ahead variant is transparently measured and reported (`m18_prescreen.out`); however, `16` tokens (`4 kinds × 4 degrees`) at `N = 96` guarantees heavy aliasing, and withholding the goal cue (`goal: null`) is an additional design choice beyond local perception.
4. **The IDENTITY capability oracle (§5) — FLAWED.**
While `IDENTITY` differs from the baseline only in place key, it has an unpolluted `arrive` reward/done table (`v3/world_model.mjs`, lines 132–133) whereas `H0..H3` mix goal and non-goal arrivals under shared keys, and `IDENTITY` resolves observationally equivalent places and episode-1 loop closures that no causal agent can attain, making `T3 ≥ 0.50` a non-attainable bar.
5. **Baseline completeness (§4) — FLAWED.**
Stopping `H_k` at `k = 3` is justified by the `H3` vs. `H4` plateau in `m18_prescreen_local.out` (`0.649` vs. `0.653`), but `REPLAY` replays only the *first* successful action sequence rather than the *shortest* successful sequence so far, and simple cycle-avoidance / anti-backtracking rules (e.g., Trémaux or avoiding immediate reversal) are omitted without justification.
6. **Confounds (§3) — FLAWED.**
Withholding the goal cue (`goal: null`) switches `v6/agent.mjs` (lines 24–25) and `admission/agent.mjs` (lines 54–55) to `model.rewardProb` and `model.doneProb` (`v3/world_model.mjs`, lines 132–133), which initializes unseen states as rewarding (`1`) and pollutes goal/non-goal rewards across aliased keys (`H0..H3`) while leaving `IDENTITY` unpolluted. (The 200-step metric ceiling compresses `B̄ − K̄` conservatively; no warm-up and fixed start are valid.)
7. **Admission rules and statistics (§6) — VALID (with a power caveat).**
Reusing M17's frozen rules (`m17_analysis.mjs`) with Bonferroni over 2 cells (`97.5%`, `sorted[249]`), intersection-union over both carried baselines, and `min(percentile, bca)` is statistically sound and the power algebra (`(1.96 + 0.84) / √160 = 0.221`) is exact, though the normal approximation understates required `R` under heavy right tails (`R_l` up to `49`).
8. **Predictions (§7) — UNVERIFIABLE FROM THE MATERIAL / FLAWED.**
`G1` (4 steps/episode for `ORACLE`) and `G3` (`IDENTITY` invariant to key) hold, but `G2` (`REPLAY` is not implemented in the excerpts) and `G4` (`v6/agent.mjs` is truncated at line 36 before `observe`, so draw-for-draw equivalence with `admission/agent.mjs` cannot be checked) are unverifiable; the subjective probabilities (`0.2`, `0.45`) are reasonable.
9. **Validity (§9) — FLAWED.**
An admitted gap would be confounded by three agent-model artefacts under aliasing: (a) `v3/world_model.mjs` line 149 (`const moved = s2 !== s;`) and `admission/agent.mjs` line 92 (`next.node !== obs.node`) misclassify moves between adjacent nodes sharing a `H0` token as *failed moves*, triggering block-weight penalties and `v3`/`v6` CUSUM/archives on a deterministic graph; (b) `goal: null` pollutes `rewardProb`/`doneProb` across aliased keys; and (c) `budget = 100` VI sweeps cannot propagate values across `PATH` trees deeper than 100 steps.
10. **Compute and recommendation (§8, §10) — FLAWED (optimistic `AL96` budget; valid two-cell structure).**
Keeping `AL24` as a cheap anchor alongside `AL96` with `NOT RUN` separated from `NOT ADMITTED` is sensible, but `AL96`'s 24h budget on 4 workers is optimistic given `H3` (`2,049` distinct keys) and `PATH` can expand the VI state space by >20× over M17's `2.28 ms/step` at 96 states.

---

### 2. Material Findings

1. **Self-loop misclassification artefact under `H0` (`v3/world_model.mjs` line 149; `admission/agent.mjs` line 92).**
*Evidence:* `v3/world_model.mjs` defines `const moved = s2 !== s;`. When `AliasEnv` maps two adjacent places with the same `kind:degree` to the same `H0` token, moving between them yields `s2 === s`, so `v3` records a failed move (`nMove` not incremented) and, once `q.N >= 5` (`changeMinN = 5`), can trigger `v3` CUSUM and `v6` regime archives on a deterministic graph.
2. **Reward-model pollution from `goal: null` breaks baseline–`IDENTITY` parity (`v3/world_model.mjs` lines 132–133; `admission/agent.mjs` lines 54–55).**
*Evidence:* With `goal: null`, `rewardOf(s2)` and `doneOf(s2)` fall back to `model.rewardProb(s2)` and `model.doneProb(s2)` keyed by `obs.node`. In `H0..H3`, non-goal nodes sharing the goal's key dilute the goal's estimated reward and inflate non-goal rewards, whereas `IDENTITY` has an unpolluted per-node arrival table.
3. **False pre-screen claim for `H3` route identification (`PROPOSAL.md` §0, §2.3; `m18_prescreen_local.mjs` line 47).**
*Evidence:* `m18_prescreen_local.mjs` line 47 skips `j < k` (`if (j < k) return;`). The reported `1.000` for `k = 3` at `N = 96` only covers route nodes `r_3` and `r_4`, not `r_0, r_1, r_2` where `k`-step history from `start` is `< 3` and identification is `0.004`, `0.605`, and `0.950`.
4. **Missing simple baselines (`PROPOSAL.md` §4).**
*Evidence:* `REPLAY` repeats the *first* successful episode rather than the *shortest* successful sequence so far, and simple cycle-avoidance / anti-backtracking rules (e.g., Trémaux or forbidding immediate action reversal) are absent despite `PATH` and `H0` suffering from trivial loops.

---

### 3. Minor Findings

* **`budget = 100` VI horizon on `PATH`:** A `PATH` tree up to the 800-step cap exceeds 100 sweeps of Gauss–Seidel backup depth.
* **Unreachable `IDENTITY` bar (§5):** `IDENTITY` resolves observationally equivalent places and episode-1 loop closures, which no causal agent can match.
* **Dead code in `m18_prescreen_local.mjs`:** Line 30 (`let ends = ...`) is unused, and lines 39/46 assume `plan` is never `null` (unlike `m18_prescreen.mjs` line 45).

---

### 4. Overall Verdict

**NOT READY.**

*Blocking reasons:*

1. `v3/world_model.mjs` (`moved = s2 !== s`) and `admission/agent.mjs` (`next.node !== obs.node`) misclassify moves between adjacent same-token nodes in `H0` as failed moves on a deterministic graph.
2. Withholding the goal cue (`goal: null`) creates a reward-model aliasing artefact (`rewardProb`/`doneProb` mixing goal and non-goal nodes under `H0..H3`) that `IDENTITY` does not suffer from.
3. `PROPOSAL.md` (§0, §2.3) misstates `m18_prescreen_local.mjs` line 47 (`1.000` applies only to `r_3, r_4`, not all route places), and §4 omits shortest-so-far `REPLAY` and simple anti-backtracking/cycle-avoidance baselines.

---

### 5. What Could Not Be Checked

* **`REPLAY` implementation and `G2`:** `REPLAY` is not present in `cognitive/admission/agent.mjs` or any excerpt.
* **`v6/agent.mjs` `observe` method and `G4`:** `cognitive/mind/v6/agent.mjs` is truncated at line 36, preventing verification that `makeAdmissionAgent` reproduces `makeVOL` draw-for-draw when `goal: null`.
* **Unshown `v3`/`v6` internals:** `blockWeight`, `threshold`, `refresh`, `mayArchive`, `beliefOf`, and `makeWorldModel3`/`makeWorldModel6` full bodies are omitted, as is `task_a2.mjs` / `AliasEnv` (not yet written).