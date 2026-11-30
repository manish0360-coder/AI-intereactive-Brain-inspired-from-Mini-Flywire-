// ==========================================================
// M17 feasibility check (PROPOSAL stage). Written 2026-11-30. Not an experiment: no agent acts in a task, no
// development or admission label is touched, no outcome (steps, success, belief) is produced.
// ==========================================================
// 1. STRUCTURE (world generator only): for each world size N, with the normal scale's edge density (edges = 1.25 N,
//    i.e. 30 edges at N = 24) and maximum degree 4, how often a world has a start-goal pair at exactly 4 hops with a
//    unique shortest route (task E6's planRoute), and whether every such world can be signposted (signpostKinds).
// 2. COMPUTE (planner only): the cost of one decision step of the adopted agent's machinery on a world it already
//    knows completely (every exit tried 6 times; the largest model the agent can hold for that world):
//      update  = one world-model update (v6 over v3, including v3's empirical-Bayes refresh over all pairs);
//      cold VI = value iteration from an empty value table (budget 100 sweeps, as the adopted agent);
//      warm VI = value iteration after one more update, from the converged table (the typical step).
//    Timing only; the numbers depend on this machine.
// Labels: m17adm|feas|<N>|<i>, a namespace barred from any M17 tuning or admission run.
//   node experiments/m17_admission/proposal_inputs/m17_feasibility.mjs > experiments/m17_admission/proposal_inputs/m17_feasibility.out
// ==========================================================
import { generateWorld } from '../../../cognitive/testbed/worlds.mjs';
import { planRoute, signpostKinds, SIGMA } from '../../../cognitive/testbed/task_e6.mjs';
import { makeStream, randInt } from '../../../cognitive/testbed/rng.mjs';
import { makeWorldModel6 } from '../../../cognitive/mind/v6/world_model.mjs';
import { VOL_DEFAULTS } from '../../../cognitive/mind/v6/agent.mjs';
import { valueIteration } from '../../../cognitive/core/planner.mjs';

const SIZES = [24, 48, 96, 192];
const CENSUS = 100, TIMED = 5;
const opt = (N) => ({ nodes: N, edges: Math.round(1.25 * N), maxDegree: 4 });
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

console.log('M17 feasibility (structure and compute only; no agent acts in a task, no outcome is produced)\n');
console.log('1. Structure: worlds with a unique 4-hop route, signposting, degree');
for (const N of SIZES) {
  let routed = 0, signed = 0, cand = 0, degSum = 0, leaves = 0, maxDiam = 0;
  for (let i = 0; i < CENSUS; i++) {
    const label = `m17adm|feas|${N}|${i}`;
    const w = generateWorld(label, opt(N));
    degSum += w.adj.reduce((s, a) => s + a.length, 0) / N;
    leaves += w.adj.filter((a) => a.length === 1).length / N;
    const plan = planRoute(w, label, 4);
    if (!plan) continue;
    routed++; cand += plan.candidates;
    try { signpostKinds(w, plan.route, SIGMA, randInt(4, makeStream(`${label}|phase`)), `${label}|exact`); signed++; } catch { /* counted as not signposted */ }
  }
  console.log(`  N = ${String(N).padStart(3)} (edges ${opt(N).edges}): unique 4-hop route in ${routed}/${CENSUS} worlds (mean candidate pairs ${(cand / Math.max(1, routed)).toFixed(0)}); signposted ${signed}/${routed}; mean degree ${(degSum / CENSUS).toFixed(2)}; leaf share ${(leaves / CENSUS).toFixed(3)}`);
}

console.log('\n2. Compute per decision step on a fully known world (median over worlds, milliseconds)');
for (const N of SIZES) {
  const up = [], cold = [], warm = [], sweeps = [];
  for (let i = 0; i < TIMED; i++) {
    const label = `m17adm|feas|${N}|${i}`;
    const w = generateWorld(label, opt(N));
    const m = makeWorldModel6({ ...VOL_DEFAULTS, rhoFixed: 0.5 });
    for (let u = 0; u < N; u++) m.visit(w.labelOf[u], w.exitOrder[u].length);
    for (let rep = 0; rep < 6; rep++) for (let u = 0; u < N; u++) w.exitOrder[u].forEach((v, a) => m.update(w.labelOf[u], a, w.labelOf[v], 0, false));
    const goal = w.labelOf[N - 1];
    const opts = { gamma: VOL_DEFAULTS.gamma, vOpt: VOL_DEFAULTS.vOpt, rewardOf: (s2) => (s2 === goal ? 1 : 0), doneOf: (s2) => (s2 === goal ? 1 : 0) };
    const V = new Map();
    let t = process.hrtime.bigint();
    const r = valueIteration(m, V, { budget: VOL_DEFAULTS.budget, theta: VOL_DEFAULTS.theta, ...opts });
    cold.push(Number(process.hrtime.bigint() - t) / 1e6); sweeps.push(r.sweeps);
    const [u, a] = [0, 0], v = w.exitOrder[0][0];
    t = process.hrtime.bigint();
    m.update(w.labelOf[u], a, w.labelOf[v], 0, false);
    up.push(Number(process.hrtime.bigint() - t) / 1e6);
    t = process.hrtime.bigint();
    valueIteration(m, V, { budget: VOL_DEFAULTS.budget, theta: VOL_DEFAULTS.theta, ...opts });
    warm.push(Number(process.hrtime.bigint() - t) / 1e6);
  }
  console.log(`  N = ${String(N).padStart(3)}: update ${median(up).toFixed(2)}  cold VI ${median(cold).toFixed(2)} (${median(sweeps)} sweeps)  warm VI ${median(warm).toFixed(2)}  step (update + warm VI) ${(median(up) + median(warm)).toFixed(2)}`);
}
