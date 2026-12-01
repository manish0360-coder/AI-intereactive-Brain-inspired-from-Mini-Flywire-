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

---

# Material A. The design document (verbatim)

Source: `experiments/m18_admission/PROPOSAL.md`, SHA-256 `4449faa349294247f3cfbeb28ad18a05b01f65808b6f41bde77d3d5a5e116295` (not committed; design stage).

---

# M18 — Admission screen for families whose cues are informative but not sufficient (design proposal)

> **DESIGN ONLY.** Written 2026-12-01 on the owner's word "Approve design". Untracked: nothing is built, frozen or
> committed, and no tuning or admission label has been used.
>
> The only scripts run measured world STRUCTURE (the generator alone; no agent acted, no outcome was produced), on
> labels `m18adm|feas|*`, which are barred from any later M18 run:
> - `proposal_inputs/m18_prescreen.mjs` and `.out`;
> - `proposal_inputs/m18_prescreen_local.mjs` and `.out`.
>
> `experiments/m18/` and `experiments/m18_1/` are legacy records and are not touched. The proposal is self-contained for
> one independent adversarial review.

## 0. Summary

- **Starting point.** M17 closed the signposted family: exact cues made the relation sufficient and easy to learn, so
  simple rules matched the oracle. M18 screens families that remove that property.
- **Pre-screen first.** Three candidate families, and two perception levels for one of them, were screened on paper,
  using structural measurements, before any build (§2). Every variant whose outcome is decided by construction, or that
  lacks a capability oracle an agent could ever match, is dropped without compute:
  - **Context-dependent relation:** dropped. The capability oracle would hold per-world information that no agent can
    obtain before reaching the goal, so most of its "gap" is irreducible. A wrong guess is contradicted on the spot only
    13–18% of the time.
  - **Partial signposts:** dropped. The relation is learnable from the signed steps, so knowing it cannot close the
    remaining gap, which is exploration at unsigned steps. NOT ADMITTED by construction.
  - **Aliased places with look-ahead perception** (own kind plus the kinds behind the exits): dropped. Signatures alone
    identify 88% of places at 24 nodes and 70% at 96, and one step of history identifies 99%, so a simple agent keyed on
    what it sees is nearly an identity agent.
  - **Aliased places with local perception** (own kind and number of exits only): **advanced.**
    - At 96 nodes a place's own view identifies 0.4% of places, and arrival histories of any length up to 4 identify at
      most 65%.
    - Re-walking a known route is easy: a 3-step history identifies every route place.
    - So the difficulty lies in exploring under aliasing. Whether simple rules handle it is genuinely empirical.
- **The screen:** two cells, local-perception aliasing at 24 and at 96 nodes, deterministic moves.
  - **Baselines:** strong simple ones, built from history keys of length 0–3 and full-path keys, combined with STOP and
    an action-sequence REPLAY rule.
  - **Oracles:** a full oracle (knows the map), and a capability oracle IDENTITY (the same baseline given true place
    identities).
- **Admission machinery:** M17's frozen machinery, unchanged: T1 0.99, T2 0.25, T3 0.50, both carried baselines must
  fail, and the stricter of the BCa and percentile bounds. Bonferroni is over two cells instead of four.
- **The capability that would be admitted:** inferring where one is from aliased local views and action history, i.e.
  building a usable cognitive map. That is a core cognitive capability. A reactive rule cannot fake it, and the
  roadmap's M5 never had an admitted task for it.
- **Predictions (subjective):** P(ADMITTED) ≈ 0.2 at 24 nodes and ≈ 0.45 at 96.

## 1. Question

Is there a task, in the programme's graph testbed, on which:
- (a) the strongest tuned simple agents fall well short of an agent that knows the map;
- (b) most of that shortfall is closed by knowing only **where one is**, i.e. place identity?

Neither scale nor movement noise produced such a gap when cues identified places and marked the route (M17). The
question is whether **hiding place identity** does.

## 2. The analytic pre-screen

All figures come from structure measurements over 100 generated worlds per size (edges 1.25 N, degree cap 4), with no
agent involved (`proposal_inputs/*.out`).

### 2.1 Context-dependent relation (dropped)

**The family:** per world, either σ or σ⁻¹ is active, with exact signposts under the active one. The agent learns both
relations across worlds and must infer the active one in each new world.

**Measured:** at the route places, the wrong hypothesis's next kind is present among the exits 82% (24 nodes) and 87%
(96 nodes) of the time. A wrong guess is therefore usually not contradicted on the spot; the evidence arrives only when
the goal is reached (13–18% are immediate contradictions).

**Why dropped:**
- **The only capability oracle is information an agent cannot have.** It would be told the active relation, which is
  hidden until the goal is reached.
- **The rest is a search problem a simple rule handles.** After the first success the path reveals the context, and a
  STOP agent is then optimal, as in M17. The remaining first-episode cost is mostly irreducible search over two
  hypotheses, which a simple "switch when stuck" rule already covers.
- **So:** T3 would measure privileged information, not an attainable capability. No run.

### 2.2 Partial signposts (dropped)

**The family:** each route step is signposted with probability ½; unsigned steps are unconstrained.

**Measured, at unsigned steps:**
- no exit of the signpost kind 49–52%;
- exactly one 34–39% (it is the route exit only 36–43% of the time);
- two or more 12–14%.

**Why dropped:**
- **The relation is learnable:** it still holds on the signed steps.
- **So the relation-only oracle KNOW ≈ the learned relation,** and S ≈ 0 by construction.
- **The remaining gap is exploration at unsigned steps,** which only map knowledge closes. No capability oracle short
  of the map fits.
- **So:** NOT ADMITTED by construction. No run.

### 2.3 Aliased places: two perception levels

Place labels are removed, so the agent sees what is at its place. Kinds are uniform (no relation), so no cue marks the
route.

| Perception | Places whose own view is unique | Every 1-step arrival history identifies | Up to 4-step histories identify | The route's own 3-step history identifies |
|---|---|---|---|---|
| look-ahead (own kind and the kinds behind each exit), 24 nodes | 0.881 | 0.990 | — | — |
| look-ahead, 96 nodes | 0.695 | 0.986 | — | — |
| **local (own kind and number of exits), 24 nodes** | 0.231 | 0.788 | 0.883 | 0.995 |
| **local, 96 nodes** | **0.002** | **0.445** | **0.653** | **1.000** |

**Look-ahead is dropped.** The view alone identifies most places, so an agent keyed on its view is nearly an identity
agent, and the capability gap is predicted to be negligible.

**Local perception advances.**
- **Where the difficulty lies:** exploring. While exploring, arrival histories never identify more than about 65% of
  places at 96 nodes, however long. Re-walking a known route is easy.
- **Fragmentation cost:** history-keyed agents split each place into many keys. At 96 nodes there are 189 distinct
  1-step histories and 2,049 distinct 3-step histories per world.
- **The view-keyed agent (key 0)** merges different places.
- **No simple rule is known to escape both costs.** The outcome is not determined by construction.

**Why local perception is principled, not constructed.** It is the minimal perception that still lets an agent act:
- it must know how many exits it has;
- its place's kind is what it perceives of where it is.

Look-ahead adds a view of every neighbour, and the measurement shows that view alone nearly identifies places. Both
variants are reported; only the one with a non-trivial admission question is run.

## 3. Task A2: aliased places under local perception

New file, later: `cognitive/testbed/task_a2.mjs`, built from existing parts (`generateWorld`, E6's `planRoute` and
`randomKinds`, `GraphEnv`, the runner) plus a new observation wrapper, `AliasEnv`. `env.mjs` is not changed.

| Property | Value |
|---|---|
| Label | 16 evaluation worlds `${label}|N${N}|w|${t}`, t = 0..15; there is nothing to carry across worlds, so no warm-up |
| World | `generateWorld` with N nodes, round(1.25 N) edges, degree cap 4. Kinds `randomKinds` (uniform, no relation). One start–goal pair at exactly 4 hops with a unique shortest route (`planRoute`), the same start every episode |
| Observation (aliased) | `{ node: "${kind}:${nActions}", nActions, goal: null }`: the place token. No label, no exit kinds, no goal cue; the goal is recognised by its reward on arrival |
| Moves | deterministic (p = 1). M17 showed noise is neutralised by retrying, so it is left out |
| Episodes | 6 per world, from the start |
| Step cap | 200 · N / 24: 200 at N = 24, 800 at N = 96 |
| Metric | per label: mean over the 96 episodes of min(steps, 50 · Ō), where Ō = 4 is the oracle's cost |
| Cells | **AL24** (N = 24) and **AL96** (N = 96) |

**Common random numbers:** the same world and agent streams for every configuration.

## 4. Baselines (simple; nothing here is a cognitive mechanism)

**The base agent:** the adopted agent's loop (AD-13, world model v6). MBVI3 would be identical, since nothing ever
fails to move (M17 gate V3).

**State key: a wrapper that rewrites `obs.node` before the agent sees it:**
- `H0`: the place token (aliased).
- `H1`, `H2`, `H3`: the token plus the last 1, 2 or 3 (action, token) steps of the current episode.
- `PATH`: the full action sequence since the episode's start, i.e. dead reckoning from the fixed start.

History resets at each episode start.

**Modifiers:**
- **plain;**
- **STOP:** M17's rule; after the world's first goal-reaching episode, no optimism about unknown outcomes;
- **REPLAY:** after the world's first goal-reaching episode, repeat its exact action sequence. With deterministic moves
  this reproduces that path exactly.

**Configurations:** 5 keys × 3 modifiers = **15**.

**Tuning, selection and the two-baseline rule** follow M17 exactly:
- 40 tuning labels `m18adm|tune|*`;
- pruning after 10 labels: drop configurations above 3 × the best, always keeping the two best;
- the two lowest tuning means are carried to 160 admission labels `m18adm|admit|*`;
- both carried baselines must fail every criterion, each against its own capability oracle.

## 5. Oracles

- **Full oracle:** the existing `ORACLE` (`env.oracleBestAction()`: the map and the goal), exactly 4 steps per episode.
- **Capability oracle IDENTITY:** the carried configuration, but its key is the true place label. Its observation is
  `{node: label, nActions, goal: null}` (still no goal cue). Its only privilege is knowing which place it is in.
- **Is the oracle's privilege something an agent could ever obtain?**
  - **In principle, largely yes.** With deterministic moves and a fixed start, place identity can be learned from
    experience: dead reckoning, plus loop closure from consistent futures.
  - **Except for observationally equivalent places,** which nothing can tell apart.
  - **So IDENTITY is an upper bound** on what a perfect cognitive-mapping capability could do. T3 therefore asks
    whether *knowing where one is* would close most of the gap: necessary for the capability to matter, not proof that
    a particular mechanism will close it. Declared.

## 6. Admission criteria and statistics

M17's frozen rules, reused unchanged, except the cell count:

| | Criterion | Rule |
|---|---|---|
| T1 | Solvable | full oracle success ≥ 0.99 |
| T2 | Headroom | lower bound of R = (B̄ − Ō) / Ō ≥ 0.25 |
| T3 | Capability share | lower bound of S = (B̄ − K̄) / (B̄ − Ō) ≥ 0.50 |

- **Both carried baselines must pass,** each against its own IDENTITY.
- **The bound:** the stricter of the percentile and BCa bounds from a 10,000-resample label bootstrap.
- **Bonferroni over 2 cells:** one-sided 97.5% (`sorted[249]`).
- **NOT ADMITTED is terminal.**
- **The thresholds are M17's, declared before any label.** Nothing in this proposal's measurements informs them.

**Power.** With n = 160 per cell, T2 passes with probability ≥ 0.8 when the true R ≥ 0.25 + (1.96 + 0.84)·σ_R/√160 =
0.25 + 0.221 σ_R. The concentrated-gap figures are as in M17 §6, slightly better with two cells instead of four.

## 7. Predictions

**Fixed by construction (checked by a pre-tuning gate, as in M17):**
- **G1:** the oracle takes exactly 4 steps per episode.
- **G2:** after the first success, REPLAY's episodes cost exactly the first successful episode's length.
- **G3:** IDENTITY is the same for every key, because the label replaces the key. Carried configurations differing
  only in key have identical IDENTITY arms.
- **G4:** with true labels, the wrapper and agent reproduce the existing adopted agent with no goal cue, draw for draw.

**Empirical:**

| Cell | Expected | Subjective P(ADMITTED) | Why |
|---|---|---|---|
| AL24 | NOT ADMITTED, likely | ≈ 0.2 | moderate aliasing (2-step histories identify 87%). The identity agent's own exploration cost, roughly 2–3× the oracle by analogy with M17's 24-node runs, leaves little room for S ≥ 0.5 |
| AL96 | uncertain | ≈ 0.45 | views identify nothing, and exploration histories at most 65%. Exploring a 96-node world under aliasing could cost several times what the identity agent pays; whether REPLAY or a history key avoids that is open |

## 8. Feasibility and the compute limit

- **Per-step planning cost:** grows with the number of keys an agent visits. At most about 2,000 for H3 at 96 nodes,
  against 96 places (from the structural counts). M17's timing for the planner on 96 states was about 2.3 ms per step;
  key-keyed models with up to ~20× more states cost proportionally more per sweep.
- **Runs:** 15 configurations × 40 tuning labels + 5 arms × 160 admission labels = 1,400 runs per cell.
- **Hard per-cell budgets (proposed):** AL24 6 h, AL96 24 h, on 4 workers. NOT RUN is handled exactly as in M17. If
  the AL96 budget proves too small, AL96 ends NOT RUN, which is never read as NOT ADMITTED.

## 9. Risks and validity

| Risk | Status |
|---|---|
| The metric ceiling compresses differences | At 96 nodes, first episodes under aliasing or exploration may exceed the ceiling (200 steps). That compresses B̄ − K̄ and so works against admission, not for it. Raw means are reported descriptively. The ceiling is kept as in M17 for comparability and power |
| The IDENTITY oracle overstates what is attainable | Declared (§5): it is an upper bound, and T3 is a necessary condition |
| No goal cue | Rewards are learned on arrival, the same for every arm, IDENTITY included. The full oracle knows the goal, as in M17 |
| Constructed difficulty | Local perception is the minimal perception that lets an agent act. The look-ahead variant is measured and dropped, not hidden. No mechanism is planned or favoured: the capability is defined by the oracle, not by a mechanism |
| Simple-baseline completeness | history keys of length 0–3 (3 is the length that identifies every route place), dead reckoning (PATH), REPLAY and STOP. Other simple rules a reviewer can name should be added before the freeze |
| Cognitive capability or memory? | An admitted gap means "not knowing where one is costs more than any simple memory rule can recover". That is place inference, the capability the roadmap's M5/M6 needs, and not a memory-capacity effect: PATH keeps the complete history |
| Compute | hard budgets; NOT RUN kept separate |

## 10. Recommendation

**Run the two-cell screen (AL24, AL96) under M17's frozen admission machinery.** Families B and C and look-ahead
aliasing are not run: the pre-screen decided them.

**The process:**
1. your approval of this design;
2. one independent adversarial review;
3. one bounded correction pass;
4. the build and the pre-tuning gate (G1–G4);
5. the pre-freeze audit;
6. the freeze;
7. the independent check;
8. the single run.

**If both cells are NOT ADMITTED,** the testbed's graph-navigation tasks will have failed to discriminate along every
lever screened so far: scale, noise and aliasing. That would argue for a different kind of task (for example
compositional goals or richer structure), not for more parameters on the same graphs.

---

# Material B. Pre-screen script 1 (families A look-ahead, B, C) (verbatim)

Source: `experiments/m18_admission/proposal_inputs/m18_prescreen.mjs`, SHA-256 `5b366a349919dc156f0605fc212debe505f568f58f8c6e00299404f90e845fe8` (not committed; design stage).

```js
// ==========================================================
// M18 analytic pre-screen, structural part (PROPOSAL stage). Written 2026-12-01.
// ==========================================================
// Generator only: no agent acts, no outcome is produced. Labels m18adm|feas|<N>|<i> (barred from any later M18 run).
// For each candidate family it measures the structure that decides whether a strong simple rule can solve the task.
//
// A  ALIASED PLACES: no place labels; the agent sees only its place's kind and the kinds behind its exits (in action
//    order), i.e. the signature sig(u) = kind(u) : kinds of exitOrder[u]. Kinds are uniform (E6 randomKinds; no relation).
//    Measured: distinct signatures per world; share of places whose signature is unique; share of places identified by
//    ONE step of history: every arrival triple (sig(v), action at v, sig(u)) into u is shared with no other place
//    ("always identified") or at least one is ("sometimes identified").
// B  CONTEXT-DEPENDENT RELATION: per world, SIGMA or SIGMA^-1 is active (exact signposts under the active one). Measured:
//    at the four non-goal route places, how often the OTHER relation's next kind is also present among the exits
//    (a hypothesis-consistent decoy) or absent (an immediate contradiction for a wrong hypothesis).
// C  PARTIAL SIGNPOSTS: each route step is signposted with probability 1/2; an unsigned step's successor and the
//    other neighbours get unconstrained kinds. Measured, at unsigned steps: no exit of the signpost kind (detectably
//    unsigned), exactly one (looks signed), two or more; and how often a lone signpost-kind exit is the route exit.
//   node experiments/m18_admission/proposal_inputs/m18_prescreen.mjs > experiments/m18_admission/proposal_inputs/m18_prescreen.out
// ==========================================================
import { generateWorld } from '../../../cognitive/testbed/worlds.mjs';
import { planRoute, signpostKinds, randomKinds, SIGMA, SIGMA_INV, KINDS } from '../../../cognitive/testbed/task_e6.mjs';
import { makeStream, randInt } from '../../../cognitive/testbed/rng.mjs';

const WORLDS = 100;
const opt = (N) => ({ nodes: N, edges: Math.round(1.25 * N), maxDegree: 4 });
const f = (x, d = 3) => x.toFixed(d);

console.log('M18 pre-screen, structure only (no agent; no outcome)\n');
console.log('A. Aliased places (signature = own kind + kinds behind the exits, in action order; uniform kinds)');
for (const N of [24, 96]) {
  let distinct = 0, unique = 0, always1 = 0, some1 = 0, routeUnique = 0, routeAlways1 = 0, places = 0, routePlaces = 0;
  for (let i = 0; i < WORLDS; i++) {
    const label = `m18adm|feas|${N}|${i}`;
    const w = generateWorld(label, opt(N));
    const kinds = randomKinds(w, label);
    const plan = planRoute(w, label, 4);
    const sig = (u) => `${kinds[u]}:${w.exitOrder[u].map((v) => kinds[v]).join('')}`;
    const sigs = Array.from({ length: N }, (_, u) => sig(u));
    const count = new Map(); sigs.forEach((s) => count.set(s, (count.get(s) ?? 0) + 1));
    distinct += count.size;
    const triples = new Map();                                  // triple -> set of arrival places
    for (let v = 0; v < N; v++) w.exitOrder[v].forEach((u, a) => { const t = `${sigs[v]}>${a}>${sigs[u]}`; if (!triples.has(t)) triples.set(t, new Set()); triples.get(t).add(u); });
    const into = Array.from({ length: N }, () => []);
    for (let v = 0; v < N; v++) w.exitOrder[v].forEach((u, a) => into[u].push(`${sigs[v]}>${a}>${sigs[u]}`));
    const route = new Set(plan ? plan.route : []);
    for (let u = 0; u < N; u++) {
      const uniq = count.get(sigs[u]) === 1;
      const ids = into[u].map((t) => triples.get(t).size === 1);
      places++; if (uniq) unique++; if (ids.length && ids.every(Boolean)) always1++; if (ids.some(Boolean)) some1++;
      if (route.has(u)) { routePlaces++; if (uniq) routeUnique++; if (ids.length && ids.every(Boolean)) routeAlways1++; }
    }
  }
  console.log(`  N = ${String(N).padStart(2)}: distinct signatures ${f(distinct / WORLDS, 1)} per ${N} places; signature unique ${f(unique / places)} (route places ${f(routeUnique / routePlaces)}); one step of history always identifies ${f(always1 / places)} (route ${f(routeAlways1 / routePlaces)}), sometimes ${f(some1 / places)}`);
}

console.log('\nB. Context-dependent relation (exact signposts under the active relation; the other relation as a wrong hypothesis)');
for (const N of [24, 96]) {
  let steps = 0, decoy = 0, absent = 0;
  for (let i = 0; i < WORLDS; i++) {
    const label = `m18adm|feas|${N}|${i}`;
    const w = generateWorld(label, opt(N));
    const plan = planRoute(w, label, 4);
    const phase = randInt(KINDS, makeStream(`${label}|phase`));
    for (const [active, other] of [[SIGMA, SIGMA_INV], [SIGMA_INV, SIGMA]]) {
      const kinds = signpostKinds(w, plan.route, active, phase, `${label}|ctx`);
      plan.route.slice(0, -1).forEach((u) => {
        steps++;
        const n = w.exitOrder[u].filter((v) => kinds[v] === other[kinds[u]]).length;
        if (n > 0) decoy++; else absent++;
      });
    }
  }
  console.log(`  N = ${String(N).padStart(2)}: at route places, the wrong relation's next kind is present ${f(decoy / steps)} (a consistent decoy), absent ${f(absent / steps)} (an immediate contradiction)`);
}

console.log('\nC. Partial signposts (each route step signposted with probability 1/2)');
for (const N of [24, 96]) {
  let unsigned = 0, zero = 0, one = 0, many = 0, oneIsRoute = 0;
  for (let i = 0; i < WORLDS; i++) {
    const label = `m18adm|feas|${N}|${i}`;
    const w = generateWorld(label, opt(N));
    const plan = planRoute(w, label, 4);
    const rnd = makeStream(`${label}|partial`);
    const kinds = new Array(N).fill(-1), signed = [];
    let k = randInt(KINDS, rnd);
    plan.route.forEach((u, j) => { kinds[u] = k; if (j < plan.route.length - 1) { const s = rnd() < 0.5; signed.push(s); k = s ? SIGMA[k] : randInt(KINDS, rnd); } });
    const forbidden = Array.from({ length: N }, () => new Set());
    plan.route.slice(0, -1).forEach((u, j) => { if (signed[j]) for (const v of w.adj[u]) if (v !== plan.route[j + 1]) forbidden[v].add(SIGMA[kinds[u]]); });
    for (let v = 0; v < N; v++) if (kinds[v] < 0) { const ok = Array.from({ length: KINDS }, (_, j) => j).filter((j) => !forbidden[v].has(j)); kinds[v] = ok[randInt(ok.length, rnd)]; }
    plan.route.slice(0, -1).forEach((u, j) => {
      if (signed[j]) return;
      unsigned++;
      const hits = w.exitOrder[u].filter((v) => kinds[v] === SIGMA[kinds[u]]);
      if (hits.length === 0) zero++; else if (hits.length === 1) { one++; if (hits[0] === plan.route[j + 1]) oneIsRoute++; } else many++;
    });
  }
  console.log(`  N = ${String(N).padStart(2)}: unsigned steps: no signpost-kind exit ${f(zero / unsigned)}, exactly one ${f(one / unsigned)} (of which the route exit ${f(oneIsRoute / Math.max(1, one))}), two or more ${f(many / unsigned)}`);
}
```

---

# Material C. Pre-screen output 1 (verbatim)

Source: `experiments/m18_admission/proposal_inputs/m18_prescreen.out`, SHA-256 `18a01024cb3a05906a97363dcce19bedeee5f9832cd2060ebad2a4d426faa83c` (not committed; design stage).

```text
M18 pre-screen, structure only (no agent; no outcome)

A. Aliased places (signature = own kind + kinds behind the exits, in action order; uniform kinds)
  N = 24: distinct signatures 22.5 per 24 places; signature unique 0.881 (route places 0.916); one step of history always identifies 0.990 (route 0.996), sometimes 0.998
  N = 96: distinct signatures 79.1 per 96 places; signature unique 0.695 (route places 0.844); one step of history always identifies 0.986 (route 0.990), sometimes 0.998

B. Context-dependent relation (exact signposts under the active relation; the other relation as a wrong hypothesis)
  N = 24: at route places, the wrong relation's next kind is present 0.819 (a consistent decoy), absent 0.181 (an immediate contradiction)
  N = 96: at route places, the wrong relation's next kind is present 0.865 (a consistent decoy), absent 0.135 (an immediate contradiction)

C. Partial signposts (each route step signposted with probability 1/2)
  N = 24: unsigned steps: no signpost-kind exit 0.486, exactly one 0.391 (of which the route exit 0.429), two or more 0.123
  N = 96: unsigned steps: no signpost-kind exit 0.523, exactly one 0.338 (of which the route exit 0.356), two or more 0.139
```

---

# Material D. Pre-screen script 2 (local-perception aliasing) (verbatim)

Source: `experiments/m18_admission/proposal_inputs/m18_prescreen_local.mjs`, SHA-256 `109b406b883c1b050501d85e82857b346b0cf4937221e7d855e70109d18b5d72` (not committed; design stage).

```js
// ==========================================================
// M18 analytic pre-screen, structural part 2: aliasing under LOCAL perception (PROPOSAL stage). Written 2026-12-01.
// ==========================================================
// Generator only: no agent acts, no outcome. Labels m18adm|feas|<N>|<i> (barred).
// Perception: own kind and own number of exits only, token(u) = kind(u):degree(u) (the number of exits cannot be hidden:
// an agent must know how many actions it has). Kinds uniform (no relation).
// Measured, for history length k = 0..4: the share of places that EVERY arrival history of length k identifies
// (no other place is reached by the same k-step token/action sequence), over all places and over route places; and
// the share of route places so identified when the history is the route itself from the start (what an agent that
// re-walks a route it knows would see).
//   node experiments/m18_admission/proposal_inputs/m18_prescreen_local.mjs > experiments/m18_admission/proposal_inputs/m18_prescreen_local.out
// ==========================================================
import { generateWorld } from '../../../cognitive/testbed/worlds.mjs';
import { planRoute, randomKinds } from '../../../cognitive/testbed/task_e6.mjs';

const WORLDS = 100, KMAX = 4;
const opt = (N) => ({ nodes: N, edges: Math.round(1.25 * N), maxDegree: 4 });
console.log('M18 pre-screen, aliasing under local perception (token = own kind : number of exits), structure only\n');
for (const N of [24, 96]) {
  const always = new Array(KMAX + 1).fill(0), routeAlways = new Array(KMAX + 1).fill(0), routeOwn = new Array(KMAX + 1).fill(0), routeOwnN = new Array(KMAX + 1).fill(0);
  let places = 0, routePlaces = 0, tokens = 0;
  const keys = new Array(KMAX + 1).fill(0);           // distinct k-step histories per world (the state space of a k-history agent)
  for (let i = 0; i < WORLDS; i++) {
    const label = `m18adm|feas|${N}|${i}`;
    const w = generateWorld(label, opt(N));
    const kinds = randomKinds(w, label);
    const plan = planRoute(w, label, 4);
    const tok = Array.from({ length: N }, (_, u) => `${kinds[u]}:${w.adj[u].length}`);
    tokens += new Set(tok).size;
    // histories of length k ending at u: sequences tok(x0) a1 tok(x1) ... ak tok(u) along walks (revisits allowed)
    let ends = Array.from({ length: N }, (_, u) => new Map([[tok[u], new Set([u])]]));   // per end place: history -> set of ends (all equal u)
    let all = new Map(); for (let u = 0; u < N; u++) { const h = tok[u]; if (!all.has(h)) all.set(h, new Set()); all.get(h).add(u); }
    let hist = Array.from({ length: N }, (_, u) => [tok[u]]);                           // histories (strings) ending at u
    for (let k = 0; k <= KMAX; k++) {
      if (k > 0) {
        const next = Array.from({ length: N }, () => []);
        for (let v = 0; v < N; v++) w.exitOrder[v].forEach((u, a) => { for (const h of hist[v]) next[u].push(`${h}>${a}>${tok[u]}`); });
        hist = next.map((xs) => [...new Set(xs)]);
        all = new Map();
        hist.forEach((xs, u) => { for (const h of xs) { if (!all.has(h)) all.set(h, new Set()); all.get(h).add(u); } });
      }
      const route = plan.route;
      keys[k] += all.size;
      for (let u = 0; u < N; u++) {
        const ok = hist[u].length > 0 && hist[u].every((h) => all.get(h).size === 1);
        if (ok) always[k]++;
        if (route.includes(u) && ok) routeAlways[k]++;
      }
      // the route's own history: tokens and actions along the route from the start, last k steps
      route.forEach((u, j) => {
        if (j < k) return;
        let h = tok[route[j - k]];
        for (let s = j - k; s < j; s++) h += `>${w.exitOrder[route[s]].indexOf(route[s + 1])}>${tok[route[s + 1]]}`;
        routeOwnN[k]++;
        if (all.get(h) && all.get(h).size === 1) routeOwn[k]++;
      });
    }
    places += N; routePlaces += plan.route.length;
  }
  console.log(`  N = ${N}: distinct tokens ${(tokens / WORLDS).toFixed(1)} per ${N} places`);
  for (let k = 0; k <= KMAX; k++) console.log(`    history ${k}: every arrival identifies the place ${(always[k] / places).toFixed(3)} (route places ${(routeAlways[k] / routePlaces).toFixed(3)}); the route's own last-${k}-step history identifies its place ${(routeOwn[k] / Math.max(1, routeOwnN[k])).toFixed(3)} (route positions with ${k} earlier steps); distinct ${k}-step histories ${(keys[k] / WORLDS).toFixed(0)} per world`);
}
```

---

# Material E. Pre-screen output 2 (verbatim)

Source: `experiments/m18_admission/proposal_inputs/m18_prescreen_local.out`, SHA-256 `7d01111e06d8dd4a6c57ee5434ec01ac52c963e720375d951295674d858a14de` (not committed; design stage).

```text
M18 pre-screen, aliasing under local perception (token = own kind : number of exits), structure only

  N = 24: distinct tokens 12.8 per 24 places
    history 0: every arrival identifies the place 0.231 (route places 0.244); the route's own last-0-step history identifies its place 0.244 (route positions with 0 earlier steps); distinct 0-step histories 13 per world
    history 1: every arrival identifies the place 0.788 (route places 0.732); the route's own last-1-step history identifies its place 0.877 (route positions with 1 earlier steps); distinct 1-step histories 55 per world
    history 2: every arrival identifies the place 0.872 (route places 0.852); the route's own last-2-step history identifies its place 0.987 (route positions with 2 earlier steps); distinct 2-step histories 171 per world
    history 3: every arrival identifies the place 0.882 (route places 0.864); the route's own last-3-step history identifies its place 0.995 (route positions with 3 earlier steps); distinct 3-step histories 505 per world
    history 4: every arrival identifies the place 0.883 (route places 0.866); the route's own last-4-step history identifies its place 1.000 (route positions with 4 earlier steps); distinct 4-step histories 1531 per world
  N = 96: distinct tokens 16.0 per 96 places
    history 0: every arrival identifies the place 0.002 (route places 0.004); the route's own last-0-step history identifies its place 0.004 (route positions with 0 earlier steps); distinct 0-step histories 16 per world
    history 1: every arrival identifies the place 0.445 (route places 0.312); the route's own last-1-step history identifies its place 0.605 (route positions with 1 earlier steps); distinct 1-step histories 189 per world
    history 2: every arrival identifies the place 0.611 (route places 0.522); the route's own last-2-step history identifies its place 0.950 (route positions with 2 earlier steps); distinct 2-step histories 670 per world
    history 3: every arrival identifies the place 0.649 (route places 0.586); the route's own last-3-step history identifies its place 1.000 (route positions with 3 earlier steps); distinct 3-step histories 2049 per world
    history 4: every arrival identifies the place 0.653 (route places 0.596); the route's own last-4-step history identifies its place 1.000 (route positions with 4 earlier steps); distinct 4-step histories 6351 per world
```

---

# Material F. Code excerpts (verbatim)

All read at commit `eeaa5d011de00944d77514236208bd1bca4d9a8a`. Line numbers are the file's own; the SHA-256 is of the whole file.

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

## `cognitive/mind/v3/world_model.mjs`, lines 36–41: world model v3: defaults

SHA-256 `4363d24935d437b133a06eee5642f7aa5fae84681aa78c9d38d15e2853a6537b`

```js
  36  export const WM3_DEFAULTS = Object.freeze({
  37    poolMove: true, poolDest: true, hyperMean0: 0.5, hyperN0: 1, strength0: 2, strengthGrid: Object.freeze([1, 2, 4, 8, 16, 32, 64]),
  38    emIterations: 25, piBlock: 0.05, kappa: 0.25,
  39    resets: true, changeHazard: 0.002, changeAlt: 0.9, changeMinN: 5,
  40    beta0: 0.1, rewardResetMinN: 5, rewardResetTau: 0.05, globalRewardReset: false,
  41  });
```

## `cognitive/mind/v3/world_model.mjs`, lines 103–133: v3: prediction for a pair (untried: N = 0), rewardProb/doneProb (unseen states predicted rewarding)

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
 123  
 124    /** Predictive probability of the category the outcome s2 falls into (SELF, a known outcome, or UNKNOWN). */
 125    function probOf(s, a, s2) {
 126      const p = predict(s, a);
 127      if (s2 === s) return p.self;
 128      const hit = p.outcomes.find(([lab]) => lab === s2);
 129      return hit ? hit[1] : p.unknown;
 130    }
 131  
 132    const rewardProb = (s2) => { const r = arrive.get(s2); return r ? (r.r1 + P.beta0) / (r.n + P.beta0) : 1; };
 133    const doneProb = (s2) => { const r = arrive.get(s2); return r ? (r.d1 + P.beta0) / (r.n + P.beta0) : 1; };
```

## `cognitive/mind/v6/agent.mjs`, lines 13–36: the adopted agent loop: defaults; cue handling (goal null -> reward model)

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

## `cognitive/admission/agent.mjs`, lines 1–114: M17 admission agent (frozen at 1917978): the loop M18 would reuse; STOP

SHA-256 `5058d7fd4d2a6113b25ba81a5ffc63453ea7cf05cf9253e6b64e283b3763e74c`

```js
   1  // ==========================================================
   2  // M17 admission — the admission agent: existing agent loops with two simple rules and a second observation rule
   3  // ==========================================================
   4  // BASELINE code for the M17 admission screen, not a cognitive mechanism. It changes no existing file.
   5  //
   6  // The loop is M14's tie-break loop (cognitive/mind/schema/agent.mjs, makeSchemaAgent), reproduced here because two
   7  // simple rules need hooks the original does not have:
   8  //   base 'ADOPTED'  world model v6 with rho fixed at 1/2 (AD-13), VOL_DEFAULTS
   9  //   base 'MBVI3'    world model v3, MBVI3_DEFAULTS (the programme's baseline)
  10  //   belief          optional relational belief (M15's belief sets, or the FIXED set for the capability oracle KNOW);
  11  //                   it breaks exact ties among the planner's best exits by the belief's predictive probability, as
  12  //                   makeSchemaAgent does with schema.score
  13  //   unit            'FIRST' (M15's observation unit: one observation per kind) or 'ALL' (every consecutive kind pair on
  14  //                   the loop-erased path); either way only from the world's FIRST goal-reaching episode
  15  //   stop            STOP: after the world's first goal-reaching episode, the planner's unknown-outcome mass is set to 0
  16  //                   (v4 planner, predictOf hook): no further optimistic exploration in this world
  17  //   persist         PERSIST: after a move that failed (the agent did not move), the next action is the same action
  18  // With stop = false, persist = false and no learning after the first episode, it reproduces makeSchemaAgent (and,
  19  // without a belief, the adopted agent or MBVI3) draw for draw on any first episode (tests: test_m17_admission.mjs).
  20  // One agent per world (world models cannot be carried across worlds); the belief object is carried by the caller.
  21  // ==========================================================
  22  import { argmaxRandomTie } from '../testbed/agent_util.mjs';
  23  import { qValues, valueIteration } from '../core/planner.mjs';
  24  import { qValues4, valueIteration4 } from '../mind/v4/planner.mjs';
  25  import { makeWorldModel6 } from '../mind/v6/world_model.mjs';
  26  import { VOL_DEFAULTS } from '../mind/v6/agent.mjs';
  27  import { makeWorldModel3 } from '../mind/v3/world_model.mjs';
  28  import { MBVI3_DEFAULTS } from '../mind/v3/agent.mjs';
  29  import { loopErase, observationsOfEpisode } from '../mind/relation_belief/belief.mjs';
  30  
  31  /** The ALL unit: every consecutive kind pair (k, y) along the loop-erased path, in path order. */
  32  export function observationsAllOfEpisode(visits) {
  33    const kindOf = new Map(visits.map((v) => [v.node, v.kind]));
  34    const path = loopErase(visits.map((v) => v.node));
  35    const out = [];
  36    for (let i = 0; i + 1 < path.length; i++) out.push([kindOf.get(path[i]), kindOf.get(path[i + 1])]);
  37    return out;
  38  }
  39  
  40  export function makeAdmissionAgent({ rng, base = 'ADOPTED', belief = null, unit = 'FIRST', stop = false, persist = false, kind = 'ADMISSION' }) {
  41    if (!['ADOPTED', 'MBVI3'].includes(base)) throw new Error(`unknown base ${base}`);
  42    if (!['FIRST', 'ALL'].includes(unit)) throw new Error(`unknown unit ${unit}`);
  43    const P = base === 'MBVI3' ? { ...MBVI3_DEFAULTS } : { ...VOL_DEFAULTS, rhoFixed: 0.5 };
  44    const model = base === 'MBVI3' ? makeWorldModel3(P) : makeWorldModel6(P);
  45    const V = new Map();
  46    let cue;
  47    let visits = [];
  48    let learned = false, stopActive = false, repeat = null;
  49    const absorbed = [];
  50    const stats = { decisions: 0, ties: 0, persisted: 0, learnedObservations: 0, stopActivatedAt: null, episodes: 0 };
  51    const noUnknown = (s, a) => { const p = model.predict(s, a); return p.unknown ? { ...p, unknown: 0 } : p; };
  52    const planOpts = () => ({
  53      gamma: P.gamma, vOpt: P.vOpt,
  54      rewardOf: cue !== null ? (s2) => (s2 === cue ? 1 : 0) : (s2) => model.rewardProb(s2),
  55      doneOf: cue !== null ? (s2) => (s2 === cue ? 1 : 0) : (s2) => model.doneProb(s2),
  56      ...(stopActive ? { predictOf: noUnknown } : {}),
  57    });
  58    const note = (o) => { if (o && o.exitKinds) visits.push({ node: o.node, kind: o.kind, exitKinds: [...o.exitKinds] }); };
  59    return {
  60      kind,
  61      act(obs) {
  62        model.visit(obs.node, obs.nActions);
  63        if (obs.goal !== cue) { cue = obs.goal; V.clear(); }
  64        if (!visits.length) note(obs);
  65        const opts = planOpts();
  66        if (stopActive) valueIteration4(model, V, { budget: P.budget, theta: P.theta, ...opts });
  67        else valueIteration(model, V, { budget: P.budget, theta: P.theta, ...opts });
  68        stats.decisions++;
  69        if (repeat !== null) { stats.persisted++; return repeat; }
  70        const q = stopActive ? qValues4(model, V, obs.node, opts) : qValues(model, V, obs.node, opts);
  71        const best = Math.max(...q);
  72        const tied = q.map((x, i) => (x === best ? i : -1)).filter((i) => i >= 0);
  73        if (tied.length > 1) {
  74          stats.ties++;
  75          if (belief && obs.exitKinds) {
  76            const p = belief.predictive(obs.kind);
  77            const sc = tied.map((a) => p[obs.exitKinds[a]]);
  78            const top = Math.max(...sc);
  79            const keep = tied.filter((_, i) => sc[i] === top);
  80            if (keep.length < tied.length) {
  81              if (keep.length === 1) return keep[0];
  82              return keep[Math.floor(rng() * keep.length)];
  83            }
  84          }
  85        }
  86        return argmaxRandomTie(q, rng);
  87      },
  88      observe(tr) {
  89        const { obs, action, reward, next, done, truncated } = tr;
  90        model.visit(next.node, next.nActions);
  91        model.update(obs.node, action, next.node, reward, done);
  92        const moved = next.node !== obs.node;
  93        if (moved) note(next);
  94        repeat = persist && !moved && !(done || truncated) ? action : null;
  95        if (done || truncated) {
  96          stats.episodes++;
  97          if (done && reward > 0) {
  98            if (!learned && belief && belief.learnable && visits.length > 1) {
  99              const obsList = unit === 'FIRST' ? observationsOfEpisode(visits, belief.K) : observationsAllOfEpisode(visits);
 100              for (const [k, y] of obsList) { belief.observe(k, y); absorbed.push([k, y]); }
 101              stats.learnedObservations += obsList.length;
 102            }
 103            if (!learned) learned = true;
 104            if (stop && !stopActive) { stopActive = true; stats.stopActivatedAt = stats.episodes; }
 105          }
 106          visits = [];
 107          repeat = null;
 108        }
 109      },
 110      absorbed: () => absorbed.map((x) => [...x]),
 111      inspect: () => ({ stats: { ...stats }, stopActive, learned, model: model.stats() }),
 112      _model: model, _V: V,
 113    };
 114  }
```

## `cognitive/testbed/env.mjs`, lines 24–93: GraphEnv: dynamics, observation, oracleBestAction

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

## `cognitive/testbed/task_e6.mjs`, lines 31–94: unique routes, signposting, randomKinds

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
  89  
  90  /** Kinds with no relation: every node uniform over KINDS (the negative control). */
  91  export function randomKinds(world, label) {
  92    const rnd = makeStream(`${label}|kinds`);
  93    return Object.freeze(Array.from({ length: world.n }, () => randInt(KINDS, rnd)));
  94  }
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

## `experiments/m17_admission/m17_analysis.mjs`, lines 1–104: M17 frozen statistics and admission rule (reused; only the Bonferroni level changes)

SHA-256 `657e030ef1ca336c0d58e7e23b3cf21186d00798d2882c42ee51560ff9fec303`

```js
   1  // ==========================================================
   2  // M17 — statistics, admission criteria and the reading (EVALUATION code)
   3  // ==========================================================
   4  // For a cell and each carried configuration j, over the admission labels (numeric order; per-label metric rows):
   5  //   R_j = (mean B_j - mean O) / mean O                       (relative headroom)
   6  //   S_j = (mean B_j - mean K_j) / (mean B_j - mean O)        (share of the gap closed by KNOW; 0 when mean B_j <= mean O)
   7  // Lower bounds: cluster bootstrap over labels, 10,000 resamples. The bound used is the SMALLER of the percentile bound
   8  // (sorted[124], one-sided 98.75%) and the BCa bound at the same level (z0 from the bootstrap distribution, acceleration
   9  // from the leave-one-label-out jackknife). Bonferroni over the four cells gives the 98.75% level.
  10  // T1: the full oracle reaches the goal in >= 0.99 of evaluation episodes (pooled). ADMITTED: T1 and, for BOTH carried
  11  // configurations, LB(R_j) >= 0.25 and LB(S_j) >= 0.50. Otherwise NOT ADMITTED.
  12  // ==========================================================
  13  import { makeStream, randInt } from '../../cognitive/testbed/rng.mjs';
  14  import { M17 } from './m17_lib.mjs';
  15  
  16  const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  17  
  18  /** Standard normal CDF (Abramowitz-Stegun 7.1.26 erf; |error| < 1.5e-7) and its inverse (Acklam; |rel. error| < 1.2e-9). */
  19  export function normCdf(z) {
  20    const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
  21    const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  22    return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
  23  }
  24  export function normInv(p) {
  25    if (!(p > 0 && p < 1)) throw new RangeError('normInv needs 0 < p < 1');
  26    const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.383577518672690e2, -3.066479806614716e1, 2.506628277459239];
  27    const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  28    const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  29    const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  30    const pl = 0.02425;
  31    if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  32    if (p > 1 - pl) { const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  33    const q = p - 0.5, r = q * q;
  34    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  35  }
  36  
  37  /**
  38   * Lower confidence bound of a statistic of per-label columns. stat(cols, idx) computes the statistic from the labels at
  39   * positions idx (with repetition). Returns { estimate, percentile, bca, lower, B, degenerate }.
  40   */
  41  export function lowerBound(cols, stat, tag, { B = M17.bootstrap, alpha = M17.alphaOneSided } = {}) {
  42    const n = cols[0].length;
  43    const all = Array.from({ length: n }, (_, i) => i);
  44    const estimate = stat(cols, all);
  45    const rnd = makeStream(tag);
  46    const boots = new Array(B);
  47    for (let b = 0; b < B; b++) { const idx = new Array(n); for (let i = 0; i < n; i++) idx[i] = randInt(n, rnd); boots[b] = stat(cols, idx); }
  48    const sorted = [...boots].sort((x, y) => x - y);
  49    const percentile = sorted[Math.round(alpha * B) - 1];            // B = 10,000: sorted[124]
  50    if (sorted[0] === sorted[B - 1]) return { estimate, percentile, bca: percentile, lower: Math.min(percentile, estimate), B, degenerate: true };
  51    const below = boots.filter((x) => x < estimate).length;
  52    const z0 = normInv(Math.min(1 - 0.5 / B, Math.max(0.5 / B, below / B)));
  53    const jack = all.map((i) => stat(cols, all.filter((j) => j !== i)));
  54    const jm = mean(jack);
  55    const num = jack.reduce((s, x) => s + (jm - x) ** 3, 0), den = 6 * jack.reduce((s, x) => s + (jm - x) ** 2, 0) ** 1.5;
  56    const acc = den > 0 ? num / den : 0;
  57    const za = normInv(alpha);
  58    const a1 = normCdf(z0 + (z0 + za) / (1 - acc * (z0 + za)));
  59    const bca = sorted[Math.min(B - 1, Math.max(0, Math.floor(a1 * B + 1e-9) - 1))];   // same convention as the percentile
  60    return { estimate, percentile, bca, lower: Math.min(percentile, bca), B, degenerate: false, z0, acc };
  61  }
  62  
  63  const sumAt = (col, idx) => idx.reduce((s, i) => s + col[i], 0);
  64  export const statR = ([b, o], idx) => { const so = sumAt(o, idx); return (sumAt(b, idx) - so) / so; };
  65  export const statS = ([b, o, k], idx) => { const sb = sumAt(b, idx), so = sumAt(o, idx); return sb - so > 0 ? (sb - sumAt(k, idx)) / (sb - so) : 0; };
  66  
  67  /** Align per-label records of several arms by label (numeric order, excluded labels dropped from every arm). */
  68  export function align(arms) {
  69    const labels = [...new Set(Object.values(arms).flatMap((rows) => rows.filter((r) => !r.excluded).map((r) => r.label)))]
  70      .filter((l) => Object.values(arms).every((rows) => rows.some((r) => r.label === l && !r.excluded)))
  71      .sort((x, y) => Number(x.slice(x.lastIndexOf('|') + 1)) - Number(y.slice(y.lastIndexOf('|') + 1)));
  72    const col = (rows) => labels.map((l) => rows.find((r) => r.label === l).metric);
  73    return { labels, cols: Object.fromEntries(Object.entries(arms).map(([k, rows]) => [k, col(rows)])) };
  74  }
  75  
  76  /**
  77   * The admission criteria of one cell. carried: [{ name, rows, knowRows }] (two), oracleRows. Returns every bound and
  78   * the verdict.
  79   */
  80  export function admitCell(cell, carried, oracleRows) {
  81    const T = M17.thresholds;
  82    const oEps = oracleRows.filter((r) => !r.excluded);
  83    const success = oEps.reduce((s, r) => s + r.successEval * r.episodes, 0) / oEps.reduce((s, r) => s + r.episodes, 0);
  84    const t1 = success >= T.T1;
  85    const perConfig = carried.map((c) => {
  86      const { labels, cols } = align({ B: c.rows, O: oracleRows, K: c.knowRows });
  87      const R = lowerBound([cols.B, cols.O], statR, `m17adm|stats|${cell}|${c.name}|R`);
  88      const S = lowerBound([cols.B, cols.O, cols.K], statS, `m17adm|stats|${cell}|${c.name}|S`);
  89      return {
  90        name: c.name, n: labels.length,
  91        means: { B: mean(cols.B), O: mean(cols.O), K: mean(cols.K) },
  92        R, S, T2: R.lower >= T.T2, T3: S.lower >= T.T3,
  93      };
  94    });
  95    const admitted = t1 && perConfig.length === M17.carried && perConfig.every((c) => c.T2 && c.T3);
  96    return { cell, oracleSuccess: success, T1: t1, carried: perConfig, verdict: admitted ? 'ADMITTED' : 'NOT ADMITTED' };
  97  }
  98  
  99  /** The summary statement: every cell named with its status; NOT RUN never reads as NOT ADMITTED. */
 100  export function statementOf(cells) {
 101    const parts = cells.map((c) => `${c.cell} ${c.status === 'COMPLETED' ? c.admission.verdict : 'NOT RUN (incomplete; not analysed)'}`);
 102    const admitted = cells.filter((c) => c.status === 'COMPLETED' && c.admission.verdict === 'ADMITTED').map((c) => c.cell);
 103    return `${admitted.length ? `ADMITTED: ${admitted.join(', ')}` : 'NO COMPLETED CELL ADMITTED'} — ${parts.join('; ')}`;
 104  }
```

