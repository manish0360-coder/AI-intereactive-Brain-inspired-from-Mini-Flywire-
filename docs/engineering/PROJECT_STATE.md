# Project State

The single resume point for the cognitive programme. Update it at the end of every work session.
Results are recorded in [`docs/VERIFICATION_STATUS.md`](../VERIFICATION_STATUS.md) (legacy agent) and
[`docs/COGNITIVE_MILESTONE_ROADMAP.md`](../COGNITIVE_MILESTONE_ROADMAP.md) (testbed gates); this file records where
work stands. Document index: [`docs/README.md`](../README.md).

**Last updated:** 2026-12-01

## Repository

| Item | State |
|---|---|
| GitHub `main` | `d3e8559` (the M17 closure), pushed 2026-12-01 on the owner's explicit word ("and push") as a fast-forward of 5 commits from `2acaf42`: `03f7b9c` build, `1917978` freeze, `8e7a065` independent check, `84defbd` results, `d3e8559` closure. A fresh GitHub clone (HTTP/1.1, `core.autocrlf=true`, clean tree) verified M17's `SPEC.sha256`, `results/SHA256SUMS` 8/8, the pins (46 files, normalised hashing, holding on the CRLF checkout), the gate result against those pins, and `verify_m17` 190/190 without its reproduction step; also M13's, M14's and M15's pins and M16's evidence checksums 5/5. No tags added (25). Before that: `2acaf42` (the M16 design-stage record), pushed 2026-11-22 on the owner's explicit authorization as a fast-forward of `8ab5946` and `2acaf42` from `52c5f23`. A fresh GitHub clone verified the M16 evidence checksums 5/5 and the M13, M14 and M15 frozen records and pins; 25 tags, none added. Before that: `52c5f23` (the M15 closure), pushed 2026-11-21 on the owner's explicit approval ("Yes, push them") as a fast-forward of 5 commits from `fd18489`: `b692ed5` M15 build, `77edfe7` freeze, `7baec46` independent check, `9874d14` results, `52c5f23` closure. A fresh GitHub clone (HTTP/1.1, `core.autocrlf=true`, clean tree) verified M15's `SPEC.sha256` 3/3 and `results/SHA256SUMS` 13/13 (result `df9e2730…`), M13's and M14's `SPEC.sha256`, and the pins of M13, M14 and M15. No tags added (25). Before that: `fd18489` (the M14 erratum), pushed 2026-11-18 on the owner's delegated word ("if you think push is needed for previous commit then do it otherwise proceed") as a fast-forward of 5 commits from `603539a`: `73ce604` push record, `799bca2` M14 build, `01f68da` M14 freeze, `b8fea5b` M14 results, `fd18489` erratum. A fresh GitHub clone (over HTTP/1.1, after the first attempt hit an HTTP/2 network error) verified M14's `SPEC.sha256`, `results/SHA256SUMS`, `pins.mjs --check`, M13's pins and the interval audit. No tags added. Before that: `603539a` (Gemini's M13 review lodged), pushed 2026-11-18 on the owner's explicit approval ("Yes, push them") as a fast-forward of 3 commits from `3602576`: `b07f4be` push record, `9f13c3a` M13 closure, `603539a` review text. A fresh GitHub clone with `core.autocrlf=true` passed the full closure check (`review/check_closure_docs.mjs`, 27 checks): frozen hashes, pins, result checksums, verdicts, `verify_m13`, the traces check, the reviewed bundle, `GEMINI_REVIEW.md` `7c8ab0f5…`, links and shortened hashes. 25 annotated tags; none added. Before that: `3602576` (the M13 review package), pushed 2026-11-18 as a fast-forward of 6 commits from `2c5c591` (`728dd71` state, then M13 build, revision 2, freeze, results and review package). Pushed on the owner's words "push if required", so that the reviewer can audit one fixed public commit and the raw result is held off this machine. A fresh GitHub clone with `core.autocrlf=true` was verified: M13 `SPEC.sha256` 4/4, `pins.mjs --check`, `results/SHA256SUMS` 13/13, `verify_m13.mjs` all pass, the traces check all agree, the bundle rebuilds identically (`6402fe13…`). `main.js` content `c92c5c6b…`. A local clone also passed `make_bank.mjs --check`, the descriptive scripts byte for byte and `npm test` 195/195. 25 annotated tags; none added. The previous push (`2c5c591`, CF-06 through M12, on "push also if you think that is right next approach") was verified the same way |
| Local `main` | GitHub's `d3e8559` plus six local commits: `eeaa5d0` (the state commit recording that push), then M18's `27539f6` build, `cb39779` freeze, `000db54` independent check, `877b825` results and the closure commit; none pushed. No push without the owner's explicit word |
| Tests | `npm test` (`scripts/test.mjs`, unchanged because M13 pins it) 195/195; `node scripts/test_all.mjs` 207/207, which is the same suite plus the 12 M14 tests (unchanged because M14 pins it); `node scripts/test_discover.mjs` 239/239 (2026-11-30), which runs every `cognitive/tests/test_*.mjs` by discovery, including the 17 M15 tests and the 15 M17 tests; legacy gate `experiments/phase1_0/verify_S2.js` 14/14 (run it from `experiments/phase1_0/`: it reads `../../neurons.json`) |
| Push rule | No push without the owner's explicit word |

## Done in this programme

| Date | Work | Result |
|---|---|---|
| 2026-12-01 | **M18 aliased-places admission screen** (`experiments/m18_admission/`): task A2, aliased place tokens under local perception (kind and number of exits), no goal cue, deterministic moves; cells AL24 and AL96 (24 and 96 nodes). 20 simple baselines (history keys H0–H3 × plain, STOP, REPLAY1–3, tuned on 40 labels; the top two carried) against a full oracle and a true-place capability oracle (IDENTITY), on 160 admission labels per cell; M17's thresholds (T1 0.99, T2 0.25, T3 0.50), one-sided 97.5% per cell | **ADMITTED: AL24, AL96** (both cells ADMITTED). Carried H1+STOP and H2+STOP in both cells. Headroom lower bounds R ≥ 3.50 (AL24) and ≥ 12.29 (AL96); capability-share lower bounds S ≥ 0.588 (AL24) and ≥ 0.672 (AL96). IDENTITY is an upper bound, so this licenses place-recognition mechanism work on A2 but does not show an attainable mechanism closes the gap. Descriptively, in episodes 2–6 IDENTITY averages 4.67 (AL24) and 5.68 (AL96) raw steps per episode against the oracle's 4.00, while the baselines average 12.5–16.3 and 59.5–99.8. Predicted: AL24 NOT ADMITTED (≈ 0.15), AL96 uncertain (≈ 0.4). Build `27539f6`, freeze `cb39779`, check `000db54` (123/123), results `877b825`. Not pushed. **CLOSED 2026-12-01** on the owner's word "Close with note" (see "M18 is CLOSED" under "Waiting on the owner"; `RESULTS.md` gained a dated note correcting two descriptive sentences) |
| 2026-11-30 | **M17 task-admission screen** (`experiments/m17_admission/`): 2×2, scale (24 against 96 nodes) × move success (1 against 0.75) on the signposted family. Strong simple baselines (26 or 56 configurations, tuned on 40 labels; both of the top two carried) against a full oracle and a relation-only capability oracle, on 160 admission labels per cell; thresholds declared before any label (T1 0.99, T2 0.25, T3 0.50) | **NO COMPLETED CELL ADMITTED** (all four cells NOT ADMITTED; terminal). The best simple baselines matched the oracle in every cell (headroom ≤ 0.035, lower bounds 0). Descriptively, at 96 nodes the agent without the relation costs about 9× the oracle, while simple relational learners with STOP (and PERSIST under noise) reach it exactly. The signposted family is exhausted for scale and noise. Build `03f7b9c`, freeze `1917978`, check `8e7a065` (194/194), results `84defbd`. Not pushed. **CLOSED 2026-12-01** on the owner's acceptance of the result and its limitations (see "M17 is CLOSED" under "Waiting on the owner") |
| 2026-11-21 | **M16 integration: DESIGN-STAGE FINDING, not a frozen experiment or confirmatory result** (`experiments/m16_integration/`). Three design calculations, run once on the design labels `m16int|design|0..39` (now barred), to decide whether an integration gate was worth building. No SPEC, freeze, gate labels, independent check or confirmatory run | **Accepted by the owner 2026-11-21; the integration gate is not run.** (1) The change belief and the relational belief are already one agent and add up exactly (interaction +1.35 [−2.27, 4.95]). (2) Relational knowledge saves 492.2 steps per label in first episodes, but the planner's exploration repays 92% of it. (3) A knowledge-free stop-after-success rule matches or beats the safeguarded knowledge-guided rule (KGO_V) in every condition, so **no advantage for relational knowledge over strong simple rules is established**. (4) Small deterministic worlds are not discriminative enough. Figures are design estimates. Next: task admission and benchmark discrimination, not a new mechanism (`FINDING.md`). Recorded locally in the commit that adds this row; not pushed |
| 2026-11-19 | **M15** Calibrated Adaptive Belief Tracking and Change Detection in the cognitive testbed (`experiments/m15_uncertainty/`): task E7 (28-world sequences under STABLE, NOISY, REVERSED, SPARSE); a per-kind relational belief (BOCPD, h = 0.01 development-selected) against FREQ, FROZEN, NEWEST and a tuned window; passive replay against exact θ* and 64 probes, plus closed loop; 165 labels | **POOLED CALIBRATION AND CHANGE DETECTION SHOWN (development-selected h = 0.01), IN CLOSED-LOOP BEHAVIOUR; CALIBRATION ACROSS CONDITIONS NOT SHOWN** (development-level). BT1 pooled ECE 0.0739 [0.0727, 0.0753]; BT-COND: STABLE 0.0824 PASS, NOISY 0.0938 PASS, SPARSE 0.1945 MATERIAL FAIL (underconfident on thin evidence), REVERSED-before 0.0986 PASS (upper 0.0995). Detection 3 observations on every kind (counting censored at 7); false alarms 0.0033. Not distinguished from a tuned window rule (MECH-a, b failed). h = 0.05 fails BT1 (0.1155). The full capability name may not be written. Every line came out as development predicted. Run once (2026-11-19). Build `b692ed5`, freeze `77edfe7`, check `7baec46` (verifier 38/38, 16/16 mutants), results `9874d14`. **CLOSED 2026-11-21** on the owner's acceptance of the reported results and limitations; not to be rerun, revised, optimized or reopened |
| 2026-11-18 | **M14** schema abstraction and transfer in the cognitive testbed (`experiments/m14_schema/`): task E6 (signposted worlds), a kind schema learned from the agent's own paths over six relabelled worlds, tested on an unseen four-link combination; 165 labels × 4 arms | **LEARNED RELATIONAL SCHEMA TRANSFERS TO UNSEEN COMBINATIONS, WITHIN THE SAFETY MARGIN** (development-level). P1 CONCRETE − SCHEMA +30.3 [27.4, 33.3] (161/0/4); P2 SHUFFLED − SCHEMA +25.7 [23.0, 28.5]; S NULL harm −0.11 [−3.98, 3.65] (margin 9); R1 misled when reversed +8.3 [5.1, 11.5]. SCHEMA equalled the oracle in every label. Limits: roles given as kinds; exact signposts; the effect is near its ceiling by construction; later episodes cost more. Build `799bca2`, freeze `01f68da`, results in the commit after it |
| 2026-11-18 | **M13** cognitive generalization: the adopted belief (AD-13) against MBVI3 on a held-out modular-ring family (`experiments/m13_generalization/`), 165 fresh graphs × 3 families × 4 arms, nothing tuned | **NET ADVANTAGE RETAINED ON THE MODULAR FAMILY, WITHIN THE SAFETY MARGIN** (development-level). All five lines pass: VALID; G1 +125.4 [92.0, 160.1] (standardized 0.56, against CF-06 0.44 and M11 0.50); G2 RARE cost +9.8 [3.6, 14.9] (margin 25); G3 OFTEN recovery +65.1 [50.9, 79.9]; G4 reopened edges met and re-crossed +1.46 [1.25, 1.67]. gainShape CONSISTENT for G1 and G3. Attribution: OFTEN GENUINE REVERSALS (false-alarm-only A3 not shown); mix GENUINE REVERSALS AND FALSE-ALARM REPAIR. Unlike M11, 97% of the OFTEN recovery difference sits in labels where only BELIEF re-crossed a reopened edge in its own window (descriptive). Freeze `8619d71`, results `b9a05e0`, review package `3602576` (pushed). **CLOSED 2026-11-18** after the independent Gemini review (DEFENSIBLE WITH SPECIFIC QUALIFICATIONS, no material finding; verdicts preserved). Qualifications: the family's selection was informed by M12; the RARE cost occurred in 133 of 165 labels (within the margin, not zero); G4 is a count, not causal proof (`CLOSURE.md`) |
| 2026-11-18 | **M12** belief-to-behaviour mechanism analysis of the stored M11 rows and traces (`experiments/m12_mechanism/`); no run, no replay, no agent change | **Accepted by the owner as a useful explanation.** Observational, not causal proof. The 61% comes from BELIEF going back to exits its detector had written off: reopened edges, mostly 2–4 windows after the reopening, beyond M11's crossing window; and false-alarm repairs. In the 103 labels, the 51 with such a return carry +924 of +916; the other 52 carry −8. BELIEF's returns are observed in all 810 runs; MBVI3's non-return only in the 18 traces (0 of 8). M11 RESULTS.md amended (dated), verdict unchanged |
| 2026-11-17 | **M11** the adopted belief (AD-13) against MBVI3 under controlled route blocking and reopening on the app's own graph (`experiments/m11_routes/`), 135 labels × 3 families, outside the app | **DEMONSTRATED ON THE MINIFLYWIRE GRAPH** (development-level). D1 recovery in OFTEN +11.1 [7.2, 15.3]; D2 cost in RARE +2.9 [0.7, 4.9] (margin 25); D3 crossings of reopened edges +0.64 [0.19, 1.14]. All smaller than CF-06. Reopened edges are rarely re-used inside their own after-window (OFTEN: 4.6% of reopenings by BELIEF, 1.2% by MBVI3). The original record said 61% of the recovery difference came from labels where no reopened edge was ever re-used, with the source unidentified; **amended 2026-11-18 after M12**: in most of those labels BELIEF went back later (see M12). Verdict unchanged. Freeze `a3cccd5`, results `880b179` |
| 2026-11-17 | **CF-06** a belief about whether a changed exit will change back (model v6, ρ fixed at 1/2), 135 fresh `gate6` worlds | **SUPPORTED — CONSISTENT.** Beats all four fixed re-testing policies on the mix; against the planner +84.7 [55.1, 119.4] (2.4%; median +21); costs +17.4 in RARE (inside the 25 margin). Gain from genuine reversals and false-alarm repair. Adversarial review: SOUND WITH CORRECTIONS, verdict unchanged. The gain is about 28 steps a run, and the full verdict line holds only at h = 0.01. **Adopted by the owner (AD-13), with the limited claim.** Freeze `7ce1dc6`, results `22ea769`, review `72230be`, proposal `89e2468`, adoption in the commit after it |
| 2026-11-13 | **CF-03b** world model v2 (`cognitive/mind/`) | **PASS** on 20 fresh `gate3b` worlds: ECE 0.028 against 0.05 (v1 0.104); DYNAQ − MBVI2 on E3 +171.0 [52.3, 317.5]; no regression. Calibration did not improve task performance. Freeze `1968083`, results `4e310b0` |
| 2026-11-14 | **CF-04** hidden-change task E4 and reliability arbitration (`cognitive/mind/arb/`), 55 fresh worlds | **ARBITRATION NOT SUPPORTED — HARMFUL.** The task is admitted (+160.7 steps without change detection). Planner − ARB = −13.8 [−20.0, −7.2]; ARB is also worse than random switching. Arbitration is not built into the agent. Freeze `2ae0311`; results in the commit after it |
| 2026-11-14 | **CF-03c** world model v3 (`cognitive/mind/v3/`): two v2 defects repaired, then tested on four unseen reliability families | **PARTIAL.** Repairs hold. Criteria held in BIMODAL only; a per-pair Laplace forecaster beats the model on WIDE and ARCSINE, a constant forecaster beats it on HIGH. The calibration claim stays limited to the development generator. Freeze `2821603`, results `ddbe5f3` |
| 2026-11-14 | Evidence ledger verified from primary records; sibling projects audited | 54 of 55 study folders read (`experiments/m7` has no tracked result file). Siblings: keep independent, reuse patterns only. Commit `9e4631b` |
| 2026-11-13 | Target architecture, decisions, hypothesis registry, roadmap | Written; see the index |
| 2026-11-13 | Research: architectures, learning, memory; evidence ledger and negative findings | Written |

## Research and audit streams

| Stream | Deliverable | State |
|---|---|---|
| Cognitive architectures | `research/COGNITIVE_ARCHITECTURE_COMPARISON.md` | Done |
| Learning mechanisms | `research/LEARNING_MECHANISMS_RESEARCH.md` | Done; citations unverified |
| Memory systems | `research/MEMORY_SYSTEMS_RESEARCH.md` | Done |
| Scientific record | `research/RESEARCH_EVIDENCE_LEDGER.md`, `NEGATIVE_FINDINGS.md`, `FILE_COVERAGE_MANIFEST.md` | Done; 13 of 55 study folders verified from primary files |
| Legacy runtime | `architecture/RUNTIME_CALL_GRAPH.md`, `research/EXISTING_SYSTEMS_AUDIT.md`, `engineering/MODULE_DEPENDENCY_MAP.md` | Partial; interrupted by the usage limit |
| Neuroscience | `research/NEUROSCIENCE_COMPUTATIONAL_MAP.md` | Not written |
| Reasoning, planning, metacognition | `research/REASONING_PLANNING_METACOGNITION_RESEARCH.md` | Not written |
| Open-source and benchmarks | `research/OPEN_SOURCE_REUSE_REGISTRY.md` | Not written |
| Sibling projects | `research/SIBLING_PROJECTS_AUDIT.md` | Not written; Noetica, Velith and Mini Prometheus are readable on disk but have not been audited |
| Independent falsification review | Appended to `architecture/ARCHITECTURE_DECISIONS.md` | See that file |

**Lesson on parallelism.** Nine agents at once exhausted the account's 5-hour usage limit within minutes, twice.
Run at most two or three at a time, and have each write its file early and extend it.

## Access inventory

Readable under `E:/Projects/OpenSourceLab/repos/`: `mini-flywire`, `Noetica-agent-lab`, `Velith`,
`Velith-research`, `mini-prometheus`, `mp-rm6-admission`, `mp-verify-ab8cc44`, `sfg_package`. Empty:
`AI MANUFACTURING`, `Dimension`, `research`.

## Decisions in force

See [`architecture/ARCHITECTURE_DECISIONS.md`](../architecture/ARCHITECTURE_DECISIONS.md), AD-1 … AD-13.

In short:
- build in `cognitive/`;
- tasks before memory stores;
- calibrated belief first;
- a node is a place, not a cognitive function.

Since then:
- arbitration withdrawn at this scale (CF-04);
- no blanket re-testing (AD-11);
- RECALL not adopted (AD-12);
- **the agent's world model is v6 with ρ fixed at 1/2 and h = 0.01** (AD-13; `cognitive/testbed/adopted_agent.mjs`).
  MBVI3 stays the baseline.

## Waiting on the owner

0000. **Next direction (accepted 2026-11-21): task admission and benchmark discrimination, not a new cognitive
   mechanism** (`experiments/m16_integration/FINDING.md`).
   - **The work:** before any new agent mechanism, find task families on which strong simple rules demonstrably fail,
     using existing agents and baselines only. Candidate levers: scale (100–200 nodes, roadmap M8), stochastic moves,
     longer stays, aliased places.
   - **Admission needs all three:**
     - the best of a tuned set of strong simple baselines falls short of the oracle by a declared headroom;
     - an appropriate oracle shows the task is solvable;
     - the task exposes a measurable capability gap: an oracle privileged in that capability alone closes a declared
       share of it, with adequate power.
   - **The numerical thresholds** were declared in M17's proposal before any label was used (T1 0.99, T2 0.25, T3 0.50).
     None was taken from a result.
   - **M17, the first admission screen** (`experiments/m17_admission/`): 2×2, scale (24 against 96 nodes) × move success
     (1 against 0.75), on the signposted family.
     - **Design:** proposal revision 0. One independent Gemini review (SOUND WITH CORRECTIONS, four material findings,
       all accepted after checking the code), then revision 1 with `review/CORRECTION_LEDGER.md`.
     - **Build:** on the owner's word "Approve build". Task A1 (`cognitive/testbed/task_a1.mjs`), the admission baseline
       agent (`cognitive/admission/agent.mjs`), 15 tests, the library, analysis, driver and pins (46 files).
     - **The pre-tuning gate passed 12 of 12.** The capability oracle takes exactly the full oracle's moves in 560 of
       560 test worlds, including 9 change-detector resets, and MBVI3 = ADOPTED where moves never fail.
     - **The owner's pre-freeze audit** found three material defects:
       - the test suite could launch the frozen driver;
       - pruning could leave one baseline;
       - the result lacked the per-label tuning records.

       All three are fixed (SPEC §10).
     - **Commits:** build `03f7b9c`, freeze `1917978`, independent check `8e7a065` (rehearsed; 23/23 mutant cases).
     - **RUN once and RECORDED (2026-11-30, 31 min, on the owner's "Run it"):** **NO COMPLETED CELL ADMITTED — ND NOT
       ADMITTED; NS NOT ADMITTED; LD NOT ADMITTED; LS NOT ADMITTED** (`experiments/m17_admission/RESULTS.md`).
       - **The gap:** in every cell the two strongest tuned simple baselines matched the full oracle (headroom lower
         bounds 0; estimates ≤ 0.035).
       - **The prediction held:** the capability oracle of every carried STOP configuration equalled the oracle on 640
         of 640 admission labels.
       - **Verification:** independent check 194/194; result `9ae0f0c6…`.
     - **Descriptive (tuning labels):**
       - at 96 nodes the adopted agent without the relation costs about 9× the oracle;
       - simple relational learners with STOP (and PERSIST under noise) reach the oracle exactly; the relation is
         learned from the agent's own experience even at 96 nodes.
     - **Consequence, as declared before the run:** the signposted family is exhausted for scale and noise. The next
       admission proposal needs a new family whose cues are informative but not sufficient. That proposal waits for the
       owner's word.
     - **M17 is CLOSED** (2026-12-01, on the owner's acceptance of the result and its limitations). The conclusion, as
       closed:
       - **Confirmatory (frozen admission criteria):**
         - all four cells (ND, NS, LD, LS) were NOT ADMITTED;
         - the independent check passed 194/194;
         - the capability oracle matched the full oracle on 640 of 640 admission labels;
         - no meaningful capability gap was demonstrated under the frozen admission criteria;
         - the signposted task family is exhausted for the tested scale and stochasticity dimensions.
       - **Descriptive (tuning labels, not gated):** at 96 nodes, scale increased difficulty for agents without the
         useful relation, but simple relational strategies with STOP, and with PERSIST (retry) under noisy moves,
         matched the oracle's cost.
       - **Not established:** this does NOT show that cognitive mechanisms are generally unnecessary or ineffective. It
         shows only that this task family, along these two dimensions, cannot discriminate them from strong simple
         rules.
       - **Process:** M17 is not to be rerun. Its frozen spec, results, code and commits stay unchanged, and its tuning
         and admission labels are spent. Nothing is pushed.
   - **M18, the second admission screen** (`experiments/m18_admission/`): aliased places under local perception (task
     A2), cells AL24 and AL96, a new family whose cues are informative but not sufficient.
     - **Design:** proposal revision 0; Gemini round 1 NOT READY (four material findings, all accepted after checking
       the code); one bounded correction pass (revision 1, `review/CORRECTION_LEDGER.md`); Gemini round 2 **SOUND**
       (one minor finding on gate G3, fixed openly in the build).
     - **Build and freeze** on the owner's word (2026-12-01, "I approve proceeding to the M18 freeze"), after the
       pre-freeze audit in SPEC §10. Thresholds unchanged from M17 (T1 0.99, T2 0.25, T3 0.50), Bonferroni over two
       cells (one-sided 0.025), budgets AL24 8 h and AL96 48 h on 6 workers. The gate, the pins and the commits are in
       SPEC §8 and the freeze commit.
     - **Commits:** build `27539f6`, freeze `cb39779`, independent check `000db54` (rehearsed; 35/35 mutant cases),
       results `877b825`.
     - **RUN once and RECORDED (2026-12-01, cells 2 h 52 min, on the owner's "Run it"):** **ADMITTED: AL24, AL96 —
       AL24 ADMITTED; AL96 ADMITTED** (`experiments/m18_admission/RESULTS.md`).
       - **The gap:** in both cells the two strongest tuned simple baselines (H1+STOP and H2+STOP) cost at least 4.5×
         (AL24) and 13.3× (AL96) the oracle at the lower bound. Knowing the true place (IDENTITY) closes at least 58.8%
         (AL24) and 67.2% (AL96) of that shortfall.
       - **The predictions:** AL24 was predicted NOT ADMITTED (≈ 0.15), so that prediction was wrong; AL96 was
         uncertain (≈ 0.4). The ORACLE took 4 steps per episode, and the two IDENTITY arms were identical, on 160 of 160
         admission labels in each cell.
       - **Verification:** independent check 123/123 (17 runs reproduced exactly); result `a8617e6d…`.
     - **Claim boundary (SPEC §1):** admission licenses place-recognition mechanism work on A2. IDENTITY is an upper
       bound, so it does not show that an attainable mechanism closes the gap.
     - **Descriptive (admission labels, not gated):**
       - after its first episode, IDENTITY is much closer to the oracle than the baselines are: 4.67 (AL24) and 5.68
         (AL96) raw steps per episode in episodes 2–6, against the oracle's 4.00;
       - the baselines keep paying in episodes 2–6 on average (12.5–16.3 at AL24, 59.5–99.8 at AL96) and sometimes
         fail to arrive (goal rates 0.923–0.992).
       - Corrected at closure: the wording recorded with the results overstated the data (see the dated note at the
         end of `RESULTS.md`).
     - **M18 is CLOSED** (2026-12-01, on the owner's word "Close with note", after the owner reviewed the full
       `RESULTS.md`). The conclusion, as closed:
       - **Confirmatory (frozen admission criteria):**
         - both cells (AL24 and AL96) were ADMITTED: T1, T2 and T3 held for both carried baselines (H1+STOP and
           H2+STOP) in each cell;
         - the lower bounds were R ≥ 3.4988 (AL24) and ≥ 12.2926 (AL96), and S ≥ 0.5878 (AL24) and ≥ 0.6718 (AL96);
         - the independent check passed 123/123, with 17 runs reproduced exactly;
         - the ORACLE took 4 steps per episode, and the two IDENTITY arms were identical, on 160 of 160 admission
           labels in each cell.
       - **What it licenses:** place-recognition mechanism work on task A2 (aliased places under local perception).
       - **Not established:**
         - that any attainable mechanism closes the gap. IDENTITY is an upper bound, so T3 is a necessary condition
           only;
         - that the gap survives the simple rules that were argued out but not run (anti-backtracking, Trémaux, loop
           erasure, the PATH key, random restarts);
         - anything beyond the task's scope: deterministic moves, a fixed start, a unique 4-hop route, 16 worlds × 6
           episodes per label.
       - **Descriptive (not gated):** as corrected above. The gap sits in episodes 2–6, where IDENTITY is near the
         oracle at AL24 and about 1.4× it at AL96, and the baselines are far above both.
       - **Process:**
         - M18 is not to be rerun;
         - its frozen spec, results, code and commits stay unchanged, and its tuning and admission labels are spent;
         - `RESULTS.md` gained only the dated note;
         - nothing is pushed;
         - any next milestone (a mechanism proposal on A2) waits for the owner's word.
000. **M15 is CLOSED** (2026-11-21, on the owner's acceptance of the reported results and limitations;
   `experiments/m15_uncertainty/RESULTS.md`). Nothing waits on M15. It is not to be rerun, revised, optimized or
   reopened, and the `m15unc|gate|0..164` labels are spent. The closure record is the "M15 CLOSED" paragraph under
   "Next exact engineering milestone".
00. **M14 (schema abstraction and transfer) is RUN and RECORDED: LEARNED RELATIONAL SCHEMA TRANSFERS TO UNSEEN
   COMBINATIONS, WITHIN THE SAFETY MARGIN** (`experiments/m14_schema/RESULTS.md`). The owner's reading is pending.
   - **The lines:** VALID; transfer SHOWN (P1 +30.3 [27.4, 33.3], P2 +25.7 [23.0, 28.5]); SAFE (S −0.11
     [−3.98, 3.65], margin 9); MISLED WHEN REVERSED (R1 +8.3 [5.1, 11.5]).
   - **What the schema did:** it equalled the oracle (4 steps, the route) in all 165 labels. The learned relation was
     SIGMA in 165 of 165 labels (the shuffled control: 1 of 165).
   - **Later episodes:** SCHEMA costs more in COMPOSE episodes 2 and 3, because the optimistic planner explores the
     exits it skipped. It is still ahead by 7.9 steps over three episodes.
   - **The check:** the pre-result check showed 9 interval mismatches. They come from label order (string versus
     numeric) and were reconciled after the result. Everything else passes.
   - **Interval audit (owner-requested, 2026-11-18;** `experiments/m14_schema/audit/`**):**
     - Independent code, importing nothing from the repository, reproduces all 10 stored intervals exactly in the
       driver's order, so the mismatch is RESOLVED.
     - It also found three figures in RESULTS.md rounded twice: S's upper bound 3.66 should read 3.65, R1's lower
       bound 5.09 should read 5.08, and E3's mean −6.89 should read −6.88.
     - They are corrected by a dated erratum (original text kept). No verdict changes.
   - **Commits:** run `01f68da`, 2026-11-18 13:42–13:45Z, exit 0, both runs identical; results in the commit after it.
   - **Specification:** (`experiments/m14_schema/SPEC.md`)
   - **Pre-freeze audit:** on the owner's instruction, three questions (training sufficiency, decision influence and
     the shuffled control) all PASS, with no material defect.
     - The mechanism was measured on `m14schema|audit|0..99`; the probe is lodged in `admission/prefreeze_audit/`.
     - It exposed outcomes on those labels (SCHEMA and ORACLE 4 steps; SHUFFLED about 31). That is disclosed in the
       spec.
   - **Freeze:** on the owner's word "Freeze and run". Build `799bca2`, then the freeze commit.
     - SPEC.md `3dc4625b…`, PINS.json `0159cd82…` (40 files), admission.json `627b330b…`.
   - **How it got here:** the owner approved option B in the cognitive testbed ("Approve B in testbed") after the
     read-only audit. The audit found that the app's `render/schemaMemory.js` stores exact node-ID motifs, with a slot
     defect: slots are read from episode prefixes. It cannot match unseen nodes, and it changes 0.16% of choices.
   - **The new parts (task E6 and the kind-schema learner and agent):**
     - task E6 (`cognitive/testbed/task_e6.mjs`), signposted worlds;
     - the learner and agent (`cognitive/mind/schema/`);
     - library, driver and pins (`experiments/m14_schema/`);
     - 12 tests (`cognitive/tests/test_m14_schema.mjs`), run by the new `scripts/test_all.mjs`. `scripts/test.mjs` is
       unchanged, because M13 pins it.
   - **Admission** (development labels, CONCRETE and ORACLE only): ADMITTED, headroom 32.2 [26.3, 38.1] steps; MDE 3.66
     at n = 165; margin 9.
   - **Census:** all 165 gate labels can be planned.
   - **Not changed:** AD-13, v6, `env.mjs` and `main.js`.
   - **Dropped:** the concrete-carry arm, which cannot run because v3 refuses a label whose exit count changes.
0. **M13 is CLOSED** (2026-11-18; `experiments/m13_generalization/CLOSURE.md`). Nothing waits on M13. Any next
   step is the owner's decision. No new experiment, no tuning, and no agent or application change without the owner's
   explicit approval. Gemini's M13 review is lodged verbatim as
   `experiments/m13_generalization/review/GEMINI_REVIEW.md` (SHA-256 `7c8ab0f5…a1c5b0d2b9`).
1. **Push:** everything up to `52c5f23` is on GitHub, including M14 and M15 (build, freeze, check, results,
   closure). The later local state commit is pushed only on the owner's explicit approval.
2. **Closure ruling** retiring nine unrun legacy studies (AD-10; a proposed D-045).
3. **Authorisation** for the legacy adapter's map-off hook in `main.js` (roadmap L1) and for app integration (M9).
4. An **erratum** for `experiments/coga/README.md`, which still calls ACQ-1 "SUPPORTED" against D-035.
5. **What follows M11, M12 and M13**, if anything. Each is a separate decision:
   - a viewer for the traces;
   - a replay of the 51 OFTEN labels with step traces, the minimum evidence for MBVI3's side of the M12 explanation
     (it re-executes spent labels). M13 has since measured both agents' returns in every run, on its own family;
   - app integration (still "NOT YET").

## Next exact engineering milestone

**CF-06 RECORDED (2026-11-17): SUPPORTED — CONSISTENT.** Results commit `22ea769`
(`experiments/cf06/results/RESULTS.md`, `gate6_result.json` SHA-256 `91987509…72ac`, rows `cddb668b…`); pushed 2026-11-18.
135 fresh worlds, 0 excluded, two runs identical, 173/173.
- **Criteria:** B1–B6 all hold. B1 against the planner is +84.7 [55.1, 119.4] steps on the mix: summed over a world's
  three runs, so about 28 a run (median +21, 81 / 53 worlds; 61% from the most favourable 10% of worlds). B2: RARE
  costs +17.4 [12.8, 21.9] a run against the 25 margin. B3 +60.7.
- **Source of the gain:** genuine changes +57.3 on the mix, false-alarm repair +25.7.
- **Learning the rate:** L1 +11.3 [0.3, 22.8] and L2 +31.9 hold, but the headroom rule misses by 0.4 steps, so H-VOL
  is still not admitted.
- **h:** B1 holds at every h tried (ROBUST). B2 fails marginally at h = 0.003, and the CONSISTENT shape fails at
  h = 0.03, so the full verdict line holds only at h = 0.01. (Corrected by the review: the record and the commit
  message of `22ea769` said both features held only at h = 0.01.)
- **Scope:** the claim is against the four fixed policies tested, not against every fixed schedule (limitation 10).
  BELIEF is the cheapest non-privileged arm only in HALF, and VOL is cheaper on the mix.
- **Run history (disclosed in the record):** attempt 1, launched 2026-11-16, was ended by machine standby and
  power-off with no output. Attempt 2 restarted the same deterministic run on the owner's word "try again".

**Adversarial review DONE (2026-11-17):** `experiments/cf06/results/ADVERSARIAL_REVIEW.md`, by an independent
read-only reviewer. Verdict on the record: SOUND WITH CORRECTIONS (17 findings, 4 major wording errors). None changes
the verdict. The corrections are in a dated amendment at the end of RESULTS.md, with the original text kept. Lodged
with it: `run/gate6_power_events.txt` (the Windows event-log extract behind the run history) and
`run/gate6_attempt2.stderr` (0 bytes).

**ADOPTED (2026-11-17), on the owner's word "A: adopt"**, after the proposal
`experiments/cf06/ADOPTION_PROPOSAL.md` (`89e2468`). Recorded as AD-13.
- **The agent:** the value-iteration planner on world model v6, with ρ fixed at 1/2 and h = 0.01. This is exactly the
  gate6 BELIEF arm.
- **Where it is defined:** `cognitive/testbed/adopted_agent.mjs`. `cognitive/tests/test_adopted_agent.mjs` pins it to
  the arm recorded in `gate6_result.json` and to every effective parameter that ran. It also checks, on a development
  world, that it acts step for step as the gate's arm path does.
- **The baseline:** MBVI3 stays unchanged.
- **What did not change:** no edit to v6, v3, the planner, the frozen CF-06 files or the browser application.
- **The claim is limited** as AD-13 states: about 28 steps a run (2.4%), 61% of it from 10% of worlds and 30% from
  false-alarm repair; against the four fixed policies tested; the full verdict line only at h = 0.01; one development
  gate.

**M16 DESIGN-STAGE FINDING (2026-11-21), not a frozen experiment or confirmatory result.**
- **Evidence:** design calculations only, on `m16int|design|0..39`, now barred (`experiments/m16_integration/PROPOSAL.md`
  and `FINDING.md`; scripts and outputs checksummed in `proposal_inputs/SHA256SUMS`).
- **Status:** accepted by the owner; the integration gate is not run.
- **Integration as it stands:** M15's agent is already AD-13 plus the relational belief as a tie-break. The two pieces
  act in different phases, a world's first episode versus exits tried at least 5 times, and add up exactly.
- **Architectural finding:** relational knowledge produces a substantial early benefit, 492.2 steps per label in first
  episodes, but the planner's exploration policy, which values every untried exit at `vOpt = 1`, repays 92% of it.
- **No advantage for relational knowledge over strong simple rules is established.** A knowledge-free
  stop-after-success rule matches or beats the safeguarded knowledge-guided rule (KGO_V) in every condition: noise
  −235.2, reversal −66.0 and sparse evidence −17.9 steps per label, equal elsewhere. Knowledge-guided optimism without
  the safeguard is unsafe under blocks.
- **Benchmark limitation:** small deterministic worlds are not discriminative enough. Mechanisms tested there are
  settled by construction or matched by a simple rule.
- **Disclosed:** the safeguard and the stop-rule baseline were added after the first design label; neither has a
  parameter. The first calculation's script gained optional arguments after its output was written; a re-run with
  the final script reproduced that output exactly, apart from the timing line.
- **Consequence:** none for AD-13 or the agent. Next: task admission (item 0000 under "Waiting on the owner").

**M15 CLOSED (2026-11-21): POOLED CALIBRATION AND CHANGE DETECTION SHOWN (development-selected h = 0.01), IN
CLOSED-LOOP BEHAVIOUR; CALIBRATION ACROSS CONDITIONS NOT SHOWN** — Calibrated Adaptive Belief Tracking and Change
Detection (`experiments/m15_uncertainty/RESULTS.md`). Development-level: one run, by the designer. Pushed 2026-11-21
(GitHub `main` = `52c5f23`, verified on a fresh clone).
- **Closure (2026-11-21).** The owner: "M15 is scientifically complete. I accept the reported results and the
  limitations." The conclusions, as closed:
  - pooled calibration and change detection: SHOWN, under the development-selected h = 0.01 (BT1 pooled exact ECE
    0.0739 [0.0727, 0.0753]; every reversal detected, at 3 observations for every kind of every label);
  - calibration across conditions: NOT SHOWN, because SPARSE materially failed (UA's exact ECE 0.1945,
    underconfident; STABLE 0.0824, NOISY 0.0938 and REVERSED-before 0.0986 passed);
  - Bayesian superiority over the tuned window baseline: NOT SHOWN (MECH-a and MECH-b failed);
  - h = 0.05, the original configuration: pooled calibration failed (BT1 0.1155; 8 of 9 BT parts passed);
  - the experiment was run once, and the independent check passed 38/38.
- **What may not be written:** the full capability name as a result; "uncertainty-aware decision-making",
  "confidence-aware exploration" or "metacognition".
- **Consequence:** none for AD-13 or the agent. M15 is not to be rerun, revised, optimized or reopened; M13 and M14
  are unchanged. Any next step is the owner's decision.
- **Commits:** build `b692ed5`, freeze `77edfe7`, independent check `7baec46`, results `9874d14`; the closure is the
  commit after it.
- **Run:** 2026-11-19, 05:09–05:17Z, on the owner's "Run it", at `7baec46`; `m15unc|gate|0..164`, none excluded,
  exit 0, 387 s; runs A and B identical; suite 224/224; result `df9e2730…`.
- **Independent check:** 38/38 (`results/check/verify_m15.out`).
- **Lines:** VALID; transfer SHOWN; pooled belief tracking SHOWN; calibration across conditions NOT SHOWN (SPARSE
  MATERIAL FAIL, 0.1945); change detection SHOWN; active behaviour SHOWN; Bayesian advantage over the tuned window
  NOT SHOWN (MECH-a, b failed).
- **h = 0.05 (the original specification):** 8 of 9 BT parts; BT1 failed (0.1155).
- **Not pre-declared, reported:** after the switch, NEWEST (16.37 steps) and the window (28.87) recover faster
  than UA (33.60). ACT2 compares UA only with FROZEN and FREQ.
- **Every line came out as development predicted.**
- **Freeze:** 2026-11-19, on the owner's word "Freeze it". The build is `b692ed5`; the freeze is `77edfe7`, the
  commit after it, with SPEC.md `f8d7491f…`, PINS.json `44512350…` (45 files) and admission.json `32c1882e…`.
- **Checks at the freeze:** the consistency check, re-run on the frozen SPEC, passes 56/56.
- **Independent check:** `results/check/verify_m15.mjs`, written after the freeze and before the run, in the
  commit after the freeze (`7baec46`). It has its own beliefs, observation unit, scoring, probes, bootstrap, BT-COND
  and reading rule.
  - **Rehearsal:** on smoke labels `m15unc|smoke|0..5`, a result built exactly as the driver builds one,
    recomputed in full (statement character for character).
  - **Mutants:** 16 of 16 caught (`results/check/mutants.out`).
- **History:** built 2026-11-18/19 on the owner's word "Approve M15 build", from PROPOSAL revision 3.1.
- **New files only:**
  - task E7 (`cognitive/testbed/task_e7.mjs`);
  - the relational belief and its agent adapter (`cognitive/mind/relation_belief/`), which reuses M14's tie-break
    agent unchanged;
  - library, analysis, driver, pins and the development procedure (`experiments/m15_uncertainty/`);
  - 17 tests (`cognitive/tests/test_m15_belief.mjs`; 16 at the build, plus the BT-COND test from the freeze
    preparation), run by a new discovery runner (`scripts/test_discover.mjs` with
    `cognitive/tests/run_discover.mjs`). Suite: 224/224.
- **Not changed:** AD-13, v6, `env.mjs`, `main.js`, M13 and M14; both studies' pins still match.
- **One correction to the proposal (D1), decided before any development label:** the observation unit takes the
  FIRST occurrence of a kind on the loop-erased path, not the last. The last under-samples corrupted steps: under
  NOISY its reliability is 0.833, not θ*'s 0.75 (exact enumeration, confirmed on E7's generator:
  `spec_inputs/observation_unit.*`). Six clarifications (C1–C6) are listed in the SPEC.
- **Development procedure** (`m15unc|dev|0..59`): ADMITTED (A1–A4). w* = 2; headroom 30.27 [29.01, 31.56] steps;
  margin 8; n = 165, the floor.
- **What development predicts:** every T, BT, CD and ACT part is on its passing side, most by a wide margin, so
  the passive lines are close to determined. MECH is on its failing side: the tuned window is better on Brier, and
  UA detects one observation later on every label. The SPEC states this before the freeze.
- **Pre-freeze review** (2026-11-19, on the owner's "Review first"; SPEC § Pre-freeze review): no code defect;
  admission reproduced; no criterion changed.
  - **R1, BT1:** the pooled no-change ECE (0.0736) hides opposite errors. UA's ECE by condition is STABLE 0.0824
    under, NOISY 0.0937 over, SPARSE 0.1945 under and REVERSED-before 0.0978 under; the point-weighted mean is
    0.1205. The by-condition profile is now reported and carried in the statement. A per-condition BT1 is offered
    as the owner's choice at the freeze; it is predicted to fail on SPARSE.
  - **R2, BT5:** it can show only "not overconfident", because NEWEST is exactly right in SPARSE.
  - **R3:** the omitted P(r_t ≤ 3) report is added.
  - **R4:** the yoked stream is much noisier (UA's NOISY P(true value) 0.5446 against 0.8080 on the route stream).
- **Owner's ruling on BT1** (2026-11-19): do not freeze yet; keep BT1 unchanged; make the four condition results
  mandatory; do not claim calibration across all conditions if any condition materially fails.
- **Freeze preparation** (2026-11-19, on the owner's "GO: Prepare M15 for freeze"): SPEC.md is a FREEZE
  CANDIDATE.
  - **BT-COND added**, labelled as added after development results were observed:
    - per condition, PASS means the 95% upper bound is below 0.10, and MATERIAL FAIL means the four-way Bonferroni
      lower bound is at or above 0.10; anything else is INCONCLUSIVE;
    - "calibration across conditions" reads SHOWN only if all four pass;
    - all four results are mandatory (otherwise the run is INVALID);
    - the full capability name needs BT, CD and BT-COND all to read SHOWN.
  - **Predicted:** BT-COND NOT SHOWN (SPARSE MATERIAL FAIL), so the statement opens "POOLED CALIBRATION AND CHANGE
    DETECTION SHOWN…; CALIBRATION ACROSS CONDITIONS NOT SHOWN: UA materially underconfident in SPARSE".
  - **Unchanged:** BT1, every other criterion, w*, the margin and n. The admission was reproduced with the final
    code.
  - **Prepared:** PINS.json (45 files), the `.gitattributes` line, and the freeze consistency check
    (`spec_inputs/freeze_consistency.*`).
  - **Tests:** 17 M15 tests.
- **Then, on the owner's confirmation ("Freeze it", then "Run it"):** the freeze commit, the independent check and
  the single run, in that order.

**M13 CLOSED (2026-11-18): NET ADVANTAGE RETAINED ON THE MODULAR FAMILY, WITHIN THE SAFETY MARGIN, with three
qualifications (selection informed by M12; RARE cost in 133 of 165 labels; G4 a count, not causal proof)** — cognitive
generalization (`experiments/m13_generalization/RESULTS.md`). Development-level: one run, by the designer, on local
commits.
- **The run:** frozen in `8619d71` on the owner's word "Freeze and run". Run once, 2026-11-18 06:07:14Z–08:16:28Z,
  exit 0, at HEAD `8619d71` throughout. The tests passed 195/195 before it started.
  - 1,980 runs in run A, 990 core runs in run B, with identical core rows.
  - 0 exclusions; 1 skipped event of 2,970, as predicted from the bank.
  - No standby during the run (System log extract lodged).
  - The result file `m13_result.json` is `a0cd87d4…`. The independent check, written before the result, passes in
    full.
- **Lines:**
  - Validity: VALID.
  - Net advantage: RETAINED, +125.4 [92.0, 160.1]. The median is +44 and 102 labels favour BELIEF, 62 MBVI3. This
    is 3.0% of MBVI3's steps.
  - Safety: SAFE, RARE cost +9.8 [3.6, 14.9]. BELIEF costs more in 133 of 165 labels.
  - Recovery: SHOWN, +65.1 [50.9, 79.9].
  - Behavioural mechanism: SHOWN, +1.46 [1.25, 1.67]. The minimum detectable effect was 0.30.
  - gainShape: CONSISTENT for both G1 and G3.
- **Attribution (exact split):** A1, A2, A4 and A5 hold; A3, false alarms in OFTEN, does not (+6.7 [−1.0, 15.8]).
  OFTEN reads GENUINE REVERSALS; the mix reads GENUINE REVERSALS AND FALSE-ALARM REPAIR.
- **Returns, measured for both agents in every run:** in OFTEN, BELIEF went back to 1.95 of the reopened edges it had
  met per run, MBVI3 to 0.49. Median time to the first return: 66 against 215.5 steps.
- **Moderator (descriptive):** the after-window difference rises with the block's detour excess (OFTEN +8.5, +9.4,
  +30.9 for excess 0, 1–3, 4+).
- **Descriptive, after the result:** 97% of the OFTEN recovery difference sits in labels where only BELIEF crossed a
  reopened edge in its own window. In M11 it was 61% in labels where neither did. The pre-declared illustration
  (label 0 OFTEN, event 1) shows the beliefs diverging (0.30 against 0.15 at the reopening), but neither agent
  returned to that edge.
- **Allowed wording:** the belief kept its advantage over MBVI3 on one held-out structural family, in one
  development-level run, and recovered reopened routes faster there. Not: "generalizes" in general.
- **Consequence:** none for AD-13 or the agent. The `m13|modular|*` labels and the graph bank are now spent.
- **Review package (2026-11-18):** `experiments/m13_generalization/review/`. It contains:
  - a cover with the claims, 13 questions, 12 self-identified points and the verification commands;
  - a single-file bundle with all 76 files verbatim and hashed;
  - a per-label table.

  It adds one supplementary check: G4's inputs, rebuilt from the recorder's separate step log in the 18 traced runs.
  All 108 events agree.

  The most important self-identified point: the modular family was chosen before any agent ran on it, but with
  M11/M12 knowledge, partly for its heavier tail of long detours. RESULTS §11 does not say so; the reviewer is asked
  to judge it. No frozen file or result was changed.
- **Review and closure (2026-11-18).** Gemini reviewed public commit `3602576` (one bounded review, arranged by the
  owner).
  - **Conclusion:** DEFENSIBLE WITH SPECIFIC QUALIFICATIONS, with no material finding. The owner accepted it, and
    all five verdicts and the summary statement stand.
  - **Three qualifications go with every M13 claim:**
    1. the family's selection was informed by M12's detour findings, though it stayed held out from agent
       execution;
    2. the RARE cost occurred in 133 of 165 labels, and "safe" means within the pre-declared margin, not zero cost;
    3. G4 is a behavioural count combining how often an agent meets a block with whether it crosses again, and is
       not causal proof.
  - **Recorded in:** `review/REVIEW_DISPOSITION.md` (the owner's disposition, verbatim),
    `review/GEMINI_REVIEW.md` (the review, verbatim; a byte-for-byte copy of the owner's file, added after
    `9f13c3a`), a dated amendment to RESULTS.md (with one erratum: a core-row hash abbreviation typo, `…a608e02d` for
    `…a20608e02d`) and `CLOSURE.md`. **M13 CLOSED.**

The design, as frozen. The proposal was approved on the owner's word "Approve with diagnostics".
- **Revision 2** makes the owner's three corrections, approved with the driver's alignment ("Approve both").
  - **Verdict:** five independent lines (validity; net advantage G1 primary; safety G2; recovery G3 and behavioural
    mechanism G4, both secondary) and one summary statement built from G0, G1 and G2 only. A G3 or G4 failure cannot
    erase a retained net advantage.
  - **Exclusions:** computed from the frozen bank, there are none, so the analysed n is fixed at 165. G0 requires
    that nothing be excluded; the old 10% rule is withdrawn.
  - **Power** (`power/power_m13.mjs`, reproducible): ⌈((1.959964 + 0.841621) / 0.22)²⌉ = 163 labels; power 0.807 at
    165. Simulated with the study's own bootstrap: 0.806 with normal noise, 0.911 and 0.846 with the recorded CF-06 and
    M11 shapes.
  - **Attribution:** contrasts A1–A5, CF-06's rule verbatim, with an exactness check; ground-truth isolation
    documented.
- **Question:** does the AD-13 belief keep its advantage over MBVI3, with nothing tuned, on a held-out family of
  worlds structurally unlike the development family?
- **Worlds:** modular rings (4 × 6 nodes, 8 edges per module, a ring of single bridges, degree ≤ 4; 24 nodes like the
  development family). A new graph per label: 165 graphs frozen in `graph_bank.json`, with fresh labels
  `m13|modular|0..164`.
- **Novelty (structure only, no agent):**
  - clustering: the bank's 5th percentile is 0.243, against the development family's 95th percentile of 0.167;
  - cyclomatic number 13 against 7;
  - long-detour blocks 10% against 3%.
- **Arms:** BELIEF (`makeAdoptedAgent`) and MBVI3, plus CF-06's diagnostic arms BELIEF_REALONLY / BELIEF_FALSEONLY
  (secondary).
- **Task:** E5 unchanged.
- **Criteria** (each decided on its own; verdict lines as in revision 2 above):
  - G0 validity: determinism, tests, novelty, no exclusion;
  - G1 net mix advantage (primary), lower bound > 0;
  - G2 RARE cost, upper bound < 25;
  - G3 OFTEN recovery, lower bound > 0;
  - G4 OFTEN reopened edges met while blocked and crossed again, BELIEF − MBVI3, lower bound > 0. Measured for both
    agents in every run from `env.trace()`.
- **Built:** generator, world builder (an exact copy of the testbed's hidden relabelling, proven identical), structure
  and novelty, behaviour measures (checked in every run against the task's own counts), library, driver, and
  `PINS.json`.
  - The pins cover 44 files: the driver's full import closure plus data and scripts, hashed by content with CRLF read
    as LF.
  - The driver refuses until the spec is Frozen, every hash and pin matches, the tree is clean, the labels are fresh,
    novelty holds and the tests pass.
  - `cognitive/tests/test_m13_generalization.mjs` adds 11 tests; `npm test` is 195/195.
- **Before the run, no agent ran on a modular world.** Agents ran only in the tests (`m13test|*`) and in two smoke runs
  on development-family labels (`m13smoke|dev|*`; structure, determinism and timing checked, no measure read).

**M12 RECORDED (2026-11-18): the belief-to-behaviour mechanism behind M11's recovery advantage**
(`experiments/m12_mechanism/REPORT.md`). The owner accepted it as a useful explanation supported by the 810-run data.
It is a post-hoc, observational analysis of the stored M11 record. Nothing was run or replayed, no agent or parameter
was changed, and no new experiment was made.
- **Mechanism.**
  - v6 is v3 plus archives, so the two agents can differ only through an exit BELIEF has archived. Verified on all 810
    rows: every window before BELIEF's first archive is identical, and the 11 labels with no archive tie.
  - BELIEF's belief that a written-off exit works again grows with the time since the change: about 0.2 at the
    reopening, about 0.45 some 200 steps later. It then re-tests, finds the exit open and stays on the shorter route.
  - MBVI3 keeps its estimate near 0.1 and never re-tests.
- **The 61% (916 of 1,494 OFTEN steps):**
  - In the 103 labels, the 51 where BELIEF went back carry +924. These are reopened edges outside M11's crossing
    window (27 labels alone, +485), false-alarm repairs (15 alone, +223), and both (9, +216). The other 52 carry −8.
  - Within those 51 labels, −3 before the first return and +927 from it.
  - Labels without a return stay flat at every event index. Dose 0 / 1 / 2 / 3+ returns: −0.19 / +15.7 / +23.1 /
    +32 per label.
- **Evidence bases, kept apart:**
  - BELIEF's returns: all 810 runs, from its own archive log. The reconstruction matches the task's ground-truth alarm
    counts in every row.
  - MBVI3's non-return: **only the 18 preselected traces** (0 of 8 met reopened edges crossed again; BELIEF 3 of 10).
    In the rows it is inferred from the step counts.
  - Route make-up (93% of episodes on identical routes; every first divergence is BELIEF going for an archived exit):
    traces only.
- **Strength:** strongly supported by observational analysis, **not definitive causal proof**. The groups are defined
  by BELIEF's behaviour, nothing was intervened on, and MBVI3's side rests on 18 traces.
- **Minimum evidence for MBVI3's side:** a replay of the 51 labels × 2 arms with the existing passive recorder, checked
  row by row against the stored rows. It needs the owner's word (it re-executes spent labels).
- **Record correction:** M11's `RESULTS.md` has a dated amendment, and the original text is kept. D1–D3 and the
  verdict are unchanged.

**M11 RECORDED (2026-11-17): DEMONSTRATED ON THE MINIFLYWIRE GRAPH** (development-level, not confirmatory).
`experiments/m11_routes/RESULTS.md`; `m11_result.json` SHA-256 `3d86d073…1c05`; pushed 2026-11-18.
- **Run:** frozen `a3cccd5` on the owner's word "Freeze and run". Run once, 17:08–18:13Z, at HEAD `a3cccd5`. 810 E5
  runs, 0 excluded, 0 skipped events. Traced and untraced rows identical. No standby (event-log extract lodged).
  Independent check written before the result: all pass. `npm test` 184/184.
- **Reading rule:** D1 recovery (OFTEN `afterReversed`) +11.07 [7.16, 15.33]; D2 cost (RARE) +2.87 [0.69, 4.94]
  against 25; D3 crossings (OFTEN) +0.64 [0.19, 1.14]. All pass.
- **Size:** OFTEN total +19.5 a run (3.2%); HALF +11.2 (1.7%); RARE costs 2.9 (0.4%). CF-06's generated worlds gave
  +43.5 / +17.4 / +4.9.
- **Caveat (descriptive, after the result; corrected 2026-11-18):**
  - Re-use of a reopened edge **inside its own after-window** is rare: in OFTEN, BELIEF re-used 33 of the 725
    reopened edges there, MBVI3 9.
  - 61% of the OFTEN recovery difference is in the 103 labels where neither agent re-used a reopened edge in that
    window, so D1 is not carried by D3.
  - The original record went further: it said no reopened edge was ever re-used in those labels and that the source
    was unidentified. That was too strong. M12 (below) found that BELIEF went back later in most of them. A dated
    amendment in `RESULTS.md` keeps the original text.
- **Traces:**
  - The pre-declared illustration (label 0, OFTEN) is a tie: the actions are identical. It shows BELIEF's predicted
    chance that a blocked exit works rising while blocked (0.12 → 0.26 → 0.44) while MBVI3's stays near 0.1.
  - Across the 18 traces, BELIEF re-used a reopened edge in 3 of 9 pairs and MBVI3 in none, but BELIEF had fewer
    steps in only 2 of the 9.
- **Spent:** labels `mfw|m11|*`.

The build record (before the run) follows.

**M11 BUILT (2026-11-17):** the adopted belief under controlled route changes on the MiniFlyWire graph
(`experiments/m11_routes/`).
- **Folder:** first committed into `experiments/m11/` by mistake (`7859de3`). That folder is the legacy M11 record (the
  `canReachGoal` repair, `0f47d7b`), which the M12 and M13 verifiers require to stay unmodified. Moved out in the next
  commit. The legacy files were never changed, and their attribute is back to unspecified.
- **Why not in the app:** the owner declined integrating the agent into `main.js` ("NOT YET"). In the app every move
  succeeds and no exit changes, so the belief could not differ from MBVI3. Nothing in `main.js`, `render/` or
  `index.html` is touched, and every hash-based check on them still holds (`main.js` is still `c92c5c6b…`).
- **What runs (existing code, unchanged):**
  - the app's graph (`mfwWorld('connections.json')`, 20 nodes, 39 edges);
  - `GraphEnv` with runner-only `block` / `unblock`;
  - task E5's schedule, which blocks a route six times a run and reopens it with probability 0.1 / 0.5 / 0.9;
  - `makeAdoptedAgent` against the registry's MBVI3.
- **New:** a passive trace recorder (`trace.mjs`), the analysis and reading rule (`m11_lib.mjs`), the driver
  (`run_demo.mjs`, which refuses until the spec is frozen), and `cognitive/tests/test_m11_env.mjs` (8 tests).
  `npm test` is 184/184.
- **Reading rule (fixed in the draft):** D1 recovery in OFTEN, D2 cost in RARE under 25, D3 more crossings of
  reopened edges in OFTEN. Labels `mfw|m11|0…134`; traces for labels 0–2.
- **Looks before the freeze:** a schedule check that ran no agent, the tests (each arm compared only with itself), and
  one dev smoke run (`mfw|m11dev|0`), checked for structure only.
- **Run:** about 65 minutes, with the machine kept awake. (Run since; see the record above.)

Never rerun gate6. Open questions from AD-13, not started:
- H-VOL needs a task that passes the headroom rule;
- the change detector's false alarms;
- h;
- app integration, which needs its own authorisation.

*Freeze and run (2026-11-16):* revision 3.1 frozen on the owner's word "Yes, freeze and run" (`7ce1dc6`) after a
final pre-Gate-6 audit (power, isolation, attribution, preregistration: all PASS) and one added line on exclusions
(none is possible: 24 nodes at maximum degree 4 always have a start-goal pair at distance 3 or more).

*Before the freeze:* **CF-06 DRAFT REVISION 3.1, UNCOMMITTED, for approval.** Gemini's review of
revision 3 (relayed by the owner; the attached file was again the CF-05/CF-05b review): conditional freeze after M1
(power) and M2 (tail risk), mechanism accepted. Done in the working tree only: **n = 135** from a simulation of the
gate's own decision rule (`experiments/cf06/power_sim.mjs`; P(SUPPORTED) at half the dev effect 0.41 / 0.69 / 0.82 at
n = 60 / 100 / 135); **gainShape in the verdict line** (three conditions; per-world distributions reported; TAIL-DRIVEN
expected); **attribution of the gain by category** from two privileged diagnostic arms BELIEF_REALONLY /
BELIEF_FALSEONLY (`cognitive/testbed/arms_v6.mjs`, optional `archiveIf` in model v6, context in task E5), gainSource
from them, a detector false-alarm evaluation plan; L2 wording tied to the headroom rule. Dev run (20 worlds, not
evidence): SUPPORTED — TAIL-DRIVEN (B1_MBVI3); all 840 revision-3 rows reproduced; split exact; **on the mix the
advantage over the planner is mostly false-alarm repair (+48.0 [11.3, 93.2]) rather than genuine changes (+28.9
[−6.2, 75.0])**, genuine reversals carry OFTEN (+31.5 [6.5, 68.8]); gainSourceMix added (restrictive). Tests 173/173.
Bundle `research/external/CF06_REV31_GEMINI_PREFREEZE_REVIEW_BUNDLE.md`. Not committed, frozen, run or pushed. Gate
run time 4 to 8 hours.

*Revision 3 (superseded by 3.1 above):* **CF-06 DRAFT REVISION 3, UNCOMMITTED, for the owner's review.** The owner chose
"Re-scope to belief" (option A). Revision 3 (`experiments/cf06/GATE_SPEC.md`): primary arm BELIEF (model v6 with ρ
fixed at 1/2, h = 0.01); criteria B1 (equal mix, beats the planner and RECALL 0.003 / 0.01 / 0.03), B2 (safe in
RARE), B3 (helps in OFTEN), B4 (mechanism: after reversed events against the planner; futile re-tests against RECALL
0.01), B5 (battery), B6 (infrastructure); learning the rate reported as L1–L4 with claim rules; h sensitivity on the
primary; two claim rules added after the dev look, restrictive only: gainSource (is the gain from reopened routes or
from returning to exits the change detector wrongly flagged?) and gainShape (consistent or from a few worlds). Dev run
(20 worlds, not evidence: these worlds chose the primary): SUPPORTED; B1 planner part +64.1 [11.5, 125.2] but 10 / 10
worlds, median −5; B3 +45.6 [10.9, 90.8]; power at half the dev effect 0.46 for each of those. Limitations in the
spec (12). Tests 169/169 in the working tree. Reconciliation `experiments/cf06/PREFREEZE_RECONCILIATION.md` §6.
Review bundle `research/external/CF06_REV3_GEMINI_PREFREEZE_REVIEW_BUNDLE.md`. The real Gemini CF-06 review has not
been received (the attached file was twice the CF-05/CF-05b review). Not committed, frozen, run or pushed. Next, on
the owner's word: an outside review of revision 3, or commit + freeze + gate6 (about 3 hours).

*Revision 2 (superseded by revision 3 above):* **CF-06 DRAFT REVISION 2, UNCOMMITTED, for the owner's review.** The owner
approved the draft after specific corrections (fixed-ρ = 1/2 control, false-alarm diagnostics, h sensitivity,
zero-reversal diagnostic, audits, six-change adequacy; 24/30 kept; drift and continuous delays as future questions)
and said: do not commit, push, freeze or run gate6. Done in the working tree only: v6 event log (evaluation only),
`diagnoseE5` in task E5, driver arms VOL_FIXED05 / VOL_H003 / VOL_H03, criterion V7 and verdict BELIEF, NOT
LEARNING, claim rules, weighting grid, ρ distributions; 5 new tests (168/168); spec revision 2 and
`experiments/cf06/PREFREEZE_RECONCILIATION.md`. The file supplied as Gemini's CF-06 review is the CF-05/CF-05b
review (identical SHA-256 `8f9d8635…`); the real CF-06 review is still to be obtained. **Revision-2 dev run (dev
0–19, all ten arms): the driver's verdict would be BELIEF, NOT LEARNING** — V1–V5 hold, V7 control − VOL +4.4
[−12.0, 23.6]; the fixed-ρ control alone beats all four fixed policies; even the true-rate reference gains only +14.5
[−8.2, 42.4] over the control (below the n = 60 detectable effect 22), so E5 cannot test whether learning the rate
pays; 76% of confirmed reversals in RARE are change-detector false alarms. Recommendation in
`PREFREEZE_RECONCILIATION.md` §5: re-scope CF-06 to the belief (option A) and redesign for H-VOL with a headroom
admission rule (option C); or freeze revision 2 as is (option B). Awaiting the owner's choice; then commit (one
milestone) and freeze as below.

*Revision 1 (superseded by revision 2 above):* CF-06 specification DRAFT (`experiments/cf06/GATE_SPEC.md`,
commit `3a3fd55`; Gemini bundle `research/external/CF06_GEMINI_PREFREEZE_REVIEW_BUNDLE.md`, `3ae2143`). Dev evidence:
VOL best on the equal mix among learners (3,182 vs planner 3,250 and RECALL 3,285–4,022), learned ρ ordered RARE
0.34 < HALF 0.50 < OFTEN 0.65 in all worlds, within 10 steps of the true-rate reference; weak link: V1 against the
planner (VOL better in 11 of 20 dev worlds). **To freeze after approval:** set the status line to start
`**Status.** Frozen`, write `GATE_SPEC.sha256`, commit, verify refusals, then run
`node experiments/cf06/run_gate.mjs --domain gate6` in the background (about two hours). Never rerun gate6.

*Development history:* **CF-06 IN DEVELOPMENT (2026-11-15; owner said "start CF-06").** Built and committed `9d623b2` (not frozen): task
E5 (`cognitive/testbed/task_e5.mjs`, six unannounced blocks per run, each reversing with a family rate RARE 0.1 /
HALF 0.5 / OFTEN 0.9), world model v6 with a learned reversal rate (`cognitive/mind/v6/`), agent VOL, registry v6,
`test_vol.mjs`; npm test 164/164. **Dev admission look (20 dev worlds): the task discriminates** — RECALL 0.01 −
planner: RARE +214 [152, 280], HALF +81 [14, 155], OFTEN −62 [−110, −18]; the best fixed policy flips between
families. Next: VOL on the same dev worlds; then draft `experiments/cf06/GATE_SPEC.md` and present it to the owner
(and Gemini if wanted) BEFORE freezing. Dev scripts live outside the repository (scratchpad); their numbers go into
the spec's development disclosure.

**Earlier (2026-11-15): CF-05 closed; CF-05b run once and recorded.** CF-05b verdict **SUPPORTED AT A COST (R4)**,
results `55048a2`: +18.8 steps after the block is removed [12.6, 25.1]; +7.7 when the change is permanent
[2.3, 12.1]; mostly recovery from real reversals (about 89%, with interaction); point break-even reversal probability
0.35 [0.16, 0.51], helps at 95% only where more than about half of changes reverse; 48-node repetition (non-gating)
same sign. RECALL is NOT adopted (AD-12). Adversarial review done: record SOUND WITH CORRECTIONS, 13 findings, all
accepted, applied by dated amendment (`experiments/cf05b/results/ADVERSARIAL_REVIEW.md`).

**Next exact milestone: CF-06, learning how often changes reverse** (roadmap; hypothesis H-VOL). First build and
admit a task with several changes per run and a reversal rate set per world family; the mechanism lives inside the
world model (two regimes per exit, learned and pooled switching rate). Not started; waits for the owner.

Still waiting on the owner: push of the local commits; the closure ruling for the unrun legacy studies; authorisation
for the legacy-agent hook in `main.js`.

*Earlier note, kept for the record:* **GATE RUNNING (2026-11-15): CF-05b was frozen at `104dd9b` (spec SHA-256 `154dd7f7…4c00`) and launched once on
`gate5b` (40 worlds of 24 nodes) plus 20 non-gating worlds of 48 nodes; about 80 minutes.** CF-05 closed without a
run (`7e40e59`). Driver refusals verified before launch: modified spec, unfrozen status, altered hash file, modified
source, closed gate. **If interrupted:** if `experiments/cf05b/results/gate5b_result.json` exists, the gate HAS run;
never run it again — read the file and write `results/RESULTS.md`. If it does not exist and no process is running,
the run did not complete; rerunning on the same domain is allowed only because no result was ever produced, and that
must be recorded. Then: adversarial review (one agent), response, registry (H-REC row), decisions (AD for CF-05 and
CF-05b; Decision 7 analysis: RECALL is the prediction step of a two-regime hidden state per exit; the model-native
version with a LEARNED reversal rate needs a multi-change task), roadmap, this file.

*Earlier note, kept for the record:* **IN PROGRESS (2026-11-15): executing the owner's eight decisions on the Gemini pre-freeze review.** Review lodged
verbatim at `research/external/CF05_CF05B_GEMINI_REVIEW.md`. Done: (a) source discrepancy settled from the code:
CF-05b is 40 worlds of 24 nodes / 30 edges, plus a non-gating 20 worlds of 48 nodes / 60 edges; CF-05 declared 60
worlds; Gemini's "20/40 nodes" matches nothing in the code; `gate5`/`gate5b` never used. (b) Diagnostic arms
audited and REPAIRED: they classified by edge, not by event (false alarms on the manipulated edge before the block
counted as "real"), and a diagnostic arm missing its context silently became ordinary RECALL. Now
`cognitive/testbed/arms_v5.mjs` is the only route for ground truth; each declared change is classified by whether
the edge is blocked at that moment; missing context throws; 7 isolation/leakage tests; npm test 154/154.
**Remaining, in order:** CF-05 closure record (`experiments/cf05/CLOSURE.md`; spec never frozen, do not run);
add to `gate_lib.mjs` the U(p) = p·B − (1−p)·C curve with joint bootstrap and break-even p, the real/false
decomposition with residual, 48-node memory/compute/convergence metrics and wall-clock outside the hashed rows, a
refusal for closed gates, and a GATE_SPEC.sha256 check; correct and freeze the CF-05b spec; run `gate5b` once in
the background; results; adversarial review; registry, decisions, roadmap.

*Earlier note, kept for the record:* **WAITING ON THE OWNER (2026-11-15): an outside review of two DRAFT specifications, before any freeze.**
The owner reviewed the first CF-05 draft and decided: two separate gates; recall's setting re-selected on new
tuning worlds; a permanent-block task arm; diagnostic arms separating real recovery from false-alarm repair; a
larger-world repetition; and a Gemini review of the drafts first.

- **CF-05** (`experiments/cf05/GATE_SPEC.md`, revision 2): the exploration bonus, with the Dyna-Q+ baseline, 60
  worlds, domain `gate5`. Its own dev data predict a null; expected verdict NOT SUPPORTED.
- **CF-05b** (`experiments/cf05b/GATE_SPEC.md`): targeted recall, 40 worlds, domain `gate5b`, to run after CF-05
  is recorded. Setting chosen on `cf|tune5b|world|0…19` (now spent). Tuning result: −18.6 steps after the block is
  removed [−27.1, −10.4] and +8.2 when the block is permanent [5.7, 10.8]; expected verdict SUPPORTED AT A COST.
- **Bundle for Gemini:** `research/external/CF05_CF05B_GEMINI_PREFREEZE_REVIEW_BUNDLE.md` (cover with sixteen
  questions, then both drafts, the shared driver, the candidates, the baseline, the task, the model and the CF-04
  record, verbatim with hashes). The owner relays it and brings the reply back.
- **When the reply arrives:** reconcile it against the drafts and source (as was done for the first review), revise
  the drafts, present them to the owner, and only on approval change each status line to start
  `**Status.** Frozen`, commit, and run (`node experiments/cf05/run_gate.mjs --domain gate5`, in the background;
  then `cf05b`). Both drivers refuse to run until then. Nothing enters the agent without a passed gate and
  independent verification. npm test 150/150.

*Earlier note, kept for the record:* **WAITING ON THE OWNER (2026-11-14): CF-05 specification is a DRAFT for review, commit `907232f`.** File:
`experiments/cf05/GATE_SPEC.md`. Dev findings: the exploration bonus (BONUS) and blanket belief decay (DECAY) do
not recover the route and harm at stronger settings; Dyna-Q+ is worse than the planner at every setting; a third,
targeted candidate RECALL (remember exits declared worse, drift back toward the remembered belief) gives −12.4
steps after the block is removed [−23.4, −2.5] on dev, selected among three settings so optimistic. **To freeze
after approval:** change the specification's status line to start `**Status.** Frozen`, commit, then
`node experiments/cf05/run_gate.mjs --domain gate5` (60 worlds, about 45 minutes; run it in the background), record
`results/RESULTS.md`, then the independent verification listed in the specification. Nothing enters the agent
before that. npm test 147/147.

*Earlier progress note, kept for the record:* **CF-05 preparation, in progress (2026-11-14).** The Gemini review was received, lodged and reconciled
(`research/external/CF03C_CF04_GEMINI_REVIEW_RECONCILIATION.md`, commit `572c0a5`); the hold below is lifted by
the owner's instruction to proceed. Done so far, commit `6bdd9e7`: Dyna-Q+ count-model baseline
(`cognitive/baselines/`), two recovery candidates BONUS and DECAY (`cognitive/mind/v4/`), registry v5, tests
(146/146). **Remaining, in order:** (1) the dev-domain grid on task E4, three settings each for Dyna-Q+, BONUS
and DECAY, both arms (the script used is outside the repository; rerun it if its output is lost); (2) choose one
setting per family by the same rule (lowest total steps over the CHANGE and SHAM arms); (3) write
`experiments/cf05/GATE_SPEC.md` and `run_gate.mjs`; (4) **present the specification to the owner for review before
freezing**; (5) freeze, run once on a new domain (`gate5`), record, independent verification. No candidate enters
any agent path unless the gate shows a measurable improvement.

*Superseded hold, kept for the record:* **HOLD (owner's instruction, 2026-11-14): CF-05 is not to be designed, frozen or run until an independent
Gemini review of CF-03c and CF-04 has been received and considered.** The complete bundle for that review is
`research/external/CF03C_CF04_GEMINI_REVIEW_BUNDLE.md` (cover and questions, statistical power, internal review,
then the frozen specifications, results and source code verbatim with hashes). The owner relays it to Gemini and
brings the reply back. When the reply arrives: record it with responses in
`docs/architecture/ARCHITECTURE_DECISIONS.md`, amend any results record by a dated amendment (never by editing),
and only then decide the next experiment — which may not be CF-05.

**Proposed, pending that review: CF-05 — recovery after a change is reversed.**
CF-04 measured where the planner still loses: after a block is removed it is 40.1 steps behind the reference
[32.5, 48.1] because it re-tests the reopened exit in 0.9 of 15 episodes. Steps:

1. Build the stronger baseline first: Dyna-Q+ with a count model (`cognitive/agents/dynaq_plus.mjs`), so a
   re-testing mechanism is compared with the textbook one.
2. Design on `dev`: a bonus for exits not tried recently, inside the planner's value computation. Task E4 already
   measures it (`return` window; the sham arm measures its cost).
3. Freeze `experiments/cf05/GATE_SPEC.md`; run once on a new domain.

Independent of this and waiting only on the owner: the legacy-agent comparison (needs authorisation to touch
`main.js`).

What the testbed agent is today, by evidence: a learned model with pooled priors and change detection (v3),
planned over by value iteration (MBVI3). Arbitration, working memory, episodic memory and transfer have no
evidence; arbitration has evidence against it at this scale.

Earlier wording of the previous step, kept for reference: build `cognitive/testbed/task_e4.mjs`
(stochastic edges, a distal change the agent must discover, a sham-change control) and its admission gate
`experiments/cf04a/`. Calibrate the horizon on `dev` worlds first; the COG-A study failed its precondition at
1,500 steps. In parallel, **M1 — stronger baselines** (Dyna-Q+ with a count model, posterior sampling).
