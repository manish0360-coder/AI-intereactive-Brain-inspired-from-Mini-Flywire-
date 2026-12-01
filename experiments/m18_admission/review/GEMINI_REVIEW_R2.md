### 1. Item-by-Item Assessment

1. **M1 fix (`moved` bit + `*` marker in `cognitive/aliased/agent.mjs`) — VALID.**
`AliasEnv` (`task_a2.mjs`, lines 55–58) computes `moved = r.obs.node !== this.#pos` purely from position change (proprioception, no identity), and `keyed()` (`aliased/agent.mjs`, lines 39–46) alternates `*` when `moved && b === prevBase` and leaves `starred` unchanged when `!moved`, so `v3` (`s2 !== s`, `v3/world_model.mjs` line 149) and `admission/agent.mjs` (line 92) see a changed key iff `moved === true`; gate `G5` verifies this directly on `inner.observe` across `172,943` (`AL24`) and `81,904` (`AL96`) transitions with 0 violations.
2. **M2 fix (unique goal token `G` and `IDENTITY` parity) — VALID.**
`planSequenceA2` (`task_a2.mjs`, line 39) assigns `'G'` uniquely to `plan.goal`, giving all non-oracle arms identical arrival-only goal recognition (`goal: null`) without `rewardProb`/`doneProb` pollution (`G6` verifies `rewardProb >= 0.9` on all `3,774` + `571` goal arrivals), while `IDENTITY` receives only the place label as key and remaining non-goal merges represent perceptual aliasing.
3. **M3 fix (`m18_prescreen_v2.mjs` and `PROPOSAL.md` §0, §2.3) — VALID.**
`m18_prescreen_v2.mjs` (lines 67–72) measures every route position `j = 0..4` both anchored (`rA`, using `anchored[j]` for `j < k`) and as a plain window (`rW`), and all figures in `PROPOSAL.md` §0 and §2.3 match `m18_prescreen_v2.out` exactly.
4. **M4 fix (`REPLAY_m` and excluded rules) — VALID.**
`makeAliasedAgent` (`aliased/agent.mjs`, lines 50–66) explores with `inner` for `m` episodes (`episode < replay`), records the shortest successful action sequence (`current.length < best.length`, earliest on tie), and replays it from episode `m` onward (`G2` passes 3,826/3,826 and 575/575); the exclusions of anti-backtracking, Trémaux, loop erasure, and `PATH` are sound.
5. **Draw-for-draw claims (`G4` and `test_m18_aliased.mjs`) — VALID.**
Full inspection of `v6/agent.mjs`, `admission/agent.mjs`, and `adopted_agent.mjs` confirms `makeAdmissionAgent({ base: 'ADOPTED', stop: false })` executes the exact same `visit`, `V.clear()`, `valueIteration`, `argmaxRandomTie(qValues(...), rng)`, and `update` calls as `makeAdoptedAgent` (`makeVOL` with `rhoFixed: 0.5`) when `goal: null`, and `G4` passes 80/80 (`AL24`) and 12/12 (`AL96`).
6. **New bugs (`task_a2.mjs`, `cognitive/aliased/agent.mjs`, `m18_lib.mjs`, `verify_gate.mjs`) — VALID (one minor gate bug).**
`REPLAY` state, `lastKeyed` episode-end reset, `inner.observe` skipping during replay, `metric` (`min(steps, 200)`), per-world agent isolation, RNG stream labels, and `G2` are bug-free; only `verify_gate.mjs` line 71 (`G3`) ignores its `key` argument and hardcodes `key: 'IDENTITY'`, testing determinism rather than key-independence (though `identityOf` in `m18_lib.mjs` line 22 sets `key: 'IDENTITY'` anyway).
7. **Statistics and thresholds (§6) — VALID.**
Reusing M17's frozen rules (`m17_analysis.mjs`) with Bonferroni over 2 cells (`sorted[249]`) is exact, and the recomputed power table (`0.25 + 0.221 σ_R`, ceiling `f ≳ 0.055`, `11×` `f ≳ 0.09`, `2×` `f ≳ 0.36`) is algebraically verified.
8. **Compute (§8) — VALID.**
`m18_timing.out` (`4.5 ms` at `S = 96`, `15.5 ms` at `S = 500`, 500-s timeout during `S = 1,000` empirical-Bayes refreshes) supports the ~60 ms/step extrapolation at `S ≈ 2,000`, and the revised 8 h / 48 h budgets on 6 workers with `NOT RUN` protection are realistic.
9. **Remaining limitations (`CORRECTION_LEDGER.md`) — VALID.**
All five limitations (`IDENTITY` as upper bound, 100-sweep VI horizon, normal-approximation power under heavy tails, extrapolated `AL96` runtime, and argument-based rule exclusions) are accurately declared and non-blocking.

---

### 2. Material Findings

None. All four Round-1 material findings (M1–M4) are resolved in code and verified by the pre-tuning gate and tests.

---

### 3. Minor Findings

* **Dead `key` parameter in `G3` (`experiments/m18_admission/gate/verify_gate.mjs`, line 71):** `const tr = (key) => ... key: 'IDENTITY'` ignores `key` and compares `IDENTITY` against itself, checking determinism rather than key-invariance across `H0..H3` (harmless because `m18_lib.mjs` `identityOf` sets `key: 'IDENTITY'`).
* **Unused `s` in `H3` header / `m18_prescreen_v2.mjs`:** No functional issues; `m18_timing.mjs` timed out at `S = 1,000` as expected from quadratic-in-pairs empirical-Bayes cost.

---

### 4. Overall Verdict

**SOUND:** proceed to the freeze.

---

### 5. What Could Not Be Checked

* **`experiments/m17_admission/m17_lib.mjs` and `cognitive/mind/v3/numerics.mjs`:** Imported by `m17_analysis.mjs` and `v3/world_model.mjs` respectively, not excerpted here (though `m17_lib.mjs` is frozen from M17).
* **`PINS.json`:** Not yet generated at design stage (`pinsSha256: null` in `gate_result.json`), to be populated at the freeze.