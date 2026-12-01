// M18 compute check (correction pass, review item 10): planner cost per step as a function of the number of model
// states, for history-keyed agents. Synthetic models only (no task, no agent, no outcome): S states, 3 actions each,
// every pair tried 3 times with a random successor; then a cold value iteration (budget 100, as the adopted agent), one
// update, and a warm value iteration. Timing only; machine-dependent.
//   node experiments/m18_admission/proposal_inputs/m18_timing.mjs > experiments/m18_admission/proposal_inputs/m18_timing.out
import { makeWorldModel3 } from '../../../cognitive/mind/v3/world_model.mjs';
import { MBVI3_DEFAULTS } from '../../../cognitive/mind/v3/agent.mjs';
import { valueIteration } from '../../../cognitive/core/planner.mjs';
import { makeStream, randInt } from '../../../cognitive/testbed/rng.mjs';

const ms = (t) => Number(process.hrtime.bigint() - t) / 1e6;
console.log('M18 planner cost per step by model size (synthetic models; median of 3)');
for (const S of [96, 500, 1000, 2000, 4000]) {
  const up = [], cold = [], warm = [], sweeps = [];
  for (let rep = 0; rep < 3; rep++) {
    const rnd = makeStream(`m18adm|timing|${S}|${rep}`);
    const m = makeWorldModel3({ ...MBVI3_DEFAULTS });
    for (let s = 0; s < S; s++) m.visit(`k${s}`, 3);
    for (let t = 0; t < 3; t++) for (let s = 0; s < S; s++) for (let a = 0; a < 3; a++) m.update(`k${s}`, a, `k${randInt(S, rnd)}`, 0, false);
    const goal = 'k0';
    const opts = { gamma: MBVI3_DEFAULTS.gamma, vOpt: MBVI3_DEFAULTS.vOpt, rewardOf: (x) => (x === goal ? 1 : 0), doneOf: (x) => (x === goal ? 1 : 0) };
    const V = new Map();
    let t0 = process.hrtime.bigint();
    const r = valueIteration(m, V, { budget: MBVI3_DEFAULTS.budget, theta: MBVI3_DEFAULTS.theta, ...opts });
    cold.push(ms(t0)); sweeps.push(r.sweeps);
    t0 = process.hrtime.bigint(); m.update('k1', 0, 'k2', 0, false); up.push(ms(t0));
    t0 = process.hrtime.bigint(); valueIteration(m, V, { budget: MBVI3_DEFAULTS.budget, theta: MBVI3_DEFAULTS.theta, ...opts }); warm.push(ms(t0));
  }
  const med = (xs) => [...xs].sort((a, b) => a - b)[1];
  console.log(`  S = ${String(S).padStart(4)}: update ${med(up).toFixed(1)} ms; cold VI ${med(cold).toFixed(1)} ms (${med(sweeps)} sweeps); warm VI ${med(warm).toFixed(1)} ms; typical step (update + warm VI) ${(med(up) + med(warm)).toFixed(1)} ms`);
}
