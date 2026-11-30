### 1. Item-by-Item Assessment

1. **P2 and P3 (section 7.1), the central claim — UNVERIFIABLE FROM THE MATERIAL (with a likely FLAW in stochastic cells).**
Untried exits (`N = 0`) tie bit-for-bit in `v3/world_model.mjs` (`compute`, lines 103–113) and `core/planner.mjs` (`qValue`, lines 12–17), `makeSchemaAgent` (`schema/agent.mjs`, lines 48–60) uniquely picks the signposted exit when the belief has a unique mode matching `signpostKinds` (`task_e6.mjs`, lines 64–88), `oracleBestAction` (`env.mjs`, lines 46–55) selects and retries the same unique route exit, and `GraphEnv.step` (`env.mjs`, lines 75–80) uses a shared per-edge RNG stream (`${seedLabel}|edge|${key}`). However, `STOP` (via `v4/planner.mjs` `predictOf`) and `PERSIST` are not yet implemented in `makeSchemaAgent` (which still calls `core/planner.mjs`), and in stochastic cells (`p = 0.75`), 6 evaluation episodes average ~8 attempts per route edge—exceeding `changeMinN = 5` (`v3/world_model.mjs`, line 39) and activating `v3` CUSUM and `v6` regime archives (`v6/world_model.mjs`, lines 118–122), whose exact effect cannot be verified without `threshold`, `blockWeight`, `mayArchive`, and `beliefOf`.
2. **Consequence (section 7.1) — FLAWED.**
Admission does not reduce solely to entering an evaluation world with a *wrong* relation: headroom is also created by **tied or unobserved kinds** (`uniqueMode === null`, causing `makeSchemaAgent` lines 56–57 to pick randomly among tied exits), by **capped episodes** (`done === false` on `schema/agent.mjs` line 69 suppresses both `learnEpisode` and `STOP` activation for episodes 2–6), and if a non-`STOP` baseline wins tuning.
3. **Isolation (section 2) — FLAWED.**
Scaling `N` from 24 to 96 changes more than off-route territory: (a) `cap = 200 * N / 24` scales the cap 4× while `Ō` stays fixed at 4 (or 5.33), so a capped episode adds 200× `Ō` at `N = 96` vs. 50× `Ō` at `N = 24`, and random-walk hitting time need not scale linearly with `N`; (b) warm-up paths at `N = 96` are longer, more likely to hit the cap (yielding 0 relational updates), and almost always visit off-route nodes first so `observationsOfEpisode` (`FIRST` occurrence, `belief.mjs` lines 161–168) records uniform off-route noise rather than route transitions; (c) route-adjacent off-route nodes (where the signpost kind is forbidden) drop from ~30% to ~6.6% of off-route nodes; and (d) `p = 0.75` is not dynamics-only because it activates `v3`/`v6` CUSUM/archives (`N >= 5`) and increases warm-up truncation. (Candidate pair count rises from 87 to 1,252, and cold VI sweeps rise from 5 to 9, well within `budget = 100`.)
4. **Baseline completeness (section 3) — FLAWED (minor redundancy; T3 caveat on selection).**
No missing simple rule can solve a fresh 96-node world on episode 1 without relational knowledge because node labels are permuted and off-route kinds are uninformative. However, `MBVI3` and `ADOPTED` (`v6` with `rhoFixed = 0.5`) are redundant in deterministic cells (`ND`, `LD`), because `moved` is always `true` so `v6` never opens an archive (`v6/world_model.mjs` line 120) and delegates identically to `v3`. Selection of `min(B̄₁, B̄₂)` on admission labels is conservative for `T2` (`R_c`), but not automatically conservative for `T3` if the two top configurations differ in whether they use `STOP`.
5. **Oracles (sections 4–5) — VALID.**
Under uniform `p = 0.75` with failed moves staying in place, expected edge cost is `1/p` everywhere, so `oracleBestAction` (shortest hop path) is optimal in expectation; `KNOW` (`makeFixedBeliefSet`) differs from the baseline solely in the relation, and `makeSchemaAgent` (lines 51–56) uses only `sc[i] === top`, so a one-hot belief behaves identically to any learned belief with the same unique mode (0 `rng()` draws).
6. **Thresholds and statistics (section 6) — FLAWED (power/variance assumption; valid thresholds and FWER).**
The thresholds (`0.99`, `0.25`, `0.50`), paired-label ratio-of-means bootstrap, 98.75% one-sided Bonferroni bound (`sorted[124]` of 10,000), intersection-union combination, and `S = 0` rule when `B̄ − Ō ≤ 0` are principled and algebraically consistent (`(2.241 + 0.842) / √160 = 0.244`). However, the `σ_R ≤ 1` benchmark in the power statement is unrealistic for `N = 96` (where a single capped label yields `R_l = 199` in `LD` or `149` in `LS`), and percentile bootstrap on a heavily right-skewed ratio of means can under-cover at `n = 160`.
7. **Predictions (section 7.2) — FLAWED (stochastic P2/P3 treated as settled; cap ratio ignored).**
The subjective rankings (`ND, NS` near 0; `LD` uncertain) are reasonable given the mechanism, but `NS` and `LS` assume `PERSIST` neutralizes noise without accounting for `v3`/`v6` CUSUM/archive triggers (`N >= 5`), and `LS` ignores that `cap / Ō` is 0.75× smaller in stochastic cells (`150` vs `200` at `N = 24`; `600` vs `800` at `N = 96`), reducing the maximum `R_l` of capped episodes. Also, `T3` (`S = 1`) is only fixed by construction conditional on the empirical outcome that a `STOP`-based baseline wins tuning.
8. **Validity (section 9) — FLAWED (generator/observation-unit artefact).**
An admitted gap at `N = 96` is heavily driven by a specific design artefact: `signpostKinds` assigns uniform random kinds to non-route-adjacent off-route nodes while `observationsOfEpisode` (`belief.mjs`, line 165) takes the **first** occurrence of each kind on the loop-erased path. Thus, even if an agent finds and traverses the 4-hop route at the end of a long warm-up episode, its route transitions are discarded in favor of earlier off-route noise—testing robustness of a 1-per-kind-first-seen heuristic in a noise-dominated graph rather than general relational structure learning.
9. **The recommendation (section 10) — FLAWED (compute-guard projection).**
Running `ND → NS → LD → LS` is sensible because `ND`/`NS` are cheap implementation anchors, and `NOT RUN` is properly distinct from `NOT ADMITTED`. However, projecting `LD`/`LS` runtime from `ND`/`NS` per-run times (section 8) is invalid: `ND`/`NS` are predicted to finish in ~4–5 steps/episode, whereas `LD`/`LS` may wander up to 800 steps/episode at ~3× per-step cost, causing a massive underestimate. (Whether 2×2 is worth 2.5× of 1×2 is borderline given `LS` is predicted to add little, but acceptable under a working compute guard.)

---

### 2. Material Findings

1. **Compute-guard projection underestimates `LD`/`LS` runtime (Section 8).**
*Evidence:* Section 8 projects remaining runtime "after ND and NS... from the measured per-run times." Because `ND`/`NS` are expected to have `R ≈ 0` (~4–5 steps/episode), their per-run times will not reflect `LD`/`LS` if `N = 96` agents wander (up to 800 steps/episode, 3× step cost, and 2× configurations in `LS`).
2. **`v3` CUSUM (`changeMinN = 5`) and `v6` regime archives activate in stochastic evaluation worlds (Sections 7.1, 7.2).**
*Evidence:* `WM3_DEFAULTS` sets `changeMinN: 5` (`v3/world_model.mjs`, line 39). Over 6 stochastic evaluation episodes (`p = 0.75`), each route edge averages ~8 attempts (`q.N >= 5`), triggering `v3` CUSUM and potentially `v6` archives (`v6/world_model.mjs`, lines 118–122). P2/P3 cannot be assumed "fixed by construction" in `NS`/`LS` without verifying `qValue` under `STOP` after a `changesDown` reset.
3. **Truncation and warm-up observation-unit confound at `N = 96` (Sections 2, 7.1, 9).**
*Evidence:* `cap = 200 * N / 24` makes a capped episode worth 200× `Ō` at `N = 96` vs. 50× `Ō` at `N = 24`, while `schema/agent.mjs` line 69 (`done && reward > 0`) drops all relational learning on capped warm-up episodes and `observationsOfEpisode` (`belief.mjs` line 165) records only the first (off-route) occurrence of each kind.
4. **Incomplete "Consequence" statement (Section 7.1).**
*Evidence:* Headroom also arises from tied/unobserved kinds (`uniqueMode === null` in `belief.mjs` line 27) and from capped evaluation episodes (which prevent `STOP` from activating in episodes 2–6), not solely from entering with a "wrong" relation.

---

### 3. Minor Findings

* **`MBVI3` vs. `ADOPTED` redundancy in deterministic cells (Section 3):** With `p = 1`, `moved` is always `true`, so `v6` never opens an archive (`v6/world_model.mjs` line 120) and behaves identically to `v3`.
* **Optimistic `σ_R ≤ 1` power illustration (Section 6):** With cap 800 and `Ō = 4`, even a small fraction of capped labels drives `σ_R ≫ 1`.
* **Unimplemented `STOP` and `PERSIST` (Sections 3, 7.1):** `schema/agent.mjs` still calls `core/planner.mjs` rather than `v4/planner.mjs` (`predictOf`), and has no `PERSIST` hook yet (expected for a pre-build proposal, but must be verified on `ND`/`NS` before `LD`).

---

### 4. Overall Verdict

**SOUND WITH CORRECTIONS:**

1. **Fix the compute guard (Section 8):** Replace the `ND`/`NS`-based runtime projection with a hard wall-clock budget (48h on 4 workers) and/or project `LD`/`LS` runtime from `LD`'s tuning stage rather than from `ND`/`NS`.
2. **Verify or guard `v3`/`v6` CUSUM/archives in stochastic cells (Section 7.1):** Before running `LD`/`LS`, verify in `NS` (and analytically with the missing `v3`/`v6` code) that `changesDown` + regime archiving cannot break P2/P3 under `STOP + PERSIST`.
3. **Correct Section 7.1 ("Consequence"):** Explicitly include tied/unobserved kinds (`uniqueMode === null`) and capped episodes (no `STOP` activation, no `learnEpisode`) alongside wrong relations.
4. **Correct Section 2 ("Isolation"):** Remove the claim that "truncation does not differ by scale"; note that `cap / Ō` scales 4× with `N` and interacts with warm-up learning.
5. **Remove redundant `MBVI3` (or `ADOPTED`) in `ND`/`LD` (Section 3):** Note their exact equivalence when `p = 1` to save 2×40 = 80 tuning runs per deterministic cell.

---

### 5. What Could Not Be Checked

* **`STOP` and `PERSIST` implementations:** Neither is present in `makeSchemaAgent` (`cognitive/mind/schema/agent.mjs`) or any excerpt; `v4/planner.mjs` (`predictOf`) is shown, but its wiring is not.
* **Unshown `v3`/`v6` internals:** `blockWeight`, `threshold`, `refresh`, `hyper.mu`/`hyper.S` initialization (`v3/world_model.mjs`), and `mayArchive`, `beliefOf`, `refreshRho` (`v6/world_model.mjs`) are omitted, preventing full verification of stochastic `qValue` behaviour after `changesDown` triggers.
* **Unshown runner/task glue:** How `env.setReliability` is called, how `m17_feasibility.mjs` was written, and `MBVI3`'s exact parameter defaults (`cognitive/testbed/adopted_agent.mjs` only shows `ADOPTED_AGENT`).