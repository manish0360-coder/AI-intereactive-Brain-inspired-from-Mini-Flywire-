# Independent adversarial review: M17 task-admission screen (design)

You are asked for **one** independent, adversarial review of a research design. Your job is to **falsify it**: find
the errors, the hidden assumptions and the outcomes it gets wrong. Do not be agreeable. Where you agree, say why in
one line; spend your effort on what is wrong or unverifiable.

## Context

A small research programme builds a cognitive agent and tests capabilities on graph-navigation tasks.

**Two recent milestones found the same thing:** strong simple rules matched or beat the cognitive mechanisms on small
(24-node), deterministic, signposted worlds.
- M15: a tuned two-observation window matched a Bayesian change-point belief.
- M16: "stop exploring after the first success" matched or beat knowledge-guided exploration.

**The programme decided** that before building any further mechanism, tasks must first be *admitted*:
- strong simple baselines must demonstrably fail;
- an oracle must show the task is solvable;
- a capability-specific oracle must close a meaningful share of the gap.

M17 is the design of the first admission screen: 24 or 96 nodes × deterministic moves or uniform move success 0.75.

Nothing has been run except a structure and timing check. No tuning or admission label has been used. The design
document and verbatim excerpts of the code it relies on follow this prompt. Each excerpt carries its file, line range
and the SHA-256 of the whole source file at the stated commit.

## What to attack

Rate each item **VALID**, **FLAWED** (with a concrete counterexample or the exact line that breaks it) or
**UNVERIFIABLE FROM THE MATERIAL** (say what you would need).

1. **P2 and P3 (section 7.1), the central claim.**
   - **The claim:** a relational agent that stops exploring after its first success and repeats a failed move, and
     whose belief holds the correct unique most-probable next kind for every kind, takes exactly the full oracle's
     moves, step for step, in every evaluation world. So does the capability oracle KNOW. Per-label headroom is then
     exactly 0, and KNOW's share of the gap is exactly 1 when the selected baseline is STOP-based.
   - **Check against the code:**
     - are all untried exits at a node really tied **exactly** in the planner's values (`qValue`, v3 `compute`)?
     - does the tie-break (`makeSchemaAgent`) pick the signposted exit uniquely?
     - does the oracle (`oracleBestAction`) choose the same exit, and retry it after a failure?
     - are environment random draws shared, so equal actions give equal outcomes (`GraphEnv.step`)?
     - does STOP (the unknown-outcome mass multiplied by 0, via the v4 planner's `predictOf` hook) keep the agent on the
       known route and make it retry after a failure?
     - could v3's change detector (`changeMinN`, CUSUM) or v6's regime archive break the equality in stochastic cells?
2. **Consequence (section 7.1).** Is it right that every cell's admission reduces to how often the best relational
   learner enters an evaluation world with a wrong relation? What else could create headroom?
3. **Isolation (section 2).** Does going from 24 to 96 nodes change only the off-route territory, or also something
   that matters?
   - **Candidates to consider:** the number of candidate start–goal pairs; the length and content of warm-up paths
     that teach the relation; the cap; value-iteration convergence within the budget; the share of route-adjacent
     nodes.
   - **And noise:** does the move-success probability change only the dynamics?
4. **Baseline completeness (section 3).** Is any simple rule missing that would close a large-scale gap without
   relational knowledge, or that would make a relational learner bootstrap trivially? Is anything listed redundant?
   Is the selection rule (the better of the top two, chosen on admission labels) conservative as claimed?
5. **Oracles (sections 4–5).**
   - Is the full oracle optimal in expectation under uniform p?
   - Does KNOW differ from the baseline in the relation alone?
   - Could KNOW's advantage come from anything else, such as a different random-number path, or the tie-break with
     a one-hot belief behaving differently from a learned belief with the same most probable kind?
6. **Thresholds and statistics (section 6).**
   - Are 0.99, 0.25 and 0.50 justified without reference to results?
   - Is a ratio-of-means bootstrap with a one-sided 98.75% bound and Bonferroni over four cells appropriate?
   - Is "S = 0 in a resample with no gap" conservative?
   - Is n = 160, with an unknown between-label SD, defensible?
   - Is the power statement correct?
7. **Predictions (section 7.2).** Are the subjective expectations reasonable given the mechanism described? Is any
   outcome stated as empirical in fact determined, or the reverse?
8. **Validity (section 9).**
   - Would an admitted gap in the 96-node cells really reflect "learning relational structure from self-generated
     experience", or a quirk of the generator? The generator gives off-route neighbours of a route node any kind except
     the signpost kind.
   - Does the design test a cognitive capability rather than memory, search budget or brute force?
9. **The recommendation (section 10).** Is the 2×2 worth about 2.5× the cost of a 1 × 2 over scale alone? Is the
   pre-declared order and compute guard sound? Is NOT RUN correctly distinct from NOT ADMITTED?

## Required output

1. One line per item above: VALID / FLAWED / UNVERIFIABLE, and why.
2. **Material findings:** findings that would change the design, a threshold, a prediction or an admission outcome,
   each with the evidence.
3. **Minor findings.**
4. **Overall verdict**, exactly one of:
   - **SOUND:** run as designed;
   - **SOUND WITH CORRECTIONS:** list them; each must be a correction, not a redesign;
   - **NOT READY:** state the blocking reason.
5. **What you could not check** from the material.

## Rules for the review

- Do not propose new agent mechanisms.
- Do not propose thresholds chosen from any result.
- Do not assume code behaviour you cannot see in the excerpts; mark it UNVERIFIABLE.
- One review only: be complete the first time.

---

# Material A. The design document (verbatim)

Source: `experiments/m17_admission/PROPOSAL.md`, SHA-256 `30918918766b1f5d991d3033e6b553c53fc1dd181fac37cbe351e125ffcc276c`.

---

# M17 — Task-admission screen: scale × stochastic movement (design proposal)

> **DESIGN ONLY.** This proposal was written on 2026-11-30 at the owner's request ("Proceed with the M17 task-admission
> design proposal"). It is untracked: nothing is built, frozen or committed, and no development, tuning or admission
> label has been used. The one script run, `proposal_inputs/m17_feasibility.mjs`, measured world structure and planner
> timing only. It used labels `m17adm|feas|*`, which are barred from every later M17 run, and produced no agent
> outcome. The proposal is written to be self-contained for one independent adversarial review (section 11).

## 0. Summary

- **Question:** does larger scale, stochastic movement, or their interaction create a genuine capability gap that strong
  simple agents cannot close, on the signposted task family the programme already uses (tasks E6 and E7)?
- **Design:** a 2×2 screen (24 or 96 nodes × deterministic moves or a uniform move-success probability of 0.75), with
  everything else held fixed. Strong simple baselines are tuned on separate labels. Admission compares them with a full
  oracle (knows the map) and a capability oracle (knows only the true relation).
- **Thresholds, declared now:**
  - the full oracle reaches the goal within the step cap in ≥ 99% of episodes;
  - the best baseline's relative headroom over the oracle has a lower bound ≥ 0.25;
  - the capability oracle closes a lower bound ≥ 0.5 of that gap;
  - each bound is one-sided, with the family-wise error rate held at 0.05 across the four cells.
- **The key design finding (section 7):** most of this screen is fixed by how the task is built.
  - **The mechanism:** the signposts mark the shortest route.
    - A relational agent that holds the correct relation, stops exploring after its first success and retries a failed
      move takes exactly the oracle's steps, move for move.
    - The capability oracle with the same rules equals the full oracle exactly.
  - **The consequence:** every cell's admission reduces to one empirical quantity. That quantity is how often the best
    relational learner holds a wrong relation when it enters an evaluation world, i.e. whether the relation is learned
    from the agent's own experience at that scale and noise level.
  - **Predictions:**
    - both normal-scale cells are NOT ADMITTED, with high confidence;
    - the large-scale cells are genuinely uncertain;
    - stochastic movement is expected to matter little, because retrying neutralises noise.
- **Recommendation (section 10):** run the 2×2, in a pre-declared order and under a compute guard.
  - **Order:** the two normal-scale cells first. They are cheap anchors that check the construction claims exactly.
    Then large deterministic, then large stochastic.
  - **What it can show:** whether relational structure learning from self-generated experience breaks down at scale.
    That is a genuine cognitive question, not search budget or memory.
  - **If every cell is NOT ADMITTED:** the signposted family is exhausted for scale and noise, and the next admission
    lever must be a task whose cues are informative but not sufficient. That would be a new proposal, not a redesign of
    this one.

## 1. Research question and hypothesis

**Question.** On the signposted task family, does scale, stochastic movement, or their interaction create a task
on which:
- (a) the best of a set of strong, tuned simple agents falls well short of an agent that knows the map;
- (b) most of that shortfall is closed by knowing the cross-world relation alone?

**The hypothesised capability: acquiring and using relational structure** (which kind of place follows which on the way
to a goal), learned from the agent's own experience across worlds. It is the programme's M14–M16 thread.
- **Where it was established:** M14 and M15, on 24-node deterministic worlds. There, strong simple rules matched the
  mechanisms.
- **Why scale might change that:** M16 diagnosed that one exploratory episode reveals most of a 24-node world. In a
  larger world it should not, so knowing the relation might start to matter.

**Not hypothesised:** memory capacity, planning budget or raw exploration speed. All agents share the same planner
and budget, and the capability oracle differs from the baseline only in the relation (section 5).

## 2. The four task conditions

**Shared by all four cells.** All come from the existing machinery (`generateWorld`, E6's `planRoute`,
`signpostKinds` and `SignpostEnv`, `GraphEnv`, the runner):

| Property | Value, all cells |
|---|---|
| Label | a sequence of 28 fresh worlds: warm-up worlds t = 0..11, evaluation worlds t = 12..27 (as in E7) |
| Route | one start–goal pair at exactly **4 hops** with a unique shortest route (`planRoute(world, wl, 4)`), uniform among candidates |
| Kinds | 4 kinds; every route is signposted by the canonical relation σ (k → k + 1 mod 4) from a random phase, **exactly** (`signpostKinds`), in warm-up and evaluation alike. No reversal, no noisy signposts |
| Observation | `{node, nActions, goal, kind, exitKinds}` (E6's `SignpostEnv`); the goal is cued; no reliability, map or distance information |
| Episodes | warm-up: 1 episode per world; evaluation: **6 episodes** per world, all from the same start |
| Agent per world | a fresh world model in every world. Relational beliefs are carried across worlds and learned with M15's unit: one observation per kind per world, from the world's first goal-reaching episode |
| Step cap | **200 × N / 24** per episode: 200 at N = 24, 800 at N = 96. A capped episode counts the cap |
| Metric | per label and arm: mean steps per evaluation episode (16 worlds × 6 episodes) |

**What varies:**

| Cell | Nodes N | Edges | Max degree | Move success p |
|---|---|---|---|---|
| ND, normal deterministic | 24 | 30 | 4 | 1 |
| NS, normal stochastic | 24 | 30 | 4 | 0.75 on every edge |
| LD, large deterministic | 96 | 120 | 4 | 1 |
| LS, large stochastic | 96 | 120 | 4 | 0.75 on every edge |

**How the comparisons are isolated:**
- **Scale changes only the territory around a fixed task.**
  - **Held fixed:** edge density (1.25 N) and the degree cap.
  - **Measured, not assumed:** mean degree is 2.50 and the leaf share 0.225–0.238 at every size
    (`m17_feasibility.out`).
  - **Also fixed:** the route length (4) and therefore the oracle's cost, the number of kinds, and the warm-up and
    evaluation schedule.
  - **What grows:** the number of off-route places and exits in which an agent can get lost.
  - **The cap scales with N,** so truncation does not differ by scale.
- **Stochasticity changes only the move dynamics.**
  - **Within a scale,** the deterministic and stochastic cells use identical labels, worlds, routes, kinds, phases and
    agent random streams; only p differs.
  - **p is uniform across edges,** so the shortest route stays the optimal route in expectation (expected cost 4 / p =
    5.33 steps). A failed move leaves the agent where it is (`env.mjs`), and nothing is ever blocked.
  - **Why 0.75:** it is the mean of the reliability range U[0.5, 1] used in the CF-06 design. It is a prior design
    value, not an M16 result, and is moderate: a 4-step route is traversed without any failure with probability
    0.32.
- **The interaction (LS against LD, NS and ND)** is the only cell where scale and noise act together.

**What is new code (later, after approval only):** one task file that builds these sequences at a given N and p from
the existing functions. E7's `planSequence` fixes N = 24.

## 3. Baselines and tuning

**Base agents.** All existing; each uses the adopted agent's loop (AD-13: world model v6, ρ = ½, h = 0.01, value
iteration, budget 100), except MBVI3.

| Base | Relational belief (tie-break among exactly tied exits; M14/M15 adapter) |
|---|---|
| MBVI3 | none (world model v3; the programme's baseline) |
| ADOPTED | none (AD-13) |
| NEWEST | M15's NEWEST |
| WINDOW w, w ∈ {2, 3, 4} | M15's WINDOW, α = ½ (the window is tuned by selection) |
| FREQ | M15's FREQ (Dirichlet counting, α = ½). Added because a counting learner is the natural robust simple learner of a relation from noisy early observations |
| M15 | M15's agent: BOCPD, h = 0.01, α = ½. It is distinct from FREQ and NEWEST in how it weighs old against new evidence, which matters exactly when early observations are noisy |

**Modifiers.** Simple, parameter-free rules, applied on top of any base agent:
- **STOP:** after a world's first goal-reaching episode, the planner's unknown-outcome mass is multiplied by 0 for the
  rest of that world, so it does no further optimistic exploration.
  - This is M16's stop-after-success rule without the "contradiction" restore. Nothing is ever blocked in this task,
    and under stochastic moves the restore would fire on every ordinary failure.
- **PERSIST:** after a move that failed (the agent did not move), repeat the same action.
  - **Why it is required:** without it, the adopted loop abandons the signposted exit after one failure. A failed exit
    is strictly worse than any untried exit under the planner's optimism, and the relational tie-break acts only on
    exact ties.
  - **Why that matters:** leaving PERSIST out would let a stochastic cell be admitted because of a tie-breaking
    artefact that a trivial rule removes. PERSIST is inert in deterministic cells (no move ever fails).

**Configurations:**
- 8 bases × {plain, STOP} in deterministic cells: 16 configurations (PERSIST cannot change anything there);
- 8 bases × {plain, STOP, PERSIST, STOP + PERSIST} in stochastic cells: 32 configurations.

**Separation of labels:**

| Namespace | Use |
|---|---|
| `m17adm|feas|*` | structure and timing only; used once, for this proposal; barred |
| `m17adm|tune|0..39` | per cell, every configuration runs on these 40 labels; it is the only place baselines are tuned or selected |
| `m17adm|admit|0..159` | per cell, only the top two configurations, the full oracle and the capability oracle run on these 160 labels |

**Selection rule:**
- **On the tuning labels:** the two configurations with the lowest mean steps per evaluation episode are carried
  forward.
- **On the admission labels:** B is the better of those two. Choosing the better of two on the admission labels
  favours the baseline, so it makes admission harder, never easier. No other choice is made on admission labels.
- **Thresholds:** they are fixed in this document and are not revisited after any tuning outcome.

**Compute guard:**
- **Pruning is allowed only within a cell's tuning stage,** after 10 tuning labels: a configuration whose mean steps
  exceed 3 × the current best configuration's is dropped.
- **The risk is declared:** dropping a would-be winner weakens the baseline. A factor of 3 makes that unlikely.

## 4. The full oracle

**The existing `ORACLE` agent** (`cognitive/agents/oracle.mjs`), driven by the privileged channel `env.oracleBestAction()`:
- **Each step:** it takes the shortest-path exit on the true graph. With p uniform, that is the optimal policy in
  expectation.
- **After a failed move:** it takes the same exit again.
- **Its privileges:** the map and the goal's position. It establishes solvability and the cost ceiling:
  - deterministic cells: exactly 4.000 steps per episode;
  - stochastic cells: 5.333 in expectation.

## 5. The capability oracle (KNOW)

**KNOW is the selected best baseline with its relational belief replaced by the true relation** (M15's `FIXED` belief
set to σ). If the best baseline has no belief, the true relation is added as its tie-break.
- **Its only privilege is the relation.** It has the same loop, planner, budget, modifiers and random streams as the
  baseline. It has no map, no reliability information and no other change.
- **So any advantage over B is due to knowing the relation alone.** That is the check against unrelated privileges.

**Rejected candidates:**
- **A reliability oracle** (true p given to the model). With PERSIST in the baseline set, it is equal to its baseline
  by construction (section 7).
- **A hand-coded signpost follower.** It would add a policy as well as information, which is an unrelated privilege.

## 6. Admission criteria (numerical, declared before any label is used)

For each cell c, with per-label means B_l (selected baseline), O_l (full oracle) and K_l (KNOW) on the 160 admission
labels:

| | Criterion | Rule |
|---|---|---|
| T1 | Solvable | the full oracle reaches the goal within the cap in **≥ 99%** of evaluation episodes, pooled over labels |
| T2 | Headroom | **R_c = (B̄ − Ō) / Ō**, lower bound **≥ 0.25** |
| T3 | Capability share | **S_c = (B̄ − K̄) / (B̄ − Ō)**, lower bound **≥ 0.50** |

The cell is **ADMITTED** only if T1, T2 and T3 all pass. Otherwise it is **NOT ADMITTED**, a terminal result:
the task is not redesigned, retuned or rerun to pass.

**Why these numbers.** None comes from any result; they follow from the task's units and the purpose of admission.
- **T1, 0.99:**
  - **The purpose:** if the oracle itself fails, the gap measures the task, not a missing capability.
  - **Why not 1.0:** 1.0 would make a single freak capped episode decisive.
  - **What is expected:** the analytic probability that the oracle hits the cap is astronomically small (it would need
    at least 197 failures in 200 attempts), so T1 is an implementation check.
- **T2, 0.25:**
  - **In task units:** at normal scale the oracle's cost is 4 steps per episode, so 0.25 is one wasted move per
    episode, the smallest unit of path cost. A gap below one move per episode is not a capability gap.
  - **Why it is relative:** a relative threshold keeps that meaning in every cell (1.33 moves at p = 0.75).
  - **Room for a mechanism:** it leaves room for a later mechanism to show an effect, since closing half the gap is
    half a move per episode, which is resolvable with labels in the hundreds.
- **T3, 0.50:**
  - **The purpose:** the hypothesised capability must account for most of the gap. Otherwise the gap is mainly about
    something else, and a mechanism for this capability could not close most of it.
  - **The lower bound must clear one half, not the point estimate,** so a weakly attributed gap is not admitted.

**Statistics:**
- **Unit:** the label (a 28-world sequence). R and S are ratios of means over labels.
- **Bootstrap:** labels are resampled 10,000 times (stream `m17adm|stats|<cell>|<statistic>`, labels in numeric
  order).
- **Lower bound:** the 1.25th percentile (`sorted[124]`), i.e. one-sided at 98.75%. That is a Bonferroni split of
  family-wise α = 0.05 over the four cells.
- **Combining T2 and T3:** both bounds must pass (an intersection-union test), so no further correction is needed.
- **A resample with B̄ − Ō ≤ 0** counts S = 0 (conservative).

**Power and sample size:**
- **When T2 passes:** with n = 160, T2 passes with probability ≥ 0.8 when the true R ≥ 0.25 + (2.24 + 0.84) σ_R /
  √160 = 0.25 + 0.244 σ_R. Here σ_R is the between-label standard deviation of per-label relative headroom; for
  σ_R ≤ 1 that holds at true R ≥ 0.49, about twice the threshold.
- **σ_R is unknown before data.** It is not estimated from M16 or from tuning outcomes. A larger σ_R makes a true gap
  more likely to end INCONCLUSIVE, and inconclusive counts as NOT ADMITTED. That is the declared cost of fixing n in
  advance.
- **T3:** where KNOW equals the oracle exactly (section 7), S is precise once there is any gap.

## 7. Predictions

### 7.1 Fixed by construction (deterministic arithmetic of the code; checked exactly at run time)

**P1. The full oracle.**
- Deterministic cells: exactly 4 steps per episode, 100% solvable.
- Stochastic cells: 5.333 expected steps, solvable (P(cap) < 10⁻¹⁰⁰).

**P2. A relational learner that is right takes the oracle's path, move for move.** Take a relational STOP agent (with
PERSIST in stochastic cells) whose belief holds the correct, unique most-probable next kind for every kind when it
enters an evaluation world.
- **First episode:**
  - At each route node, every exit is new, so the planner values them all equally. The tie-break picks the unique exit
    whose kind follows the current one (signposting guarantees there is exactly one).
  - A failed move is repeated (PERSIST), exactly as the oracle repeats it.
  - Both draw the same environment random numbers, so the agent's steps equal the oracle's.
- **Later episodes:**
  - STOP leaves no optimism, so the only valued path is the known route.
  - A failed move is retried, because the untried exits have no value left.
- **Its correct belief is preserved,** since every observation it makes is a route step.
- **Per-label headroom is therefore exactly 0** in every such label.

**P3. KNOW, when built on a STOP agent, equals the full oracle in every label** (P2 with the true relation). If the
selected baseline is STOP-based, S = 1 exactly whenever B̄ > Ō.

**P4. PERSIST is inert in deterministic cells.**

**Consequence.** In every cell, admission depends on one empirical quantity: **how often, and at what cost, the best
relational learner enters an evaluation world with a wrong relation**, together with the cost of the non-relational
baselines.

### 7.2 Empirical, with declared expectations

The probabilities below are subjective, stated so the review can judge them. They are not measurements.

| Cell | Expected outcome | Confidence | Basis |
|---|---|---|---|
| ND | NOT ADMITTED, R ≈ 0 | high (≈ 0.9) | at 24 nodes the relation was learned within the warm-up in every label: zero most-probable-kind errors in M16's design calculation and in M15. Prior evidence, used only for this prediction, not for any threshold |
| NS | NOT ADMITTED, R ≈ 0 | high (≈ 0.85) | with PERSIST, noise cannot divert a correct learner (P2); it can only change the warm-up paths that teach the relation |
| LD | **uncertain**; P(ADMITTED) ≈ 0.35 | low | before the relation is known, a first path in a 96-node world is long and mostly off-route. Its observations are mostly not route steps, so whether counting or windowed learners settle on σ within 12 warm-up worlds is open. If they do not, a 96-node world is expensive to wander, and KNOW would close the gap (P3) |
| LS | as LD, perhaps slightly more likely admitted | low | noise lengthens warm-up exploration; PERSIST removes its direct effect |

**Diagnostics** (reported, not gated):
- the share of (label, evaluation world) pairs in which the selected baseline's most probable kind is wrong for a route
  kind;
- the steps spent in those worlds;
- each configuration's tuning-stage mean;
- the share of capped episodes.

## 8. Feasibility (`proposal_inputs/m17_feasibility.out`; structure and timing only)

- **Structure:** at N = 24, 48, 96 and 192 (edges 1.25 N, degree cap 4), every one of 100 generated worlds per size
  has a unique 4-hop route and can be signposted. Candidate start–goal pairs per world: 87, 408, 1,252 and 3,036. Mean
  degree is 2.50 at every size.
- **Cost per decision step** on a fully known world (this machine: 12 logical cores, 33.6 GB):

| N | Model update | Value iteration from scratch | Value iteration, warm | Typical step | Worst step (budget of 100 sweeps) |
|---|---|---|---|---|---|
| 24 | 0.47 ms | 0.62 ms (5 sweeps) | 0.28 ms | 0.76 ms | ≈ 12.9 ms |
| 96 | 1.94 ms | 1.50 ms (9 sweeps) | 0.35 ms | 2.28 ms | ≈ 18.6 ms |
| 192 | 3.76 ms | 2.63 ms (9 sweeps) | 0.56 ms | 4.32 ms | ≈ 33 ms |

- **Projected size.** Per cell, configuration-label runs: deterministic 16 × 40 + 4 × 160 = 1,280; stochastic
  32 × 40 + 4 × 160 = 1,920. Total 6,400, half of them at N = 96. Each run is 108 episodes. Mean steps per episode
  S̄ is an outcome and unknown, so the projection is a bracket:

| Assumed S̄ | Normal cells, serial | Large cells, serial | Whole study on 4 workers |
|---|---|---|---|
| 50 | 3.6 h | 10.9 h | ≈ 3.6 h |
| 200 | 14.6 h | 43.7 h | ≈ 15 h |
| every episode capped (upper bound, typical step cost) | 14.6 h (cap 200) | 7.3 d (cap 800) | ≈ 2.0 d |

- **Choice of N = 96 for the large scale.** It is 4× the normal size, so a single episode can no longer see most of the
  world, at about 3× the step cost.
  - N = 192 would double the cost again, for a contrast M16's diagnosis does not need.
  - N = 48 (2×) is a weaker test of that diagnosis.
- **Compute guard.**
  - **Order:** the cells run in the order ND, NS, LD, LS.
  - **Projection:** after ND and NS, the remaining runtime is projected from the measured per-run times (time only,
    no outcome is used).
  - **If it exceeds 48 h on 4 workers:** LS runs last, and if stopped it is reported **NOT RUN**, distinct from NOT
    ADMITTED.
  - **A sharper design is not needed:** the normal cells are cheap.

## 9. Risks and validity

| Risk | Status in this design |
|---|---|
| Scale confounded with difficulty or episode length | **Held fixed:** route length, oracle cost, degree distribution, kinds, schedule, and the cap per node. **Varies:** only the off-route territory. Larger worlds are harder to wander in; that is the intended contrast, not a confound |
| Stochasticity making the task unsolvable | uniform p = 0.75 and no blocks keep the shortest route optimal and the oracle's cost finite (P1); T1 checks it |
| Oracle privilege mismatch | the full oracle defines the ceiling only; KNOW differs from the baseline in the relation alone (section 5) |
| Baseline tuning bias | every configuration gets the same 40 tuning labels; selection happens only there; the top two run on admission labels and the better is kept, which works against admission; PERSIST and STOP are included so trivial rules cannot leave an artificial gap; a pruning factor of 3 is declared |
| Ceiling and floor effects | **Ceiling:** the normal cells are predicted at R ≈ 0; that is a NOT ADMITTED, not a flaw. **Floor:** capped episodes count the cap, which lowers B̄ and therefore R, so censoring works against admission |
| Computational cost | measured (section 8); guarded order; NOT RUN is distinct from NOT ADMITTED |
| Task construction favouring a planned mechanism | **declared, and the main limitation:** exact signposts make the relation sufficient for optimality (P2, P3). An admitted gap would be purely about acquiring the relation. Any later mechanism must not use generator-specific facts, such as off-route neighbours of a route node never carrying the signpost kind. KNOW's closure is fixed at 1 for STOP-based baselines, so T3 only confirms that the gap is about the relation; it says nothing about how general the capability is |
| Cognitive capability or something cheaper? | All arms share the planner, its budget and the per-world memory, so a gap is not search budget or memory. Brute force is controlled: the full oracle shows what knowing the map gives, and KNOW shows what knowing the relation alone gives. An admitted gap would mean "learning abstract structure from self-generated, noisy experience fails at scale": a genuine cognitive problem (bootstrapping an abstraction that is itself needed to collect good evidence for it) |
| Two oracles making T3 trivial | T3 is fixed only if the selected baseline is STOP-based. That is reported, and T2 carries the empirical content |

## 10. Recommendation

**Run the 2×2 as specified, in the order ND → NS → LD → LS, under the compute guard.**
- **It is affordable:** about 4–15 h on 4 workers under plausible assumptions.
- **It is not confounded:** section 2's isolation is measured, not assumed.
- **It is informative even though most of it is determined:**
  - **The normal cells are the anchors.** They are cheap, and they check P1–P4 exactly in code; any mismatch is an
    implementation error, found before the expensive cells run.
  - **LD carries the main empirical question.** Does relational structure learning bootstrap from self-generated
    experience when one episode no longer reveals the world?
  - **LS is the only place the interaction can show.**
- **The 2×2 is preferred to the simpler 1 × 2 over scale alone (ND, LD),** even though it costs about 2.5× as much
  (6,400 against 2,560 runs; the stochastic cells tune twice as many configurations). It is still affordable, and it
  is the only way to test the interaction the owner asked about.
- **The 1 × 2 is the declared fallback.** The compute guard already makes LS the first cell dropped.

**If all four cells are NOT ADMITTED, that is the expected terminal result for this family.** It means the signposted
family cannot produce a relational capability gap under scale or noise, because a correct relation makes the task easy
and the relation is learnable. The next admission proposal would then need a family whose cues are informative but not
sufficient: for example signposts on only part of the route, cues whose meaning differs between contexts, or aliased
places. It must be a new task family, designed and admitted the same way, not a modified version of this one.

**Not recommended:**
- adding reliability heterogeneity, noisy signposts or reversals here; they would change several properties at once;
- N = 192;
- any new agent mechanism.

## 11. For the independent adversarial review

The claims most worth attacking:
1. **P2 and P3**, that a correct relational STOP + PERSIST agent and KNOW take the oracle's steps move for move. They
   depend on: exact ties among untried exits; signpost uniqueness; the oracle's retry behaviour; shared random draws.
2. **Isolation:** that scale changes only the off-route territory. Mean degree and leaf share are measured; is
   anything else changing, such as the number of candidate pairs (route selection is uniform among them)?
3. **Baseline completeness:** is there a simple rule missing that would close a large-scale gap without relational
   knowledge? Candidates: graph-distance heuristics are unavailable, because the agents get no map or distance; a
   random restart?
4. **Threshold rationale:** is "one wasted move per episode" the right unit; is 0.5 the right share; does the
   Bonferroni split fit the decision?
5. **Sample size:** n = 160 with σ_R unknown.
6. **Does the 2×2 add enough over a 1 × 2,** given that stochasticity is predicted to be nearly inert?
7. **Is "relational structure learning at scale" really the capability exposed,** or would an admitted gap reflect a
   quirk of how off-route kinds are generated?

**Files:**
- `PROPOSAL.md` (this document);
- `proposal_inputs/m17_feasibility.mjs` and `.out` (structure and timing only).

`experiments/m17/` is a legacy record and is not touched.

---

# Material B. The feasibility output (verbatim)

Source: `experiments/m17_admission/proposal_inputs/m17_feasibility.out`, SHA-256 `69178e8c9f22912f2a4aa0d9830c766cc3bced5348c23e766b9e4528471de983`.

```text
M17 feasibility (structure and compute only; no agent acts in a task, no outcome is produced)

1. Structure: worlds with a unique 4-hop route, signposting, degree
  N =  24 (edges 30): unique 4-hop route in 100/100 worlds (mean candidate pairs 87); signposted 100/100; mean degree 2.50; leaf share 0.225
  N =  48 (edges 60): unique 4-hop route in 100/100 worlds (mean candidate pairs 408); signposted 100/100; mean degree 2.50; leaf share 0.233
  N =  96 (edges 120): unique 4-hop route in 100/100 worlds (mean candidate pairs 1252); signposted 100/100; mean degree 2.50; leaf share 0.235
  N = 192 (edges 240): unique 4-hop route in 100/100 worlds (mean candidate pairs 3036); signposted 100/100; mean degree 2.50; leaf share 0.238

2. Compute per decision step on a fully known world (median over worlds, milliseconds)
  N =  24: update 0.47  cold VI 0.62 (5 sweeps)  warm VI 0.28  step (update + warm VI) 0.76
  N =  48: update 0.95  cold VI 0.78 (7 sweeps)  warm VI 0.19  step (update + warm VI) 1.14
  N =  96: update 1.94  cold VI 1.50 (9 sweeps)  warm VI 0.35  step (update + warm VI) 2.28
  N = 192: update 3.76  cold VI 2.63 (9 sweeps)  warm VI 0.56  step (update + warm VI) 4.32
```

---

# Material C. Code excerpts (verbatim)

All read at commit `2acaf42a677f417738fc9858552716728c4b5220`. Line numbers are the file's own. The SHA-256 is of the whole file.

## `cognitive/core/planner.mjs`, lines 1–41: the frozen core planner: Q values, value iteration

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
```

## `cognitive/mind/v4/planner.mjs`, lines 1–42: the planner with the predictOf hook (STOP would use it)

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
```

## `cognitive/mind/v3/world_model.mjs`, lines 36–41: world model v3: defaults (changeMinN, changeHazard)

SHA-256 `4363d24935d437b133a06eee5642f7aa5fae84681aa78c9d38d15e2853a6537b`

```js
  36  export const WM3_DEFAULTS = Object.freeze({
  37    poolMove: true, poolDest: true, hyperMean0: 0.5, hyperN0: 1, strength0: 2, strengthGrid: Object.freeze([1, 2, 4, 8, 16, 32, 64]),
  38    emIterations: 25, piBlock: 0.05, kappa: 0.25,
  39    resets: true, changeHazard: 0.002, changeAlt: 0.9, changeMinN: 5,
  40    beta0: 0.1, rewardResetMinN: 5, rewardResetTau: 0.05, globalRewardReset: false,
  41  });
```

## `cognitive/mind/v3/world_model.mjs`, lines 103–122: v3: prediction for a pair (untried pairs: N = 0)

SHA-256 `4363d24935d437b133a06eee5642f7aa5fae84681aa78c9d38d15e2853a6537b`

```js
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
```

## `cognitive/mind/v3/world_model.mjs`, lines 135–180: v3: CUSUM change detection and update

SHA-256 `4363d24935d437b133a06eee5642f7aa5fae84681aa78c9d38d15e2853a6537b`

```js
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
```

## `cognitive/mind/v6/world_model.mjs`, lines 48–60: v6: defaults and the regime belief

SHA-256 `bb1932c33c77065b4ad5c46550b26dc34e7a891e802197641333b7bf6d31d3d0`

```js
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
```

## `cognitive/mind/v6/world_model.mjs`, lines 94–126: v6: prediction with archives, update

SHA-256 `bb1932c33c77065b4ad5c46550b26dc34e7a891e802197641333b7bf6d31d3d0`

```js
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
```

## `cognitive/mind/v6/agent.mjs`, lines 13–36: the adopted agent loop (defaults; act)

SHA-256 `fe11cb82cc01b97350e30ad2cf9009400fb083eefc87bb70b8d2776f810a1f6e`

```js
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
```

## `cognitive/testbed/adopted_agent.mjs`, lines 20–31: the adopted agent (AD-13): rho fixed at 1/2

SHA-256 `3e31706140e0a31d3029b0dfc14c186782c5708d4f26bb24cd5d8fa25b9221da`

```js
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
```

## `cognitive/mind/schema/agent.mjs`, lines 23–76: the tie-break agent used by every relational baseline

SHA-256 `f86c6357c4d2d71abfab8922b61e1305fc1f490d6d1a308d5193d987b187771c`

```js
  23  export function makeSchemaAgent({ rng, params = {}, schema = null, learn = false, kind = 'SCHEMA' }) {
  24    const P = { ...VOL_DEFAULTS, ...params };
  25    const model = makeWorldModel6(P);
  26    const V = new Map();
  27    let cue;
  28    let visits = [];
  29    const stats = { decisions: 0, ties: 0, schemaNarrowed: 0, schemaDecided: 0, learnedEpisodes: 0 };
  30    const planOpts = () => ({
  31      gamma: P.gamma, vOpt: P.vOpt,
  32      rewardOf: cue !== null ? (s2) => (s2 === cue ? 1 : 0) : (s2) => model.rewardProb(s2),
  33      doneOf: cue !== null ? (s2) => (s2 === cue ? 1 : 0) : (s2) => model.doneProb(s2),
  34    });
  35    const note = (o) => { if (o && o.exitKinds) visits.push({ node: o.node, kind: o.kind, exitKinds: [...o.exitKinds] }); };
  36    return {
  37      kind,
  38      act(obs) {
  39        model.visit(obs.node, obs.nActions);
  40        if (obs.goal !== cue) { cue = obs.goal; V.clear(); }
  41        if (!visits.length) note(obs);
  42        const opts = planOpts();
  43        valueIteration(model, V, { budget: P.budget, theta: P.theta, ...opts });
  44        stats.decisions++;
  45        const q = qValues(model, V, obs.node, opts);
  46        const best = Math.max(...q);
  47        const tied = q.map((x, i) => (x === best ? i : -1)).filter((i) => i >= 0);
  48        if (tied.length > 1) {
  49          stats.ties++;
  50          if (schema && obs.exitKinds) {
  51            const sc = tied.map((a) => schema.score(obs.kind, obs.exitKinds[a]));
  52            const top = Math.max(...sc);
  53            const keep = tied.filter((_, i) => sc[i] === top);
  54            if (keep.length < tied.length) {
  55              stats.schemaNarrowed++;
  56              if (keep.length === 1) { stats.schemaDecided++; return keep[0]; }
  57              return keep[Math.floor(rng() * keep.length)];
  58            }
  59          }
  60        }
  61        return argmaxRandomTie(q, rng);
  62      },
  63      observe(tr) {
  64        const { obs, action, reward, next, done, truncated } = tr;
  65        model.visit(next.node, next.nActions);
  66        model.update(obs.node, action, next.node, reward, done);
  67        if (next.node !== obs.node) note(next);
  68        if (done || truncated) {
  69          if (done && reward > 0 && learn && schema && schema.learnable && visits.length > 1) { schema.learnEpisode(visits); stats.learnedEpisodes++; }
  70          visits = [];
  71        }
  72      },
  73      inspect: () => ({ schemaStats: { ...stats }, model: { states: model.states().size } }),
  74      _model: model, _V: V,
  75    };
  76  }
```

## `cognitive/mind/relation_belief/agent.mjs`, lines 15–34: the belief adapter (score = predictive probability)

SHA-256 `26b28a6e8b14ed6e3f22b7df92cfc5291f4c660ce43b9cd3ffb638d4fb6055b7`

```js
  15  import { makeSchemaAgent } from '../schema/agent.mjs';
  16  import { observationsOfEpisode } from './belief.mjs';
  17  
  18  /** The schema interface M14's agent expects, backed by a belief set. absorbed collects every observation passed on. */
  19  export function beliefAsSchema(belief, absorbed = []) {
  20    return {
  21      nKinds: belief.K,
  22      learnable: belief.learnable,
  23      score: (k, j) => belief.predictive(k)[j],
  24      learnEpisode(visits) {
  25        for (const [k, y] of observationsOfEpisode(visits, belief.K)) { belief.observe(k, y); absorbed.push([k, y]); }
  26      },
  27    };
  28  }
  29  
  30  export function makeBeliefAgent({ rng, params = {}, belief = null, learn = false, kind = 'BELIEF_TIE' }) {
  31    const absorbed = [];
  32    const agent = makeSchemaAgent({ rng, params, schema: belief ? beliefAsSchema(belief, absorbed) : null, learn, kind });
  33    return { ...agent, absorbed: () => absorbed.map((x) => [...x]) };
  34  }
```

## `cognitive/mind/relation_belief/belief.mjs`, lines 27–136: uniqueMode; NEWEST, WINDOW, FREQ, BOCPD; belief sets; FIXED (KNOW)

SHA-256 `de53eaaee5be49e2ae3e8cbbeca39872f74e5ff99646181a0780003de3c12f37`

```js
  27  export function uniqueMode(v) {
  28    const m = Math.max(...v);
  29    const at = [];
  30    for (let i = 0; i < v.length; i++) if (v[i] === m) at.push(i);
  31    return at.length === 1 ? at[0] : null;
  32  }
  33  const dirichletPredictive = (counts, alpha) => {
  34    const S = counts.reduce((a, b) => a + b, 0) + counts.length * alpha;
  35    return counts.map((x) => (x + alpha) / S);
  36  };
  37  
  38  /** One kind's belief under a rule. spec: { rule, alpha, h, w } as the rule needs. */
  39  export function makeKindBelief(spec, K) {
  40    const { rule } = spec;
  41    let frozen = false, n = 0;
  42    const guard = () => { if (frozen) throw new Error('a frozen belief cannot observe'); };
  43    const check = (y) => { if (!Number.isInteger(y) || y < 0 || y >= K) throw new Error(`observation ${y} is not a kind`); };
  44    if (rule === 'FREQ') {
  45      const counts = fill(K, 0);
  46      return {
  47        rule, observe(y) { guard(); check(y); counts[y]++; n++; },
  48        predictive: () => dirichletPredictive(counts, spec.alpha),
  49        freeze() { frozen = true; }, isFrozen: () => frozen,
  50        snapshot: () => ({ rule, n, counts: [...counts], frozen }),
  51      };
  52    }
  53    if (rule === 'NEWEST') {
  54      let last = null;
  55      return {
  56        rule, observe(y) { guard(); check(y); last = y; n++; },
  57        predictive: () => (last === null ? fill(K, 1 / K) : Array.from({ length: K }, (_, j) => (j === last ? 1 : 0))),
  58        freeze() { frozen = true; }, isFrozen: () => frozen,
  59        snapshot: () => ({ rule, n, last, frozen }),
  60      };
  61    }
  62    if (rule === 'WINDOW') {
  63      const { w, alpha } = spec;
  64      if (!Number.isInteger(w) || w < 1) throw new Error('WINDOW needs an integer w >= 1');
  65      let counts = fill(K, 0), resets = 0;
  66      const recent = [];
  67      return {
  68        rule, observe(y) {
  69          guard(); check(y); n++;
  70          counts[y]++;
  71          recent.push(y); if (recent.length > w) recent.shift();
  72          if (recent.length === w && recent.every((x) => x === recent[0]) && uniqueMode(counts) !== recent[0]) { counts = fill(K, 0); counts[recent[0]] = w; resets++; }
  73        },
  74        predictive: () => dirichletPredictive(counts, alpha),
  75        freeze() { frozen = true; }, isFrozen: () => frozen,
  76        snapshot: () => ({ rule, w, n, counts: [...counts], recent: [...recent], resets, frozen }),
  77      };
  78    }
  79    if (rule === 'BOCPD') {
  80      const { h, alpha } = spec;
  81      if (!(h > 0 && h < 1)) throw new Error('BOCPD needs 0 < h < 1');
  82      const A = K * alpha;
  83      let runs = [{ r: 0, p: 1, counts: fill(K, 0) }];
  84      return {
  85        rule, observe(y) {
  86          guard(); check(y); n++;
  87          const pi = runs.map((s) => (alpha + s.counts[y]) / (A + s.r));
  88          const change = runs.reduce((t, s, i) => t + s.p * pi[i] * h, 0);
  89          const grown = runs.map((s, i) => ({ r: s.r + 1, p: s.p * pi[i] * (1 - h), counts: s.counts.map((v, j) => v + (j === y ? 1 : 0)) }));
  90          const next = [{ r: 0, p: change, counts: fill(K, 0) }, ...grown];
  91          const z = next.reduce((t, s) => t + s.p, 0);
  92          for (const s of next) s.p /= z;
  93          runs = next.filter((s) => s.p >= PRUNE);
  94        },
  95        predictive() {
  96          const p = fill(K, 0);
  97          for (const s of runs) for (let j = 0; j < K; j++) p[j] += s.p * (alpha + s.counts[j]) / (A + s.r);
  98          return p;
  99        },
 100        /** P(r_t <= 3): the change uncertainty (reported). */
 101        shortRun: () => runs.filter((s) => s.r <= 3).reduce((t, s) => t + s.p, 0),
 102        freeze() { frozen = true; }, isFrozen: () => frozen,
 103        snapshot: () => ({ rule, h, n, runs: runs.map((s) => ({ r: s.r, p: s.p, counts: [...s.counts] })), frozen }),
 104      };
 105    }
 106    throw new Error(`unknown belief rule ${rule}`);
 107  }
 108  
 109  /** A belief for every kind 0..K-1 under one rule. */
 110  export function makeBeliefSet(spec, K) {
 111    if (spec.rule === 'FIXED') return makeFixedBeliefSet(K);
 112    const kinds = Array.from({ length: K }, () => makeKindBelief(spec, K));
 113    return {
 114      K, rule: spec.rule, spec: { ...spec }, learnable: true,
 115      predictive: (k) => kinds[k].predictive(),
 116      observe(k, y) { kinds[k].observe(y); },
 117      freeze() { for (const b of kinds) b.freeze(); },
 118      isFrozen: () => kinds.every((b) => b.isFrozen()),
 119      shortRun: (k) => (kinds[k].shortRun ? kinds[k].shortRun() : null),
 120      snapshot: () => ({ K, spec: { ...spec }, kinds: kinds.map((b) => b.snapshot()) }),
 121    };
 122  }
 123  
 124  /** The privileged reference: p_k = theta(k), set by the evaluator per world (setTheta). It never learns. */
 125  export function makeFixedBeliefSet(K) {
 126    let theta = () => fill(K, 1 / K);
 127    return {
 128      K, rule: 'FIXED', spec: { rule: 'FIXED' }, learnable: false, privileged: true,
 129      setTheta(fn) { theta = fn; },
 130      predictive: (k) => [...theta(k)],
 131      observe() { throw new Error('a fixed belief cannot observe'); },
 132      freeze() {}, isFrozen: () => true, shortRun: () => null,
 133      snapshot: () => ({ K, spec: { rule: 'FIXED' }, table: Array.from({ length: K }, (_, k) => [...theta(k)]) }),
 134    };
 135  }
 136  
```

## `cognitive/mind/relation_belief/belief.mjs`, lines 138–169: loop erasure and the observation unit

SHA-256 `de53eaaee5be49e2ae3e8cbbeca39872f74e5ff99646181a0780003de3c12f37`

```js
 138  export function loopErase(nodes) {
 139    const path = [];
 140    const at = new Map();
 141    for (const x of nodes) {
 142      if (at.has(x)) {
 143        const i = at.get(x);
 144        for (const y of path.splice(i + 1)) at.delete(y);
 145      } else { at.set(x, path.length); path.push(x); }
 146    }
 147    return path;
 148  }
 149  
 150  /**
 151   * The observation unit: from the places an episode stood on, in order and ending at the goal, erase loops; for each
 152   * kind k, the observation is the kind of the node after the FIRST kind-k node of the loop-erased path (the goal has no
 153   * successor). visits: [{ node, kind }]. Returns [[k, y], ...] in increasing k (at most one per kind).
 154   *
 155   * FIRST, not LAST as PROPOSAL revision 3.1 (section 2.1) wrote: whether a step is the first kind-k step depends only on
 156   * the steps before it, so on a route its successor is an exact draw of the transition distribution theta*_k. The last
 157   * occurrence depends on the steps after it, and under NOISY it under-samples corrupted steps (a corrupted step that
 158   * leads back to kind k stops being the last one): the stream's reliability would be 0.833, not 0.75. SPEC.md records
 159   * the deviation and its exact enumeration (spec_inputs/observation_unit.mjs).
 160   */
 161  export function observationsOfEpisode(visits, K) {
 162    const kindOf = new Map(visits.map((v) => [v.node, v.kind]));
 163    const path = loopErase(visits.map((v) => v.node));
 164    const obs = new Array(K).fill(null);
 165    for (let i = 0; i + 1 < path.length; i++) { const k = kindOf.get(path[i]); if (obs[k] === null) obs[k] = kindOf.get(path[i + 1]); }
 166    const out = [];
 167    for (let k = 0; k < K; k++) if (obs[k] !== null) out.push([k, obs[k]]);
 168    return out;
 169  }
```

## `cognitive/testbed/agent_util.mjs`, lines 1–27: argmaxRandomTie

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
```

## `cognitive/testbed/env.mjs`, lines 24–93: GraphEnv: dynamics, shared edge draws, oracleBestAction

SHA-256 `4cc715d58338dd8c4a5849dd03d046dea9cd88cc2d9d1e7c8bd786c2a982dc5e`

```js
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
```

## `cognitive/agents/oracle.mjs`, lines 1–15: the full oracle agent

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
```

## `cognitive/testbed/task_e6.mjs`, lines 31–88: unique routes and signposting

SHA-256 `25ed034f569b75e54e443f7027da9e77b9ec584c7c234c1ee91419435cc2315b`

```js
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
```

## `cognitive/testbed/task_e6.mjs`, lines 117–128: SignpostEnv: the kind observations

SHA-256 `25ed034f569b75e54e443f7027da9e77b9ec584c7c234c1ee91419435cc2315b`

```js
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
```

## `cognitive/testbed/worlds.mjs`, lines 16–51: the world generator

SHA-256 `0ac897696f32b099333d2c2dc9d61322a54c8f9860c929a480f31a353bea8909`

```js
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
```

## `cognitive/testbed/runner.mjs`, lines 33–44: one episode

SHA-256 `6114bd832ccf5838dda4630b29a7cdfb4966c927e8ceede09956f2d6cf02e28e`

```js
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
```

