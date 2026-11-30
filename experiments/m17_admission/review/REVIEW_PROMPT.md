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
