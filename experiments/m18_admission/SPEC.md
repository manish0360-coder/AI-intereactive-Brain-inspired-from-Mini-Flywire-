# M18 — Admission screen on aliased places: specification

**Status:** FROZEN (2026-12-01, on the owner's words "I approve proceeding to the M18 freeze" and, after the pre-freeze
audit report, "Approve freeze"; build `27539f6`, freeze in the commit after it). The driver refuses to run unless this
file, PINS.json and pins.mjs match SPEC.sha256 and the pre-tuning gate has passed on these pins. Changes after this
point are dated amendments only.

**Design:** `PROPOSAL.md` revision 1 (SHA-256 `25148382…`), after two independent adversarial reviews and one bounded
correction pass:
- **Round 1:** `review/GEMINI_REVIEW.md` (`c923b9cf…`), NOT READY, four material findings, all accepted after checking
  the code; the reviewed revision 0 is verbatim in `review/REVIEW_PACKAGE.md` (`cce85df1…`).
- **Correction pass:** `review/CORRECTION_LEDGER.md`.
- **Round 2:** `review/GEMINI_REVIEW_R2.md` (`9a6e7f83…`, byte-identical to the owner's file), **SOUND**, one minor
  finding (gate G3), fixed openly in the build (§9); the reviewed material is verbatim in `review/REVIEW_PACKAGE_R2.md`
  (`453ee29a…`).

This document fixes the implementation. Where it differs from the proposal, the differences are listed in §9.

**Nothing has run on a tuning or admission label.**

## 1. Question and claim boundary

**The question:** in a family whose cues are informative but not sufficient (aliased places under local perception),
is there a task, at 24 or 96 nodes, on which:
- the two strongest tuned simple baselines fall well short of the full oracle;
- most of that shortfall is closed by knowing the true place alone (IDENTITY)?

**What a result can say:**
- **An ADMITTED cell** licenses mechanism work on that task for place recognition under aliasing. IDENTITY is an upper
  bound on perfect place recognition, so T3 is a necessary condition only: an admitted cell does not show that an
  attainable mechanism closes the gap (PROPOSAL §5).
- **NOT ADMITTED** means no admissible gap was detected (power in §6). It is terminal for the cell.
- **NOT RUN** means the cell was not completed within its budget. It is never read as NOT ADMITTED.

## 2. Task A2 (`cognitive/testbed/task_a2.mjs`)

- **A label** is 16 worlds `${label}|N${N}|w|${t}`, t = 0..15, 6 episodes each from the same start. No warm-up;
  nothing carries across worlds.
- **Each world:** `generateWorld` with N nodes, round(1.25 N) edges and degree cap 4; `planRoute(world, wl, 4)`, giving
  a unique 4-hop start–goal route; kinds from `randomKinds(world, wl)`. A label with any world lacking a unique 4-hop
  route is excluded from every arm (a census of 200 labels per scale on a separate namespace found none, §10).
- **Observation** (`AliasEnv`, mode `aliased`): `{ node, nActions, goal: null, moved }`.
  - `node` is the place token: `G` at the goal (unique), otherwise `"<kind>:<number of exits>"`. No place label.
  - `moved` says whether the last action changed the position (false after a reset). It is proprioception, not identity.
  - There is no goal cue.
- **Mode `identity`** (the capability oracle IDENTITY only): `node` is the true place label; everything else identical.
- **Moves** are deterministic. Reaching the goal gives reward 1 and ends the episode.
- **The cells, in this order:**

| Cell | Nodes N | Episode cap round(200 N / 24) | Metric ceiling |
|---|---|---|---|
| AL24 | 24 | 200 | 200 |
| AL96 | 96 | 800 | 200 |

- **Shared randomness:** environment stream `${world}|env`; agent stream `${label}|N${N}|agent|${t}`, the same for
  every configuration, IDENTITY and the ORACLE.
- **The per-label metric:** the mean over the 96 episodes of min(steps, 200). Raw means are stored descriptively.

## 3. Agents

**Baselines** (`cognitive/aliased/agent.mjs`, `makeAliasedAgent`; BASELINE code, not a cognitive mechanism). The base is
M17's frozen admission agent, ADOPTED (world model v6, ρ = ½; `cognitive/admission/agent.mjs`, unchanged). The wrapper
reads only the agent-facing observation and rewrites the state key:

| Key | State key the world model sees |
|---|---|
| H0 | the current token |
| H1, H2, H3 | while fewer than k moves have been made in this episode, the whole history since the start, marked `^`; afterwards the last k (action, token) moves |

- **A failed move adds nothing to the history.** History resets at every episode start.
- **The move marker (round-1 finding M1):** when `moved` says a real move happened and the key did not change, the
  wrapper appends `*` (alternating within runs of such moves). A real move then always changes the key the model sees,
  and a failed move never does.

**Modifiers:**
- **plain;**
- **STOP:** M17's rule, unchanged;
- **REPLAY_m, m ∈ {1, 2, 3} (round-1 finding M4):** the first m episodes of a world are run by the wrapped agent. From
  episode m on, if any episode has reached the goal, the wrapper replays the shortest successful action sequence so far
  (earliest on a tie), without consulting the wrapped agent. If a replay ended without the goal (impossible with
  deterministic moves) the wrapped agent would take over for the rest of that episode.

**The 20 tuned configurations:** H0, H1, H2, H3 × {plain, +STOP, +REPLAY1, +REPLAY2, +REPLAY3} (`configsM18`), named
e.g. `H2+REPLAY3`. Excluded simple rules, with reasons: PROPOSAL §4 (anti-backtracking, Trémaux, loop erasure, the PATH
key, random restarts).

**Oracles:**
- **The full ORACLE:** `env.oracleBestAction()`, knowing the map and the goal; exactly 4 steps per episode (G1).
- **The capability oracle IDENTITY of a configuration** (`identityOf`): the same modifiers, the same `goal: null` and
  `moved` bit, the same world model, planner, budget and random streams, with the true place label as its key. Named
  `IDENTITY(<configuration>)`.

## 4. Procedure (`run_m18.mjs`, 6 worker threads)

**Order:** AL24, then AL96. Each cell has a hard wall-clock budget: **AL24 8 h, AL96 48 h**. For each cell:
1. **Tuning, phase 1:** every configuration on `m18adm|tune|0..9`.
2. **Pruning:** a configuration whose phase-1 mean exceeds 3 × the best phase-1 mean is dropped. The two best phase-1
   configurations are always kept (ties broken by name), so two can always be carried.
3. **Tuning, phase 2:** the kept configurations on `m18adm|tune|10..39`.
4. **Selection:** the two lowest means over the 40 tuning labels are carried (ties broken by name).
5. **Admission:** both carried configurations, each one's IDENTITY, and the ORACLE (5 arms), on
   `m18adm|admit|0..159`.

**If a budget runs out:** no new run is dispatched, the running runs finish, and the cell is NOT RUN (incomplete).
- Its partial runs are counted in the result and never analysed.
- Its labels are spent; the cell is not resumed.
- The next cell starts on its own budget.

**Outputs:** `results/m18_result.json` and `results/m18_run.log`.
- **The result includes** every tuning run's per-label record (so the independent check can recompute pruning and
  selection), every admission row, the phase-1 means, the pruned set, the carried pair and the statement.
- **Excluded labels** are dropped from every arm, and the count is reported.

**Crashes:** a crash before the result file is written (a driver or worker error, power loss or standby) produces no
result.
- **What happens next:** the run is restarted once, from the beginning, with the same labels, on the owner's word, and
  the incident is disclosed.
- **What carries over:** the procedure is deterministic, so a cell that completes again gives identical records. The
  wall-clock budgets can still change which cells complete; the restarted run's statuses are the ones reported.

## 5. Criteria and the reading (`m18_analysis.mjs`)

For each COMPLETED cell, and each carried configuration j, over the admission labels in numeric order:
- R_j = (B̄_j − Ō) / Ō;
- S_j = (B̄_j − K̄_j) / (B̄_j − Ō), or 0 when B̄_j ≤ Ō, where K is IDENTITY(j).

| | Criterion | Rule |
|---|---|---|
| T1 | Solvable | ORACLE goal rate over all evaluation episodes ≥ 0.99 |
| T2 | Headroom | lower bound of R_j ≥ 0.25, for both j |
| T3 | Capability share | lower bound of S_j ≥ 0.50, for both j |

**ADMITTED** if T1, T2 and T3 hold and exactly two configurations were carried. Otherwise **NOT ADMITTED**, which is
terminal.

**Lower bounds** (M17's frozen `lowerBound`, `statR`, `statS` from `experiments/m17_admission/m17_analysis.mjs`, imported
unchanged and pinned):
- the smaller of the percentile bound (`sorted[249]` of 10,000 cluster-bootstrap resamples over labels, stream
  `m18adm|stats|<cell>|<configuration>|<R or S>`) and the BCa bound at one-sided 97.5%;
- BCa takes z0 from the bootstrap distribution and its acceleration from the leave-one-label-out jackknife;
- a degenerate bootstrap (all resamples equal) gives min(percentile, estimate);
- one-sided 97.5% is a Bonferroni split of α = 0.05 over the two cells. Within a cell every one of the four bounds must
  pass (intersection–union), so no further split is needed.

**The statement** names every cell: ADMITTED, NOT ADMITTED, or NOT RUN (incomplete; not analysed).

## 6. Power (from PROPOSAL §6; planning figures, normal approximation, n = 160, power 0.8)

| Shape of the gap | Detectable when |
|---|---|
| Diffuse | true R ≥ 0.25 + 0.221 σ_R |
| A share f of labels at the metric ceiling | f ≳ 0.055 |
| A share f of labels at 11 × the oracle's cost | f ≳ 0.09 |
| A share f of labels at 2 × the oracle's cost | f ≳ 0.36 |

The normal approximation understates what is needed under heavy right tails; the stricter of the BCa and percentile
bounds partly offsets that. Rarer or smaller failures may be missed.

## 7. Predictions (from PROPOSAL §7; unchanged)

**Fixed by construction** (confirmed by the gate on test labels; on admission labels expected, not guaranteed): the
ORACLE takes 4 steps per episode; REPLAY_m replays exactly the shortest successful sequence; IDENTITY is the same for
every history key; IDENTITY(plain) is the adopted agent with no goal cue; a real move always changes the model's key;
the goal's reward is recorded at every arrival.

**Empirical:**

| Cell | Expected | Subjective P(ADMITTED) |
|---|---|---|
| AL24 | NOT ADMITTED, likely | ≈ 0.15 |
| AL96 | uncertain | ≈ 0.4 |

## 8. Build evidence (before the freeze)

- **The pre-tuning gate,** `gate/verify_gate.mjs` → `gate/gate_result.json` (output `gate/verify_gate.out`):
  **PASSED, 16 of 16 checks,** on test labels `m18adm|test|0..4` (AL24: 5 labels × 16 worlds; AL96: 3 labels × 4 worlds) at the final
  pins (`7a8088db…`). A failed check blocks the run: the driver refuses unless every check passed on these exact pins.

| Check | AL24 (5 labels × 16 worlds) | AL96 (3 labels × 4 worlds) |
|---|---|---|
| G1 the ORACLE takes exactly 4 steps every episode | 80 of 80 worlds | 12 of 12 worlds |
| G2 REPLAY_m replays exactly the shortest successful sequence so far | 3,826 of 3,826 replay episodes | 575 of 575 |
| G3 IDENTITY arms built from H0–H3 are identical (all five modifiers) | 1,200 of 1,200 comparisons | 180 of 180 |
| G4 IDENTITY(plain) = the adopted agent with no goal cue, draw for draw | 80 of 80 worlds | 12 of 12 worlds |
| G5 a real move always changes the key, a failed one never does | 172,943 transitions, 0 violations | 81,904, 0 violations |
| G5 no change declared, no archive opened | 0 and 0 | 0 and 0 |
| G5 the move marker was exercised | 4,596 markers | 1,768 markers |
| G6 the goal token is unique and the reward is recorded at every arrival | 3,774 of 3,774 arrivals | 571 of 571 |

  The gate took 16 min 21 s; `gate/gate_result.json` SHA-256 `a56fe523…`, `gate/verify_gate.out` `09bb9d60…`.

- **Tests:** `cognitive/tests/test_m18_aliased.mjs` has 9 tests (9/9). The full suite `node scripts/test_discover.mjs`
  passes 248/248 (the 239 before M18 plus these 9), 4 min 53 s.
- **Pins:** `PINS.json` covers 48 files, the import closure of the driver, worker, gate, test file and test runner,
  with line endings normalised before hashing. It includes M17's frozen analysis and library and the frozen agents,
  unchanged (their hashes equal those in the round-2 package and in M17's pins).
- **Pipeline rehearsal, disclosed:** `--domain smoke`, on the smoke labels `m18adm|smoke|0..2` (tuning) and
  `|1000..1003` (admission), cell AL24 only, output outside the repository. This is a pipeline check, not evidence.
  It ran after the pins were generated and changed no pinned file.
  - **What it did:** the pipeline completed in 2.2 minutes. It stored 59 tuning rows (20 configurations × 2 phase-1
    labels, one configuration pruned, 19 × 1 phase-2 label) and 4 rows for each of the 5 admission arms.
  - **The NOT RUN path:** rehearsed with a 1.8-second budget on both cells. In-flight runs finished (9 in AL24, 6 in
    AL96), both cells were marked NOT RUN at tuning phase 1, no statistic was computed, and the statement named both:
    "NO COMPLETED CELL ADMITTED — AL24 NOT RUN (incomplete; not analysed); AL96 NOT RUN (incomplete; not analysed)".
  - **What was displayed, disclosed:** on its 4 smoke admission labels the rehearsal carried H1+STOP and H2+STOP and
    printed the verdict ADMITTED for AL24. With 4 labels this is a pipeline output, not evidence. It informs nothing
    frozen here: every parameter, criterion and file in the pins was fixed before it ran.

## 9. Differences from PROPOSAL revision 1 (implementation only; no criterion, threshold, configuration, task property or agent rule changed)

1. **G3 (round-2 minor finding):** the reviewed G3 ignored its `key` argument and compared an IDENTITY arm with itself
   (determinism only). G3 now builds every IDENTITY arm through the library (`identityOf`) from the configurations
   H0–H3 that share a modifier, for all five modifiers, runs it as the driver does, and requires identical traces.
2. **New files, as planned for the build:** the analysis (`m18_analysis.mjs`, M17's statistics at α = 0.025 with M18's
   stream tags), the worker, the driver, the pins, this SPEC, and two tests (analysis; driver refusals).
3. **`m18_lib.mjs`** gained only the constants block `M18` (labels, pruning, thresholds, bootstrap, α, workers,
   budgets), equal to PROPOSAL §4, §6 and §8.
4. **The driver has a smoke domain** (labels `m18adm|smoke|*`, output outside `results/`). Its `--budget-minutes`
   override applies to the smoke domain only.
5. **SPEC.sha256 also covers `pins.mjs`,** which checks the pins but is not in their import closure.

## 10. Pre-freeze audit (2026-12-01, at the owner's request)

**Scope:** the proposal, the code, the tests, the gate, the configuration and every dependency in the pins (48 files),
plus the frozen records of earlier milestones. **No material issue was found.**

**A. The round-1 corrections are intact:**

| Finding | Where it lives | Verified by |
|---|---|---|
| M1 the move marker | `AliasEnv` computes `moved` from the position; `makeAliasedAgent` appends `*` only when a real move leaves the key unchanged | G5 (0 violations in 254,847 transitions; 0 changes, 0 archives; 6,364 markers); test "M18 KEYS" |
| M2 the unique goal token | `planSequenceA2`: `G` at the goal only | G6 (4,345 of 4,345 goal arrivals); test "M18 A2 SEQUENCES" |
| M3 start-anchored keys | `baseKey`: `^` plus the whole history while fewer than k moves | test "M18 KEYS" (every first key of H1–H3 starts with `^`) |
| M4 REPLAY of the shortest sequence; exclusions; PATH dropped | the wrapper's replay; `configsM18` has only H0–H3 | G2 (4,401 of 4,401 replay episodes exact); test "M18 REPLAY"; PROPOSAL §4 |
| Item 4 IDENTITY's reading | §1 and §12 | — |
| Item 10 budgets | `M18.budgetsHours` = AL24 8 h, AL96 48 h; 6 workers | test "M18 ANALYSIS"; §4 |
| Round 2, minor: G3 | §9.1 | G3 (1,380 of 1,380 comparisons) |

**B. What changed after round 2, checked against the reviewed bytes** (extracted from `review/REVIEW_PACKAGE_R2.md`,
each extract matching the hash the package records):
- `cognitive/testbed/task_a2.mjs` and `cognitive/aliased/agent.mjs`: unchanged, byte for byte;
- `m18_lib.mjs`: only the constants block `M18` added;
- `gate/verify_gate.mjs`: only G3, its import and its header line;
- `cognitive/tests/test_m18_aliased.mjs`: only the two new tests and their imports;
- `PROPOSAL.md`: unchanged (`25148382…`);
- `review/CORRECTION_LEDGER.md`: the round-2 section appended after a byte-identical prefix (the reviewed `cd59c257…`);
- the frozen code the design relies on (the admission agent, world models v3 and v6, the v3, v4 and v6 agents and
  planners, the adopted agent, registry v6): hashes equal to those the reviewer read at `eeaa5d0`.

**C. Parameters, code against PROPOSAL revision 1:** 16 worlds × 6 episodes; N = 24 and 96; round(1.25 N) edges, degree
cap 4; 4-hop unique routes; caps 200 and 800; metric ceiling 200; 20 configurations; 40 tuning labels, pruning after 10
at 3 × the best keeping the two best, 2 carried, 160 admission labels; T1 0.99, T2 0.25, T3 0.50; 10,000 resamples,
one-sided 0.025 (`sorted[249]`); budgets 8 h and 48 h; 6 workers; cell order AL24, AL96. All equal.

**D. The driver:** the refusals are in §11, in that order. The suite guard is the official branch's first check, and
the driver sets it when it runs the suite (both checked by a test). The pruning floor, the stored tuning rows and the
NOT RUN handling (M17's audit lessons M1–M3) are present and rehearsed (§8).

**E. Labels:** only the official branch of `run_m18.mjs` constructs `m18adm|tune|*` and `m18adm|admit|*`, and it has
never run. Used so far: `m18adm|feas|*` (design pre-screen), `m18adm|timing|*` (planner timing), `m18adm|test|0..4`
(gate), `m18adm|test|100..104` (tests), `m18adm|smoke|*` (rehearsal), `m18adm|census|0..199` (this audit, world
planning only, no agent), and synthetic rows in the analysis test. **No tuning or admission label has been planned, run
or analysed.**

**F. Exclusions:** a census of `m18adm|census|0..199` at N = 24 and 96 found 0 of 400 labels excluded.

**G. Byte integrity:** the line `experiments/m18_admission/** -text` is added to `.gitattributes`; no M18 file contains
a carriage return; the pins normalise line endings, so they hold on a CRLF checkout of `cognitive/`.

**H. Frozen evidence is untouched:** M11's, M13's, M14's, M15's and M17's `SPEC.sha256` verify; M13's, M14's, M15's and
M17's pins match; M17's `results/SHA256SUMS` 8/8 and M15's result checksums verify. The only tracked files changed are
`.gitattributes` (one rule and its comment) and `docs/engineering/PROJECT_STATE.md` (an M18 entry).

**Non-material observations, recorded and not changed:**
1. `pins.mjs` is not in its own import closure; SPEC.sha256 covers it (§9.5).
2. A configuration's tuning mean would be undefined only if all its tuning labels were excluded; the census (F) makes
   that impractical, and the independent check will recompute every mean.
3. A worker error aborts the run with no result; the crash policy (§4) applies.
4. The suite inside the driver runs before the first cell's budget starts, so it does not consume a budget.
5. The other test files the suite runs are not pinned (as in M17); the suite must pass, and the M18 test file is pinned.
6. The smoke rehearsal displayed a 4-label verdict (§8, disclosed).

## 11. Refusal conditions of the official run (`run_m18.mjs --domain m18`), checked in this order

1. started from inside the test suite (`M18_IN_SUITE` set; the driver sets it when it runs the suite);
2. SPEC.md, SPEC.sha256 or PINS.json missing;
3. SPEC.md's status line not FROZEN;
4. any file listed in SPEC.sha256 (SPEC.md, PINS.json, pins.mjs) not matching its exact bytes;
5. `pins.mjs --check` failing (a changed, missing or unpinned file in the closure);
6. `experiments/m18_admission` or `cognitive` differing from HEAD (`git status --porcelain`);
7. `results/m18_result.json` already existing (M18 runs once);
8. the gate result missing, failed, or recorded on other pins;
9. the full test suite failing.

Any refusal exits with status 2 and writes nothing.

## 12. Declared limitations (carried from the correction ledger; not resolved)

1. IDENTITY is an upper bound on perfect place recognition, so T3 is a necessary condition only (§1).
2. The planner's 100-sweep value-iteration horizon may limit first episodes on fragmented keys at 96 nodes; it applies
   to baselines and IDENTITY alike and is part of each agent as frozen.
3. The power figures use a normal approximation that understates heavy right tails.
4. AL96's runtime is extrapolated from measured per-step costs; if 48 h proves too small, AL96 ends NOT RUN, never
   NOT ADMITTED.
5. The excluded simple rules are argued, not run.

## 13. Next steps (each on the owner's word)

1. **Done:** build `27539f6`, then the freeze commit (status FROZEN; SPEC.sha256 over SPEC.md, PINS.json and
   pins.mjs).
2. **The independent check,** written after the freeze and before the run: `results/check/verify_m18.mjs`, which
   recomputes every statistic and verdict from the result.
3. **The single run.**
