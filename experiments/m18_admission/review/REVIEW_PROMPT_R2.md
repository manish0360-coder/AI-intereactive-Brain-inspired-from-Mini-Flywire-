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
