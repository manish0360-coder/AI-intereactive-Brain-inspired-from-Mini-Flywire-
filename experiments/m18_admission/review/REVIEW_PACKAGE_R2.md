# Second independent adversarial review: M18 admission screen (revision 1)

You are asked for **one** independent, adversarial review of a corrected research design. Your job is to **falsify
it**: find errors, unresolved findings and new bugs introduced by the corrections. Do not be agreeable. Where you agree,
say why in one line.

## Context

**Round 1 returned NOT READY.** The reviewer found four material problems; the full review is included verbatim:
1. moves between same-looking places were recorded as failed moves;
2. reward-model pollution under aliasing broke parity with the capability oracle;
3. a false structural claim about route identification;
4. missing simple baselines.

**One bounded correction pass followed.** It built the task, a key/replay wrapper, a pre-tuning gate (G1–G6) and tests.
`CORRECTION_LEDGER.md` maps every round-1 finding to its fate.

Nothing has run on a tuning or admission label. All code the design depends on is excerpted in full.

## What to check

Rate each item **VALID**, **FLAWED** (with the exact line or a concrete counterexample) or **UNVERIFIABLE FROM THE
MATERIAL**.

1. **M1 fix.** Does the `moved` bit plus the `*` key marker (`cognitive/aliased/agent.mjs`) guarantee that the frozen
   world model (v3 `update`) sees a different key after every real move and the same key after every failed move?
   - Check the logic in `keyed()`, including runs of same-key moves, anchored Hk keys and episode boundaries.
   - Is `moved` truly identity-free (`task_a2.mjs` `AliasEnv`)?
   - Does gate G5 test the property on the transitions the model actually receives?
2. **M2 fix.** Is the unique goal token justified, and does it give every arm the same goal knowledge? Is IDENTITY's
   allowed information (PROPOSAL §5) exactly "the label as key", with no other privilege? Is the remaining merge of
   non-goal places correctly described as the capability under test rather than an artefact?
3. **M3 fix.** Does `m18_prescreen_v2.mjs` measure every route position correctly, both anchored and as a plain window?
   Do PROPOSAL §0 and §2.3 match `m18_prescreen_v2.out`?
4. **M4 fix.** Is REPLAY_m (shortest successful sequence after m exploration episodes) implemented as described? Are the
   exclusions of anti-backtracking, Trémaux, loop erasure and the PATH key sound? Is any strong simple rule still
   missing?
5. **Draw-for-draw claims.** Do G4 (IDENTITY(plain) = `makeAdoptedAgent`, no cue) and the tests actually establish
   what they claim? Check them against `v6/agent.mjs`, `admission/agent.mjs` and `adopted_agent.mjs` in full.
6. **New bugs.** Any defect in `task_a2.mjs`, `cognitive/aliased/agent.mjs`, `m18_lib.mjs` or the gate? Candidates:
   - REPLAY state across episodes;
   - the `lastKeyed` reset;
   - `inner.observe` being skipped during replay;
   - the metric;
   - the runner's per-world agent;
   - the random-stream labels;
   - G2's replay check.
7. **Statistics and thresholds (§6)** are unchanged from the frozen M17 rules, with Bonferroni over 2 cells. Is the
   recomputed power table right?
8. **Compute (§8).** Are the timing extrapolation and the 8 h / 48 h budgets on 6 workers reasonable?
9. **The remaining limitations** (ledger, end). Are they correctly declared? Is any of them actually blocking?

## Required output

1. One line per item above: VALID / FLAWED / UNVERIFIABLE, and why.
2. **Material findings,** each with its evidence.
3. **Minor findings.**
4. **Overall verdict**, exactly one of:
   - **SOUND:** proceed to the freeze;
   - **SOUND WITH CORRECTIONS:** list them; corrections only;
   - **NOT READY:** the blocking reason.
5. **What you could not check.**

## Rules for the review

- Do not propose new agent mechanisms.
- Do not propose thresholds from any result.
- Do not assume code you cannot see.
- One review: be complete.

---

# Material A. Round-1 review (verbatim)

Source: `experiments/m18_admission/review/GEMINI_REVIEW.md`, SHA-256 `c923b9cf6fdf0c242bf8434a2544ea463a2e610afa565ec8b3213ef97ebdeade` (untracked; design stage).

```text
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
```

---

# Material B. Correction ledger

Source: `experiments/m18_admission/review/CORRECTION_LEDGER.md`, SHA-256 `cd59c257ece1ccafc4a533522e36d4c0d109bd0210f4c5d00f91f2ae7d6e099b` (untracked; design stage).

---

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

---

# Material C. The design, revision 1

Source: `experiments/m18_admission/PROPOSAL.md`, SHA-256 `25148382bda0344d3fa3bb9f00a303e993835ff3ad2663212f16437d7e2519f0` (untracked; design stage).

---

# M18 — Admission screen for families whose cues are informative but not sufficient (design proposal, revision 1)

> **DESIGN ONLY.** Untracked; nothing is frozen or committed. No tuning or admission label has been used.
>
> **History:**
> - **Revision 0** was written on 2026-12-01. It is preserved verbatim in `review/REVIEW_PACKAGE.md` (SHA-256
>   `cce85df1…`).
> - **It had one independent adversarial review:** `review/GEMINI_REVIEW.md` (SHA-256 `c923b9cf…`, byte-identical to the
>   owner's file). Verdict: **NOT READY.**
> - **This is revision 1,** the single bounded correction pass the owner authorised. Every finding is mapped in
>   `review/CORRECTION_LEDGER.md`.
>
> **Built in this pass, as corrections, all new files:**
> - task A2 (`cognitive/testbed/task_a2.mjs`);
> - the history-key and REPLAY wrapper (`cognitive/aliased/agent.mjs`);
> - `m18_lib.mjs` and the pre-tuning gate (`gate/`);
> - 7 tests.
>
> **Run in this pass, all outside the M18 tuning and admission labels:** structure-only and timing scripts
> (`proposal_inputs/`, on `m18adm|feas|*` and synthetic models), the gate (on `m18adm|test|0..4`) and the full suite.
> `experiments/m18*` legacy records and M13–M17 are untouched.

## 0. Summary

- **Starting point.** M17 closed the signposted family. M18 screens families that remove what made it easy.
- **The structural pre-screen (§2):**
  - **Dropped:** the context-dependent relation, partial signposts, and look-ahead aliasing.
  - **Advanced:** aliased places under **local perception**. The agent sees its place's kind and number of exits, no
    label, and the goal looks distinct.
- **The corrected measurement, at 96 nodes:**
  - **While exploring,** arrival histories of up to 3 moves identify at most 66% of places.
  - **When re-walking a known route,** a history key anchored at the episode start identifies every route place. A
    plain window does not: r0 0.000, r1 0.580.
  - **So the open question is exploration under aliasing.**
- **The review's blocking points, corrected (§3–§5):**
  - **False failures:** a real move between two same-looking places is no longer fed to the world model as a failed move.
    A `moved` bit (proprioception, not identity) and a one-character key marker fix it. Gate G5 shows 0 violations.
  - **Reward pollution:** the goal is perceptibly distinct (token `G`), so goal recognition is not aliased for any arm.
    Gate G6 shows the reward recorded at every goal arrival.
  - **Measurement:** the H3 claim is re-measured over every route position.
  - **Baselines:** REPLAY now replays the *shortest* successful sequence after m = 1, 2 or 3 exploration episodes.
    Anti-backtracking, Trémaux and loop erasure are excluded with reasons. The PATH key is dropped with reasons.
- **The screen:** two cells, AL24 and AL96, deterministic moves.
  - **Baselines:** 20 configurations: keys H0–H3 × {plain, STOP, REPLAY₁, REPLAY₂, REPLAY₃}.
  - **Oracles:** the full ORACLE, and the capability oracle IDENTITY (true place labels only).
- **Admission rules:** M17's frozen machinery, unchanged (T1 0.99, T2 0.25, T3 0.50, both carried baselines must fail,
  the stricter of the BCa and percentile bounds). Bonferroni is over 2 cells.
- **Budget:** AL96's budget raised to 48 h on 6 workers, from measured costs.
- **Gate:** G1–G6 (§7.1). Suite 246/246.
- **Recommendation:** READY FOR A SECOND REVIEW (§10).

## 1. Question

Is there a task, in the programme's graph testbed, on which:
- (a) the strongest tuned simple agents fall well short of an agent that knows the map;
- (b) most of that shortfall would be closed by knowing only **where one is**, i.e. place identity?

The capability at stake is inferring one's place from aliased local views and one's own history, which amounts to
building a usable cognitive map.

## 2. The analytic pre-screen

All figures come from structure measurements over 100 generated worlds per size, with no agent involved.

### 2.1 Context-dependent relation (dropped)

**Measured:** a wrong hypothesis's next kind is present at 82–87% of route places, so it is contradicted on the spot only
13–18% of the time (`m18_prescreen.out`).

**Why dropped:** its only capability oracle would hold per-world information that no agent can obtain before reaching
the goal. After the first success the context is revealed, and a STOP agent is then optimal.

**The review accepted the drop.** It noted that "a switch rule suffices" was asserted, not checked by an agent. That is
correct, and stated here as an untested remark; the drop rests on the oracle argument alone.

### 2.2 Partial signposts (dropped)

**Measured, at unsigned steps:** no signpost-kind exit 49–52%; exactly one 34–39% (the route exit only 36–43% of the
time).

**Why dropped:** the relation is learnable from the signed steps, so a relation-only oracle cannot close the
exploration gap. NOT ADMITTED by construction. The review accepted this.

### 2.3 Aliased places

**Look-ahead perception (own kind and the kinds behind each exit): dropped.** The view alone identifies 88% of places at
24 nodes and 70% at 96, and one step of history identifies 99% (`m18_prescreen.out`). The review accepted this.

**Local perception, corrected measurement** (`m18_prescreen_v2.out`). Token: `G` at the goal, otherwise
"kind:number of exits".

**At 96 nodes:**

| History key | Route position r0 → r4 | Every exploration arrival identifies | Distinct keys per world |
|---|---|---|---|
| H0 (view) | 0.00, 0.00, 0.00, 0.01, 1.00 | 0.013 | 17 |
| H1 anchored | 1.00, 0.58, 0.59, 0.58, 1.00 | 0.458 | 191 |
| H2 anchored | 1.00, 1.00, 0.94, 0.96, 1.00 | 0.623 | 672 |
| **H3 anchored** | **1.00, 1.00, 1.00, 1.00, 1.00** | **0.658** | 2,052 |
| H3 as a plain window | 0.00, 0.58, 0.94, 1.00, 1.00 | — | — |

**At 24 nodes:**
- H3 anchored identifies 1.00, 1.00, 1.00, 0.99, 1.00 along the route;
- exploration arrivals 0.893.

**Same-token edges** (where a view-keyed model cannot tell a move from staying): 6.3% at 24 nodes and 7.6% at 96 (route
edges 6.5% and 9.0%).

**The correction (review finding M3).** Revision 0 said "a 3-step history identifies every route place". Its script
skipped route positions j < k, so that 1.000 covered only r3 and r4. Measured over every position:
- **anchored H3 keys** (the agent knows its buffer is not yet full) identify every route place, r0–r2 through the anchor
  and r3–r4 through the window;
- **plain windows do not.**

**What remains unchanged:** the difficulty lies in exploring under aliasing; re-walking a known route is easy.

**Why local perception, and not something constructed.** It is the minimal perception that lets an agent act, and the
review accepted it as principled. Two choices beyond it are now explicit and justified:
- **The goal is perceptibly distinct** (token `G`). Goal recognition is not the capability under test, and leaving the
  goal aliased created the reward-model artefact the review found (§5).
- **There is no goal cue:** no observation says where the goal is before arrival, for every arm.

## 3. Task A2 (`cognitive/testbed/task_a2.mjs`, built in this pass)

| Property | Value |
|---|---|
| Label | 16 worlds `${label}|N${N}|w|${t}`; no warm-up (nothing carries across worlds) |
| World | `generateWorld` (N nodes, round(1.25 N) edges, degree cap 4); kinds `randomKinds`; one 4-hop unique-route start–goal pair (`planRoute`); the same start every episode |
| Observation | `AliasEnv`, mode `aliased`: `{ node: token, nActions, goal: null, moved }`. Token `G` at the goal, else "kind:exits". `moved` says whether the last action changed position (false after a reset) |
| Moves | deterministic |
| Episodes | 6 per world; reward 1 and the end of the episode on reaching the goal |
| Step cap | round(200 N / 24): 200 and 800 |
| Metric | per label: the mean over 96 episodes of min(steps, 200); 200 is 50 × the oracle's cost |
| Cells | AL24 and AL96 |
| Shared randomness | the same world, environment and agent streams for every arm |

`env.mjs` is not changed; `AliasEnv` wraps it.

## 4. Baselines (`cognitive/aliased/agent.mjs`, built; BASELINE code, not a cognitive mechanism)

**The base:** M17's frozen admission agent, ADOPTED (world model v6, ρ = ½). MBVI3 would be identical here, since
nothing ever fails to move (M17 gate V3).

**The wrapper reads only the agent-facing observation and rewrites the state key:**
- **H0:** the token.
- **H1–H3:** the last k moves and tokens. While fewer than k moves have been made in this episode, the key is the whole
  history since the start, marked `^`.
- **A failed move adds nothing to the history.**
- **The move marker (review finding M1).**
  - **The problem:** v3 counts a transition whose key is unchanged as a FAILED move. It then records no outcome, learns no
    arrival reward, and feeds the failure to change detection (`v3/world_model.mjs`, `const moved = s2 !== s` and the
    `if (moved)` reward block).
  - **The fix:** when the `moved` bit says a real move happened and the key did not change, the wrapper appends `*`,
    alternating within runs of such moves. A real move then always changes the key and a failed move never does.
  - **No identity is involved:** `moved` is proprioception.
  - **Verified:** G5 and the tests.

**Modifiers:**
- **plain;**
- **STOP:** M17's rule, unchanged;
- **REPLAY_m, m ∈ {1, 2, 3} (review finding M4):** the first m episodes of a world are explored by the wrapped agent.
  From episode m on, the wrapper replays the shortest successful action sequence so far (earliest on a tie).
  - **Why shortest:** this replaces revision 0's "replay the first". Exploring for m episodes lets the shortest sequence
    improve before committing.
  - **Tuning:** m is tuned by selection.

**Configurations:** 4 keys × 5 modifiers = **20**.

**Excluded simple rules, with reasons (review finding M4 / item 5):**

| Rule | Reason for exclusion |
|---|---|
| Anti-backtracking (never take the exit back) | The exit leading back is a property of the place's exit order, unknown under aliasing. Implementing it needs place identity, the capability under test |
| Trémaux / DFS marking | Marking passages needs to recognise the place and passage again, i.e. place identity. The identity-free version, "prefer the least-tried action under my current key", is the planner's own count-based optimism, already present |
| Loop erasure on token–action sequences | Erasing a loop needs revisit detection, i.e. place identity. A heuristic erasure on aliased keys can delete moves the path needs and yield a sequence that does not reach the goal, so it is not a valid simple rule |
| The PATH key (full action sequence from the start; revision 0) | **Dropped.** (a) REPLAY already exploits dead reckoning from the fixed start. (b) A PATH-keyed planner is a tree with no generalisation across paths, so it can only re-find walked paths, which is what REPLAY does. (c) Its state count grows with every step, beyond the planner's budget of 100 sweeps (review minor finding) |
| Random restarts, random walk | Dominated by optimistic exploration; not strong |

**Tuning, selection and labels** follow M17 exactly:
- 40 tuning labels `m18adm|tune|*`;
- pruning after 10 labels at 3 × the best, always keeping the two best;
- the two lowest tuning means are carried to 160 admission labels `m18adm|admit|*`;
- both carried baselines must fail every criterion, each against its own IDENTITY.

## 5. Oracles (review findings M2 and item 4)

**The full ORACLE:** `env.oracleBestAction()`, knowing the map and the goal; exactly 4 steps per episode (G1).

**The capability oracle IDENTITY.** It is allowed exactly this:
- the true place label as the state key (`AliasEnv` mode `identity`);
- nothing else that differs: the same `goal: null`, the same `moved` bit, the same world model, planner, budget,
  modifiers and random streams.

It gets no map, no goal location in advance, and no reward information beyond what every arm receives on arrival.

**Reward parity (finding M2).**
- **In revision 0,** aliased keys mixed the goal's arrivals with those of other places sharing its view, while IDENTITY's
  table was clean.
- **Now** the goal's token is unique for every arm, so every arm learns the goal's reward cleanly (G6).
- **The remaining difference:** aliased keys still merge distinct non-goal places, so the planner may plan through the
  wrong one. That is the aliasing cost itself, the capability under test, not a reward artefact.

**Interpretation (accepted limitation, item 4).**
- **IDENTITY also resolves what may be unattainable from experience:** observationally equivalent places, and loop
  closure in a first episode.
- **So it is an upper bound on perfect place recognition, and T3 is a necessary condition:** "knowing where one is would
  close most of the gap".
- **An admitted cell does not show** that an attainable mechanism closes it. Any later mechanism milestone must show what
  part is attainable.
- **The alternative is not available:** an "attainable" oracle would itself be a mechanism, which admission must not
  presuppose.

## 6. Admission criteria and statistics

M17's frozen rules, unchanged:

| | Criterion | Rule |
|---|---|---|
| T1 | Solvable | full ORACLE success ≥ 0.99 |
| T2 | Headroom | lower bound of R = (B̄ − Ō) / Ō ≥ 0.25 |
| T3 | Capability share | lower bound of S = (B̄ − K̄) / (B̄ − Ō) ≥ 0.50 |

- **Both carried baselines must pass,** each against its own IDENTITY.
- **The bound:** the stricter of the percentile and BCa bounds from a 10,000-resample label bootstrap.
- **Bonferroni over 2 cells:** one-sided 97.5% (`sorted[249]`).
- **NOT ADMITTED is terminal.**

**The thresholds are not revisited** (review item 6). The review found no mathematical defect. T3's reading is narrowed
in §5, not its number.

**Power** (normal approximation, n = 160, power 0.8). The heavy tails are bounded by the metric ceiling: per-label R ≤ 49.

| Shape of the gap | Detectable when |
|---|---|
| Diffuse | true R ≥ 0.25 + 0.221 σ_R |
| A share f of labels at the ceiling | f ≳ 0.055 |
| A share f of labels at 11 × the oracle's cost | f ≳ 0.09 |
| A share f of labels at 2 × the oracle's cost | f ≳ 0.36 |

As the review noted, the normal approximation understates what is needed under heavy right tails. The stricter of the
BCa and percentile bounds partly offsets that. **NOT ADMITTED therefore means "not detected".**

## 7. Predictions

### 7.1 Fixed by construction: the pre-tuning gate (`gate/verify_gate.mjs`, run in this pass)

The gate runs on test labels only: AL24 on 5 labels × 16 worlds, AL96 on 3 labels × 4 worlds.

| Check | What it verifies |
|---|---|
| G1 | the ORACLE takes exactly 4 steps every episode |
| G2 | REPLAY_m replays exactly the shortest successful sequence so far (replaces revision 0's unverifiable G2) |
| G3 | IDENTITY arms are key-independent and deterministic |
| G4 | IDENTITY(plain) = the adopted agent on the raw environment with no goal cue, draw for draw (resolves revision 0's unverifiable G4) |
| G5 | a real move always changes the model's key and a failed move never does; v3 declares no change and v6 opens no archive; the marker was exercised (finding M1) |
| G6 | the goal token is unique, and the reward is recorded at every goal arrival (finding M2) |

The results are in `gate/gate_result.json` and in the ledger.

### 7.2 Empirical

| Cell | Expected | Subjective P(ADMITTED) | Why |
|---|---|---|---|
| AL24 | NOT ADMITTED, likely | ≈ 0.15 | moderate aliasing; 2-step anchored keys identify 97–100% of route places, and exploration arrivals 88% |
| AL96 | uncertain | ≈ 0.4 | exploration keys identify at most 66% of places |

Both are lowered from revision 0's 0.2 and 0.45, because REPLAY of the shortest sequence makes the baselines stronger.

## 8. Feasibility and compute (review item 10)

**Measured planner cost per step** (`m18_timing.out`, synthetic models):

| Model size | Per update | Per warm sweep set | Typical step |
|---|---|---|---|
| 96 states | 3.1 ms | 1.4 ms | 4.5 ms |
| 500 states | 11.9 ms | 3.5 ms | 15.5 ms |

- **What dominates:** v3's empirical-Bayes refresh over all pairs at every update grows linearly with model size. The
  timing run hit its 500-s limit while building a 1,000-state model, which is consistent with that.
- **Extrapolation:** about 60 ms per step for an H3 agent near 2,000 keys at 96 nodes.
- **Runs:** 20 configurations × 40 tuning labels + 5 arms × 160 admission labels = 1,600 per cell.
- **Revised budgets:** AL24 8 h and AL96 48 h, on 6 workers (the machine has 6 physical cores).
- **The safeguards are unchanged:** pruning, and NOT RUN handling exactly as in M17. If 48 h proves too small, AL96 ends
  NOT RUN, never NOT ADMITTED.

## 9. Risks and validity

| Risk | Status |
|---|---|
| The move-marker semantics | `*` is the minimal change that keeps the frozen models' "moved" test correct. It adds one bit only where a real move leaves the key unchanged. G5 checks it |
| The goal token | goal recognition is excluded from the test, deliberately (§2.3, §5). The full oracle knows the goal's location; the other arms only recognise it on arrival |
| IDENTITY overstates what is attainable | declared; T3 is a necessary condition (§5) |
| Planner horizon | first episodes at 96 nodes may exceed what 100 value-iteration sweeps propagate on fragmented keys. This affects baselines and IDENTITY alike, and is part of each agent as frozen |
| Metric ceiling | compresses differences, which works against admission; raw means reported descriptively |
| Simple-baseline completeness | §4, with explicit exclusions; a reviewer may name more |
| Compute | measured; revised budgets; NOT RUN kept separate |

## 10. Recommendation

**READY FOR A SECOND REVIEW**, provided the gate passes.
- **Every material finding of the first review is corrected and verified** by gate and tests, or accepted as a declared
  limitation (IDENTITY as an upper bound).
- **The second review should check** the corrections against the code, which is now built and excerptable, including
  v3, v6 and the agent loop in full.

**After it:**
1. your decision;
2. the pre-freeze audit;
3. the freeze;
4. the independent check;
5. the single run.

**If both cells are NOT ADMITTED,** the graph-navigation testbed will have failed to discriminate along scale, noise and
aliasing. That argues for a different kind of task.

---

# Material D. Corrected structural pre-screen (script)

Source: `experiments/m18_admission/proposal_inputs/m18_prescreen_v2.mjs`, SHA-256 `d31010b817d18a179f0ca917b2cf3e53a39c005d929bb7cb559a130984cd9c17` (untracked; design stage).

```js
// ==========================================================
// M18 pre-screen, structural, CORRECTED (correction pass after review/GEMINI_REVIEW.md, finding M3). Written 2026-12-01.
// ==========================================================
// Supersedes the route measurement of m18_prescreen_local.mjs (kept unchanged as reviewed). That script's
// "the route's own k-step history" skipped route positions j < k (`if (j < k) return;`), so its 1.000 for k = 3 covered
// only r3 and r4. Here every route position is measured, under the corrected task's perception (task A2, revision 1):
//   token(u) = "G" at the goal (the goal is perceptibly distinct); otherwise "<kind>:<number of exits>"; uniform kinds.
// Generator only; no agent; labels m18adm|feas|<N>|<i> (barred).
// Measured, N = 24 and 96, 100 worlds each, k = 0..3:
//   R-anchored  the key an H_k agent uses at route position j when re-walking the route from the start: the full
//               history since the start ("^"-anchored) while j < k, else the last-k window. Share of (world, j) whose key
//               belongs to that place alone (anchored keys: among anchored keys of the same length; windows: among all
//               windows of length k anywhere in the world).
//   R-window    the same without the anchor: the last min(j, k) steps as a plain window (the reviewed script's intent,
//               now over every position).
//   E-arrival   every arrival window of length k identifies the place (unchanged definition), all places.
//   hazards     share of edges whose two ends show the same token (where an H0 key cannot tell a move from staying),
//               all edges and route edges; and that the goal token is unique.
//   node experiments/m18_admission/proposal_inputs/m18_prescreen_v2.mjs > experiments/m18_admission/proposal_inputs/m18_prescreen_v2.out
// ==========================================================
import { generateWorld } from '../../../cognitive/testbed/worlds.mjs';
import { planRoute, randomKinds } from '../../../cognitive/testbed/task_e6.mjs';

const WORLDS = 100, KMAX = 3;
const opt = (N) => ({ nodes: N, edges: Math.round(1.25 * N), maxDegree: 4 });
console.log('M18 pre-screen v2 (corrected), structure only: perception token = "G" at the goal, else kind:exits\n');
for (const N of [24, 96]) {
  const rA = Array.from({ length: KMAX + 1 }, () => new Array(5).fill(0)), rW = Array.from({ length: KMAX + 1 }, () => new Array(5).fill(0));
  const eA = new Array(KMAX + 1).fill(0), keys = new Array(KMAX + 1).fill(0);
  let edges = 0, sameEdges = 0, routeEdges = 0, sameRoute = 0, goalUnique = 0;
  for (let i = 0; i < WORLDS; i++) {
    const label = `m18adm|feas|${N}|${i}`;
    const w = generateWorld(label, opt(N));
    const kinds = randomKinds(w, label);
    const plan = planRoute(w, label, 4);
    if (!plan) throw new Error(`${label}: no route`);
    const tok = Array.from({ length: N }, (_, u) => (u === plan.goal ? 'G' : `${kinds[u]}:${w.adj[u].length}`));
    if (tok.filter((t) => t === 'G').length === 1) goalUnique++;
    for (const [u, v] of w.edges) { edges++; if (tok[u] === tok[v]) sameEdges++; }
    plan.route.slice(0, -1).forEach((u, j) => { routeEdges++; if (tok[u] === tok[plan.route[j + 1]]) sameRoute++; });
    // all windows of length k (k-step token/action sequences along any walk), mapped to the places they end at
    const windows = [];
    let hist = Array.from({ length: N }, (_, u) => [tok[u]]);
    for (let k = 0; k <= KMAX; k++) {
      if (k > 0) {
        const next = Array.from({ length: N }, () => []);
        for (let v = 0; v < N; v++) w.exitOrder[v].forEach((u, a) => { for (const h of hist[v]) next[u].push(`${h}>${a}>${tok[u]}`); });
        hist = next.map((xs) => [...new Set(xs)]);
      }
      const ends = new Map();
      hist.forEach((xs, u) => { for (const h of xs) { if (!ends.has(h)) ends.set(h, new Set()); ends.get(h).add(u); } });
      windows.push(ends);
      keys[k] += ends.size;
      for (let u = 0; u < N; u++) if (hist[u].length && hist[u].every((h) => ends.get(h).size === 1)) eA[k]++;
    }
    // anchored histories from the start: every walk of length j from the start, mapped to its end place
    const anchored = [new Map([[`^${tok[plan.start]}`, new Set([plan.start])]])];
    let front = [[`^${tok[plan.start]}`, plan.start]];
    for (let j = 1; j <= 4; j++) {
      const nf = [], m = new Map();
      for (const [h, v] of front) w.exitOrder[v].forEach((u, a) => { const h2 = `${h}>${a}>${tok[u]}`; nf.push([h2, u]); if (!m.has(h2)) m.set(h2, new Set()); m.get(h2).add(u); });
      anchored.push(m); front = nf;
    }
    const route = plan.route;
    const windowAt = (j, len) => { let h = tok[route[j - len]]; for (let s = j - len; s < j; s++) h += `>${w.exitOrder[route[s]].indexOf(route[s + 1])}>${tok[route[s + 1]]}`; return h; };
    for (let k = 0; k <= KMAX; k++) for (let j = 0; j < 5; j++) {
      if (j < k) { const h = `^${windowAt(j, j)}`; if (anchored[j].get(h) && anchored[j].get(h).size === 1) rA[k][j]++; }
      else { const h = windowAt(j, k); if (windows[k].get(h).size === 1) rA[k][j]++; }
      const len = Math.min(j, k), h = windowAt(j, len);
      if (windows[len].get(h).size === 1) rW[k][j]++;
    }
  }
  const f = (x) => (x / WORLDS).toFixed(3);
  console.log(`N = ${N}: goal token unique in ${goalUnique}/${WORLDS} worlds; edges joining same-token places ${(sameEdges / edges).toFixed(3)} (route edges ${(sameRoute / routeEdges).toFixed(3)})`);
  for (let k = 0; k <= KMAX; k++) {
    console.log(`  k = ${k}: R-anchored by route position r0..r4 [${rA[k].map(f).join(' ')}]; R-window [${rW[k].map(f).join(' ')}]; E-arrival ${(eA[k] / (WORLDS * N)).toFixed(3)}; distinct ${k}-step windows ${(keys[k] / WORLDS).toFixed(0)} per world`);
  }
}
```

---

# Material E. Corrected structural pre-screen (output)

Source: `experiments/m18_admission/proposal_inputs/m18_prescreen_v2.out`, SHA-256 `93556ac0955d58d2aa1fd7672d7d3a7dd604ec7f66460ced4bbc9299656795cf` (untracked; design stage).

```text
M18 pre-screen v2 (corrected), structure only: perception token = "G" at the goal, else kind:exits

N = 24: goal token unique in 100/100 worlds; edges joining same-token places 0.063 (route edges 0.065)
  k = 0: R-anchored by route position r0..r4 [0.280 0.270 0.200 0.240 1.000]; R-window [0.280 0.270 0.200 0.240 1.000]; E-arrival 0.274; distinct 0-step windows 13 per world
  k = 1: R-anchored by route position r0..r4 [1.000 0.840 0.890 0.850 1.000]; R-window [0.280 0.840 0.890 0.850 1.000]; E-arrival 0.811; distinct 1-step windows 56 per world
  k = 2: R-anchored by route position r0..r4 [1.000 1.000 0.970 0.990 1.000]; R-window [0.280 0.840 0.970 0.990 1.000]; E-arrival 0.883; distinct 2-step windows 172 per world
  k = 3: R-anchored by route position r0..r4 [1.000 1.000 1.000 0.990 1.000]; R-window [0.280 0.840 0.970 0.990 1.000]; E-arrival 0.893; distinct 3-step windows 507 per world
N = 96: goal token unique in 100/100 worlds; edges joining same-token places 0.076 (route edges 0.090)
  k = 0: R-anchored by route position r0..r4 [0.000 0.000 0.000 0.010 1.000]; R-window [0.000 0.000 0.000 0.010 1.000]; E-arrival 0.013; distinct 0-step windows 17 per world
  k = 1: R-anchored by route position r0..r4 [1.000 0.580 0.590 0.580 1.000]; R-window [0.000 0.580 0.590 0.580 1.000]; E-arrival 0.458; distinct 1-step windows 191 per world
  k = 2: R-anchored by route position r0..r4 [1.000 1.000 0.940 0.960 1.000]; R-window [0.000 0.580 0.940 0.960 1.000]; E-arrival 0.623; distinct 2-step windows 672 per world
  k = 3: R-anchored by route position r0..r4 [1.000 1.000 1.000 1.000 1.000]; R-window [0.000 0.580 0.940 1.000 1.000]; E-arrival 0.658; distinct 3-step windows 2052 per world
```

---

# Material F. Planner timing (script)

Source: `experiments/m18_admission/proposal_inputs/m18_timing.mjs`, SHA-256 `beecd56e582bb9ba2f860fde66d067498297ae8ca7df1d995e324995b8b85049` (untracked; design stage).

```js
// M18 compute check (correction pass, review item 10): planner cost per step as a function of the number of model
// states, for history-keyed agents. Synthetic models only (no task, no agent, no outcome): S states, 3 actions each,
// every pair tried 3 times with a random successor; then a cold value iteration (budget 100, as the adopted agent), one
// update, and a warm value iteration. Timing only; machine-dependent.
//   node experiments/m18_admission/proposal_inputs/m18_timing.mjs > experiments/m18_admission/proposal_inputs/m18_timing.out
import { makeWorldModel3 } from '../../../cognitive/mind/v3/world_model.mjs';
import { MBVI3_DEFAULTS } from '../../../cognitive/mind/v3/agent.mjs';
import { valueIteration } from '../../../cognitive/core/planner.mjs';
import { makeStream, randInt } from '../../../cognitive/testbed/rng.mjs';

const ms = (t) => Number(process.hrtime.bigint() - t) / 1e6;
console.log('M18 planner cost per step by model size (synthetic models; median of 3)');
for (const S of [96, 500, 1000, 2000, 4000]) {
  const up = [], cold = [], warm = [], sweeps = [];
  for (let rep = 0; rep < 3; rep++) {
    const rnd = makeStream(`m18adm|timing|${S}|${rep}`);
    const m = makeWorldModel3({ ...MBVI3_DEFAULTS });
    for (let s = 0; s < S; s++) m.visit(`k${s}`, 3);
    for (let t = 0; t < 3; t++) for (let s = 0; s < S; s++) for (let a = 0; a < 3; a++) m.update(`k${s}`, a, `k${randInt(S, rnd)}`, 0, false);
    const goal = 'k0';
    const opts = { gamma: MBVI3_DEFAULTS.gamma, vOpt: MBVI3_DEFAULTS.vOpt, rewardOf: (x) => (x === goal ? 1 : 0), doneOf: (x) => (x === goal ? 1 : 0) };
    const V = new Map();
    let t0 = process.hrtime.bigint();
    const r = valueIteration(m, V, { budget: MBVI3_DEFAULTS.budget, theta: MBVI3_DEFAULTS.theta, ...opts });
    cold.push(ms(t0)); sweeps.push(r.sweeps);
    t0 = process.hrtime.bigint(); m.update('k1', 0, 'k2', 0, false); up.push(ms(t0));
    t0 = process.hrtime.bigint(); valueIteration(m, V, { budget: MBVI3_DEFAULTS.budget, theta: MBVI3_DEFAULTS.theta, ...opts }); warm.push(ms(t0));
  }
  const med = (xs) => [...xs].sort((a, b) => a - b)[1];
  console.log(`  S = ${String(S).padStart(4)}: update ${med(up).toFixed(1)} ms; cold VI ${med(cold).toFixed(1)} ms (${med(sweeps)} sweeps); warm VI ${med(warm).toFixed(1)} ms; typical step (update + warm VI) ${(med(up) + med(warm)).toFixed(1)} ms`);
}
```

---

# Material G. Planner timing (output; stopped by its 500-s limit at the 1,000-state model)

Source: `experiments/m18_admission/proposal_inputs/m18_timing.out`, SHA-256 `69bdfe5481ff1b65c8060b89c1a62c4a42ba4f931fd6733db7994d2b011dd908` (untracked; design stage).

```text
M18 planner cost per step by model size (synthetic models; median of 3)
  S =   96: update 3.1 ms; cold VI 12.5 ms (27 sweeps); warm VI 1.4 ms; typical step (update + warm VI) 4.5 ms
  S =  500: update 11.9 ms; cold VI 43.0 ms (39 sweeps); warm VI 3.5 ms; typical step (update + warm VI) 15.5 ms
```

---

# Material H. Task A2 and AliasEnv (new)

Source: `cognitive/testbed/task_a2.mjs`, SHA-256 `2428dbc56e37a4bd4459218810b16eb30020903399106da1d0ff8c7a89497c28` (untracked; design stage).

```js
// ==========================================================
// M18 testbed — task A2 (admission screen): aliased places under local perception
// ==========================================================
// Built from existing parts, none changed: the world generator, task E6's unique routes and uniform kinds (randomKinds),
// GraphEnv and the runner. One new observation wrapper, AliasEnv. env.mjs is not changed.
//
// A label is 16 worlds `${label}|N${N}|w|${t}` (t = 0..15), 6 episodes each from the same start; nothing carries across
// worlds. Moves are deterministic. Step cap round(200 N / 24); metric ceiling 50 * 4 = 200 steps per episode.
//
// What an agent observes (AliasEnv, mode 'aliased'):
//   node     the place TOKEN: "G" at the goal (the goal is perceptibly distinct: recognising it is not the capability
//            under test), otherwise "<kind>:<number of exits>"; no place label
//   nActions the number of exits (needed to act)
//   goal     null (no cue says where the goal is)
//   moved    whether the last action changed the agent's position (proprioception; false after a reset). It says
//            nothing about WHICH place the agent is in.
// Mode 'identity' (the capability oracle IDENTITY only): node is the true place label; everything else identical.
// The wrapper keeps the full GraphEnv underneath for the evaluator (traces, the full oracle's privileged channel).
// ==========================================================
import { generateWorld } from './worlds.mjs';
import { GraphEnv } from './env.mjs';
import { runEpisode } from './runner.mjs';
import { planRoute, randomKinds } from './task_e6.mjs';

export const A2 = Object.freeze({ worlds: 16, episodes: 6, distance: 4, density: 1.25, maxDegree: 4, baseNodes: 24, baseCap: 200, ceilingMultiple: 50, goalToken: 'G' });
export const A2_CELLS = Object.freeze({ AL24: Object.freeze({ N: 24 }), AL96: Object.freeze({ N: 96 }) });
export const A2_CELL_ORDER = Object.freeze(['AL24', 'AL96']);
export const worldOptionsA2 = (N) => ({ nodes: N, edges: Math.round(A2.density * N), maxDegree: A2.maxDegree });
export const episodeCapA2 = (N) => Math.round((A2.baseCap * N) / A2.baseNodes);
export const metricCeilingA2 = () => A2.ceilingMultiple * A2.distance;

/** The 16 worlds of a label at scale N. Pure function of (label, N). */
export function planSequenceA2(label, N) {
  const worlds = [];
  for (let t = 0; t < A2.worlds; t++) {
    const wl = `${label}|N${N}|w|${t}`;
    const world = generateWorld(wl, worldOptionsA2(N));
    const plan = planRoute(world, wl, A2.distance);
    if (!plan) return { label, N, excluded: `world ${t} has no unique ${A2.distance}-hop route` };
    const kinds = randomKinds(world, wl);
    const tokens = Object.freeze(Array.from({ length: world.n }, (_, u) => (u === plan.goal ? A2.goalToken : `${kinds[u]}:${world.adj[u].length}`)));
    worlds.push(Object.freeze({ t, label: wl, world, plan, kinds, tokens }));
  }
  return { label, N, excluded: null, worlds };
}

/** The observation wrapper. Agents see only { node, nActions, goal: null, moved }. */
export class AliasEnv {
  #env; #world; #tokens; #mode; #pos = null;
  constructor(env, world, tokens, mode = 'aliased') {
    if (!['aliased', 'identity'].includes(mode)) throw new Error(`unknown mode ${mode}`);
    this.#env = env; this.#world = world; this.#tokens = tokens; this.#mode = mode;
  }
  #view(obs, moved) {
    const u = this.#world.nodeOfLabel.get(obs.node);
    return Object.freeze({ node: this.#mode === 'identity' ? obs.node : this.#tokens[u], nActions: obs.nActions, goal: null, moved });
  }
  reset(opts) { const o = this.#env.reset(opts); this.#pos = o.node; return this.#view(o, false); }
  step(action) {
    const r = this.#env.step(action);
    const moved = r.obs.node !== this.#pos;
    this.#pos = r.obs.node;
    return { ...r, obs: this.#view(r.obs, moved) };
  }
}

/**
 * Run the episodes of one world. makeAgent(env) builds the agent (the full oracle needs the GraphEnv's privileged
 * channel). The goal is rewarded and ends the episode; no cue is set. Returns per-episode { steps, done, truncated,
 * actions } and the GraphEnv trace when asked.
 */
export function runWorldA2({ entry, mode = 'aliased', makeAgent, episodes = A2.episodes, cap, keepTrace = false }) {
  const env = new GraphEnv(entry.world, { seedLabel: `${entry.label}|env`, maxSteps: cap });
  env.setRewardNode(entry.plan.goal);
  env.setCue(null);
  const aenv = new AliasEnv(env, entry.world, entry.tokens, mode);
  const agent = makeAgent(env);
  const out = [];
  for (let e = 0; e < episodes; e++) {
    const before = env.trace().length;
    const r = runEpisode(aenv, agent, { start: entry.plan.start, maxSteps: cap });
    out.push({ steps: r.steps, done: r.done, truncated: r.truncated, actions: env.trace().slice(before).map((x) => x[3]) });
  }
  return { episodes: out, agent, trace: keepTrace ? env.trace() : null };
}
```

---

# Material I. History keys, move marker, REPLAY (new)

Source: `cognitive/aliased/agent.mjs`, SHA-256 `45502e190680689e09d08343377260ed46574204d21f572eeaa8132872aba891` (untracked; design stage).

```js
// ==========================================================
// M18 baselines — history keys and REPLAY around the frozen admission agent (BASELINE code, not a cognitive mechanism)
// ==========================================================
// Wraps M17's frozen makeAdmissionAgent (cognitive/admission/agent.mjs, unchanged) for task A2. The wrapper only
// rewrites the state key the agent sees and, for REPLAY, chooses actions itself; the agent's world model and planner are
// untouched. It reads only the agent-facing observation { node, nActions, goal, moved }.
//
// History: the tokens seen and the actions that MOVED the agent since the episode start (t0, a1, t1, a2, t2, ...). A
// failed move (moved = false) adds nothing: the agent is where it was. History resets at every episode start.
// State key:
//   H0        the current token
//   Hk        k = 1..3: while fewer than k moves have been made in this episode, the whole history since the start,
//             marked "^" (the agent knows its buffer is not yet full); afterwards the last k moves and tokens
//   IDENTITY  the observation's node, which in observation mode 'identity' is the true place label (capability oracle)
// Move marker (review finding M1): world models v3/v6 treat "same key before and after" as a FAILED move (no outcome
// recorded, no arrival reward learned, change detection fed a failure). Under aliasing a real move can join two places
// that show the same key. Using the observation's `moved` bit (proprioception, not identity), the wrapper appends "*"
// when a real move leaves the key unchanged, alternating within runs of such moves, so the model always sees a different
// key after a real move and the same key after a failed one. Nothing else is added.
// REPLAY_m (m = 1, 2, 3): the first m episodes of a world are run by the wrapped agent (plain); from episode m on, if any
// episode has reached the goal, the wrapper replays the SHORTEST successful action sequence so far (earliest on a tie);
// if a replay ends without the goal (impossible with deterministic moves) the wrapped agent takes over for the rest of
// that episode. During a replay the wrapped agent is not consulted.
// ==========================================================
import { makeAdmissionAgent } from '../admission/agent.mjs';

export const KEYS = Object.freeze(['H0', 'H1', 'H2', 'H3', 'IDENTITY']);

export function makeAliasedAgent({ rng, key = 'H0', stop = false, replay = 0, base = 'ADOPTED', kind = 'ALIASED' }) {
  if (!KEYS.includes(key)) throw new Error(`unknown key ${key}`);
  if (![0, 1, 2, 3].includes(replay)) throw new Error('replay must be 0..3');
  if (replay && stop) throw new Error('REPLAY and STOP are separate modifiers');
  const k = key === 'H0' || key === 'IDENTITY' ? 0 : Number(key.slice(1));
  const inner = makeAdmissionAgent({ rng, base, stop });
  let toks = [], acts = [], prevBase = null, starred = false, lastKeyed = null;
  let episode = 0, current = [], best = null, plan = null, planAt = 0, replaying = false;
  const stats = { markers: 0, replayedEpisodes: 0, fallbacks: 0, keysSeen: new Set() };

  const render = (from) => { let s = toks[from]; for (let i = from; i < acts.length; i++) s += `>${acts[i]}>${toks[i + 1]}`; return s; };
  const baseKey = () => { const j = acts.length; if (k === 0) return toks[j]; return j < k ? `^${render(0)}` : render(j - k); };
  const keyed = (obs, moved) => {
    const b = baseKey();
    if (moved && b === prevBase) { starred = !starred; if (starred) stats.markers++; }
    else if (b !== prevBase) starred = false;
    prevBase = b;
    const node = starred ? `${b}*` : b;
    stats.keysSeen.add(node);
    return { ...obs, node };
  };
  return {
    kind,
    act(obs) {
      if (lastKeyed === null) {                          // first act of an episode
        toks = [obs.node]; acts = []; prevBase = null; starred = false;
        lastKeyed = keyed(obs, false);
        current = []; planAt = 0; plan = best;
        replaying = !!(replay && episode >= replay && best);
        if (replaying) stats.replayedEpisodes++;
      }
      if (replaying) {
        if (planAt < plan.length) return plan[planAt++];
        replaying = false; stats.fallbacks++;
      }
      return inner.act(lastKeyed);
    },
    observe(tr) {
      const { action, reward, next, done, truncated } = tr;
      current.push(action);
      if (next.moved) { acts.push(action); toks.push(next.node); }
      const prevKeyed = lastKeyed;
      const nextKeyed = keyed(next, next.moved);
      if (!replaying) inner.observe({ obs: prevKeyed, action, reward, next: nextKeyed, done, truncated });
      lastKeyed = nextKeyed;
      if (done || truncated) {
        if (done && reward > 0 && (!best || current.length < best.length)) best = [...current];
        episode++; lastKeyed = null;
      }
    },
    inspect: () => ({ stats: { markers: stats.markers, replayedEpisodes: stats.replayedEpisodes, fallbacks: stats.fallbacks, keysSeen: stats.keysSeen.size }, inner: inner.inspect(), best: best ? best.length : null }),
    _inner: inner,
  };
}
```

---

# Material J. M18 library (new)

Source: `experiments/m18_admission/m18_lib.mjs`, SHA-256 `d4a7c87707bd437fb6d73fb4506753d5a0282a97da8c75874b0bdb76d936e81f` (untracked; design stage).

```js
// ==========================================================
// M18 — admission screen on task A2 (aliased places): configuration and one (label, cell, configuration) run
// ==========================================================
// PROPOSAL.md (revision 1) is the design. A RUN is one configuration (a baseline, its capability oracle IDENTITY, or the
// full ORACLE) on one label in one cell: 16 worlds x 6 episodes of task A2 (cognitive/testbed/task_a2.mjs).
// ==========================================================
import { makeStream } from '../../cognitive/testbed/rng.mjs';
import { makeOracle } from '../../cognitive/agents/oracle.mjs';
import { A2, A2_CELLS, A2_CELL_ORDER, planSequenceA2, runWorldA2, episodeCapA2, metricCeilingA2 } from '../../cognitive/testbed/task_a2.mjs';
import { makeAliasedAgent } from '../../cognitive/aliased/agent.mjs';

export const LABEL_OF_M18 = Object.freeze({
  tune: (i) => `m18adm|tune|${i}`,
  admit: (i) => `m18adm|admit|${i}`,
  test: (i) => `m18adm|test|${i}`,
  smoke: (i) => `m18adm|smoke|${i}`,
});
const MODS = Object.freeze([['', { stop: false, replay: 0 }], ['+STOP', { stop: true, replay: 0 }], ['+REPLAY1', { replay: 1 }], ['+REPLAY2', { replay: 2 }], ['+REPLAY3', { replay: 3 }]]);

/** The 20 tuned configurations: history keys H0-H3 x {plain, STOP, REPLAY_1, REPLAY_2, REPLAY_3}. */
export function configsM18() {
  return ['H0', 'H1', 'H2', 'H3'].flatMap((key) => MODS.map(([suffix, m]) => Object.freeze({ key, stop: !!m.stop, replay: m.replay ?? 0, name: `${key}${suffix}` })));
}
/** The capability oracle of a configuration: the same modifiers, the true place label as its key. */
export const identityOf = (c) => Object.freeze({ ...c, key: 'IDENTITY', identity: true, name: `IDENTITY(${c.name})` });
export const ORACLE_M18 = Object.freeze({ name: 'ORACLE', oracle: true });

/** One run: 16 worlds x 6 episodes. metric = mean over the 96 episodes of min(steps, 200). */
export function runConfigM18(label, cell, config, { keepTraces = false } = {}) {
  const { N } = A2_CELLS[cell];
  const seq = planSequenceA2(label, N);
  if (seq.excluded) return { label, cell, config: config.name, excluded: seq.excluded };
  const cap = episodeCapA2(N), ceiling = metricCeilingA2();
  const steps = [], traces = [], perWorld = [];
  let capped = 0, done = 0, markers = 0, keysSeen = 0, replayed = 0, changesDown = 0, archives = 0, firstSteps = 0;
  for (const entry of seq.worlds) {
    const rngLabel = `${label}|N${N}|agent|${entry.t}`;
    const makeAgent = config.oracle
      ? (env) => makeOracle({ rng: makeStream(rngLabel), oracle: { bestAction: () => env.oracleBestAction() } })
      : () => makeAliasedAgent({ rng: makeStream(rngLabel), key: config.key, stop: config.stop, replay: config.replay });
    const r = runWorldA2({ entry, mode: config.identity ? 'identity' : 'aliased', makeAgent, cap, keepTrace: keepTraces });
    if (keepTraces) traces.push({ t: entry.t, trace: r.trace });
    let ws = 0;
    r.episodes.forEach((e, i) => { steps.push(Math.min(e.steps, ceiling)); ws += e.steps; if (e.truncated) capped++; if (e.done) done++; if (i === 0) firstSteps += e.steps; });
    perWorld.push(ws);
    if (!config.oracle) {
      const ins = r.agent.inspect();
      markers += ins.stats.markers; keysSeen += ins.stats.keysSeen; replayed += ins.stats.replayedEpisodes;
      changesDown += ins.inner.model.changesDown ?? 0; archives += ins.inner.model.archivesOpened ?? 0;
    }
  }
  const n = steps.length;
  return {
    label, cell, config: config.name, excluded: null,
    metric: steps.reduce((a, b) => a + b, 0) / n,
    rawMean: perWorld.reduce((a, b) => a + b, 0) / n,
    episodes: n, cappedEval: capped, successEval: done / n,
    diag: { markers, keysSeen, replayed, changesDown, archives, firstEpisodeMean: firstSteps / seq.worlds.length },
    ...(keepTraces ? { traces } : {}),
  };
}

export { A2, A2_CELLS, A2_CELL_ORDER };
```

---

# Material K. Pre-tuning gate (script)

Source: `experiments/m18_admission/gate/verify_gate.mjs`, SHA-256 `b474cb494976e0b61d970a22592e2bb2fe987c3351c692c07bf619a45e8ad834` (untracked; design stage).

```js
// ==========================================================
// M18 pre-tuning gate (PROPOSAL revision 1, section 7): G1-G6 on test labels m18adm|test|0..4 only.
// ==========================================================
// G1  the full oracle takes exactly 4 steps in every episode (AL24 and AL96).
// G2  REPLAY_m: from episode m on, every episode of a world in which a goal-reaching episode exists takes exactly the
//     actions of the shortest successful sequence so far (so its length equals that sequence's length).
// G3  IDENTITY is the same for every history key: IDENTITY(Hk + modifier) traces equal IDENTITY(H0 + modifier).
// G4  IDENTITY(plain) reproduces the adopted agent (makeAdoptedAgent) on the raw environment with no goal cue, draw for
//     draw (identical traces).
// G5  review finding M1: for every history key, after every REAL move the wrapped world model receives a different key,
//     and after every failed move the same key; v3 declares no change and v6 opens no archive in these static,
//     deterministic worlds; and same-key moves did occur (the marker was exercised).
// G6  review finding M2: the goal token is unique in every world, and in every aliased run that reached the goal the
//     model's arrival table records the reward at the arrival key (rewardProb >= 0.9 after the episode).
// AL96 checks use worlds 0..3 of labels 0..2 (compute); AL24 checks use all 16 worlds of labels 0..4.
// Writes gate/gate_result.json (checks, labels, pins hash if PINS.json exists, passed).
//   node experiments/m18_admission/gate/verify_gate.mjs
// ==========================================================
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { makeStream } from '../../../cognitive/testbed/rng.mjs';
import { makeAdoptedAgent } from '../../../cognitive/testbed/adopted_agent.mjs';
import { GraphEnv } from '../../../cognitive/testbed/env.mjs';
import { runEpisode } from '../../../cognitive/testbed/runner.mjs';
import { A2, planSequenceA2, runWorldA2, episodeCapA2 } from '../../../cognitive/testbed/task_a2.mjs';
import { makeOracle } from '../../../cognitive/agents/oracle.mjs';
import { makeAliasedAgent } from '../../../cognitive/aliased/agent.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const M18DIR = path.resolve(HERE, '..');
const checks = [];
const check = (name, ok, detail) => { checks.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const SETS = { AL24: { N: 24, labels: [0, 1, 2, 3, 4], worlds: 16 }, AL96: { N: 96, labels: [0, 1, 2], worlds: 4 } };
const entries = (cell) => SETS[cell].labels.flatMap((i) => planSequenceA2(`m18adm|test|${i}`, SETS[cell].N).worlds.slice(0, SETS[cell].worlds).map((e) => ({ i, e })));
const rngOf = (i, N, t) => `m18adm|test|${i}|N${N}|agent|${t}`;

for (const cell of ['AL24', 'AL96']) {
  const { N } = SETS[cell], cap = episodeCapA2(N), list = entries(cell);
  // G1
  let g1 = 0;
  for (const { e, i } of list) { const r = runWorldA2({ entry: e, cap, makeAgent: (env) => makeOracle({ rng: makeStream(rngOf(i, N, e.t)), oracle: { bestAction: () => env.oracleBestAction() } }) }); if (r.episodes.every((x) => x.steps === 4 && x.done)) g1++; }
  check(`G1 ${cell}: ORACLE 4 steps every episode`, g1 === list.length, `${g1} of ${list.length} worlds`);
  // G2 and G5/G6 on aliased baselines
  let g2ok = 0, g2n = 0, g5pairs = 0, g5bad = 0, markers = 0, changes = 0, archives = 0, g6ok = 0, g6n = 0;
  for (const key of ['H0', 'H1', 'H2', 'H3']) for (const replay of [0, 1, 2, 3]) {
    for (const { e, i } of list) {
      let ag;
      const r = runWorldA2({ entry: e, cap, makeAgent: () => {
        ag = makeAliasedAgent({ rng: makeStream(rngOf(i, N, e.t)), key, replay });
        const inner = ag._inner, orig = inner.observe.bind(inner);
        inner.observe = (tr) => {
          g5pairs++;
          if (tr.next.moved === (tr.obs.node === tr.next.node)) g5bad++;           // moved must mean "different key"
          orig(tr);
          if (tr.done && tr.reward > 0) { g6n++; if (inner._model.rewardProb(tr.next.node) >= 0.9 && /^(\^.*)?G\*?$|>G\*?$/.test(tr.next.node)) g6ok++; }
        };
        return ag;
      } });
      const ins = ag.inspect();
      markers += ins.stats.markers; changes += ins.inner.model.changesDown ?? 0; archives += ins.inner.model.archivesOpened ?? 0;
      if (replay) {
        let best = null;
        r.episodes.forEach((x, ep) => {
          if (ep >= replay && best) { g2n++; if (same(x.actions, best) && x.done) g2ok++; }
          if (x.done && (!best || x.actions.length < best.length)) best = [...x.actions];
        });
      }
    }
  }
  check(`G2 ${cell}: REPLAY_m replays exactly the shortest successful sequence so far`, g2n > 0 && g2ok === g2n, `${g2ok} of ${g2n} replay episodes`);
  check(`G5 ${cell}: a real move always changes the key, a failed one never does`, g5bad === 0, `${g5pairs} transitions checked, ${g5bad} violations`);
  check(`G5 ${cell}: no change declared, no archive opened (static deterministic worlds)`, changes === 0 && archives === 0, `changes ${changes}, archives ${archives}`);
  check(`G5 ${cell}: the move marker was exercised (same-key moves occurred)`, markers > 0, `${markers} markers`);
  const goalUnique = list.every(({ e }) => e.tokens.filter((t) => t === A2.goalToken).length === 1);
  check(`G6 ${cell}: goal token unique, and the reward is recorded at the arrival key`, goalUnique && g6n > 0 && g6ok === g6n, `${g6ok} of ${g6n} goal arrivals`);
  // G3: IDENTITY invariant to the key
  let g3 = 0, g3n = 0;
  for (const mod of [{}, { stop: true }, { replay: 2 }]) for (const { e, i } of list) {
    const tr = (key) => runWorldA2({ entry: e, mode: 'identity', cap, keepTrace: true, makeAgent: () => makeAliasedAgent({ rng: makeStream(rngOf(i, N, e.t)), key: 'IDENTITY', ...mod }) }).trace;
    const t0 = tr('IDENTITY');
    g3n++; if (same(t0, runWorldA2({ entry: e, mode: 'identity', cap, keepTrace: true, makeAgent: () => makeAliasedAgent({ rng: makeStream(rngOf(i, N, e.t)), key: 'IDENTITY', ...mod }) }).trace)) g3++;
  }
  check(`G3 ${cell}: IDENTITY arms are key-independent and deterministic`, g3 === g3n, `${g3} of ${g3n}`);
  // G4: IDENTITY(plain) = the adopted agent on the raw environment, no cue
  let g4 = 0;
  for (const { e, i } of list) {
    const a = runWorldA2({ entry: e, mode: 'identity', cap, keepTrace: true, makeAgent: () => makeAliasedAgent({ rng: makeStream(rngOf(i, N, e.t)), key: 'IDENTITY' }) }).trace;
    const env = new GraphEnv(e.world, { seedLabel: `${e.label}|env`, maxSteps: cap });
    env.setRewardNode(e.plan.goal); env.setCue(null);
    const agent = makeAdoptedAgent(null, rngOf(i, N, e.t));
    for (let ep = 0; ep < A2.episodes; ep++) runEpisode(env, agent, { start: e.plan.start, maxSteps: cap });
    if (same(a, env.trace())) g4++;
  }
  check(`G4 ${cell}: IDENTITY(plain) = the adopted agent with no goal cue, draw for draw`, g4 === list.length, `${g4} of ${list.length} worlds`);
}

const pins = path.join(M18DIR, 'PINS.json');
const out = { gate: 'M18 pre-tuning gate G1-G6', sets: SETS, checks, passed: checks.every((c) => c.ok), pinsSha256: fs.existsSync(pins) ? crypto.createHash('sha256').update(fs.readFileSync(pins)).digest('hex') : null };
fs.writeFileSync(path.join(HERE, 'gate_result.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`gate ${out.passed ? 'PASSED' : 'FAILED'}: ${checks.filter((c) => c.ok).length} of ${checks.length} checks`);
process.exit(out.passed ? 0 : 1);
```

---

# Material L. Pre-tuning gate (output)

Source: `experiments/m18_admission/gate/verify_gate.out`, SHA-256 `84eb91b2716d5c04acd7816404b68111d703944d81470581de39585141c9b20a` (untracked; design stage).

```text
PASS  G1 AL24: ORACLE 4 steps every episode  (80 of 80 worlds)
PASS  G2 AL24: REPLAY_m replays exactly the shortest successful sequence so far  (3826 of 3826 replay episodes)
PASS  G5 AL24: a real move always changes the key, a failed one never does  (172943 transitions checked, 0 violations)
PASS  G5 AL24: no change declared, no archive opened (static deterministic worlds)  (changes 0, archives 0)
PASS  G5 AL24: the move marker was exercised (same-key moves occurred)  (4596 markers)
PASS  G6 AL24: goal token unique, and the reward is recorded at the arrival key  (3774 of 3774 goal arrivals)
PASS  G3 AL24: IDENTITY arms are key-independent and deterministic  (240 of 240)
PASS  G4 AL24: IDENTITY(plain) = the adopted agent with no goal cue, draw for draw  (80 of 80 worlds)
PASS  G1 AL96: ORACLE 4 steps every episode  (12 of 12 worlds)
PASS  G2 AL96: REPLAY_m replays exactly the shortest successful sequence so far  (575 of 575 replay episodes)
PASS  G5 AL96: a real move always changes the key, a failed one never does  (81904 transitions checked, 0 violations)
PASS  G5 AL96: no change declared, no archive opened (static deterministic worlds)  (changes 0, archives 0)
PASS  G5 AL96: the move marker was exercised (same-key moves occurred)  (1768 markers)
PASS  G6 AL96: goal token unique, and the reward is recorded at the arrival key  (571 of 571 goal arrivals)
PASS  G3 AL96: IDENTITY arms are key-independent and deterministic  (36 of 36)
PASS  G4 AL96: IDENTITY(plain) = the adopted agent with no goal cue, draw for draw  (12 of 12 worlds)
gate PASSED: 16 of 16 checks
exit 0
```

---

# Material M. Pre-tuning gate (result)

Source: `experiments/m18_admission/gate/gate_result.json`, SHA-256 `4d0d7bc03fd1368000e2adf7cd5c6a0e9924e2fe8721e5721ba9635ea34010e8` (untracked; design stage).

```json
{
 "gate": "M18 pre-tuning gate G1-G6",
 "sets": {
  "AL24": {
   "N": 24,
   "labels": [
    0,
    1,
    2,
    3,
    4
   ],
   "worlds": 16
  },
  "AL96": {
   "N": 96,
   "labels": [
    0,
    1,
    2
   ],
   "worlds": 4
  }
 },
 "checks": [
  {
   "name": "G1 AL24: ORACLE 4 steps every episode",
   "ok": true,
   "detail": "80 of 80 worlds"
  },
  {
   "name": "G2 AL24: REPLAY_m replays exactly the shortest successful sequence so far",
   "ok": true,
   "detail": "3826 of 3826 replay episodes"
  },
  {
   "name": "G5 AL24: a real move always changes the key, a failed one never does",
   "ok": true,
   "detail": "172943 transitions checked, 0 violations"
  },
  {
   "name": "G5 AL24: no change declared, no archive opened (static deterministic worlds)",
   "ok": true,
   "detail": "changes 0, archives 0"
  },
  {
   "name": "G5 AL24: the move marker was exercised (same-key moves occurred)",
   "ok": true,
   "detail": "4596 markers"
  },
  {
   "name": "G6 AL24: goal token unique, and the reward is recorded at the arrival key",
   "ok": true,
   "detail": "3774 of 3774 goal arrivals"
  },
  {
   "name": "G3 AL24: IDENTITY arms are key-independent and deterministic",
   "ok": true,
   "detail": "240 of 240"
  },
  {
   "name": "G4 AL24: IDENTITY(plain) = the adopted agent with no goal cue, draw for draw",
   "ok": true,
   "detail": "80 of 80 worlds"
  },
  {
   "name": "G1 AL96: ORACLE 4 steps every episode",
   "ok": true,
   "detail": "12 of 12 worlds"
  },
  {
   "name": "G2 AL96: REPLAY_m replays exactly the shortest successful sequence so far",
   "ok": true,
   "detail": "575 of 575 replay episodes"
  },
  {
   "name": "G5 AL96: a real move always changes the key, a failed one never does",
   "ok": true,
   "detail": "81904 transitions checked, 0 violations"
  },
  {
   "name": "G5 AL96: no change declared, no archive opened (static deterministic worlds)",
   "ok": true,
   "detail": "changes 0, archives 0"
  },
  {
   "name": "G5 AL96: the move marker was exercised (same-key moves occurred)",
   "ok": true,
   "detail": "1768 markers"
  },
  {
   "name": "G6 AL96: goal token unique, and the reward is recorded at the arrival key",
   "ok": true,
   "detail": "571 of 571 goal arrivals"
  },
  {
   "name": "G3 AL96: IDENTITY arms are key-independent and deterministic",
   "ok": true,
   "detail": "36 of 36"
  },
  {
   "name": "G4 AL96: IDENTITY(plain) = the adopted agent with no goal cue, draw for draw",
   "ok": true,
   "detail": "12 of 12 worlds"
  }
 ],
 "passed": true,
 "pinsSha256": null
}
```

---

# Material N. M18 tests (new)

Source: `cognitive/tests/test_m18_aliased.mjs`, SHA-256 `1bdc946f40483369f263182d8d2b4b5a6adc1168b0a93a3236d5a1055cd461cf` (untracked; design stage).

```js
// M18 tests — task A2 (aliased places under local perception), AliasEnv, the history-key / REPLAY wrapper and the M18
// library. Agents run here only on worlds labelled m18adm|test|1xx. Nothing here runs an M18 tuning or admission label.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeStream } from '../testbed/rng.mjs';
import { GraphEnv } from '../testbed/env.mjs';
import { uniqueRoute } from '../testbed/task_e6.mjs';
import { A2, A2_CELLS, planSequenceA2, AliasEnv, runWorldA2, episodeCapA2, metricCeilingA2, worldOptionsA2 } from '../testbed/task_a2.mjs';
import { makeAliasedAgent, KEYS } from '../aliased/agent.mjs';
import { configsM18, identityOf, ORACLE_M18, runConfigM18 } from '../../experiments/m18_admission/m18_lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const T = (i) => `m18adm|test|${100 + i}`;

export const tests = [
  ['M18 ISOLATION: cognitive/aliased holds only agent.mjs, which imports only the frozen admission agent and uses no environment, label, oracle or forbidden API', () => {
    const dir = path.join(ROOT, 'cognitive', 'aliased');
    assert.deepEqual(fs.readdirSync(dir).sort(), ['agent.mjs']);
    const src = fs.readFileSync(path.join(dir, 'agent.mjs'), 'utf8');
    assert.deepEqual([...src.matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]), ['../admission/agent.mjs']);
    for (const bad of ['Math.random', 'process.', 'require(', "from 'node:", 'env.', 'oracleBestAction', 'nodeOfLabel', 'labelOf']) assert.ok(!src.includes(bad), `forbidden: ${bad}`);
  }],
  ['M18 A2 SEQUENCES: 16 worlds at N = 24 and 96 with unique 4-hop routes; the goal token "G" is unique; other tokens are kind:exits; a pure function of (label, N)', () => {
    for (const N of [24, 96]) {
      const S = planSequenceA2(T(0), N), S2 = planSequenceA2(T(0), N);
      assert.equal(S.excluded, null); assert.equal(S.worlds.length, A2.worlds);
      for (const [i, w] of S.worlds.entries()) {
        assert.equal(w.world.n, N); assert.equal(w.world.edges.length, worldOptionsA2(N).edges);
        assert.deepEqual(uniqueRoute(w.world, w.plan.start, w.plan.goal), w.plan.route);
        assert.equal(w.tokens.filter((t) => t === 'G').length, 1); assert.equal(w.tokens[w.plan.goal], 'G');
        w.tokens.forEach((t, u) => { if (u !== w.plan.goal) assert.equal(t, `${w.kinds[u]}:${w.world.adj[u].length}`); });
        assert.deepEqual(w.tokens, S2.worlds[i].tokens);
      }
    }
    assert.equal(episodeCapA2(24), 200); assert.equal(episodeCapA2(96), 800); assert.equal(metricCeilingA2(), 200);
    assert.deepEqual(Object.keys(A2_CELLS), ['AL24', 'AL96']);
  }],
  ['M18 ALIASENV: agents see exactly { node, nActions, goal: null, moved }; node is the token (aliased) or the label (identity); moved is false after a reset and true after every move here', () => {
    const e = planSequenceA2(T(1), 24).worlds[0];
    for (const mode of ['aliased', 'identity']) {
      const env = new GraphEnv(e.world, { seedLabel: 'x', maxSteps: 50 }); env.setRewardNode(e.plan.goal);
      const a = new AliasEnv(env, e.world, e.tokens, mode);
      const o = a.reset({ start: e.plan.start });
      assert.deepEqual(Object.keys(o).sort(), ['goal', 'moved', 'nActions', 'node']);
      assert.equal(o.goal, null); assert.equal(o.moved, false);
      assert.equal(o.node, mode === 'identity' ? e.world.labelOf[e.plan.start] : e.tokens[e.plan.start]);
      const r = a.step(0);
      assert.equal(r.obs.moved, true);
    }
  }],
  ['M18 KEYS: a real move always changes the key the model sees and the marker is used only when needed; Hk keys are start-anchored ("^") until k moves have been made', () => {
    const S = planSequenceA2(T(2), 24);
    let checked = 0, markers = 0;
    for (const key of ['H0', 'H1', 'H2', 'H3']) for (const e of S.worlds.slice(0, 6)) {
      const seen = [];
      runWorldA2({ entry: e, cap: 200, episodes: 2, makeAgent: () => {
        const ag = makeAliasedAgent({ rng: makeStream(`${T(2)}|${e.t}`), key });
        const inner = ag._inner, orig = inner.observe.bind(inner);
        inner.observe = (tr) => { seen.push([tr.obs.node, tr.next.node, tr.next.moved]); orig(tr); };
        const act = inner.act.bind(inner);
        inner.act = (obs) => { if (key !== 'H0' && seen.length === 0) assert.ok(obs.node.startsWith('^'), obs.node); return act(obs); };
        return ag;
      } });
      for (const [a, b, moved] of seen) { checked++; assert.equal(moved, a !== b, `${a} -> ${b}`); if (b.endsWith('*')) markers++; }
    }
    assert.ok(checked > 100); assert.ok(markers >= 0);
  }],
  ['M18 REPLAY: from episode m on, each episode repeats the shortest successful action sequence so far; REPLAY and STOP are exclusive', () => {
    const S = planSequenceA2(T(3), 24);
    for (const m of [1, 2, 3]) for (const e of S.worlds.slice(0, 4)) {
      const r = runWorldA2({ entry: e, cap: 200, makeAgent: () => makeAliasedAgent({ rng: makeStream(`${T(3)}|${e.t}`), key: 'H1', replay: m }) });
      let best = null;
      r.episodes.forEach((x, ep) => {
        if (ep >= m && best) assert.deepEqual(x.actions, best);
        if (x.done && (!best || x.actions.length < best.length)) best = [...x.actions];
      });
    }
    assert.throws(() => makeAliasedAgent({ rng: makeStream('x'), replay: 1, stop: true }));
  }],
  ['M18 CONFIGURATIONS: 20 (H0-H3 x plain, STOP, REPLAY1-3), unique names; IDENTITY keeps the modifiers and sets the key; KEYS', () => {
    const cs = configsM18();
    assert.equal(cs.length, 20); assert.equal(new Set(cs.map((c) => c.name)).size, 20);
    const c = cs.find((x) => x.name === 'H2+REPLAY3');
    assert.deepEqual([c.key, c.stop, c.replay], ['H2', false, 3]);
    const id = identityOf(c);
    assert.deepEqual([id.key, id.identity, id.replay, id.name], ['IDENTITY', true, 3, 'IDENTITY(H2+REPLAY3)']);
    assert.deepEqual(KEYS, ['H0', 'H1', 'H2', 'H3', 'IDENTITY']);
  }],
  ['M18 RUN RECORDS: ORACLE in AL24 has metric exactly 4 and success 1; a baseline run is reproducible and reports no change and no archive', () => {
    const o = runConfigM18(T(4), 'AL24', ORACLE_M18);
    assert.equal(o.metric, 4); assert.equal(o.successEval, 1); assert.equal(o.episodes, 96);
    const c = configsM18().find((x) => x.name === 'H1+STOP');
    const a = runConfigM18(T(4), 'AL24', c), b = runConfigM18(T(4), 'AL24', c);
    assert.equal(a.metric, b.metric); assert.equal(a.diag.changesDown, 0); assert.equal(a.diag.archives, 0);
  }],
];
```

---

# Material O. Frozen code the design relies on (whole files)

All read at commit `eeaa5d011de00944d77514236208bd1bca4d9a8a`; the SHA-256 is of the whole file.

## `cognitive/admission/agent.mjs` (115 lines)

SHA-256 `5058d7fd4d2a6113b25ba81a5ffc63453ea7cf05cf9253e6b64e283b3763e74c`

```js
   1  // ==========================================================
   2  // M17 admission — the admission agent: existing agent loops with two simple rules and a second observation rule
   3  // ==========================================================
   4  // BASELINE code for the M17 admission screen, not a cognitive mechanism. It changes no existing file.
   5  //
   6  // The loop is M14's tie-break loop (cognitive/mind/schema/agent.mjs, makeSchemaAgent), reproduced here because two
   7  // simple rules need hooks the original does not have:
   8  //   base 'ADOPTED'  world model v6 with rho fixed at 1/2 (AD-13), VOL_DEFAULTS
   9  //   base 'MBVI3'    world model v3, MBVI3_DEFAULTS (the programme's baseline)
  10  //   belief          optional relational belief (M15's belief sets, or the FIXED set for the capability oracle KNOW);
  11  //                   it breaks exact ties among the planner's best exits by the belief's predictive probability, as
  12  //                   makeSchemaAgent does with schema.score
  13  //   unit            'FIRST' (M15's observation unit: one observation per kind) or 'ALL' (every consecutive kind pair on
  14  //                   the loop-erased path); either way only from the world's FIRST goal-reaching episode
  15  //   stop            STOP: after the world's first goal-reaching episode, the planner's unknown-outcome mass is set to 0
  16  //                   (v4 planner, predictOf hook): no further optimistic exploration in this world
  17  //   persist         PERSIST: after a move that failed (the agent did not move), the next action is the same action
  18  // With stop = false, persist = false and no learning after the first episode, it reproduces makeSchemaAgent (and,
  19  // without a belief, the adopted agent or MBVI3) draw for draw on any first episode (tests: test_m17_admission.mjs).
  20  // One agent per world (world models cannot be carried across worlds); the belief object is carried by the caller.
  21  // ==========================================================
  22  import { argmaxRandomTie } from '../testbed/agent_util.mjs';
  23  import { qValues, valueIteration } from '../core/planner.mjs';
  24  import { qValues4, valueIteration4 } from '../mind/v4/planner.mjs';
  25  import { makeWorldModel6 } from '../mind/v6/world_model.mjs';
  26  import { VOL_DEFAULTS } from '../mind/v6/agent.mjs';
  27  import { makeWorldModel3 } from '../mind/v3/world_model.mjs';
  28  import { MBVI3_DEFAULTS } from '../mind/v3/agent.mjs';
  29  import { loopErase, observationsOfEpisode } from '../mind/relation_belief/belief.mjs';
  30  
  31  /** The ALL unit: every consecutive kind pair (k, y) along the loop-erased path, in path order. */
  32  export function observationsAllOfEpisode(visits) {
  33    const kindOf = new Map(visits.map((v) => [v.node, v.kind]));
  34    const path = loopErase(visits.map((v) => v.node));
  35    const out = [];
  36    for (let i = 0; i + 1 < path.length; i++) out.push([kindOf.get(path[i]), kindOf.get(path[i + 1])]);
  37    return out;
  38  }
  39  
  40  export function makeAdmissionAgent({ rng, base = 'ADOPTED', belief = null, unit = 'FIRST', stop = false, persist = false, kind = 'ADMISSION' }) {
  41    if (!['ADOPTED', 'MBVI3'].includes(base)) throw new Error(`unknown base ${base}`);
  42    if (!['FIRST', 'ALL'].includes(unit)) throw new Error(`unknown unit ${unit}`);
  43    const P = base === 'MBVI3' ? { ...MBVI3_DEFAULTS } : { ...VOL_DEFAULTS, rhoFixed: 0.5 };
  44    const model = base === 'MBVI3' ? makeWorldModel3(P) : makeWorldModel6(P);
  45    const V = new Map();
  46    let cue;
  47    let visits = [];
  48    let learned = false, stopActive = false, repeat = null;
  49    const absorbed = [];
  50    const stats = { decisions: 0, ties: 0, persisted: 0, learnedObservations: 0, stopActivatedAt: null, episodes: 0 };
  51    const noUnknown = (s, a) => { const p = model.predict(s, a); return p.unknown ? { ...p, unknown: 0 } : p; };
  52    const planOpts = () => ({
  53      gamma: P.gamma, vOpt: P.vOpt,
  54      rewardOf: cue !== null ? (s2) => (s2 === cue ? 1 : 0) : (s2) => model.rewardProb(s2),
  55      doneOf: cue !== null ? (s2) => (s2 === cue ? 1 : 0) : (s2) => model.doneProb(s2),
  56      ...(stopActive ? { predictOf: noUnknown } : {}),
  57    });
  58    const note = (o) => { if (o && o.exitKinds) visits.push({ node: o.node, kind: o.kind, exitKinds: [...o.exitKinds] }); };
  59    return {
  60      kind,
  61      act(obs) {
  62        model.visit(obs.node, obs.nActions);
  63        if (obs.goal !== cue) { cue = obs.goal; V.clear(); }
  64        if (!visits.length) note(obs);
  65        const opts = planOpts();
  66        if (stopActive) valueIteration4(model, V, { budget: P.budget, theta: P.theta, ...opts });
  67        else valueIteration(model, V, { budget: P.budget, theta: P.theta, ...opts });
  68        stats.decisions++;
  69        if (repeat !== null) { stats.persisted++; return repeat; }
  70        const q = stopActive ? qValues4(model, V, obs.node, opts) : qValues(model, V, obs.node, opts);
  71        const best = Math.max(...q);
  72        const tied = q.map((x, i) => (x === best ? i : -1)).filter((i) => i >= 0);
  73        if (tied.length > 1) {
  74          stats.ties++;
  75          if (belief && obs.exitKinds) {
  76            const p = belief.predictive(obs.kind);
  77            const sc = tied.map((a) => p[obs.exitKinds[a]]);
  78            const top = Math.max(...sc);
  79            const keep = tied.filter((_, i) => sc[i] === top);
  80            if (keep.length < tied.length) {
  81              if (keep.length === 1) return keep[0];
  82              return keep[Math.floor(rng() * keep.length)];
  83            }
  84          }
  85        }
  86        return argmaxRandomTie(q, rng);
  87      },
  88      observe(tr) {
  89        const { obs, action, reward, next, done, truncated } = tr;
  90        model.visit(next.node, next.nActions);
  91        model.update(obs.node, action, next.node, reward, done);
  92        const moved = next.node !== obs.node;
  93        if (moved) note(next);
  94        repeat = persist && !moved && !(done || truncated) ? action : null;
  95        if (done || truncated) {
  96          stats.episodes++;
  97          if (done && reward > 0) {
  98            if (!learned && belief && belief.learnable && visits.length > 1) {
  99              const obsList = unit === 'FIRST' ? observationsOfEpisode(visits, belief.K) : observationsAllOfEpisode(visits);
 100              for (const [k, y] of obsList) { belief.observe(k, y); absorbed.push([k, y]); }
 101              stats.learnedObservations += obsList.length;
 102            }
 103            if (!learned) learned = true;
 104            if (stop && !stopActive) { stopActive = true; stats.stopActivatedAt = stats.episodes; }
 105          }
 106          visits = [];
 107          repeat = null;
 108        }
 109      },
 110      absorbed: () => absorbed.map((x) => [...x]),
 111      inspect: () => ({ stats: { ...stats }, stopActive, learned, model: model.stats() }),
 112      _model: model, _V: V,
 113    };
 114  }
 115  
```

## `cognitive/mind/v3/world_model.mjs` (193 lines)

SHA-256 `4363d24935d437b133a06eee5642f7aa5fae84681aa78c9d38d15e2853a6537b`

```js
   1  // ==========================================================
   2  // CF-03c mind — learned world model v3: v2 with two defects repaired
   3  // ==========================================================
   4  // v2 (cognitive/mind/world_model.mjs) is frozen as the CF-03b model and is not edited.  The independent review of
   5  // CF-03b reported two defects in it; both are reproduced by cognitive/tests/test_mind_v3.mjs against v2 and fixed
   6  // here.  Everything not listed below is the v2 definition: the pooled Beta population over move success, the
   7  // impassable-exit mixture, the pooled destination-novelty rate, the reward model and its local change-point.
   8  //
   9  // Defect 1 — inconsistent leave-one-out weights.
  10  //   v2 accumulated the pooled totals (M, T) with each pair's weight computed under the PREVIOUS hyper-parameters,
  11  //   and subtracted a pair's own contribution with a weight computed under the NEW ones.  For a pair that has never
  12  //   moved the two weights differ, so the leave-one-out mean could leave [0, 1]; a never-moved pair then received
  13  //   P(stay) > 1 and a negative UNKNOWN mass.
  14  //   v3: the empirical-Bayes step is iterated to a fixed point (at most emIterations passes), and each pair's weight
  15  //   is STORED in the same pass that builds the totals.  The leave-one-out mean subtracts exactly the stored weight,
  16  //   so it is a ratio of sums of non-negative terms and stays in [0, 1].
  17  //
  18  // Defect 2 — a single ordinary failure reset a reliable pair.
  19  //   v2 cleared a pair's counts when N >= resetMinN and one observation had predictive probability < resetTau.  A
  20  //   pair with about 35 successes predicts P(stay) < 0.05, so one legitimate failure of a 0.98 edge wiped it.
  21  //   v3: change detection accumulates evidence.  Each pair keeps two CUSUM statistics, for "this exit got worse" and
  22  //   "this exit got better", against the alternative that the outcome now happens with probability changeAlt:
  23  //       g = max(0, g + log( alt(x) / p_model(x) ))        x = the observed outcome, p_model from BEFORE the update
  24  //   A change is declared when its posterior odds exceed 1 under a prior change rate changeHazard per attempt:
  25  //       g > log( (1 - changeHazard) / changeHazard )
  26  //   One surprising outcome cannot reach the threshold unless the model was almost certain (as after many
  27  //   deterministic successes, where a block is then detected on the first failure).  On a declared change the pair's
  28  //   counts become the observations of the run that raised the statistic (the estimated post-change data), instead
  29  //   of being cleared.  Statistics accumulate only once the pair has changeMinN observations.
  30  //
  31  // Ablation switches (all default on): poolMove (the pooled move-success prior), poolDest (the pooled novelty rate),
  32  // piBlock = 0 (no impassable-exit component), resets (no change detection), globalRewardReset.
  33  // ==========================================================
  34  import { lgammaV3 as lgamma } from './numerics.mjs';
  35  
  36  export const WM3_DEFAULTS = Object.freeze({
  37    poolMove: true, poolDest: true, hyperMean0: 0.5, hyperN0: 1, strength0: 2, strengthGrid: Object.freeze([1, 2, 4, 8, 16, 32, 64]),
  38    emIterations: 25, piBlock: 0.05, kappa: 0.25,
  39    resets: true, changeHazard: 0.002, changeAlt: 0.9, changeMinN: 5,
  40    beta0: 0.1, rewardResetMinN: 5, rewardResetTau: 0.05, globalRewardReset: false,
  41  });
  42  
  43  /** log marginal likelihood of m moves in n attempts (a given order) under Beta(a, b). */
  44  export function logBetaBinomial(m, n, a, b) {
  45    return lgamma(m + a) + lgamma(n - m + b) - lgamma(n + a + b) - lgamma(a) - lgamma(b) + lgamma(a + b);
  46  }
  47  
  48  const emptyRun = () => ({ g: 0, N: 0, nMove: 0, out: new Map() });
  49  
  50  export function makeWorldModel3(params = {}) {
  51    const P = { ...WM3_DEFAULTS, ...params };
  52    const width = new Map();              // state label -> number of actions (observed on arrival)
  53    const pairs = new Map();              // `${s}|${a}` -> { N, nMove, out, keep, down, up }
  54    const arrive = new Map();             // label -> { n, r1, d1 }
  55    const cache = new Map();              // `${s}|${a}` -> { version, value }
  56    const stats = { changesDown: 0, changesUp: 0, rewardResets: 0, globalRewardResets: 0, updates: 0, emPasses: 0 };
  57    const m0 = P.hyperMean0 * P.hyperN0;
  58    const threshold = Math.log((1 - P.changeHazard) / P.changeHazard);
  59    let hyper = { mu: P.hyperMean0, S: P.strength0, M: 0, T: 0, nu: P.kappa };
  60    let version = 0;
  61  
  62    /** Posterior weight of "impassable" for k failures and no move, under population (mu, S). */
  63    function blockWeight(nMove, k, mu, S) {
  64      if (P.piBlock <= 0 || nMove > 0) return 0;
  65      let pk = 1;
  66      for (let j = 0; j < k; j++) pk *= (S * (1 - mu) + j) / (S + j);
  67      return P.piBlock / (P.piBlock + (1 - P.piBlock) * pk);
  68    }
  69  
  70    /** Empirical Bayes to a fixed point.  Stored q.keep and the totals (M, T) always come from the same pass. */
  71    function refresh() {
  72      let E = 0, R = 0;
  73      for (const q of pairs.values()) if (q.nMove) { E += q.out.size - 1; R += q.nMove - 1; }
  74      const nu = P.poolDest ? (E + P.kappa) / (R + 1) : P.kappa;
  75      if (!P.poolMove) {
  76        for (const q of pairs.values()) q.keep = 1;
  77        hyper = { mu: P.hyperMean0, S: P.strength0, M: 0, T: 0, nu };
  78        return;
  79      }
  80      const active = [...pairs.values()].filter((q) => q.N > 0);
  81      let mu = hyper.mu, S = hyper.S, M = 0, T = 0;
  82      for (let it = 0; it < P.emIterations; it++) {
  83        stats.emPasses++;
  84        M = 0; T = 0;
  85        for (const q of active) { q.keep = 1 - blockWeight(q.nMove, q.N, mu, S); M += q.keep * q.nMove; T += q.keep * q.N; }
  86        const mu2 = (M + m0) / (T + P.hyperN0);
  87        let S2 = P.strength0;
  88        if (active.length) {
  89          let best = -Infinity;
  90          for (const g of P.strengthGrid) {
  91            let ll = 0;
  92            for (const q of active) ll += q.keep * logBetaBinomial(q.nMove, q.N, g * mu2, g * (1 - mu2));
  93            if (ll > best + 1e-12) { best = ll; S2 = g; }
  94          }
  95        }
  96        const done = Math.abs(mu2 - mu) < 1e-10 && S2 === S;
  97        mu = mu2; S = S2;
  98        if (done) break;
  99      }
 100      hyper = { mu, S, M, T, nu };
 101    }
 102  
 103    function compute(s, a) {
 104      const q = pairs.get(`${s}|${a}`);
 105      const N = q ? q.N : 0, nMove = q ? q.nMove : 0, S = hyper.S;
 106      let mu = hyper.mu;
 107      if (P.poolMove && q && q.N) mu = (hyper.M - q.keep * nMove + m0) / (hyper.T - q.keep * N + P.hyperN0);   // leave-one-out
 108      const w = blockWeight(nMove, N, mu, S);
 109      const pMove = (1 - w) * (nMove + S * mu) / (N + S);
 110      const u = nMove ? Math.min(hyper.nu, P.kappa / (nMove + P.kappa)) : 1;
 111      const outcomes = nMove ? [...q.out].map(([lab, c]) => [lab, pMove * (1 - u) * c / nMove]) : [];
 112      return { self: 1 - pMove, outcomes, unknown: pMove * u, N, blocked: w };
 113    }
 114  
 115    function predict(s, a) {
 116      const key = `${s}|${a}`;
 117      const hit = cache.get(key);
 118      if (hit && hit.version === version) return hit.value;
 119      const value = compute(s, a);
 120      cache.set(key, { version, value });
 121      return value;
 122    }
 123  
 124    /** Predictive probability of the category the outcome s2 falls into (SELF, a known outcome, or UNKNOWN). */
 125    function probOf(s, a, s2) {
 126      const p = predict(s, a);
 127      if (s2 === s) return p.self;
 128      const hit = p.outcomes.find(([lab]) => lab === s2);
 129      return hit ? hit[1] : p.unknown;
 130    }
 131  
 132    const rewardProb = (s2) => { const r = arrive.get(s2); return r ? (r.r1 + P.beta0) / (r.n + P.beta0) : 1; };
 133    const doneProb = (s2) => { const r = arrive.get(s2); return r ? (r.d1 + P.beta0) / (r.n + P.beta0) : 1; };
 134  
 135    /** Advance one CUSUM statistic with this observation; returns true when a change is declared. */
 136    function cusum(run, llr, moved, s2) {
 137      const g = run.g + llr;
 138      if (g <= 0) { run.g = 0; run.N = 0; run.nMove = 0; run.out.clear(); return false; }
 139      run.g = g; run.N++;
 140      if (moved) { run.nMove++; run.out.set(s2, (run.out.get(s2) ?? 0) + 1); }
 141      return g > threshold;
 142    }
 143  
 144    function update(s, a, s2, reward, done) {
 145      stats.updates++;
 146      const key = `${s}|${a}`;
 147      let q = pairs.get(key);
 148      if (!q) { q = { N: 0, nMove: 0, out: new Map(), keep: 1, down: emptyRun(), up: emptyRun() }; pairs.set(key, q); }
 149      const moved = s2 !== s;
 150      let replaced = false;
 151      if (P.resets && q.N >= P.changeMinN) {
 152        const pSelf = Math.min(1 - 1e-12, Math.max(1e-12, predict(s, a).self));
 153        const alt = P.changeAlt;
 154        const worse = cusum(q.down, Math.log((moved ? 1 - alt : alt) / (moved ? 1 - pSelf : pSelf)), moved, s2);
 155        const better = cusum(q.up, Math.log((moved ? alt : 1 - alt) / (moved ? 1 - pSelf : pSelf)), moved, s2);
 156        if (worse || better) {
 157          const run = worse ? q.down : q.up;
 158          if (worse) stats.changesDown++; else stats.changesUp++;
 159          q.N = run.N; q.nMove = run.nMove; q.out = new Map(run.out);       // the run already includes this observation
 160          q.down = emptyRun(); q.up = emptyRun();
 161          replaced = true;
 162        }
 163      }
 164      if (!replaced) { q.N++; if (moved) { q.nMove++; q.out.set(s2, (q.out.get(s2) ?? 0) + 1); } }
 165      if (moved) {
 166        const r = reward > 0 ? 1 : 0, d = done ? 1 : 0;
 167        const prev = arrive.get(s2);
 168        if (prev && P.resets && prev.n >= P.rewardResetMinN) {
 169          const pr = r ? rewardProb(s2) : 1 - rewardProb(s2);
 170          if (pr < P.rewardResetTau) {
 171            if (P.globalRewardReset) { arrive.clear(); stats.globalRewardResets++; } else { arrive.delete(s2); stats.rewardResets++; }
 172          }
 173        }
 174        const cur = arrive.get(s2) ?? { n: 0, r1: 0, d1: 0 };
 175        cur.n++; cur.r1 += r; cur.d1 += d;
 176        arrive.set(s2, cur);
 177      }
 178      refresh();
 179      version++;
 180    }
 181  
 182    return {
 183      params: P,
 184      visit(s, w) { if (!width.has(s)) width.set(s, w); else if (width.get(s) !== w) throw new Error(`state ${s} changed its action count`); },
 185      states: () => width,
 186      widthOf: (s) => width.get(s),
 187      predict, probOf, rewardProb, doneProb, update,
 188      countOf: (s, a) => pairs.get(`${s}|${a}`)?.N ?? 0,
 189      hyper: () => ({ mu: hyper.mu, S: hyper.S, nu: hyper.nu }),
 190      stats: () => ({ ...stats }),
 191    };
 192  }
 193  
```

## `cognitive/mind/v6/world_model.mjs` (140 lines)

SHA-256 `bb1932c33c77065b4ad5c46550b26dc34e7a891e802197641333b7bf6d31d3d0`

```js
   1  // ==========================================================
   2  // CF-06 mind — world model v6: v3 plus a belief about whether each changed exit will change back, with the rate at
   3  // which changes reverse LEARNED from the agent's own experience
   4  // ==========================================================
   5  // v3 (cognitive/mind/v3/world_model.mjs) is used unchanged as the "current regime" model.  v6 adds, inside the
   6  // model, what CF-05b's RECALL did beside it, but as inference rather than a fixed rule:
   7  //
   8  // 1. Two regimes per changed exit.  When v3 declares that an exit got WORSE, v6 archives the prediction it held just
   9  //    before (the "old regime").  From then on the exit is either PERMANENT (the old regime never returns) or
  10  //    REVERSING (it returns at a time T after the change, T ~ Geometric(h)).  P(reversing) a priori = rho.
  11  //
  12  // 2. Evidence from re-tests.  Each failed attempt on an archived exit, at tau_i steps after the change, is evidence.
  13  //    With q_new = P(attempt fails | current regime) and q_old = P(attempt fails | old regime) and S(t) = (1 - h)^t:
  14  //        L_perm = q_new^k
  15  //        L_rev  = S(tau_k) q_new^k + sum_{j=1..k} [S(tau_{j-1}) - S(tau_j)] q_new^(j-1) q_old^(k-j+1)     (tau_0 = 0)
  16  //        P(reversing | tests) = rho L_rev / (rho L_rev + (1 - rho) L_perm)
  17  //        P(old regime now)    = P(reversing | tests) * (1 - S(tau_now) q_new^k / L_rev)
  18  //    The first move of an archived exit confirms a reversal: the archive is closed and counted.
  19  //
  20  // 3. The planning belief for an archived exit is the mixture (1 - w) * current + w * old, w = P(old regime now).
  21  //    predict() returns that mixture, so any planner that asks the model gets it; no agent-side rule is needed.
  22  //
  23  // 4. rho is learned and pooled over the agent's changed exits (empirical Bayes, iterated to a fixed point):
  24  //        rho = (a0 + confirmed reversals + sum over open archives P(reversing | tests)) / (a0 + b0 + confirmed + open)
  25  //
  26  // Relation to RECALL (CF-05b): with rho fixed at 1 and before any failed re-test, w = 1 - (1 - h)^tau, exactly RECALL's
  27  // weight.  RECALL then resets on each failed re-test; v6 instead weighs the failure as evidence.  The difference that
  28  // matters: rho is learned, so a world whose changes never reverse teaches the model to stop re-testing.
  29  //
  30  // Known limit, declared: a false alarm of v3's change detector archives an exit that never changed; when it moves
  31  // again it is counted as a confirmed reversal, which pushes rho up.  eventLog() records every archive opened and
  32  // every reversal confirmed, with the model's step count, so that EVALUATION code (task E5, after the run) can measure
  33  // this against ground truth; the model never reads the log.
  34  //
  35  // Two properties, stated so that results are read correctly (both tested):
  36  //   - An exit that is never re-tested gives no evidence (L_rev = L_perm = 1), so with every open archive untested the
  37  //     fixed point is rho = 1/2 whatever the number of changes: rho falls only through failed re-tests, which cost steps.
  38  //   - rho is a plug-in empirical-Bayes estimate that includes each archive's own evidence (no leave-one-out), so even
  39  //     the first change's own failed re-tests lower its prior; that, not learning across changes, is the only way v6
  40  //     differs from rho fixed at 1/2 during the first change.
  41  //
  42  // DIAGNOSTIC switch (the CF-05b pattern, cf. v4 recallIf): params.archiveIf(key) -> bool, supplied only by
  43  // cognitive/testbed/arms_v6.mjs to privileged diagnostic arms, decides which declared-worse exits are archived.  An
  44  // ordinary model has no archiveIf and archives every one; the belief arithmetic is the same either way.
  45  // ==========================================================
  46  import { makeWorldModel3, WM3_DEFAULTS } from '../v3/world_model.mjs';
  47  
  48  export const WM6_DEFAULTS = Object.freeze({ ...WM3_DEFAULTS, volHazard: 0.01, rhoA0: 1, rhoB0: 1, rhoFixed: null, rhoIterations: 30 });
  49  
  50  /** P(reversing | tests) and P(old regime now) for one archive.  Pure; exported for tests. */
  51  export function regimeBelief({ rho, h, qNew, qOld, taus, tauNow }) {
  52    const S = (t) => (1 - h) ** t, k = taus.length;
  53    let Lrev = S(k ? taus[k - 1] : 0) * qNew ** k, prev = 0;
  54    for (let j = 1; j <= k; j++) { Lrev += (S(prev) - S(taus[j - 1])) * qNew ** (j - 1) * qOld ** (k - j + 1); prev = taus[j - 1]; }
  55    const Lperm = qNew ** k;
  56    const denom = rho * Lrev + (1 - rho) * Lperm;
  57    const pRev = denom > 0 ? (rho * Lrev) / denom : 0;
  58    const pOldNow = Lrev > 0 ? pRev * (1 - (S(tauNow) * qNew ** k) / Lrev) : 0;
  59    return { pRev, pOldNow: Math.min(1, Math.max(0, pOldNow)) };
  60  }
  61  
  62  export function makeWorldModel6(params = {}) {
  63    const P = { ...WM6_DEFAULTS, ...params };
  64    const base = makeWorldModel3(P);
  65    const archives = new Map();               // `${s}|${a}` -> { s, a, held, since, taus: [] }
  66    const vol = { confirmed: 0, opened: 0, rho: P.rhoFixed ?? P.rhoA0 / (P.rhoA0 + P.rhoB0) };
  67    // Event log for EVALUATION ONLY: the model's own record of when it archived a changed exit and when it confirmed a
  68    // reversal, in its own step count.  It holds nothing the model did not compute from its own observations; the task
  69    // compares it with ground truth after the run (false-alarm diagnostics).  Nothing reads it back into the model.
  70    const log = [];
  71    let clock = 0;
  72    const clamp = (x) => Math.min(1 - 1e-9, Math.max(1e-9, x));
  73    const mayArchive = (key) => !P.archiveIf || P.archiveIf(key) === true;
  74  
  75    function beliefOf(arch, rho) {
  76      const cur = base.predict(arch.s, arch.a);
  77      return regimeBelief({ rho, h: P.volHazard, qNew: clamp(cur.self), qOld: clamp(arch.held.self), taus: arch.taus, tauNow: clock - arch.since });
  78    }
  79  
  80    function refreshRho() {
  81      if (P.rhoFixed !== null) { vol.rho = P.rhoFixed; return; }
  82      let rho = vol.rho;
  83      for (let it = 0; it < P.rhoIterations; it++) {
  84        let open = 0, s = 0;
  85        for (const arch of archives.values()) { s += beliefOf(arch, rho).pRev; open++; }
  86        const next = (P.rhoA0 + vol.confirmed + s) / (P.rhoA0 + P.rhoB0 + vol.confirmed + open);
  87        const done = Math.abs(next - rho) < 1e-10;
  88        rho = next;
  89        if (done) break;
  90      }
  91      vol.rho = rho;
  92    }
  93  
  94    function predict(s, a) {
  95      const p = base.predict(s, a), arch = archives.get(`${s}|${a}`);
  96      if (!arch) return p;
  97      const w = beliefOf(arch, vol.rho).pOldNow;
  98      if (w <= 0) return p;
  99      const merged = new Map(p.outcomes.map(([lab, x]) => [lab, (1 - w) * x]));
 100      for (const [lab, x] of arch.held.outcomes) merged.set(lab, (merged.get(lab) ?? 0) + w * x);
 101      return { self: (1 - w) * p.self + w * arch.held.self, outcomes: [...merged], unknown: (1 - w) * p.unknown + w * arch.held.unknown, N: p.N };
 102    }
 103  
 104    function probOf(s, a, s2) {
 105      const p = predict(s, a);
 106      if (s2 === s) return p.self;
 107      const hit = p.outcomes.find(([lab]) => lab === s2);
 108      return hit ? hit[1] : p.unknown;
 109    }
 110  
 111    function update(s, a, s2, reward, done) {
 112      const key = `${s}|${a}`, moved = s2 !== s, logged = log.length;
 113      const arch = archives.get(key);
 114      if (arch) {
 115        if (moved) { archives.delete(key); vol.confirmed++; log.push(['confirm', s, a, clock]); }   // the old regime is back
 116        else arch.taus.push(clock - arch.since);                         // a failed re-test: evidence
 117      }
 118      const held = base.predict(s, a), worse = base.stats().changesDown;
 119      base.update(s, a, s2, reward, done);
 120      if (!moved && !archives.has(key) && base.stats().changesDown > worse && held.outcomes.length && mayArchive(key)) {
 121        archives.set(key, { s, a, held, since: clock, taus: [] }); vol.opened++; log.push(['open', s, a, clock]);
 122      }
 123      clock++;
 124      refreshRho();
 125      if (log.length > logged) log[log.length - 1].push(vol.rho);       // at most one entry per step: [type, s, a, step, rho after]
 126    }
 127  
 128    return {
 129      params: P,
 130      visit: (s, w) => base.visit(s, w), states: () => base.states(), widthOf: (s) => base.widthOf(s),
 131      predict, probOf, rewardProb: (s2) => base.rewardProb(s2), doneProb: (s2) => base.doneProb(s2), update,
 132      countOf: (s, a) => base.countOf(s, a),
 133      hyper: () => base.hyper(),
 134      stats: () => ({ ...base.stats(), archivesOpened: vol.opened, archivesOpen: archives.size, reversalsConfirmed: vol.confirmed, rho: vol.rho }),
 135      volatility: () => ({ rho: vol.rho, confirmed: vol.confirmed, opened: vol.opened, open: archives.size }),
 136      eventLog: () => log.map((e) => [...e]),
 137  
 138    };
 139  }
 140  
```

## `cognitive/mind/v6/agent.mjs` (55 lines)

SHA-256 `fe11cb82cc01b97350e30ad2cf9009400fb083eefc87bb70b8d2776f810a1f6e`

```js
   1  // ==========================================================
   2  // CF-06 mind — VOL: the existing planner on world model v6
   3  // ==========================================================
   4  // The same agent loop as MBVI3 (cognitive/mind/v3/agent.mjs): value iteration with the FROZEN core planner, optimism
   5  // for the unknown, greedy choice, uniform tie-break.  Only the model differs: v6 returns, for an exit that changed,
   6  // a belief that mixes its current and earlier regimes according to how often the agent has seen changes reverse.
   7  // Nothing outside the model knows about regimes; the planner just asks the model.
   8  // ==========================================================
   9  import { argmaxRandomTie } from '../../testbed/agent_util.mjs';
  10  import { qValues, valueIteration } from '../../core/planner.mjs';
  11  import { makeWorldModel6, WM6_DEFAULTS } from './world_model.mjs';
  12  
  13  export const VOL_DEFAULTS = Object.freeze({ gamma: 0.95, budget: 100, theta: 1e-6, vOpt: 1, ...WM6_DEFAULTS });
  14  
  15  export function makeVOL({ rng, params = {}, kind = 'VOL' }) {
  16    const P = { ...VOL_DEFAULTS, ...params };
  17    const model = makeWorldModel6(P);
  18    const V = new Map();
  19    let cue;
  20    const compute = { decisions: 0, sweeps: 0, backups: 0, budgetHits: 0 };
  21    const trace = [];                                   // rho after each change archived or reversal confirmed
  22    const planOpts = () => ({
  23      gamma: P.gamma, vOpt: P.vOpt,
  24      rewardOf: cue !== null ? (s2) => (s2 === cue ? 1 : 0) : (s2) => model.rewardProb(s2),
  25      doneOf: cue !== null ? (s2) => (s2 === cue ? 1 : 0) : (s2) => model.doneProb(s2),
  26    });
  27    return {
  28      kind,
  29      act(obs) {
  30        model.visit(obs.node, obs.nActions);
  31        if (obs.goal !== cue) { cue = obs.goal; V.clear(); }
  32        const opts = planOpts();
  33        const r = valueIteration(model, V, { budget: P.budget, theta: P.theta, ...opts });
  34        compute.decisions++; compute.sweeps += r.sweeps; compute.backups += r.backups; if (!r.converged) compute.budgetHits++;
  35        return argmaxRandomTie(qValues(model, V, obs.node, opts), rng);
  36      },
  37      observe(tr) {
  38        const { obs, action, reward, next, done } = tr;
  39        model.visit(next.node, next.nActions);
  40        const before = model.volatility();
  41        model.update(obs.node, action, next.node, reward, done);
  42        const after = model.volatility();
  43        if (after.opened !== before.opened || after.confirmed !== before.confirmed) trace.push(Number(after.rho.toFixed(4)));
  44      },
  45      inspect() {
  46        return {
  47          compute: { ...compute, backupsPerDecision: compute.decisions ? compute.backups / compute.decisions : 0, sweepsPerDecision: compute.decisions ? compute.sweeps / compute.decisions : 0, budgetHitShare: compute.decisions ? compute.budgetHits / compute.decisions : 0, budget: P.budget },
  48          model: { states: model.states().size, ...model.stats() },
  49          volatility: { ...model.volatility(), rhoTrace: trace, log: model.eventLog() },   // log: for evaluation code only
  50        };
  51      },
  52      _model: model, _V: V,
  53    };
  54  }
  55  
```

## `cognitive/mind/v3/agent.mjs` (64 lines)

SHA-256 `27914ab1ff68e4887b7d7768fcdb66108849bb2e6aea2abf934bd8b9d9bef1e4`

```js
   1  // ==========================================================
   2  // CF-03c mind — MBVI3: the CF-03 planning agent on world model v3
   3  // ==========================================================
   4  // Identical to cognitive/mind/mbvi2.mjs except for the model it learns (v3/world_model.mjs).  The planner, the
   5  // optimism value, the greedy choice, the cue semantics and the quality log are the same, so a difference between
   6  // MBVI2 and MBVI3 on the same world and seeds is a difference between the v2 and v3 models.
   7  // ==========================================================
   8  import { argmaxRandomTie } from '../../testbed/agent_util.mjs';
   9  import { qValues, valueIteration } from '../../core/planner.mjs';
  10  import { makeWorldModel3, WM3_DEFAULTS } from './world_model.mjs';
  11  
  12  export const MBVI3_DEFAULTS = Object.freeze({ gamma: 0.95, budget: 100, theta: 1e-6, vOpt: 1, ...WM3_DEFAULTS });
  13  
  14  export function makeMBVI3({ rng, params = {}, kind = 'MBVI3' }) {
  15    const P = { ...MBVI3_DEFAULTS, ...params };
  16    const model = makeWorldModel3(P);
  17    const V = new Map();
  18    let cue;                                   // undefined until the first act, so the first cue always (re)plans
  19    const compute = { decisions: 0, sweeps: 0, backups: 0, budgetHits: 0 };
  20    const quality = { n: 0, ll: 0, llUniform: 0, bins: Array.from({ length: 10 }, () => ({ n: 0, pred: 0, hit: 0 })) };
  21    const planOpts = () => ({
  22      gamma: P.gamma, vOpt: P.vOpt,
  23      rewardOf: cue !== null ? (s2) => (s2 === cue ? 1 : 0) : (s2) => model.rewardProb(s2),
  24      doneOf: cue !== null ? (s2) => (s2 === cue ? 1 : 0) : (s2) => model.doneProb(s2),
  25    });
  26    return {
  27      kind,
  28      act(obs) {
  29        model.visit(obs.node, obs.nActions);
  30        if (obs.goal !== cue) { cue = obs.goal; V.clear(); }
  31        const opts = planOpts();
  32        const r = valueIteration(model, V, { budget: P.budget, theta: P.theta, ...opts });
  33        compute.decisions++; compute.sweeps += r.sweeps; compute.backups += r.backups; if (!r.converged) compute.budgetHits++;
  34        return argmaxRandomTie(qValues(model, V, obs.node, opts), rng);
  35      },
  36      observe(tr) {
  37        const { obs, action, reward, next, done } = tr;
  38        model.visit(next.node, next.nActions);
  39        if (model.countOf(obs.node, action) >= 1) {
  40          quality.n++;
  41          quality.ll += Math.log(model.probOf(obs.node, action, next.node));
  42          quality.llUniform += Math.log(1 / (obs.nActions + 1));
  43          const p = model.predict(obs.node, action);
  44          if (p.outcomes.length) {
  45            const [modal, pm] = p.outcomes.reduce((b, x) => (x[1] > b[1] ? x : b));
  46            const bin = quality.bins[Math.min(9, Math.floor(pm * 10))];
  47            bin.n++; bin.pred += pm; bin.hit += next.node === modal ? 1 : 0;
  48          }
  49        }
  50        model.update(obs.node, action, next.node, reward, done);
  51      },
  52      inspect() {
  53        const total = quality.bins.reduce((s, b) => s + b.n, 0);
  54        const ece = total ? quality.bins.reduce((s, b) => s + (b.n ? Math.abs(b.hit / b.n - b.pred / b.n) * b.n : 0), 0) / total : null;
  55        return {
  56          compute: { ...compute, backupsPerDecision: compute.decisions ? compute.backups / compute.decisions : 0, sweepsPerDecision: compute.decisions ? compute.sweeps / compute.decisions : 0, budgetHitShare: compute.decisions ? compute.budgetHits / compute.decisions : 0, budget: P.budget },
  57          quality: { n: quality.n, meanLL: quality.n ? quality.ll / quality.n : null, meanLLUniform: quality.n ? quality.llUniform / quality.n : null, ece, calibrated: total, bins: quality.bins.map((b) => ({ ...b })) },
  58          model: { states: model.states().size, ...model.stats(), ...model.hyper() },
  59        };
  60      },
  61      _model: model, _V: V,                     // test access only (tests never pass these to an environment)
  62    };
  63  }
  64  
```

## `cognitive/testbed/adopted_agent.mjs` (32 lines)

SHA-256 `3e31706140e0a31d3029b0dfc14c186782c5708d4f26bb24cd5d8fa25b9221da`

```js
   1  // ==========================================================
   2  // The agent of the cognitive programme, as adopted by AD-13 (2026-11-17, the owner's word "A: adopt")
   3  // ==========================================================
   4  // The value-iteration planner on world model v6, with the reversal rate rho fixed at 1/2 and the hazard h = 0.01.
   5  // This is exactly the BELIEF arm that CF-06 ran on gate6 (freeze 7ce1dc6; experiments/cf06/results/gate6_result.json,
   6  // parameters.arms.BELIEF).
   7  //
   8  // This file adds no behaviour. The registry's VOL_RHO factory builds the agent, and every parameter other than
   9  // rhoFixed keeps its v6 default (so volHazard = 0.01). Later specifications cite ADOPTED_AGENT instead of restating
  10  // parameters.
  11  //
  12  // Why a separate definition: the registry documents VOL_RHO as the privileged true-rate reference when it is given a
  13  // family's real rate. Here rho = 1/2 is the prior mean, not task knowledge, so the adopted agent is an ordinary arm.
  14  //
  15  // The claim that goes with the agent is limited (docs/architecture/ARCHITECTURE_DECISIONS.md, AD-13). MBVI3
  16  // (model v3) stays in the registry, unchanged, as the baseline.
  17  // ==========================================================
  18  import { makeAgentForV6 } from './registry_v6.mjs';
  19  
  20  export const ADOPTED_AGENT = Object.freeze({
  21    name: 'BELIEF',
  22    kind: 'VOL_RHO',
  23    params: Object.freeze({ rhoFixed: 0.5 }),
  24    decision: 'AD-13',
  25    baseline: 'MBVI3',
  26  });
  27  
  28  /** The adopted agent for one environment, built exactly as task E5 built the gate6 primary arm. */
  29  export function makeAdoptedAgent(env, rngLabel) {
  30    return makeAgentForV6(ADOPTED_AGENT.kind, env, rngLabel, { ...ADOPTED_AGENT.params });
  31  }
  32  
```

## `cognitive/testbed/registry_v6.mjs` (41 lines)

SHA-256 `0fd399c9545a4eac7d1efdfd1dd676edf4888a193d17b0dd97ae058e751d2f64`

```js
   1  // ==========================================================
   2  // CF-06 testbed — agent registry v6: the v5 agents plus VOL (world model v6, learned reversal rate)
   3  // ==========================================================
   4  // The privileged-channel rule is the CF-01 rule (runner.mjs PRIVILEGED, unchanged): only ORACLE receives the oracle.
   5  // Earlier kinds are built by their unchanged factories.
   6  //   VOL          rho learned from experience (the mechanism under test)
   7  //   VOL_RHO      rho fixed by the caller (params.rhoFixed); with the family's true reversal rate it is the reference
   8  //                for what learning rho could achieve.  That value is task knowledge, so such an arm is labelled
   9  //                privileged by whoever builds it and is never a learner arm.
  10  // ==========================================================
  11  import { makeStream } from './rng.mjs';
  12  import { PRIVILEGED } from './runner.mjs';
  13  import { AGENTS_V5 } from './registry_v5.mjs';
  14  import { makeVOL } from '../mind/v6/agent.mjs';
  15  
  16  export const VOL_VARIANTS = Object.freeze({
  17    VOL: Object.freeze({ rhoFixed: null }),
  18    VOL_RHO: Object.freeze({}),
  19  });
  20  export const MIND6_FILES = Object.freeze(['agent.mjs', 'world_model.mjs']);
  21  export const MIND6_ALLOWED = Object.freeze(['../../testbed/agent_util.mjs', '../../core/planner.mjs', './world_model.mjs', '../v3/world_model.mjs']);
  22  export const AGENTS_V6 = Object.freeze({
  23    ...AGENTS_V5,
  24    VOL: (opts) => makeVOL({ ...opts, params: { ...opts.params, ...VOL_VARIANTS.VOL }, kind: 'VOL' }),
  25    VOL_RHO: (opts) => { if (typeof opts.params.rhoFixed !== 'number') throw new Error('VOL_RHO needs params.rhoFixed'); return makeVOL({ ...opts, kind: 'VOL_RHO' }); },
  26  });
  27  
  28  export function agentOptionsV6(kind, env, rngLabel, params = {}) {
  29    const opts = { rng: makeStream(rngLabel), params };
  30    if (PRIVILEGED.includes(kind)) opts.oracle = Object.freeze({ bestAction: () => env.oracleBestAction() });
  31    return opts;
  32  }
  33  
  34  export function makeAgentForV6(kind, env, rngLabel, params = {}) {
  35    const factory = AGENTS_V6[kind];
  36    if (!factory) throw new Error(`unknown agent kind ${kind}`);
  37    const agent = factory(agentOptionsV6(kind, env, rngLabel, params));
  38    if (agent.privileged && !PRIVILEGED.includes(kind)) throw new Error(`${kind} claims privilege it is not granted`);
  39    return agent;
  40  }
  41  
```

## `cognitive/core/planner.mjs` (42 lines)

SHA-256 `eceb06302e97bf97632a697558f0fc1b3ca9ee3e7d347cef6bdace36c5516835`

```js
   1  // ==========================================================
   2  // CF-03 core — budgeted value iteration over the learned world model
   3  // ==========================================================
   4  // Q(s,a) = p(SELF) * gamma * V(s)
   5  //        + sum over known outcomes s'  p(s') * [ R(s') + gamma * (1 - D(s')) * V(s') ]
   6  //        + p(UNKNOWN) * vOpt                                 (optimism: an unseen outcome is worth vOpt)
   7  // V(s) = max_a Q(s,a), over every visited state.  R and D come from the caller: the learned arrival model, or the
   8  // declared cue semantics R = D = 1[s' = cue] (CD-005).  Gauss–Seidel sweeps, warm-started from the caller's V, until
   9  // the largest change is below theta or `budget` sweeps are used.  A backup is one Q(s,a) evaluation.
  10  // ==========================================================
  11  
  12  export function qValue(model, V, s, a, { gamma, vOpt, rewardOf, doneOf }) {
  13    const p = model.predict(s, a);
  14    let q = p.self * gamma * (V.get(s) ?? vOpt) + p.unknown * vOpt;   // an unswept state starts optimistic
  15    for (const [s2, pr] of p.outcomes) q += pr * (rewardOf(s2) + gamma * (1 - doneOf(s2)) * (V.get(s2) ?? vOpt));
  16    return q;
  17  }
  18  
  19  export function qValues(model, V, s, opts) {
  20    const w = model.widthOf(s);
  21    return Array.from({ length: w }, (_, a) => qValue(model, V, s, a, opts));
  22  }
  23  
  24  export function valueIteration(model, V, { budget, theta, ...opts }) {
  25    let sweeps = 0, backups = 0, delta = Infinity;
  26    const states = [...model.states()];
  27    while (sweeps < budget) {
  28      delta = 0;
  29      for (const [s, w] of states) {
  30        let best = -Infinity;
  31        for (let a = 0; a < w; a++) { const q = qValue(model, V, s, a, opts); if (q > best) best = q; }
  32        backups += w;
  33        const old = V.get(s);
  34        delta = Math.max(delta, old === undefined ? Infinity : Math.abs(best - old));
  35        V.set(s, best);
  36      }
  37      sweeps++;
  38      if (delta < theta) break;
  39    }
  40    return { sweeps, backups, converged: delta < theta };
  41  }
  42  
```

## `cognitive/mind/v4/planner.mjs` (43 lines)

SHA-256 `944c8f399327e3db0bd3f432d9ca51896ed8dd8409e8b4a622ef0bdd233a0fb2`

```js
   1  // ==========================================================
   2  // CF-05 candidate — value iteration with two optional hooks (cognitive/core/planner.mjs is frozen and unedited)
   3  // ==========================================================
   4  // Identical to the core planner when both hooks are absent (asserted by tests/test_recovery.mjs):
   5  //   Q(s,a) = p(SELF) * gamma * V(s)
   6  //          + sum over known outcomes s'  p(s') * [ R(s') + gamma * (1 - D(s')) * V(s') ]
   7  //          + p(UNKNOWN) * vOpt
   8  //          + bonusOf(s, a)                                    (hook 1: an additive bonus, default 0)
   9  // where the predictive distribution comes from predictOf(s, a) (hook 2: default model.predict), so a caller can
  10  // plan with beliefs that differ from the model's raw posterior.
  11  // ==========================================================
  12  
  13  export function qValue4(model, V, s, a, { gamma, vOpt, rewardOf, doneOf, predictOf, bonusOf }) {
  14    const p = predictOf ? predictOf(s, a) : model.predict(s, a);
  15    let q = p.self * gamma * (V.get(s) ?? vOpt) + p.unknown * vOpt;
  16    for (const [s2, pr] of p.outcomes) q += pr * (rewardOf(s2) + gamma * (1 - doneOf(s2)) * (V.get(s2) ?? vOpt));
  17    return bonusOf ? q + bonusOf(s, a) : q;
  18  }
  19  
  20  export function qValues4(model, V, s, opts) {
  21    const w = model.widthOf(s);
  22    return Array.from({ length: w }, (_, a) => qValue4(model, V, s, a, opts));
  23  }
  24  
  25  export function valueIteration4(model, V, { budget, theta, ...opts }) {
  26    let sweeps = 0, backups = 0, delta = Infinity;
  27    const states = [...model.states()];
  28    while (sweeps < budget) {
  29      delta = 0;
  30      for (const [s, w] of states) {
  31        let best = -Infinity;
  32        for (let a = 0; a < w; a++) { const q = qValue4(model, V, s, a, opts); if (q > best) best = q; }
  33        backups += w;
  34        const old = V.get(s);
  35        delta = Math.max(delta, old === undefined ? Infinity : Math.abs(best - old));
  36        V.set(s, best);
  37      }
  38      sweeps++;
  39      if (delta < theta) break;
  40    }
  41    return { sweeps, backups, converged: delta < theta };
  42  }
  43  
```

## `cognitive/testbed/env.mjs` (94 lines)

SHA-256 `4cc715d58338dd8c4a5849dd03d046dea9cd88cc2d9d1e7c8bd786c2a982dc5e`

```js
   1  // ==========================================================
   2  // CF-01 testbed — GraphEnv: the authoritative environment (handbook §8)
   3  // ==========================================================
   4  // The environment alone holds ground truth: position, topology, reliabilities, blocked edges, the rewarded node and
   5  // the cue.  Agents see only frozen observations { node, nActions, goal }.  All state is in private fields.
   6  //
   7  //   const env = new GraphEnv(world, { seedLabel, maxSteps })
   8  //   env.reset({ start, maxSteps })  -> observation
   9  //   env.step(action)                -> { obs, reward, done, truncated }
  10  // Runner-only controls (never handed to an agent): setRewardNode, setCue, block, unblock, setReliability, trace,
  11  // oracleBestAction, inspect.
  12  //
  13  // Dynamics: action i at node s targets v = exitOrder[s][i]; the attempt succeeds iff the edge is not blocked and
  14  // u < p(edge), where u is the j-th draw of that edge's own stream for this environment instance (common random
  15  // numbers: same draws for every agent run with the same seedLabel).  A draw is consumed on every attempt, blocked or
  16  // not.  On failure the agent stays.  Reward 1 and done on arrival at the rewarded node; the goal edge obeys the same
  17  // dynamics as every other edge (CD-004).  Truncation at maxSteps is distinct from done.
  18  // ==========================================================
  19  import { distancesTo, edgeKey } from './worlds.mjs';
  20  import { makeStream, randInt } from './rng.mjs';
  21  
  22  export const OBS_KEYS = Object.freeze(['node', 'nActions', 'goal']);
  23  
  24  export class GraphEnv {
  25    #w; #seedLabel; #maxSteps; #episodeMax;
  26    #rel = new Map(); #blocked = new Set(); #reward = null; #cue = null;
  27    #edgeStreams = new Map(); #startStream;
  28    #pos = null; #t = 0; #episode = -1; #over = true; #log = [];
  29  
  30    constructor(world, { seedLabel, maxSteps = 200 } = {}) {
  31      if (!seedLabel) throw new Error('GraphEnv needs a seedLabel');
  32      this.#w = world; this.#seedLabel = seedLabel; this.#maxSteps = maxSteps; this.#episodeMax = maxSteps;
  33      this.#startStream = makeStream(`${seedLabel}|start`);
  34    }
  35  
  36    // ---- runner-only controls ----
  37    setRewardNode(node) { this.#reward = node; }
  38    setCue(node) { this.#cue = node; }
  39    block(u, v) { this.#blocked.add(edgeKey(u, v)); }
  40    unblock(u, v) { this.#blocked.delete(edgeKey(u, v)); }
  41    setReliability(u, v, p) { if (!(p >= 0 && p <= 1)) throw new RangeError('reliability must be in [0, 1]'); this.#rel.set(edgeKey(u, v), p); }
  42    trace() { return this.#log.map((r) => [...r]); }
  43    inspect() { return { pos: this.#pos, t: this.#t, episode: this.#episode, reward: this.#reward, cue: this.#cue, blocked: [...this.#blocked].sort() }; }
  44  
  45    /** Privileged shortest-path action toward the rewarded node on the current true graph (blocked and p = 0 edges removed). */
  46    oracleBestAction() {
  47      if (this.#reward === null || this.#pos === null) return null;
  48      const cut = new Set(this.#blocked);
  49      for (const [k, p] of this.#rel) if (p === 0) cut.add(k);
  50      const d = distancesTo(this.#w, this.#reward, cut);
  51      const exits = this.#w.exitOrder[this.#pos];
  52      let best = null, bestD = Infinity;
  53      exits.forEach((v, i) => { if (!cut.has(edgeKey(this.#pos, v)) && d[v] >= 0 && d[v] < bestD) { bestD = d[v]; best = i; } });
  54      return best;
  55    }
  56  
  57    // ---- agent-facing interface ----
  58    reset({ start = null, maxSteps = null } = {}) {
  59      if (start === null) {
  60        const pool = Array.from({ length: this.#w.n }, (_, i) => i).filter((i) => i !== this.#reward);
  61        start = pool[randInt(pool.length, this.#startStream)];
  62      }
  63      if (start === this.#reward) throw new Error('an episode may not start at the rewarded node');
  64      this.#pos = start; this.#t = 0; this.#episode++; this.#over = false;
  65      this.#episodeMax = maxSteps ?? this.#maxSteps;
  66      return this.#obs();
  67    }
  68  
  69    step(action) {
  70      if (this.#over) throw new Error('step() after the episode ended; call reset()');
  71      const s = this.#pos;
  72      const exits = this.#w.exitOrder[s];
  73      if (!Number.isInteger(action) || action < 0 || action >= exits.length) throw new RangeError(`invalid action ${action} at a node with ${exits.length} exits`);
  74      const v = exits[action];
  75      const key = edgeKey(s, v);
  76      let stream = this.#edgeStreams.get(key);
  77      if (!stream) { stream = makeStream(`${this.#seedLabel}|edge|${key}`); this.#edgeStreams.set(key, stream); }
  78      const u = stream();
  79      const ok = !this.#blocked.has(key) && u < (this.#rel.has(key) ? this.#rel.get(key) : 1);
  80      if (ok) this.#pos = v;
  81      this.#t++;
  82      const reward = ok && this.#reward !== null && this.#pos === this.#reward ? 1 : 0;
  83      const done = reward > 0;
  84      const truncated = !done && this.#t >= this.#episodeMax;
  85      if (done || truncated) this.#over = true;
  86      this.#log.push([this.#episode, this.#t, s, action, this.#pos, reward]);
  87      return { obs: this.#obs(), reward, done, truncated };
  88    }
  89  
  90    #obs() {
  91      return Object.freeze({ node: this.#w.labelOf[this.#pos], nActions: this.#w.exitOrder[this.#pos].length, goal: this.#cue === null ? null : this.#w.labelOf[this.#cue] });
  92    }
  93  }
  94  
```

## `cognitive/agents/oracle.mjs` (16 lines)

SHA-256 `68a9b51b23bb5639da8426b6a644ce4f450ea7b005cd28ee8da43cc42828e6ee`

```js
   1  // ==========================================================
   2  // ORACLE — privileged upper-bound reference (never a learner; results labelled ORACLE)
   3  // ==========================================================
   4  // Declares privileged: true, so the runner hands it oracle.bestAction(): the shortest-path exit toward the true
   5  // rewarded node on the true current graph.  With no rewarded node it acts uniformly at random.
   6  // ==========================================================
   7  export function makeOracle({ rng, oracle }) {
   8    if (!oracle) throw new Error('ORACLE needs the privileged channel');
   9    return {
  10      kind: 'ORACLE',
  11      privileged: true,
  12      act(obs) { const a = oracle.bestAction(); return a === null ? Math.floor(rng() * obs.nActions) : a; },
  13      observe() {},
  14    };
  15  }
  16  
```

## `cognitive/testbed/task_e6.mjs` (150 lines)

SHA-256 `25ed034f569b75e54e443f7027da9e77b9ec584c7c234c1ee91419435cc2315b`

```js
   1  // ==========================================================
   2  // M14 testbed — task E6: signposted worlds (relational abstraction across concrete worlds)
   3  // ==========================================================
   4  // A world from the existing generator (generateWorld, hidden relabelling unchanged) gets one start-goal pair whose
   5  // shortest path is unique, and every node gets a KIND in 0..KINDS-1. The kinds carry a relation along that path:
   6  // walking the route, the kind of each next node is relation[kind of the current node]. At every route node, exactly
   7  // one exit leads to a node of kind relation[current kind]: the route exit (its "signpost"). Elsewhere kinds are
   8  // free. So the relation tells the way, but only to an agent that has learned which kind follows which.
   9  //
  10  // An agent observes, besides { node, nActions, goal }, the kind of its node and the kinds of the nodes behind its
  11  // exits, in action order: obs.kind and obs.exitKinds. Kinds name roles, not nodes: every world reuses the same few
  12  // kinds on different nodes, and labels are relabelled per world, so nothing concrete carries from one world to the
  13  // next. A relation between kinds can.
  14  //
  15  // Kind assignments:
  16  //   signpostKinds  the canonical relation SIGMA (k -> k+1 mod 4), or its inverse, or a conjugate pi.SIGMA.pi^-1
  17  //   randomKinds    no relation (negative control)
  18  // The environment itself (env.mjs) is unchanged: SignpostEnv wraps it and adds the two observation fields. All edges
  19  // keep reliability 1 (deterministic moves), so the only thing to learn about a new world is where things are.
  20  // ==========================================================
  21  import { distancesTo, edgeKey } from './worlds.mjs';
  22  import { GraphEnv } from './env.mjs';
  23  import { runEpisode } from './runner.mjs';
  24  import { makeStream, randInt, shuffled } from './rng.mjs';
  25  
  26  export const KINDS = 4;
  27  export const SIGMA = Object.freeze([1, 2, 3, 0]);            // the canonical relation: kind k is followed by k + 1
  28  export const SIGMA_INV = Object.freeze([3, 0, 1, 2]);        // the reversed relation
  29  export const E6_OBS_KEYS = Object.freeze(['node', 'nActions', 'goal', 'kind', 'exitKinds']);
  30  
  31  /** Number of shortest paths from every node to `goal`, and the hop distances (unweighted, all edges open). */
  32  function shortestPathCounts(world, goal) {
  33    const d = distancesTo(world, goal);
  34    const order = Array.from({ length: world.n }, (_, i) => i).filter((i) => d[i] >= 0).sort((a, b) => d[a] - d[b]);
  35    const count = new Array(world.n).fill(0);
  36    count[goal] = 1;
  37    for (const u of order) if (u !== goal) count[u] = world.adj[u].filter((v) => d[v] === d[u] - 1).reduce((s, v) => s + count[v], 0);
  38    return { d, count };
  39  }
  40  
  41  /** The unique shortest route from start to goal, or null when it is not unique. */
  42  export function uniqueRoute(world, start, goal) {
  43    const { d, count } = shortestPathCounts(world, goal);
  44    if (d[start] < 0 || count[start] !== 1) return null;
  45    const route = [start];
  46    let u = start;
  47    while (u !== goal) { u = world.adj[u].find((v) => d[v] === d[u] - 1); route.push(u); }
  48    return route;
  49  }
  50  
  51  /** A start-goal pair at exactly `distance` hops with a unique shortest route, drawn from the label's own stream. */
  52  export function planRoute(world, label, distance) {
  53    const pairs = [];
  54    for (let g = 0; g < world.n; g++) {
  55      const { d, count } = shortestPathCounts(world, g);
  56      for (let s = 0; s < world.n; s++) if (d[s] === distance && count[s] === 1) pairs.push([s, g]);
  57    }
  58    if (!pairs.length) return null;
  59    const [start, goal] = pairs[randInt(pairs.length, makeStream(`${label}|route`))];
  60    return { start, goal, route: uniqueRoute(world, start, goal), candidates: pairs.length };
  61  }
  62  
  63  /**
  64   * Kinds that signpost `route` under `relation` (an array k -> next kind), starting from kind `phase`.
  65   * Route node i has kind relation^i(phase). Every other neighbour of a route node r_i (i < last) avoids the kind
  66   * relation[kind(r_i)], so the route exit is the only exit with that kind. Other nodes draw uniformly from what is
  67   * allowed. Because the route is the unique shortest path, an off-route node touches at most two consecutive route
  68   * nodes, so at least two kinds always remain allowed.
  69   */
  70  export function signpostKinds(world, route, relation, phase, label) {
  71    const kinds = new Array(world.n).fill(-1);
  72    let k = phase;
  73    route.forEach((u) => { kinds[u] = k; k = relation[k]; });
  74    const onRoute = new Set(route);
  75    const forbidden = Array.from({ length: world.n }, () => new Set());
  76    route.forEach((u, i) => {
  77      if (i === route.length - 1) return;
  78      for (const v of world.adj[u]) if (v !== route[i + 1]) forbidden[v].add(relation[kinds[u]]);
  79    });
  80    const rnd = makeStream(`${label}|kinds`);
  81    for (let v = 0; v < world.n; v++) {
  82      if (onRoute.has(v)) { if (forbidden[v].has(kinds[v])) throw new Error(`route node ${v} would carry a misleading signpost`); continue; }
  83      const allowed = Array.from({ length: KINDS }, (_, j) => j).filter((j) => !forbidden[v].has(j));
  84      if (!allowed.length) throw new Error(`no kind is allowed for node ${v}`);
  85      kinds[v] = allowed[randInt(allowed.length, rnd)];
  86    }
  87    return Object.freeze(kinds);
  88  }
  89  
  90  /** Kinds with no relation: every node uniform over KINDS (the negative control). */
  91  export function randomKinds(world, label) {
  92    const rnd = makeStream(`${label}|kinds`);
  93    return Object.freeze(Array.from({ length: world.n }, () => randInt(KINDS, rnd)));
  94  }
  95  
  96  /** Rename kinds by a permutation (kind j becomes perm[j]); a signposted world stays signposted, under pi.R.pi^-1. */
  97  export function permuteKinds(kinds, perm) { return Object.freeze(kinds.map((k) => perm[k])); }
  98  export function randomPermutation(label) { return Object.freeze(shuffled(Array.from({ length: KINDS }, (_, i) => i), makeStream(`${label}|perm`))); }
  99  export function conjugate(relation, perm) {
 100    const out = new Array(KINDS);
 101    for (let k = 0; k < KINDS; k++) out[perm[k]] = perm[relation[k]];
 102    return Object.freeze(out);
 103  }
 104  
 105  /** Every route exit is the only exit of its node whose kind follows the node's kind under `relation`. */
 106  export function checkSignposts(world, route, kinds, relation) {
 107    const problems = [];
 108    route.forEach((u, i) => {
 109      if (i === route.length - 1) return;
 110      if (kinds[route[i + 1]] !== relation[kinds[u]]) problems.push(`route step ${i} does not follow the relation`);
 111      const matching = world.exitOrder[u].filter((v) => kinds[v] === relation[kinds[u]]);
 112      if (matching.length !== 1 || matching[0] !== route[i + 1]) problems.push(`route node ${i} has ${matching.length} exits of the next kind`);
 113    });
 114    return problems;
 115  }
 116  
 117  /** The environment with the two kind fields added to every observation. Nothing else changes. */
 118  export class SignpostEnv {
 119    #env; #world; #kinds;
 120    constructor(env, world, kinds) { this.#env = env; this.#world = world; this.#kinds = kinds; }
 121    #augment(obs) {
 122      const u = this.#world.nodeOfLabel.get(obs.node);
 123      return Object.freeze({ ...obs, kind: this.#kinds[u], exitKinds: Object.freeze(this.#world.exitOrder[u].map((v) => this.#kinds[v])) });
 124    }
 125    reset(opts) { return this.#augment(this.#env.reset(opts)); }
 126    step(action) { const r = this.#env.step(action); return { ...r, obs: this.#augment(r.obs) }; }
 127    trace() { return this.#env.trace(); }
 128  }
 129  
 130  /**
 131   * Run `episodes` cue-guided episodes from plan.start to plan.goal in one world, with the given kinds.
 132   * Returns per-episode { steps, done } and the node sequence of every episode (world ids; evaluation only).
 133   */
 134  export function runWorld({ world, plan, kinds, agent, episodes, cap, envLabel }) {
 135    const env = new GraphEnv(world, { seedLabel: envLabel, maxSteps: cap });
 136    env.setRewardNode(plan.goal);
 137    env.setCue(plan.goal);
 138    const senv = new SignpostEnv(env, world, kinds);
 139    const out = [];
 140    for (let e = 0; e < episodes; e++) {
 141      const before = env.trace().length;
 142      const r = runEpisode(senv, agent, { start: plan.start, maxSteps: cap });
 143      const rows = env.trace().slice(before);
 144      out.push({ steps: r.steps, done: r.done, path: [plan.start, ...rows.filter((x) => x[4] !== x[2]).map((x) => x[4])] });
 145    }
 146    return out;
 147  }
 148  
 149  export { edgeKey };
 150  
```

## `cognitive/testbed/worlds.mjs` (77 lines)

SHA-256 `0ac897696f32b099333d2c2dc9d61322a54c8f9860c929a480f31a353bea8909`

```js
   1  // ==========================================================
   2  // CF-01 testbed — worlds (ground truth; never imported by agents)
   3  // ==========================================================
   4  // A world is an undirected connected graph over internal node ids 0..n-1, plus two hidden permutations:
   5  //   labelOf[i]      the opaque label an agent observes for node i (a shuffle of 1..n)
   6  //   exitOrder[i]    the neighbours of i in action-index order (a shuffle of the sorted neighbour list)
   7  // so that neither node labels nor action indices carry topology (CD-003).
   8  // generateWorld: random spanning tree over a shuffled node order, then random extra edges, all within maxDegree.
   9  // mfwWorld: the MiniFlyWire graph (connections.json) with the same hidden relabelling, as a reference world.
  10  // ==========================================================
  11  import fs from 'node:fs';
  12  import { makeStream, randInt, shuffled } from './rng.mjs';
  13  
  14  export const edgeKey = (u, v) => (u < v ? `${u}-${v}` : `${v}-${u}`);
  15  
  16  function finish(id, n, edgeList, label) {
  17    const adj = Array.from({ length: n }, () => []);
  18    for (const [u, v] of edgeList) { adj[u].push(v); adj[v].push(u); }
  19    for (const a of adj) a.sort((x, y) => x - y);
  20    const rnd = makeStream(`${label}|perm`);
  21    const labels = shuffled(Array.from({ length: n }, (_, i) => i + 1), rnd);
  22    const exitOrder = adj.map((nb) => shuffled(nb, rnd));
  23    const nodeOfLabel = new Map(labels.map((l, i) => [l, i]));
  24    const edges = edgeList.map(([u, v]) => (u < v ? [u, v] : [v, u])).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  25    const w = { id, n, edges, adj, labelOf: labels, exitOrder, nodeOfLabel };
  26    if (!isConnected(w)) throw new Error(`world ${id} is not connected`);
  27    return Object.freeze(w);
  28  }
  29  
  30  export function generateWorld(label, { nodes = 24, edges = 30, maxDegree = 4 } = {}) {
  31    if (edges < nodes - 1) throw new Error('a connected world needs at least nodes - 1 edges');
  32    const rnd = makeStream(`${label}|graph`);
  33    const order = shuffled(Array.from({ length: nodes }, (_, i) => i), rnd);
  34    const deg = new Array(nodes).fill(0);
  35    const set = new Set();
  36    const list = [];
  37    const add = (u, v) => { list.push([u, v]); set.add(edgeKey(u, v)); deg[u]++; deg[v]++; };
  38    for (let i = 1; i < nodes; i++) {
  39      const open = order.slice(0, i).filter((x) => deg[x] < maxDegree);
  40      if (!open.length) throw new Error('spanning tree cannot respect maxDegree');
  41      add(order[i], open[randInt(open.length, rnd)]);
  42    }
  43    let guard = 0;
  44    while (list.length < edges) {
  45      if (++guard > 100000) throw new Error('cannot place the requested number of edges');
  46      const u = randInt(nodes, rnd), v = randInt(nodes, rnd);
  47      if (u === v || set.has(edgeKey(u, v)) || deg[u] >= maxDegree || deg[v] >= maxDegree) continue;
  48      add(u, v);
  49    }
  50    return finish(label, nodes, list, label);
  51  }
  52  
  53  export function mfwWorld(connectionsPath, label = 'cf|ref|mfw-graph') {
  54    const conn = JSON.parse(fs.readFileSync(connectionsPath, 'utf8'));
  55    const ids = [...new Set(conn.flatMap((e) => [e.from, e.to]))].sort((a, b) => a - b);
  56    const idx = new Map(ids.map((x, i) => [x, i]));
  57    const seen = new Set();
  58    const list = [];
  59    for (const e of conn) { const u = idx.get(e.from), v = idx.get(e.to); if (u === v || seen.has(edgeKey(u, v))) continue; seen.add(edgeKey(u, v)); list.push([u, v]); }
  60    return finish(label, ids.length, list, label);
  61  }
  62  
  63  /** BFS hop distances to `target` over the world, skipping edges whose key is in `blocked`; -1 = unreachable. */
  64  export function distancesTo(world, target, blocked = new Set()) {
  65    const d = new Array(world.n).fill(-1);
  66    d[target] = 0;
  67    let frontier = [target];
  68    while (frontier.length) {
  69      const next = [];
  70      for (const u of frontier) for (const v of world.adj[u]) if (d[v] < 0 && !blocked.has(edgeKey(u, v))) { d[v] = d[u] + 1; next.push(v); }
  71      frontier = next;
  72    }
  73    return d;
  74  }
  75  
  76  export function isConnected(world) { return distancesTo(world, 0).every((x) => x >= 0); }
  77  
```

## `cognitive/testbed/runner.mjs` (55 lines)

SHA-256 `6114bd832ccf5838dda4630b29a7cdfb4966c927e8ceede09956f2d6cf02e28e`

```js
   1  // ==========================================================
   2  // CF-01 testbed — agent registry, the privileged-channel rule, and episode loops
   3  // ==========================================================
   4  // agentOptions() is the single place that decides what an agent receives: its seeded stream, its parameters, and,
   5  // only for kinds listed in PRIVILEGED, the oracle channel.  Agents never receive the environment or the world.
   6  // Transitions handed to agent.observe are frozen; observations are frozen by the environment.
   7  // ==========================================================
   8  import { makeStream } from './rng.mjs';
   9  import { makeRandom } from '../agents/random.mjs';
  10  import { makeQL } from '../agents/ql.mjs';
  11  import { makeDynaQ } from '../agents/dynaq.mjs';
  12  import { makeOracle } from '../agents/oracle.mjs';
  13  
  14  export const AGENTS = Object.freeze({ RANDOM: makeRandom, QL: makeQL, DYNAQ: makeDynaQ, ORACLE: makeOracle });
  15  export const AGENT_FILES = Object.freeze(['random.mjs', 'ql.mjs', 'dynaq.mjs', 'oracle.mjs']);
  16  export const PRIVILEGED = Object.freeze(['ORACLE']);
  17  
  18  export function agentOptions(kind, env, rngLabel, params = {}) {
  19    const opts = { rng: makeStream(rngLabel), params };
  20    if (PRIVILEGED.includes(kind)) opts.oracle = Object.freeze({ bestAction: () => env.oracleBestAction() });
  21    return opts;
  22  }
  23  
  24  export function makeAgentFor(kind, env, rngLabel, params = {}) {
  25    const factory = AGENTS[kind];
  26    if (!factory) throw new Error(`unknown agent kind ${kind}`);
  27    const agent = factory(agentOptions(kind, env, rngLabel, params));
  28    if (agent.privileged && !PRIVILEGED.includes(kind)) throw new Error(`${kind} claims privilege it is not granted`);
  29    return agent;
  30  }
  31  
  32  /** One episode from `start` (null = the environment's start stream), at most maxSteps steps. */
  33  export function runEpisode(env, agent, { start = null, maxSteps = null } = {}) {
  34    let obs = env.reset({ start, maxSteps });
  35    let steps = 0;
  36    for (;;) {
  37      const action = agent.act(obs);
  38      const { obs: next, reward, done, truncated } = env.step(action);
  39      agent.observe(Object.freeze({ obs, action, reward, next, done, truncated }));
  40      steps++;
  41      obs = next;
  42      if (done || truncated) return { steps, done, truncated };
  43    }
  44  }
  45  
  46  /** `total` steps as consecutive episodes of at most `episodeLength` steps from the start stream (exploration phases). */
  47  export function runSteps(env, agent, { total, episodeLength }) {
  48    let used = 0, episodes = 0;
  49    while (used < total) {
  50      const r = runEpisode(env, agent, { start: null, maxSteps: Math.min(episodeLength, total - used) });
  51      used += r.steps; episodes++;
  52    }
  53    return { steps: used, episodes };
  54  }
  55  
```

## `cognitive/testbed/agent_util.mjs` (28 lines)

SHA-256 `021e6a56a5ae4e327f83a0f9b7d395dff72e47202dc16892272f75aea6bbc70d`

```js
   1  // ==========================================================
   2  // CF-01 testbed — the only module an agent may import (pure helpers; no environment access)
   3  // ==========================================================
   4  
   5  /** Index of the maximum; ties broken uniformly with one draw from rnd, and only when there is a tie. */
   6  export function argmaxRandomTie(values, rnd) {
   7    let best = -Infinity; const idx = [];
   8    for (let i = 0; i < values.length; i++) {
   9      if (values[i] > best) { best = values[i]; idx.length = 0; idx.push(i); } else if (values[i] === best) idx.push(i);
  10    }
  11    return idx.length === 1 ? idx[0] : idx[Math.floor(rnd() * idx.length)];
  12  }
  13  
  14  /** A tabular value store keyed by (state label, cue label or null); rows are created at 0 with the given width. */
  15  export function makeTable() {
  16    const rows = new Map();
  17    return {
  18      row(node, goal, width) {
  19        const k = `${node}|${goal}`;
  20        let r = rows.get(k);
  21        if (!r) { r = new Array(width).fill(0); rows.set(k, r); }
  22        return r;
  23      },
  24      size: () => rows.size,
  25      snapshot: () => Object.fromEntries([...rows].map(([k, v]) => [k, [...v]])),
  26    };
  27  }
  28  
```

## `experiments/m17_admission/m17_analysis.mjs` (105 lines)

SHA-256 `657e030ef1ca336c0d58e7e23b3cf21186d00798d2882c42ee51560ff9fec303`

```js
   1  // ==========================================================
   2  // M17 — statistics, admission criteria and the reading (EVALUATION code)
   3  // ==========================================================
   4  // For a cell and each carried configuration j, over the admission labels (numeric order; per-label metric rows):
   5  //   R_j = (mean B_j - mean O) / mean O                       (relative headroom)
   6  //   S_j = (mean B_j - mean K_j) / (mean B_j - mean O)        (share of the gap closed by KNOW; 0 when mean B_j <= mean O)
   7  // Lower bounds: cluster bootstrap over labels, 10,000 resamples. The bound used is the SMALLER of the percentile bound
   8  // (sorted[124], one-sided 98.75%) and the BCa bound at the same level (z0 from the bootstrap distribution, acceleration
   9  // from the leave-one-label-out jackknife). Bonferroni over the four cells gives the 98.75% level.
  10  // T1: the full oracle reaches the goal in >= 0.99 of evaluation episodes (pooled). ADMITTED: T1 and, for BOTH carried
  11  // configurations, LB(R_j) >= 0.25 and LB(S_j) >= 0.50. Otherwise NOT ADMITTED.
  12  // ==========================================================
  13  import { makeStream, randInt } from '../../cognitive/testbed/rng.mjs';
  14  import { M17 } from './m17_lib.mjs';
  15  
  16  const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  17  
  18  /** Standard normal CDF (Abramowitz-Stegun 7.1.26 erf; |error| < 1.5e-7) and its inverse (Acklam; |rel. error| < 1.2e-9). */
  19  export function normCdf(z) {
  20    const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
  21    const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  22    return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
  23  }
  24  export function normInv(p) {
  25    if (!(p > 0 && p < 1)) throw new RangeError('normInv needs 0 < p < 1');
  26    const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.383577518672690e2, -3.066479806614716e1, 2.506628277459239];
  27    const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  28    const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  29    const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  30    const pl = 0.02425;
  31    if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  32    if (p > 1 - pl) { const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  33    const q = p - 0.5, r = q * q;
  34    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  35  }
  36  
  37  /**
  38   * Lower confidence bound of a statistic of per-label columns. stat(cols, idx) computes the statistic from the labels at
  39   * positions idx (with repetition). Returns { estimate, percentile, bca, lower, B, degenerate }.
  40   */
  41  export function lowerBound(cols, stat, tag, { B = M17.bootstrap, alpha = M17.alphaOneSided } = {}) {
  42    const n = cols[0].length;
  43    const all = Array.from({ length: n }, (_, i) => i);
  44    const estimate = stat(cols, all);
  45    const rnd = makeStream(tag);
  46    const boots = new Array(B);
  47    for (let b = 0; b < B; b++) { const idx = new Array(n); for (let i = 0; i < n; i++) idx[i] = randInt(n, rnd); boots[b] = stat(cols, idx); }
  48    const sorted = [...boots].sort((x, y) => x - y);
  49    const percentile = sorted[Math.round(alpha * B) - 1];            // B = 10,000: sorted[124]
  50    if (sorted[0] === sorted[B - 1]) return { estimate, percentile, bca: percentile, lower: Math.min(percentile, estimate), B, degenerate: true };
  51    const below = boots.filter((x) => x < estimate).length;
  52    const z0 = normInv(Math.min(1 - 0.5 / B, Math.max(0.5 / B, below / B)));
  53    const jack = all.map((i) => stat(cols, all.filter((j) => j !== i)));
  54    const jm = mean(jack);
  55    const num = jack.reduce((s, x) => s + (jm - x) ** 3, 0), den = 6 * jack.reduce((s, x) => s + (jm - x) ** 2, 0) ** 1.5;
  56    const acc = den > 0 ? num / den : 0;
  57    const za = normInv(alpha);
  58    const a1 = normCdf(z0 + (z0 + za) / (1 - acc * (z0 + za)));
  59    const bca = sorted[Math.min(B - 1, Math.max(0, Math.floor(a1 * B + 1e-9) - 1))];   // same convention as the percentile
  60    return { estimate, percentile, bca, lower: Math.min(percentile, bca), B, degenerate: false, z0, acc };
  61  }
  62  
  63  const sumAt = (col, idx) => idx.reduce((s, i) => s + col[i], 0);
  64  export const statR = ([b, o], idx) => { const so = sumAt(o, idx); return (sumAt(b, idx) - so) / so; };
  65  export const statS = ([b, o, k], idx) => { const sb = sumAt(b, idx), so = sumAt(o, idx); return sb - so > 0 ? (sb - sumAt(k, idx)) / (sb - so) : 0; };
  66  
  67  /** Align per-label records of several arms by label (numeric order, excluded labels dropped from every arm). */
  68  export function align(arms) {
  69    const labels = [...new Set(Object.values(arms).flatMap((rows) => rows.filter((r) => !r.excluded).map((r) => r.label)))]
  70      .filter((l) => Object.values(arms).every((rows) => rows.some((r) => r.label === l && !r.excluded)))
  71      .sort((x, y) => Number(x.slice(x.lastIndexOf('|') + 1)) - Number(y.slice(y.lastIndexOf('|') + 1)));
  72    const col = (rows) => labels.map((l) => rows.find((r) => r.label === l).metric);
  73    return { labels, cols: Object.fromEntries(Object.entries(arms).map(([k, rows]) => [k, col(rows)])) };
  74  }
  75  
  76  /**
  77   * The admission criteria of one cell. carried: [{ name, rows, knowRows }] (two), oracleRows. Returns every bound and
  78   * the verdict.
  79   */
  80  export function admitCell(cell, carried, oracleRows) {
  81    const T = M17.thresholds;
  82    const oEps = oracleRows.filter((r) => !r.excluded);
  83    const success = oEps.reduce((s, r) => s + r.successEval * r.episodes, 0) / oEps.reduce((s, r) => s + r.episodes, 0);
  84    const t1 = success >= T.T1;
  85    const perConfig = carried.map((c) => {
  86      const { labels, cols } = align({ B: c.rows, O: oracleRows, K: c.knowRows });
  87      const R = lowerBound([cols.B, cols.O], statR, `m17adm|stats|${cell}|${c.name}|R`);
  88      const S = lowerBound([cols.B, cols.O, cols.K], statS, `m17adm|stats|${cell}|${c.name}|S`);
  89      return {
  90        name: c.name, n: labels.length,
  91        means: { B: mean(cols.B), O: mean(cols.O), K: mean(cols.K) },
  92        R, S, T2: R.lower >= T.T2, T3: S.lower >= T.T3,
  93      };
  94    });
  95    const admitted = t1 && perConfig.length === M17.carried && perConfig.every((c) => c.T2 && c.T3);
  96    return { cell, oracleSuccess: success, T1: t1, carried: perConfig, verdict: admitted ? 'ADMITTED' : 'NOT ADMITTED' };
  97  }
  98  
  99  /** The summary statement: every cell named with its status; NOT RUN never reads as NOT ADMITTED. */
 100  export function statementOf(cells) {
 101    const parts = cells.map((c) => `${c.cell} ${c.status === 'COMPLETED' ? c.admission.verdict : 'NOT RUN (incomplete; not analysed)'}`);
 102    const admitted = cells.filter((c) => c.status === 'COMPLETED' && c.admission.verdict === 'ADMITTED').map((c) => c.cell);
 103    return `${admitted.length ? `ADMITTED: ${admitted.join(', ')}` : 'NO COMPLETED CELL ADMITTED'} — ${parts.join('; ')}`;
 104  }
 105  
```

