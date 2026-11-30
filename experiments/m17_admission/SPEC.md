# M17 — Task-admission screen: specification

**Status:** FROZEN (2026-11-30, on the owner's word "Apply fixes, then freeze"; build `03f7b9c`, freeze in the commit
after it). The driver refuses to run unless this file and PINS.json match SPEC.sha256 and the pre-tuning gate has
passed on these pins. Changes after this point are dated amendments only.

**Design:** `PROPOSAL.md` revision 1, after one independent adversarial review (`review/GEMINI_REVIEW.md`) and one
bounded correction pass (`review/CORRECTION_LEDGER.md`). This document fixes the implementation. Where the two differ,
the differences are listed in section 9.

**Nothing has run on a tuning or admission label.**

## 1. Question and claim boundary

**The question:** does larger scale (24 → 96 nodes), stochastic movement (p = 1 → 0.75 on every edge), or their
interaction create a task, in the signposted family, on which:
- the two strongest tuned simple baselines fall well short of the full oracle;
- most of that shortfall is closed by knowing the true relation alone (KNOW)?

**What a result can say:**
- **An ADMITTED cell** licenses mechanism work on that task for relational-structure acquisition only. Signposts are
  exact, so a correct relation is sufficient for optimal play.
- **NOT ADMITTED** means no admissible gap was detected (power is in §6).
- **NOT RUN** means the cell was not completed within its budget. It is never read as NOT ADMITTED.

## 2. Task A1 (`cognitive/testbed/task_a1.mjs`)

- **A label** is 28 worlds `${label}|N${N}|w|${t}`: warm-up worlds t = 0..11 (1 episode each), evaluation worlds
  t = 12..27 (6 episodes each, from the same start).
- **Each world:**
  - `generateWorld` with N nodes, round(1.25 N) edges and degree cap 4;
  - `planRoute(world, wl, 4)`, giving a unique 4-hop route;
  - a phase `randInt(4, makeStream(wl|phase))`;
  - `signpostKinds(world, route, SIGMA, phase, wl|exact)`;
  - observations `{node, nActions, goal, kind, exitKinds}` through `SignpostEnv`.
- **The cells:**

| Cell | Nodes N | Move success p | Episode cap round(200 N / 24 / p) | Metric ceiling 50 · 4 / p |
|---|---|---|---|---|
| ND | 24 | 1 | 200 | 200 |
| NS | 24 | 0.75 | 267 | 266.67 |
| LD | 96 | 1 | 800 | 200 |
| LS | 96 | 0.75 | 1,067 | 266.67 |

  A failed move leaves the agent in place; nothing is ever blocked.
- **Shared randomness:**
  - environment stream `${world}|env`;
  - agent stream `${label}|N${N}|agent|${t}`, the same for every configuration and for both values of p at a scale.
- **The per-label metric:** the mean over the 96 evaluation episodes of min(steps, metric ceiling).

## 3. Agents

- **Baselines** (`cognitive/admission/agent.mjs`, `makeAdmissionAgent`).
  - **The loop:** M14's tie-break loop on world model v6 with ρ = ½ (ADOPTED, AD-13), or v3 (MBVI3).
  - **The relational belief:** optional. It is carried across the label's worlds, and learns only from each world's
    first goal-reaching episode.
  - **The rules:**

| Rule | What it does |
|---|---|
| FIRST unit | M15's: one observation per kind |
| ALL unit | every consecutive kind pair on the loop-erased path |
| STOP | after the world's first goal-reaching episode, the unknown-outcome mass is 0, through the v4 planner's `predictOf` |
| PERSIST | after a failed move, the same action is repeated |

  - **Identity:** with every rule off, it reproduces the existing agents draw for draw (tests and gate V4).
- **Configurations** (`configsFor`):
  - **Relational rules:** NEWEST, WINDOW_w2, WINDOW_w3, WINDOW_w4, FREQ (α = ½) and M15 (BOCPD, h = 0.01, α = ½),
    each × {FIRST, ALL};
  - **plus** ADOPTED, and in stochastic cells MBVI3;
  - **combined with:** {plain, STOP} in deterministic cells (26 configurations), or {plain, STOP, PERSIST,
    STOP + PERSIST} in stochastic cells (56).
- **KNOW of a configuration** (`knowOf`): the same configuration with M15's FIXED belief set to the true relation σ
  (it never learns). For ADOPTED and MBVI3, that relation is added as the tie-break.
- **ORACLE:** the existing `makeOracle`, with `env.oracleBestAction()`.

## 4. Procedure (`run_m17.mjs`, 4 worker threads)

**Order:** ND, NS, LD, LS. Each cell has a hard wall-clock budget of ND 6 h, NS 8 h, LD 16 h and LS 18 h. For each
cell:
1. **Tuning, phase 1:** every configuration on `m17adm|tune|0..9`.
2. **Pruning:** a configuration whose mean exceeds 3 × the best mean is dropped. The two best phase-1 configurations
   are always kept, so two can always be carried.
3. **Tuning, phase 2:** the kept configurations on `m17adm|tune|10..39`.
4. **Selection:** the two lowest means over the 40 tuning labels are carried (ties broken by name).
5. **Admission:** both carried configurations, each one's KNOW, and the ORACLE, on `m17adm|admit|0..159`.

**If a budget runs out:** no new run is dispatched, the running runs finish, and the cell is NOT RUN (incomplete).
- Its partial runs are counted in the result and never analysed.
- Its labels are spent; the cell is not resumed.
- The next cell starts on its own budget.

**Outputs:** `results/m17_result.json` and `results/m17_run.log`.
- **The result includes** every tuning run's per-label record, so the independent check can recompute pruning and
  selection, as well as every admission row.
- **Excluded labels:** any label with no unique route is dropped from every arm, and the count is reported. The
  feasibility census found none.

**Crashes:** a crash before the result file is written (a driver error, power loss or standby) produces no result.
- **What happens next:** the run is restarted once, from the beginning, with the same labels, on the owner's word, and
  the incident is disclosed.
- **What carries over:** the procedure is deterministic, so a cell that completes again gives identical records. The
  wall-clock budgets can still change which cells complete; the restarted run's statuses are the ones reported.

**Inside the test suite:** the driver refuses the official run when started from inside the test suite (it sets
`M17_IN_SUITE` when it runs the suite), so no test can reach it.

## 5. Criteria and the reading (`m17_analysis.mjs`)

For each COMPLETED cell, and each carried configuration j:
- R_j = (B̄_j − Ō) / Ō;
- S_j = (B̄_j − K̄_j) / (B̄_j − Ō), or 0 when B̄_j ≤ Ō;
- both are ratios of means over the admission labels, in numeric order.

| | Criterion | Rule |
|---|---|---|
| T1 | Solvable | ORACLE goal rate over all evaluation episodes ≥ 0.99 |
| T2 | Headroom | lower bound of R_j ≥ 0.25, for both j |
| T3 | Capability share | lower bound of S_j ≥ 0.50, for both j |

**ADMITTED** if T1, T2 and T3 hold. Otherwise **NOT ADMITTED**, which is terminal.

**Lower bounds:**
- the smaller of the percentile bound (`sorted[124]` of 10,000 cluster-bootstrap resamples over labels, stream
  `m17adm|stats|<cell>|<config>|<R or S>`) and the BCa bound at one-sided 98.75%;
- BCa takes z0 from the bootstrap distribution and its acceleration from the leave-one-label-out jackknife;
- a degenerate bootstrap (all resamples equal) gives min(percentile, estimate);
- 98.75% one-sided is a Bonferroni split of α = 0.05 over the four cells.

**The statement** names every cell: ADMITTED, NOT ADMITTED, or NOT RUN (incomplete; not analysed).

## 6. Power (from PROPOSAL §6; planning figures, normal approximation)

n = 160 detects, with probability ≥ 0.8:

| Shape of the gap | Detectable when |
|---|---|
| Diffuse, between-label SD ≤ 1 | true R ≥ 0.49 |
| A share f of labels at the metric ceiling | f ≥ about 0.07 |
| A share f of labels at 11 × the oracle's cost | f ≥ about 0.10 |
| A share f of labels at 2 × the oracle's cost | f ≥ about 0.37 |

Rarer or smaller failures may be missed.

## 7. Predictions (from PROPOSAL §7; unchanged)

**Determined.** Confirmed by the gate on test labels; on admission labels, expected but not guaranteed. The
independent check verifies the oracle-equivalence per label wherever a carried configuration uses STOP.
- **The oracle:** 4 steps per episode at p = 1; 5.33 in expectation at p = 0.75.
- **A correct relational learner matches it:** KNOW with STOP (deterministic) or STOP + PERSIST (stochastic) takes the
  oracle's moves exactly. This holds even through v3 resets.
- **Inert rules:** PERSIST does nothing at p = 1.
- **MBVI3 = ADOPTED** at p = 1.

**Empirical:**

| Cell | Expected | Subjective probability of admission |
|---|---|---|
| ND | NOT ADMITTED | ≈ 0.1 |
| NS | NOT ADMITTED | ≈ 0.15 |
| LD | uncertain | ≈ 0.25 |
| LS | uncertain | ≈ 0.25 |

## 8. Build evidence (before the freeze)

- **The pre-tuning gate,** `gate/verify_gate.mjs` → `gate/gate_result.json`: **PASSED, 12 of 12 checks,** on test
  labels `m17adm|test|0..4` at the final pins (`a5636f9d…`, re-run after the pre-freeze fixes in §10; the results are
  identical, because the gate is deterministic).
  - **A failed check blocks the run:** the driver refuses unless every check passed on these exact pins. This is
    stricter than PROPOSAL §7.2's "withdraw the claim and re-date the predictions".

  The checks:
  - **V1:** KNOW(STOP) = ORACLE, identical traces in 140 of 140 worlds at N = 24 and at N = 96.
  - **V2:** KNOW(STOP + PERSIST) = ORACLE at p = 0.75 in 140 of 140 worlds at each scale, with 30 episodes per
    evaluation world; v3 "worse" resets occurred (3 at N = 24, 6 at N = 96), so the detector path was exercised.
  - **V3:** MBVI3 = ADOPTED in 140 of 140 deterministic worlds at each scale.
  - **V4:** STOP and PERSIST off reproduces the existing belief agent (140 of 140 worlds); STOP is inert before the
    first goal-reaching episode (80 of 80, at both values of p); PERSIST is inert at p = 1 (80 of 80).
- **Tests:** `cognitive/tests/test_m17_admission.mjs` has 15 tests; the full suite `node scripts/test_discover.mjs`
  passes 239/239. The M13, M14 and M15 pins still match.
- **Pins:** `PINS.json` covers 46 files, the import closure of the driver, worker, gate, test file and test runner.
- **Pipeline rehearsal, disclosed:** `--domain smoke`, on the smoke labels `m17adm|smoke|0..2` (tuning) and
  `|1000..1003` (admission), cells ND and NS only. This is a pipeline check, not evidence.
  - **What it did:** the pipeline completed in about 1 minute.
  - **The NOT RUN path:** rehearsed with a 2-second budget. In-flight runs finished, the cell was marked NOT RUN, no
    statistic was computed, and the statement named it.
  - **What was displayed:** the rehearsal's carried configurations and verdicts. They inform nothing frozen here.

## 9. Differences from PROPOSAL revision 1 (implementation only; no criterion changed)

1. **The task is named A1,** because E8–E10 are reserved by `docs/COGNITIVE_EXPERIMENT_PROTOCOL.md`.
2. **The baseline agent lives in `cognitive/admission/`,** not `cognitive/baselines/`. An existing test enumerates
   `cognitive/baselines/`, and existing files are not edited. The new folder has its own isolation test.
3. **PERSIST runs the planner as usual and then overrides only the action,** so the planner's values stay current.
4. **STOP switches the planner to the v4 planner only from its activation onwards.** Before that the agent runs the
   core planner, which is what keeps the identities exact.
5. **The driver has a smoke domain** (barred labels, output outside `results/`). Its `--budget-minutes` override applies
   to the smoke domain only.

## 10. Pre-freeze audit (2026-11-30, at the owner's request; fixes applied on the owner's word "Apply fixes, then freeze")

**Material findings, all fixed:**
- **M1:** the test suite launched the official driver expecting a refusal. After the freeze, that driver would have
  passed every check and run the suite again, recursively, so the frozen run could never start.
  - **Fix:** the driver refuses the official run when `M17_IN_SUITE` is set, as its first check, and sets that variable
    when it runs the suite. The test launches the official domain only with that variable set, and checks the order of
    the guards in the source.
- **M2:** pruning could leave one configuration, and the two-configuration rule would then return NOT ADMITTED whatever
  the data showed.
  - **Fix:** the two best phase-1 configurations are always kept (§4).
- **M3:** the result stored only tuning means, so the selection could not be checked afterwards.
  - **Fix:** every tuning run's per-label record is stored (§4).

**Wording, corrected:**
- the gate's scope (§7);
- the consequence of a failed gate (§8);
- a crash policy (§4).

**Found while preparing the freeze, fixed the same way:** `pins.mjs` hashed raw bytes. Pinned files outside this folder
are checked out with CRLF under `core.autocrlf=true`, so a fresh Windows clone would fail the pins and the driver would
refuse to run there.
- **Fix:** line endings are normalised before hashing, exactly as M15's pins do.
- **This folder** is protected by its own `.gitattributes` line (`-text`), so SPEC.md, PINS.json and the gate result
  keep their exact bytes.

**After the fixes:** pins regenerated (46 files), gate re-run (12 of 12), full suite 239/239, and a smoke check confirms
the stored tuning rows (26 × 3 = 78) and the two carried configurations. No threshold, criterion, configuration, task
property or agent rule changed.

## 11. Next steps (each on the owner's word)

1. **Done:** build `03f7b9c`, then the freeze commit. The freeze commit as first planned: the build (task A1, the admission agent, tests), this SPEC with its status set to FROZEN,
   SPEC.sha256 (SPEC.md and PINS.json), the gate result, and the line `experiments/m17_admission/** -text` in
   `.gitattributes`.
2. **The independent check,** written after the freeze and before the run: `results/check/verify_m17.mjs`, which
   recomputes every statistic and verdict from the result.
3. **The single run.**
