# M17 — Task-admission screen: results

> **NO COMPLETED CELL ADMITTED — ND NOT ADMITTED; NS NOT ADMITTED; LD NOT ADMITTED; LS NOT ADMITTED**
>
> The statement as the driver wrote it, verbatim; the independent check reproduces it character for character.

## The run

| | |
|---|---|
| When | once, 2026-11-30 19:33:45Z–20:05:10Z (31 min), on the owner's word "Run it" |
| Code | HEAD `8e7a065` (check), on the freeze `1917978` and the build `03f7b9c` |
| Process | exit 0, standard error empty; all four cells COMPLETED, far inside their budgets (0.7, 7.1, 3.0 and 18.6 min against 6, 8, 16 and 18 h); 4 workers |
| Pre-run checks | every refusal check passed, and the test suite passed before the first cell started |
| Labels used | `m17adm|tune|0..39` and `m17adm|admit|0..159`, now spent; none excluded |
| Result | `results/m17_result.json`, SHA-256 `9ae0f0c66e997f35920fd70d1bc5f45a66ad5398ed24f2c90982863421fee7ef` |
| Independent check | 194/194 (`results/check/verify_m17.out`, written and committed before the run) |

The independent check recomputed:
- the configuration set, pruning, tuning means and the carried pair;
- every admission row, mean and bootstrap bound (its own percentile and BCa code);
- every verdict and the statement;
- a reproduction spot-check of runs with the pinned code (all reproduced exactly).

## Verdicts

The oracle's cost is 4.000 steps per episode in the deterministic cells. In the stochastic cells it is 5.3486 (NS) and
5.3208 (LS) as realised; the expectation is 5.333. The oracle reached the goal in every evaluation episode of every
cell, so T1 passes everywhere.

**ND** (24 nodes, deterministic):

| Carried baseline | B̄ | R, lower bound | K̄ (KNOW) | S, lower bound |
|---|---|---|---|---|
| FREQ/ALL+STOP | 4.0009 | 0.0002, **0.0000** | 4.0000 | 1.0000, 0.0000 |
| M15/ALL+STOP | 4.0000 | 0, **0** | 4.0000 | 0, 0 |

**NS** (24 nodes, move success 0.75):

| Carried baseline | B̄ | R, lower bound | K̄ (KNOW) | S, lower bound |
|---|---|---|---|---|
| FREQ/ALL+STOP+PERSIST | 5.3499 | 0.0002, **0.0000** | 5.3486 | 1.0000, 0.0000 |
| FREQ/FIRST+STOP+PERSIST | 5.3486 | 0, **0** | 5.3486 | 0, 0 |

**LD** (96 nodes, deterministic):

| Carried baseline | B̄ | R, lower bound | K̄ (KNOW) | S, lower bound |
|---|---|---|---|---|
| M15/FIRST+STOP | 4.1415 | 0.0354, **0.0000** | 4.0000 | 1.0000, 0.0000 |
| NEWEST/ALL+STOP | 4.0000 | 0, **0** | 4.0000 | 0, 0 |

**LS** (96 nodes, move success 0.75):

| Carried baseline | B̄ | R, lower bound | K̄ (KNOW) | S, lower bound |
|---|---|---|---|---|
| NEWEST/ALL+STOP+PERSIST | 5.3208 | 0, **0** | 5.3208 | 0, 0 |
| NEWEST/FIRST+STOP+PERSIST | 5.3208 | 0, **0** | 5.3208 | 0, 0 |

In every cell, T2 (relative headroom ≥ 0.25 at the lower bound) fails for both carried baselines. Every cell is
therefore **NOT ADMITTED**, a terminal result.

## What may be concluded

- **On the signposted family, no capability gap was found.** Neither scale (24 → 96 nodes), nor stochastic movement
  (move success 0.75), nor their interaction creates a gap that strong simple agents cannot close.
  - In all four cells, the two strongest tuned simple baselines matched the full oracle: on most of the 160 admission
    labels to the step, with a relative headroom of at most 0.035.
  - By the frozen rule, NOT ADMITTED means no admissible gap was detected.
- **The predictions held:**
  - ND and NS were NOT ADMITTED, as predicted with high confidence.
  - LD and LS were NOT ADMITTED. I had predicted them uncertain, with a subjective admission probability of about
    0.25.
  - The determined claim held on every admission label: the capability oracle of every carried STOP configuration took
    exactly the full oracle's moves, 640 of 640 labels across the four cells.
- **Consequence, as declared before the run:** the signposted family is exhausted for scale and noise. The next
  admission proposal must use a new task family whose cues are informative but not sufficient. It must be a new
  proposal, not a modification of this one.

## Descriptive: what the simple rules do

These figures are not gated; they come from the tuning labels. Mean steps per evaluation episode over 40 labels, or 10
for configurations pruned after phase 1 (marked *). The full tables are in `results/check/describe_m17.out`.

| Configuration | ND (oracle 4.000) | NS (oracle ≈ 5.35) | LD (oracle 4.000) | LS (oracle ≈ 5.32) |
|---|---|---|---|---|
| Best simple relational learner | 4.000 | 5.355 | 4.000 | 5.354 |
| ADOPTED (no relation; AD-13) | 11.868 | 16.381 | 35.426* | 48.256* |
| ADOPTED+STOP | 9.679 | 13.172 | 21.298* | 29.215* |
| M15/FIRST (relation as a tie-break only) | 11.083 | 15.728 | 33.506* | 48.341* |
| M15/FIRST+STOP | 4.000 | 9.647 | 4.000 | 19.651* |

Read descriptively:
- **Scale makes the task hard for an agent without the relation.** At 96 nodes the adopted agent needs about 9× the
  oracle's cost; at 24 nodes about 3×.
- **The relation alone does not remove that cost,** because optimistic re-exploration repays it (M16's finding). At 96
  nodes, M15/FIRST without STOP costs 33.5 against ADOPTED's 35.4.
- **A relational learner with STOP reaches the oracle exactly in deterministic worlds.**
- **Under noise, PERSIST is also needed.** Without it, a single failure makes the agent abandon the signposted exit:
  M15/FIRST+STOP costs 9.6 (NS) and 19.7 (LS), against 5.35 with PERSIST.
- **The relation is learned from the agent's own experience within the 12 warm-up worlds, even at 96 nodes.**
  - The carried learners entered between 0 and 22 of 2,560 evaluation worlds with a wrong or tied route kind.
  - No warm-up episode hit the cap.
  - At 96 nodes, 3.2–4.3% of FIRST-rule observations came from off-route places.

## Limitations

- **What NOT ADMITTED covers:** no gap of the sizes tabled in SPEC §6 was detected. It does not rule out rarer or
  smaller failures (none was seen here).
- **Exact signposts make the relation sufficient for optimal play,** and it is easy to learn. The family cannot test
  relational acquisition under ambiguity.
- **The comparisons are with simple baselines and the stated oracles only;** no mechanism was tested.
- **The descriptive table uses tuning labels,** some with only 10 labels (marked *). It carries no inferential weight.

## Files

- `results/m17_result.json` and `results/m17_run.log`: written by the driver.
- `results/run/m17.stdout`, `m17.stderr` (empty) and `m17.times`: the launcher's capture.
- `results/check/`:
  - `verify_m17.mjs` and `.out`: 194/194 on the official result;
  - `describe_m17.mjs` and `.out`: written after the run; descriptive tables only;
  - the rehearsal files (`rehearsal_*`, `mutants*`), committed before the run.
- `results/SHA256SUMS`: covers the result, the logs and the check outputs.
