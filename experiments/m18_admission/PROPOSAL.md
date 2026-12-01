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
