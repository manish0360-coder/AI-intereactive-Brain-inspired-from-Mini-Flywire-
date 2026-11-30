# M17 — Task-admission screen: scale × stochastic movement (design proposal, revision 1)

> **DESIGN ONLY.** Untracked; nothing is built, frozen or committed. No test, tuning or admission label has been used.
>
> **History:**
> - **Revision 0** was written on 2026-11-30. It is preserved verbatim inside `review/REVIEW_PACKAGE.md`
>   (SHA-256 `5accf383…`).
> - **It had one independent adversarial review:** `review/GEMINI_REVIEW.md`, SHA-256 `575f673d…`, byte-identical to
>   the owner's file. Verdict: SOUND WITH CORRECTIONS.
> - **This is revision 1,** the single correction pass the owner authorised. Each finding is mapped to its fate in
>   `review/CORRECTION_LEDGER.md`.
>
> **Scripts run, structure and timing only:** `proposal_inputs/m17_feasibility.mjs` and `m17_structure_check.mjs`. They
> used the labels `m17adm|feas|*`, which are barred from every later M17 run, and produced no agent outcome.

## 0. Summary

- **Question:** does larger scale, stochastic movement, or their interaction create a genuine capability gap that
  strong simple agents cannot close, on the signposted task family (E6/E7)?
- **Design:** a 2×2 screen, 24 or 96 nodes × deterministic moves or a uniform move-success probability of 0.75. It
  uses existing agents, simple baseline rules, a full oracle that knows the map, and a capability oracle (KNOW) that
  knows only the true relation.
- **Thresholds, unchanged from revision 0:**

| | Criterion | Rule |
|---|---|---|
| T1 | Solvable | the full oracle reaches the goal in ≥ 99% of episodes |
| T2 | Headroom | the relative headroom R has a lower bound ≥ 0.25 |
| T3 | Capability share | KNOW's share S of the gap has a lower bound ≥ 0.50 |

  Bounds are one-sided at 98.75% (a Bonferroni split over the four cells).
- **What revision 1 changes:**
  - **A pre-tuning verification gate (V1–V4).** Exact trace-equality tests must pass before any tuning label is used.
    The claim that a correct learner matches the oracle is now an analytic claim to be tested, not "fixed by
    construction".
  - **A second observation rule for every relational baseline.** Each runs both with M15's first-occurrence rule and
    with an "all steps" rule, so a gap cannot be an artefact of the first-occurrence rule.
  - **A per-episode metric ceiling of 50 × the oracle's cost in every cell,** with an episode cap of 200 × N / 24 / p.
    A capped episode then weighs the same everywhere.
  - **Both of the top two tuned baselines must fail**, each against its own KNOW, so selection cannot make any
    criterion easier.
  - **MBVI3 is dropped from the deterministic cells,** where it is identical to the adopted agent.
  - **The interval method is stricter:** BCa and percentile bounds, whichever is lower.
  - **Power is reassessed** under heavy tails.
  - **A hard wall-clock limit per cell,** with a defined NOT RUN.
- **Predictions:** both normal-scale cells NOT ADMITTED, with high confidence. The large-scale cells are uncertain;
  my subjective estimate for admission is about 0.25.
- **Recommendation:** READY WITH EXPLICIT LIMITATIONS (section 10).

## 1. Research question and hypothesis

**Question.** On the signposted family, does scale, stochastic movement or their interaction create a task on which:
- (a) the strongest tuned simple agents fall well short of an agent that knows the map;
- (b) most of that shortfall is closed by knowing the cross-world relation alone?

**The hypothesised capability: acquiring relational structure** (which kind of place follows which on the way to a
goal) from the agent's own experience across worlds, and acting on it.
- **The motivation:** M16 diagnosed that one exploratory episode reveals most of a 24-node world. The question is
  whether that stops being true at scale.
- **How the task is built:** signposts are exact, so a correct relation is *sufficient* for optimal play (section 7).
  An admitted gap would therefore concern **acquisition**, not use.

## 2. The four task conditions

**Shared by all four cells** (all existing machinery: `generateWorld`, E6's `planRoute` and `signpostKinds`,
`SignpostEnv`, `GraphEnv`, the runner):

| Property | Value |
|---|---|
| Label | 28 fresh worlds: warm-up worlds t = 0..11, evaluation worlds t = 12..27 |
| Route | one start–goal pair at exactly 4 hops with a unique shortest route, uniform among candidates |
| Kinds | 4 kinds; every route signposted exactly by σ (k → k + 1 mod 4) from a random phase, in every world. No reversal, no noisy signposts |
| Observation | `{node, nActions, goal, kind, exitKinds}`; goal cued; no map, distance or reliability information |
| Episodes | warm-up: 1 per world; evaluation: 6 per world, all from the same start |
| Agent per world | fresh world model in every world; relational beliefs carried across worlds; learning only from the world's first goal-reaching episode (`schema/agent.mjs:69` learns only when `done && reward > 0`) |
| Episode cap (dynamics) | **200 · N / 24 / p**: 200 (ND), 267 (NS), 800 (LD), 1,067 (LS). An episode that hits it is truncated |
| Metric | per label and arm: mean over the 96 evaluation episodes of **min(steps, 50 · Ō)**, with Ō = 4 / p the oracle's expected cost. The **metric ceiling** is 200 (deterministic) or 266.7 (stochastic) steps per episode, the same multiple (50) of the oracle's cost in every cell |

**What varies:**

| Cell | Nodes | Edges | Degree cap | Move success p |
|---|---|---|---|---|
| ND | 24 | 30 | 4 | 1 |
| NS | 24 | 30 | 4 | 0.75 on every edge |
| LD | 96 | 120 | 4 | 1 |
| LS | 96 | 120 | 4 | 0.75 on every edge |

**What is held fixed and what is not.** Measured, not assumed (`m17_feasibility.out`, `m17_structure_check.out`):

- **Held fixed across scale:**
  - the degree distribution: mean degree 2.50, leaf share 0.225–0.238;
  - the route length, and therefore the oracle's cost;
  - the kinds and the schedule;
  - the metric ceiling, as a multiple of the oracle's cost;
  - the episode cap per node.
- **Not held fixed across scale.** These are disclosed consequences of a larger world, not assumed away:
  1. **Off-route territory:** 19 against 91 off-route nodes. This is the intended contrast.
  2. **The share of off-route nodes next to the route:** 0.283 at 24 nodes, 0.068 at 96. Only those nodes are barred
     from carrying the signpost kind of their route neighbour, so at 96 nodes almost all off-route kinds are
     unconstrained.
  3. **Candidate start–goal pairs:** 87 against 1,252 per world. The route is drawn uniformly among them.
  4. **Learning opportunities:**
     - warm-up episodes are longer at 96 nodes and may hit the cap, and a truncated episode teaches nothing;
     - a long path's first occurrence of a kind is more often an off-route place.

     These are reported per cell as diagnostics (section 7.3); they are part of what "scale" means here.
- **Across noise, within a scale:** the cells share every world, route, kind, phase and agent random stream; only p
  (and with it the cap and the metric ceiling, both scaled by 1 / p) differs.
  - p = 0.75 keeps the shortest route optimal in expectation.
  - It also lets v3's change detector engage, because route exits are tried about 8 times per world. Section 7 shows
    why that does not break oracle-equivalence; test V2 must confirm it.
- **Why p = 0.75:** the mean of the U[0.5, 1] reliability range from the CF-06 design. It is a prior design value,
  not chosen from any result.

## 3. Baselines and tuning

**Base agents.** All existing; all except MBVI3 use the adopted agent's loop (AD-13).

| Base | Relational belief (the M14/M15 tie-break among exactly tied exits) |
|---|---|
| MBVI3 | none (v3). **Stochastic cells only:** in deterministic cells it is identical to ADOPTED (section 7.1, D3) |
| ADOPTED | none (AD-13) |
| NEWEST, WINDOW w ∈ {2, 3, 4}, FREQ, M15 (BOCPD) | M15's belief rules, α = ½, h = 0.01 |

**Observation rules for every relational base.** These are added in revision 1, so that a gap cannot come from M15's
observation rule alone. Both use only the agent's own loop-erased path from the world's first goal-reaching episode:
- **FIRST** (M15's rule): one observation per kind, the successor of that kind's first occurrence on the path.
- **ALL:** every consecutive kind pair on the path, in order.
  - With NEWEST, this amounts to the last occurrence of each kind, which lies nearer the goal.
  - Neither rule uses any hidden ground truth.

**Simple rules layered on top.** Baseline code to be built; neither is a cognitive mechanism.
- **STOP:** after the world's first goal-reaching episode, the planner's unknown-outcome mass is multiplied by 0
  through the v4 planner's `predictOf` hook. v4's planner is identical to the core planner when no hook is given.
- **PERSIST:** after a move that failed, the agent repeats the same action. It is inert where no move can fail.

**Configurations:**
- deterministic cells: (12 relational + ADOPTED) × {plain, STOP} = **26**;
- stochastic cells: (12 relational + ADOPTED + MBVI3) × {plain, STOP, PERSIST, STOP + PERSIST} = **56**.

**Labels:**

| Namespace | Use |
|---|---|
| `m17adm|feas|*` | structure and timing only (already used; barred) |
| `m17adm|test|*` | implementation tests V1–V4 only (section 7.2); no statistic is ever computed on them |
| `m17adm|tune|0..39` | per cell, every configuration; the only place baselines are tuned or selected |
| `m17adm|admit|0..159` | per cell: the two carried configurations, each one's KNOW, and the full oracle |

**Selection rule:**
- **What is carried forward:** the two configurations with the lowest tuning-label mean.
- **On the admission labels:** both run, each with its own KNOW. **The cell is admitted only if T2 and T3 pass against
  both.** This is an intersection over the two strongest baselines, so selection can only make admission harder, for
  every criterion.
- **Pruning (compute only):** after 10 tuning labels, a configuration whose mean exceeds 3 × the current best's is
  dropped. The risk is declared: a dropped would-be winner weakens the baseline. A factor of 3 makes that unlikely.

## 4. The full oracle

The existing `ORACLE` agent with `env.oracleBestAction()`, the shortest path on the true graph:
- **Optimal in expectation** under uniform p.
- **After a failed move** it takes the same exit again.
- **Its cost:** 4.000 steps per episode exactly in deterministic cells; 5.333 in expectation in stochastic cells.
- **Its privileges:** the map and the goal's position.

## 5. The capability oracle (KNOW)

For each carried configuration, KNOW is the same configuration with its belief replaced by the true relation (M15's
`FIXED` set to σ), or with that relation added as a tie-break if the configuration has none.
- **Its only privilege is the relation.** It has the same loop, planner, budget, rules and random streams.
- **Why a one-hot belief changes nothing else:** the tie-break compares only which scores are highest
  (`schema/agent.mjs:51–57`). A one-hot belief therefore acts exactly like any learned belief with the same unique
  top-scoring kind at a node.

## 6. Admission criteria and statistics

The thresholds are unchanged from revision 0. Revision 1 changes only the metric ceiling, how the bound is computed,
and the both-configurations rule.

For each cell, and for each carried configuration j:
- **The statistics:** R_j = (B̄_j − Ō) / Ō and S_j = (B̄_j − K̄_j) / (B̄_j − Ō), ratios of means over the 160 admission
  labels, using the metric of section 2.
- **ADMITTED** if T1 holds and, for **both** j: lower bound of R_j ≥ 0.25 and lower bound of S_j ≥ 0.50.
- **NOT ADMITTED** otherwise. It is terminal: the cell is not redesigned, retuned or rerun.

**Why these numbers** (unchanged):
- **T1, 0.99:** the oracle must not be the limit; the analytic chance of a capped oracle episode is negligible.
- **T2, 0.25:** one wasted move per episode at the oracle's normal deterministic cost (1.33 at p = 0.75). It is the
  smallest unit of path cost, and it leaves room for a later mechanism to show half the gap.
- **T3, 0.50:** the hypothesised capability must account for most of the gap.

**Bounds:**
- **Bootstrap:** labels are resampled 10,000 times (stream `m17adm|stats|<cell>|<config>|<statistic>`, labels in
  numeric order).
- **The bound used:** each lower bound is the **smaller** of the percentile bound (`sorted[124]`, the 1.25th
  percentile, one-sided 98.75%) and the BCa bound at the same level (bias-corrected; acceleration from the
  leave-one-label-out jackknife).
- **Why:** BCa corrects the percentile method's under-coverage for a right-skewed ratio of means (the review's
  finding), and taking the smaller of the two keeps the bound conservative.
- **Family-wise error:** Bonferroni over the four cells. Within a cell, all four bounds must pass (an
  intersection-union test), so no further correction is needed.
- **A resample with B̄_j − Ō ≤ 0** counts S_j = 0.

**Power, reassessed for heavy tails.** The metric ceiling bounds each label's relative headroom R_l at 49 in every
cell. The between-label standard deviation σ_R is not known before data and is not taken from M16. What n = 160
detects with probability ≥ 0.8 depends on how the gap is spread over labels. These are normal-approximation planning
figures; the BCa/percentile rule makes them slightly optimistic.

| Shape of the gap | Detectable when |
|---|---|
| Diffuse: every label moderately worse, σ_R ≤ 1 | true R ≥ 0.49 |
| A share f of labels at 2 × the oracle's cost (R_l = 1), the rest at 0 | f ≥ about 0.37 |
| A share f of labels at 11 × the oracle's cost (R_l = 10) | f ≥ about 0.10 |
| A share f of labels at the metric ceiling (R_l = 49) | f ≥ about 0.07 |

**Limitation, stated plainly:**
- **What NOT ADMITTED means:** "no admissible gap detected". It does not exclude rarer or smaller failure modes.
- **Why n stays at 160:** a larger n would multiply the large cells' cost, which the compute limit (section 8) already
  constrains. It is the smallest defensible size.
- **For gaps of the sizes above,** the screen is confirmatory. Outside them it is exploratory, and is reported that
  way.

## 7. Predictions, separated by how well they are known

### 7.1 Determined by the code (arithmetic, or a code path that cannot occur)

- **D1. The full oracle:**
  - deterministic cells: exactly 4 steps per episode;
  - stochastic cells: 5.333 in expectation, and it never hits the cap in practice (that would need at least 197
    failures in 200 tries);
  - T1 passes in all cells.
- **D2. PERSIST is inert in deterministic cells:** no move can fail.
- **D3. MBVI3 is identical to ADOPTED in deterministic cells.** Three facts give this:
  - v6 opens a regime archive only after a failed move (`v6/world_model.mjs:120`), so with p = 1 it never archives,
    and its prediction is v3's (`:94–97`);
  - both agents run the same core planner and the same `argmaxRandomTie` on the same random stream;
  - test V3 confirms it.

### 7.2 Analytic claims, which must pass tests before any tuning label

**C1 (revision 0's P2), restated:** a relational STOP agent (with PERSIST in stochastic cells) takes exactly the
oracle's moves, as does its KNOW (C2), whenever its belief's top-scoring kind at each route node is the signpost kind.
That holds in all four cells, **including when v3's change detector and v6's archive engage**. The argument:

- **First episode** (STOP not yet active):
  - At each newly reached route node, every exit is untried. v3 predicts every untried pair identically: the same
    pooled μ and S, and the same impassable weight π_block when N = 0 (`v3/world_model.mjs:103–113`). So the core
    planner's Q-values tie exactly.
  - The tie-break then keeps the unique exit whose kind follows the current one (signposting guarantees there is
    exactly one).
  - After a failed move, PERSIST repeats the action, whatever the detector has done.
  - The oracle makes the same choices, and the environment's per-edge random stream (`env.mjs:75–79`) gives both the
    same outcomes.
- **Later episodes** (STOP active):
  - Under STOP an untried exit has Q = (1 − b)·γ·V(s), where b = (1 − π_block)·μ is its predicted move probability.
  - The route exit has Q = a·(1 − u)·γ·V(next) + (1 − a)·γ·V(s), where:
    - a is its predicted move probability;
    - u is the share of a move v3 sends to an unknown place, which STOP values at 0. Once the exit has moved,
      u ≤ κ / (1 + κ) = 0.2 (`v3/world_model.mjs:110`).

    Into the goal, V(next) is replaced by a reward of 1.
  - Because V(s) = a·(1 − u)·γ·V(next) / (1 − γ + a·γ) ≤ V(next), the difference is at least γ·V(s)·(b − a·u) > 0.
    That holds since b ≈ 0.95·μ, about 0.71 at p = 0.75, exceeds a·u ≤ 0.2.
  - After a v3 "worse" reset, the route pair's counts are replaced (`:157–159`), its known outcome vanishes
    (`nMove = 0`, so u = 1), and a falls below b (the reset run holds failures only, and the impassable weight
    exceeds π_block). The route exit still has Q = (1 − a)·γ·V(s) > (1 − b)·γ·V(s). In the adopted loop, v6's archive
    also restores the old outcome with weight w > 0 one step after the change (`v6:94–102`).
  - Any failure is followed by PERSIST. The first success after a reset restores the outcome (`:164`) and closes the
    archive (`v6:115`).
- **Consequence:** per-label headroom is 0 in every label where the condition holds. S = 1 for a STOP-based carried
  configuration.

**The pre-tuning gate.** Tests on `m17adm|test|*` only, after the build and before any tuning label. A failure
withdraws the claim and the predictions below are re-dated before tuning. Thresholds are never touched.
- **V1, deterministic:** KNOW(STOP) and ORACLE produce identical traces in every evaluation world of 5 test labels per
  scale.
- **V2, stochastic:** KNOW(STOP + PERSIST) and ORACLE produce identical traces on 5 test labels per scale.
  - Each test world runs 30 episodes, so route exits pass the detector's 5-try threshold.
  - The test must record at least one v3 "worse" reset on a route exit; otherwise it extends the episodes until one
    occurs. This guarantees the detector path is exercised.
- **V3:** MBVI3 and ADOPTED produce identical traces in deterministic test worlds. If not, MBVI3 is restored to the
  deterministic cells.
- **V4, identities:**
  - with STOP and PERSIST off, each configuration equals its existing agent draw for draw;
  - STOP does nothing before the first goal-reaching episode;
  - PERSIST does nothing after a successful move.

### 7.3 Empirical: where headroom can come from (corrects revision 0's "single quantity")

Headroom against a carried configuration can arise from any of:
- **H1. Wrong relation:** the top-scoring kind is not the signpost kind.
- **H2. Tied or unobserved kinds.**
  - If several of the node's exits share the top score, the choice among them is random (`schema/agent.mjs:56–57`).
  - If every score is equal, the choice is random among all tied exits (`:61`).
- **H3. Capped episodes:**
  - a truncated first episode teaches nothing (`:69`) and leaves STOP inactive;
  - its cost enters at the metric ceiling.
- **H4. Non-relational first episodes,** which explore the world.
- **H5. Configurations without STOP** (optimistic re-exploration) or without PERSIST in stochastic cells (abandoning
  the signposted exit after one failure, because the failed pair is now strictly worse than the untried ones).
- **H6. Which configurations are carried.**

**Diagnostics, reported but not gated:**
- the share of evaluation worlds entered with H1 or H2 on a route kind;
- the steps spent in those worlds;
- capped episodes, warm-up and evaluation;
- warm-up learning events per label;
- the share of FIRST observations taken at off-route places;
- every configuration's tuning mean.

| Cell | Expected | Confidence (subjective) | Why |
|---|---|---|---|
| ND | NOT ADMITTED | high, ≈ 0.9 | at 24 nodes the relation was learned within the warm-up in prior runs (M15; M16's design calculation). Prior evidence, used for this prediction only |
| NS | NOT ADMITTED | high, ≈ 0.85 | C1: noise cannot divert a correct STOP + PERSIST learner; it only lengthens the warm-up paths that teach it |
| LD | uncertain; P(ADMITTED) ≈ 0.25 | low | long, mostly off-route warm-up paths at 96 nodes could stop FIRST-rule learners from bootstrapping (H1–H3). The ALL-rule learners may still do it. If every simple learner fails, KNOW closes the gap (C2) |
| LS | uncertain; ≈ 0.25 | low | as LD; noise lengthens the warm-up |

## 8. Feasibility and the compute limit

**Structure:** every generated world at 24–192 nodes has a unique 4-hop route and can be signposted.

**Cost per step** on a fully known world (this machine: 12 logical cores):

| Nodes | Typical step | Worst step |
|---|---|---|
| 24 | 0.76 ms | ≈ 12.9 ms |
| 96 | 2.28 ms | ≈ 18.6 ms |

**Runs:**

| Cell | Tuning runs | Admission runs | Total |
|---|---|---|---|
| ND, LD (each) | 26 × 40 = 1,040 | 5 × 160 = 800 | 1,840 |
| NS, LS (each) | 56 × 40 = 2,240 | 800 | 3,040 |

That is 9,760 runs in all, half at 96 nodes. Each run is 108 episodes. Mean steps per episode S̄ is an outcome, so the
projection can only be a bracket. At typical step cost, the whole study on 4 workers takes:

| Assumed S̄ | Whole study, 4 workers |
|---|---|
| 20 | ≈ 2.2 h |
| 50 | ≈ 5.6 h |
| 200 | ≈ 22 h |

If every episode ran to the cap, LD alone would take about 100 h and LS about 220 h (serial), so a hard limit is
needed.

**Hard wall-clock limit (replaces revision 0's projection from the normal cells):**
- **Budgets:** the cells run one after another in the order ND, NS, LD, LS, on 4 workers. Each has its own fixed
  budget:

| Cell | Budget |
|---|---|
| ND | 6 h |
| NS | 8 h |
| LD | 16 h |
| LS | 18 h |
| Total | at most 48 h |

- **A cell COMPLETES** only if all its tuning runs (after pruning) and all its admission runs finish within its
  budget.
- **If its budget runs out:** the workers stop after their current run. The cell is recorded as **NOT RUN
  (incomplete)**, with counts of the runs finished. No admission statistic is computed or written for it. Its labels
  are spent; it is never resumed, and any later attempt needs a new decision and fresh labels.
- **The next cell** starts on its own budget.
- **The result file** gives every cell's status: COMPLETED with its verdict, or NOT RUN.
- **The summary statement** must name every NOT RUN cell. NOT RUN never reads as NOT ADMITTED, and partial data are
  never analysed.
- **The independent check,** written after the freeze, verifies that no statistic exists for a NOT RUN cell.

## 9. Risks and validity

| Risk | Status in revision 1 |
|---|---|
| Scale confounded with episode length or truncation | the metric ceiling is the same multiple of the oracle's cost everywhere; the episode cap per node is constant. Learning-opportunity differences are disclosed and measured (section 2, item 4; section 7.3), not assumed away |
| An observation-rule artefact | both FIRST and ALL rules are run for every relational learner, so a gap needs both to fail. The generator's barred-kind constraint shrinks with scale (0.283 → 0.068), disclosed |
| Change detection breaking oracle-equivalence | analytic argument (C1); verified by V2 before tuning, or the claim is withdrawn |
| Selection bias | both carried configurations must fail on every criterion; tuning labels are separate; the pruning risk is declared |
| Heavy-tailed variance | metric ceiling; the stricter of BCa and percentile; detectable shapes tabled; NOT ADMITTED means "not detected" |
| Compute | hard per-cell limits; NOT RUN defined and kept separate |
| Task construction favouring a mechanism | exact signposts make the relation sufficient, so an admitted gap is about acquisition only. A later mechanism must not use generator-specific facts, such as route-adjacent nodes avoiding the signpost kind |
| Cognitive capability or something cheaper? | all arms share the planner, its budget and the per-world memory. The full oracle and KNOW separate map knowledge from relational knowledge. An admitted gap means "learning an abstraction from self-generated experience fails at scale", which is a cognitive problem |

## 10. Recommendation

**READY WITH EXPLICIT LIMITATIONS:** run the 2×2 in the order ND → NS → LD → LS, after the build and after V1–V4
pass. The limitations:
1. **C1 and C2 are analytic until V1 and V2 pass.** If either fails, its claim is withdrawn and the predictions are
   re-dated before tuning.
2. **Power covers the gap shapes tabled in section 6.** NOT ADMITTED means "no admissible gap detected".
3. **Scale changes learning opportunities and generator constraints** as well as territory. These are disclosed and
   measured.
4. **LD and LS may end NOT RUN** under the hard limit.
5. **Exact signposts make any admitted gap a matter of acquisition only.**

**If every completed cell is NOT ADMITTED,** the signposted family is exhausted for scale and noise. The next admission
proposal must use a new family whose cues are informative but not sufficient, not a modified version of this one.
