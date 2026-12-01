# M18 — Aliased-places admission screen: results

> **Note, 2026-12-01 (at closure).** Two descriptive sentences below overstate the stored data. The corrected wording
> is in [the note at the end](#note-2026-12-01-at-closure). No figure, bound, verdict or limitation changes.

> **ADMITTED: AL24, AL96 — AL24 ADMITTED; AL96 ADMITTED**
>
> The statement as the driver wrote it, verbatim; the independent check reproduces it character for character.

## The run

| | |
|---|---|
| When | once, 2026-12-01, on the owner's word "Run it": launched 12:04:24Z; cells 12:08:36Z–15:00:35Z (2 h 52 min) |
| Code | HEAD `000db54` (check), on the freeze `cb39779` and the build `27539f6`; clean tree |
| Process | exit 0, standard error empty; both cells COMPLETED inside their budgets (21.4 and 150.5 min against 8 and 48 h); 6 workers. The launcher held off sleep for its own duration (`SetThreadExecutionState`); no setting was changed |
| Pre-run checks | every refusal condition of SPEC §11 passed, including the pins and the full test suite, before the first cell started |
| Labels used | `m18adm|tune|0..39` and `m18adm|admit|0..159` in each cell, now spent; none excluded |
| Result | `results/m18_result.json`, SHA-256 `a8617e6db6799ed32eeab9636c5cff8a658a50ada466bf85346cfe61b507118a` |
| Independent check | 123/123 (`results/check/verify_m18.out`; the check was written and committed before the run, in `000db54`) |

The independent check recomputed:
- the frozen constants, the configuration set, pruning, the tuning means and the carried pair;
- every admission row, mean and bootstrap bound, with its own percentile and BCa code;
- every verdict and the statement;
- the SPEC hashes, the pins and the gate on these pins;
- a reproduction spot-check of 17 runs with the pinned code (12 at AL24, 5 at AL96), all reproduced exactly.

## Verdicts

The ORACLE took 4 steps in every episode, on all 160 admission labels of both cells, and reached the goal in every
evaluation episode, so T1 passes in both cells. B̄ is a carried baseline's mean; K̄ is its IDENTITY (the same
configuration, with the true place label as its key); Ō = 4.000. Each lower bound is the smaller of the percentile and
BCa bounds (one-sided 97.5%, 10,000 cluster-bootstrap resamples). No bootstrap was degenerate.

**AL24** (24 nodes):

| Carried baseline | B̄ | R, lower bound | K̄ (IDENTITY) | S, lower bound |
|---|---|---|---|---|
| H1+STOP | 18.7412 | 3.6853, **3.4988** | 9.7682 | 0.6087, **0.5878** |
| H2+STOP | 23.5452 | 4.8863, **4.7485** | 9.7682 | 0.7049, **0.6954** |

**AL96** (96 nodes):

| Carried baseline | B̄ | R, lower bound | K̄ (IDENTITY) | S, lower bound |
|---|---|---|---|---|
| H2+STOP | 55.2257 | 12.8064, **12.4333** | 20.0120 | 0.6874, **0.6739** |
| H1+STOP | 55.0984 | 12.7746, **12.2926** | 20.0120 | 0.6866, **0.6718** |

In both cells, T2 (relative headroom ≥ 0.25 at the lower bound) and T3 (capability share ≥ 0.50 at the lower bound) hold
for both carried baselines. Both cells are therefore **ADMITTED**.

## What may be concluded

- **Both cells pass the admission screen.** On task A2 (aliased places under local perception), at 24 and at 96 nodes:
  - the two strongest tuned simple baselines fall well short of the full oracle. At the lower bound they cost at least
    4.5× (AL24) and 13.3× (AL96) the oracle's steps per episode;
  - knowing the true place alone (IDENTITY) closes at least 58.8% (AL24) and 67.2% (AL96) of that shortfall at the
    lower bound.
- **What admission licenses, as declared before the run (SPEC §1):** mechanism work on task A2 for place recognition
  under aliasing.
  - IDENTITY is an upper bound on perfect place recognition, so T3 is a necessary condition only.
  - Admission does not show that any attainable mechanism closes the gap. That needs its own frozen experiment.
- **T2 was not the binding criterion.**
  - The full oracle knows the map from the first step, so every learner pays for exploration. IDENTITY itself costs
    2.4× (AL24) and 5.0× (AL96) the oracle.
  - T3 decided the result. Its smallest margin was AL24 H1+STOP, 0.5878 against 0.50.
- **The predictions:**
  - AL24 was predicted NOT ADMITTED, likely (subjective P(ADMITTED) ≈ 0.15). It was ADMITTED, so the prediction was
    wrong.
  - AL96 was predicted uncertain (≈ 0.4). It was ADMITTED.
  - **Fixed by construction, as far as the result records it:**
    - the ORACLE took 4 steps per episode on 160 of 160 admission labels in each cell;
    - IDENTITY was the same for both history keys: the two IDENTITY arms gave identical rows on 160 of 160 labels in
      each cell.
  - **Not exercised or not recorded on the admission labels:**
    - the REPLAY predictions are not exercised, since no REPLAY configuration was carried;
    - the move-marker, IDENTITY(plain) and goal-reward predictions are not recorded in the result rows;
    - the gate checked all of these on test labels (SPEC §8).
- **The disclosed smoke rehearsal** (SPEC §8) printed ADMITTED for AL24 on 4 smoke labels, with the same carried pair.
  It was a pipeline output and informed nothing frozen. The official outcome rests on the 40 tuning and 160 admission
  labels above.

## Descriptive: where the gap lies

These figures are not gated. They come from `results/check/describe_m18.out`, written after the run: sections 3–5 use
the admission labels and section 6 the tuning labels. They carry no inferential weight.

- **The gap is diffuse, not a few bad labels.**
  - Every carried baseline cost more than its IDENTITY on 160 of 160 admission labels in both cells.
  - No label had a baseline at the oracle's cost.
  - Per-label B − K had a median of 7.6 (H1+STOP) and 13.1 (H2+STOP) at AL24, and 34.6 and 34.1 at AL96.
- **IDENTITY's remaining cost is almost all first-episode exploration.** Mean raw steps per episode (episodes 2–6
  derived from the stored raw mean and first-episode mean; not capped at the metric ceiling):

  | Arm | AL24, episode 1 | AL24, episodes 2–6 | AL96, episode 1 | AL96, episodes 2–6 |
  |---|---|---|---|---|
  | ORACLE | 4.00 | 4.00 | 4.00 | 4.00 |
  | IDENTITY (either) | 35.24 | 4.67 | 96.85 | 5.68 |
  | H1+STOP | 49.80 | 12.53 | 165.62 | 99.81 |
  | H2+STOP | 59.71 | 16.31 | 191.38 | 59.46 |

  - With true place labels, the agent is close to the oracle after its first episode.
  - With aliased tokens, the baselines keep paying in every later episode. That later-episode cost is what a
    place-recognition mechanism would have to remove.
- **The baselines sometimes fail to arrive.** IDENTITY and the ORACLE never hit the cap. Goal rates of the carried
  baselines in evaluation episodes:

  | Cell | Baseline | Goal rate | Episodes capped (of 15,360) |
  |---|---|---|---|
  | AL24 | H1+STOP | 0.9915 | 130 |
  | AL24 | H2+STOP | 0.9915 | 130 |
  | AL96 | H2+STOP | 0.9752 | 381 |
  | AL96 | H1+STOP | 0.9230 | 1,182 |

  The frozen metric caps each episode at 200 steps. At AL96 this trims the baselines' raw means (81.4 and 110.8, against
  metrics of 55.2 and 55.1) far more than IDENTITY's (20.87 against 20.01).
- **Which simple rules were strongest (tuning labels).**
  - STOP with a history key of one or two moves was best in both cells: H1+STOP 19.8 and H2+STOP 23.7 at AL24;
    H2+STOP 55.1 and H1+STOP 56.5 at AL96.
  - Every REPLAY variant, the plain keys and the three-move key H3 were worse.
  - The current token alone with STOP (H0+STOP) was worst in both cells: 69.0 at AL24, where it was pruned after 10
    labels, and 128.0 at AL96.
- **The inherited change machinery stayed idle.** No agent arm declared a change or opened an archive on any admission
  label.

## Limitations

- **What ADMITTED covers:** a necessary condition for place-recognition work on this task, not evidence that an
  attainable mechanism closes the gap (SPEC §1, §12.1).
- **"The strongest simple baselines" means the strongest of the 20 tuned configurations.**
  - The other simple rules (anti-backtracking, Trémaux, loop erasure, the PATH key, random restarts) were argued out,
    not run (SPEC §12.5).
  - A rule outside this set could close part of the gap.
- **The planner's 100-sweep value-iteration horizon applies to every arm, IDENTITY included** (SPEC §12.2). It may
  inflate first-episode costs at 96 nodes.
- **Scope:** the task family has
  - deterministic moves, a fixed start and a unique 4-hop route;
  - 16 worlds × 6 episodes per label, with nothing carried across worlds;
  - the comparisons are with simple baselines and the stated oracles only. No mechanism was tested.
- **The descriptive tables** carry no inferential weight. The tuning table uses tuning labels, one configuration with
  only 10 labels.

## Files

- `results/m18_result.json` and `results/m18_run.log`: written by the driver.
- `results/run/m18.stdout`, `m18.stderr` (empty) and `m18.times`: the launcher's capture.
- `results/check/`:
  - `verify_m18.mjs` and `verify_m18.out`: 123/123 on the official result;
  - `describe_m18.mjs` and `describe_m18.out`: written after the run; descriptive tables only;
  - the rehearsal files (`rehearsal_*`, `mutants*`), committed before the run.
- `results/SHA256SUMS`: covers the result, the logs and the check outputs.

## Note (2026-12-01, at closure)

This note was added after the record above, on the owner's word "Close with note", when M18 was closed. No sentence
above was changed; a two-line pointer to this note was inserted under the title. No figure, bound, verdict or
limitation changes, and no file under `results/` was touched.

Two sentences in "Descriptive: where the gap lies" say more than the stored data supports:

| Written above | Why it overstates | Read instead |
|---|---|---|
| "With true place labels, the agent is close to the oracle after its first episode." | It holds at AL24 (4.67 against the oracle's 4.00 raw steps per episode in episodes 2–6). At AL96, IDENTITY's 5.68 is about 1.4× the oracle's 4.00. | "With true place labels, the agent is much closer to the oracle after its first episode than the baselines are: 4.67 (AL24) and 5.68 (AL96) raw steps per episode in episodes 2–6, against the oracle's 4.00." |
| "With aliased tokens, the baselines keep paying in every later episode." | The result stores each label's first-episode mean and overall raw mean, not each later episode separately, so episodes 2–6 are known only as an average. | "With aliased tokens, the baselines keep paying in episodes 2–6 on average: 12.53 and 16.31 raw steps per episode at AL24, 59.46 and 99.81 at AL96." |

- **Where the first phrasing also appears:** "near the oracle after its first episode" is also in the message of the
  results commit `877b825`, which is left as it is.
- **What this commit corrects instead:** `docs/engineering/PROJECT_STATE.md` is corrected in the closure commit.
