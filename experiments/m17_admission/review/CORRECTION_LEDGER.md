# M17 correction ledger: Gemini's review → revision 1

**Inputs:**
- the review: `GEMINI_REVIEW.md` (SHA-256 `575f673d…`);
- what was reviewed: revision 0, verbatim in `REVIEW_PACKAGE.md` (SHA-256 `5accf383…`).

**The pass:** one bounded correction pass, 2026-11-30. Every finding was checked against the source at commit
`2acaf42`, not taken on the review's word. The only new evidence is one structure-only script (`m17_structure_check`).

**Status words:**
- **ACCEPTED:** corrected in revision 1.
- **REJECTED WITH EVIDENCE.**
- **UNRESOLVED:** depends on something not yet built or measured.

## Material findings

| # | Finding (review) | Checked against | Status | Correction (revision 1) |
|---|---|---|---|---|
| M1 | The compute guard's projection from ND/NS runtime underestimates LD/LS | arithmetic: ND/NS episodes are short by design; LD/LS caps 800 and 1,067 at 3× the step cost | **ACCEPTED** | projection removed; hard per-cell wall-clock budgets (6 / 8 / 16 / 18 h, ≤ 48 h); NOT RUN defined, never analysed, never resumed, named in the summary, checked by the verifier (§8) |
| M2 | v3's change detection (`changeMinN = 5`) and v6's archive engage in stochastic cells; P2/P3 cannot be assumed | `v3/world_model.mjs:36–41, 103–113, 151–164`; `v6/world_model.mjs:94–102, 111–126`. About 8 tries per route exit per world: confirmed | **ACCEPTED** (revision 0 asserted it without covering this path) | the claim is restated as analytic C1/C2. A derivation shows equality still holds: PERSIST fixes the action after every failure, and under STOP the route exit stays strictly preferred even after a reset (§7.2). It must pass V2 (stochastic trace equality with at least one detector reset exercised) before any tuning label, or be withdrawn. The derivation is mine; **the equality itself stays UNRESOLVED until V2 runs** |
| M3 | Truncation and the observation rule confound scale: cap/Ō is 4× larger at 96 nodes; capped warm-ups teach nothing; FIRST records off-route noise | `schema/agent.mjs:69` (learns only on `done && reward > 0`): confirmed. Cap arithmetic: confirmed. Route-adjacent share 0.283 → 0.068 (`m17_structure_check.out`): confirmed | **ACCEPTED** | metric ceiling 50·Ō in every cell; episode cap 200·N/24/p; an ALL observation rule added for every relational learner, so a FIRST-only artefact cannot be admitted; learning-opportunity differences disclosed and measured as diagnostics (§2, §7.3). The review's "route transitions are discarded" holds only when an off-route occurrence of a kind comes before its route occurrence; the start is always a route node. **How often, at 96 nodes, is UNRESOLVED** (an empirical diagnostic) |
| M4 | "Consequence" incomplete: tied or unobserved kinds, capped episodes and baseline selection also create headroom | `schema/agent.mjs:51–61` (random among tied top scores, or among all exits when the scores are equal): confirmed | **ACCEPTED** | §7.3 lists headroom sources H1–H6; revision 0's "single quantity" claim is withdrawn |

## The verdict's corrections and the minor findings

| # | Item | Checked against | Status | Correction |
|---|---|---|---|---|
| V-1 | Fix the compute guard | as M1 | ACCEPTED | as M1 |
| V-2 | Verify or guard the detector and archives | as M2 | ACCEPTED | V2 gate |
| V-3 | Correct "Consequence" | as M4 | ACCEPTED | §7.3 |
| V-4 | Remove "truncation does not differ by scale" | revision 0, §2 | ACCEPTED | removed; replaced by the metric ceiling and the disclosed differences |
| V-5 / m1 | MBVI3 redundant with ADOPTED in deterministic cells | `v6/world_model.mjs:120` (archive only when `!moved`); the same core planner and `argmaxRandomTie`: confirmed analytically | **ACCEPTED** | MBVI3 dropped from ND and LD and kept in NS and LS; identity checked by V3, and MBVI3 is restored if V3 fails |
| m2 | σ_R ≤ 1 is an optimistic power illustration | arithmetic with R_l up to 199 (revision 0) or 49 (revision 1) | **ACCEPTED** | power reassessed for diffuse and concentrated gap shapes (§6). NOT ADMITTED means "not detected". BCa and percentile, whichever is lower |
| m3 | STOP and PERSIST are not implemented | the repository: confirmed. They existed only as a design-calculation prototype in M16 (STOP) or not at all (PERSIST) | **ACCEPTED** | specified as baseline code to be built, with identity test V4 |
| item 4 | Top-two selection not conservative for T3 | algebra: choosing the lower B̄ can raise or lower S | **ACCEPTED** | both carried configurations must pass T2 and T3, each with its own KNOW (§3, §6) |
| item 5 | The oracles are valid | `env.mjs:46–55`; `oracle.mjs`; `schema/agent.mjs:51–57` | agreed | none |
| item 6 | The thresholds and the Bonferroni split are valid | — | agreed | thresholds unchanged |
| item 7 | cap/Ō is 0.75× smaller in stochastic cells | arithmetic: confirmed | **ACCEPTED** | the metric ceiling makes 50·Ō uniform; the cap is scaled by 1/p |
| item 9 | 2×2 against 1 × 2 is borderline | cost now about 2.5× | noted, not changed | the 2×2 is kept for the interaction the owner asked about; the guard drops LS first |

**Nothing was rejected.** Every material finding was confirmed in the code or by arithmetic.

**Two points remain UNRESOLVED.** Both are empirical or need the build:
1. whether C1/C2 equality holds in code (test V2);
2. how often FIRST observations at 96 nodes come from off-route places (a diagnostic).

**Unchanged:** the thresholds T1–T3, the NOT ADMITTED rule, the 2×2, the label separation, and the existing agents and
mechanisms.
