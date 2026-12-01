# Independent adversarial review: M18 admission screen (design)

You are asked for **one** independent, adversarial review of a research design. Your job is to **falsify it**: find the
errors, hidden assumptions, constructed outcomes and missing simple rules. Do not be agreeable. Where you agree, say why
in one line; spend your effort on what is wrong or unverifiable.

## Context

A small research programme builds a cognitive agent and tests capabilities on graph-navigation tasks.

**Before building any new mechanism, it now admits tasks.** A task family is admitted only if:
- the strongest tuned simple baselines fall well short of a full oracle;
- a capability-specific oracle closes most of that gap.

**The thresholds are frozen** from the previous screen (M17): T1 0.99, T2 0.25, T3 0.50.

**M17 closed with nothing admitted.** On signposted graph worlds, neither scale (24 → 96 nodes) nor noisy moves created
a gap. Simple relational learners, plus "stop exploring after the first success" and "retry a failed move", matched the
oracle.

**M18 is the next design.**
- **A structural pre-screen** (world generator only, no agent) examined three families whose cues are informative but
  not sufficient, and dropped all but one.
- **What it proposes:** a two-cell screen of **aliased places under local perception**. The agent sees only its place's
  kind and its number of exits, with no place labels, at 24 and 96 nodes.

Nothing has been built or run on any tuning or admission label. The design document, the pre-screen scripts and their
outputs, and verbatim excerpts of the code the design relies on follow this prompt. Each excerpt carries its file, line
range and the SHA-256 of the whole file.

## What to attack

Rate each item **VALID**, **FLAWED** (with a concrete counterexample or the exact line) or **UNVERIFIABLE FROM THE
MATERIAL** (say what you would need).

1. **The pre-screen drops (§2).** Is each drop justified?
   - **Context-dependent relation:** no attainable capability oracle; a simple switch rule suffices.
   - **Partial signposts:** the relation-only oracle cannot close the exploration gap, so the family is NOT ADMITTED by
     construction.
   - **Look-ahead aliasing:** the view alone or one step of history nearly identifies places.

   For each, could a correctly designed variant actually be admissible? Are the dropping arguments sound, or do they
   assume behaviour the structure measurements do not show?
2. **The structural measurements** (`m18_prescreen*.mjs` and their `.out`). Do the scripts compute what the proposal
   says, for example:
   - "every arrival history identifies the place";
   - "the route's own history";
   - the counts of distinct histories?

   Any bug, or wrong denominator, that changes a decision?
3. **Local perception.** Is it principled (the minimal perception that lets an agent act), or constructed to make
   simple rules fail? Is reporting the look-ahead variant and dropping it enough?
4. **The IDENTITY capability oracle (§5).** Does it differ from the baseline only in place identity? Does withholding the
   goal cue from every arm keep parity? Is "an upper bound on perfect place recognition" a meaningful T3, or does it
   admit a gap that no attainable mechanism could close (loop closure, observationally equivalent places)?
5. **Baseline completeness (§4).** Is there a simple rule that would solve exploration under aliasing which the design
   omits? Candidates to consider:
   - Trémaux or DFS-style exploration using history;
   - replaying the *shortest* successful action sequence so far, not the first;
   - loop erasure on action–token sequences;
   - random restarts;
   - an exploration bonus over history keys.

   Are history keys 0–3, PATH (full action sequence from the fixed start), STOP and REPLAY strong enough? Is 3 the right
   maximum history?
6. **Confounds (§3).**
   - **No goal cue**, unlike M17, which changes the planner's reward model: does it advantage any arm?
   - **The metric ceiling** (50 × the oracle's cost) at 96 nodes, with an 800-step cap: does compression bias the
     verdict in either direction?
   - **No warm-up.**
   - **The same start every episode,** which enables dead reckoning.
7. **Admission rules and statistics (§6):** M17's frozen rules, with Bonferroni over two cells (one-sided 97.5%,
   `sorted[249]`). Correct? Is the power statement right, and adequate given heavy tails?
8. **Predictions (§7):**
   - Are G1–G4 truly determined by the code?
   - Is anything stated as empirical actually determined, or the reverse?
   - Are the subjective probabilities (0.2 and 0.45) reasonable?
9. **Validity (§9).** Would an admitted gap reflect the capability "inferring where one is" (cognitive mapping), or an
   artefact? Candidate artefacts:
   - the world model's pooled priors and optimism interacting with aliased tokens;
   - the planner's value iteration over fragmented keys;
   - a reward model polluted by aliased goal tokens.
10. **Compute and recommendation (§8, §10).**
    - Are the budgets (6 h and 24 h) and the key-space growth realistic?
    - Is the two-cell design the most informative?
    - Should the 24-node anchor be dropped, or an intermediate size added?

## Required output

1. One line per item above: VALID / FLAWED / UNVERIFIABLE, and why.
2. **Material findings:** findings that would change a family decision, the task, a baseline, an oracle, a threshold, a
   prediction or the verdict, each with its evidence.
3. **Minor findings.**
4. **Overall verdict**, exactly one of:
   - **SOUND:** build as designed;
   - **SOUND WITH CORRECTIONS:** list them; each must be a correction, not a redesign;
   - **NOT READY:** state the blocking reason.
5. **What you could not check.**

## Rules for the review

- Do not propose new agent mechanisms.
- Do not propose thresholds chosen from any result.
- Do not assume code behaviour you cannot see in the excerpts; mark it UNVERIFIABLE.
- One review only: be complete the first time.
