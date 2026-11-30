// ==========================================================
// M17 testbed — task A1 (admission screen): sequences of signposted worlds at a given scale and move success
// ==========================================================
// Built from existing parts, none of them changed: the world generator (worlds.mjs), task E6's unique routes and exact
// signposting (planRoute, signpostKinds, SignpostEnv), GraphEnv and the runner.
// (Task names E8-E10 are reserved by docs/COGNITIVE_EXPERIMENT_PROTOCOL.md, hence "A1".)
//
// A label is 28 worlds: warm-up t = 0..11 (1 episode each), evaluation t = 12..27 (6 episodes each, same start).
// Every world: generateWorld with N nodes, round(1.25 N) edges, degree cap 4; one start-goal pair at exactly 4 hops with a
// unique shortest route; kinds signposting that route by SIGMA, exactly, from a random phase.
// The world label is `${label}|N${N}|w|${t}`: it does not contain p, so the deterministic and stochastic cells of a
// scale share every world, route, phase and kind (and every environment and agent random stream).
// Move success p: 1, or the same p on every edge (GraphEnv.setReliability). A failed move leaves the agent in place.
// Episode cap: round(200 N / 24 / p). Metric ceiling per episode: 50 * (4 / p), the same multiple of the oracle's cost
// in every cell (the cap bounds the dynamics, the ceiling bounds what an episode can count).
// ==========================================================
import { generateWorld } from './worlds.mjs';
import { GraphEnv } from './env.mjs';
import { runEpisode } from './runner.mjs';
import { makeStream, randInt } from './rng.mjs';
import { KINDS, SIGMA, planRoute, signpostKinds, SignpostEnv } from './task_e6.mjs';

export const A1 = Object.freeze({ warmup: 12, evaluation: 16, evalEpisodes: 6, warmupEpisodes: 1, distance: 4, density: 1.25, maxDegree: 4, baseNodes: 24, baseCap: 200, ceilingMultiple: 50 });
export const CELLS = Object.freeze({
  ND: Object.freeze({ N: 24, p: 1 }),
  NS: Object.freeze({ N: 24, p: 0.75 }),
  LD: Object.freeze({ N: 96, p: 1 }),
  LS: Object.freeze({ N: 96, p: 0.75 }),
});
export const CELL_ORDER = Object.freeze(['ND', 'NS', 'LD', 'LS']);

export const worldOptions = (N) => ({ nodes: N, edges: Math.round(A1.density * N), maxDegree: A1.maxDegree });
export const episodeCap = (N, p) => Math.round((A1.baseCap * N) / A1.baseNodes / p);
export const oracleCost = (p) => A1.distance / p;
export const metricCeiling = (p) => A1.ceilingMultiple * oracleCost(p);

/** The 28 worlds of a label at scale N, or { excluded } when a world has no unique 4-hop route. Pure function of (label, N). */
export function planSequenceA1(label, N) {
  const worlds = [];
  for (let t = 0; t < A1.warmup + A1.evaluation; t++) {
    const wl = `${label}|N${N}|w|${t}`;
    const world = generateWorld(wl, worldOptions(N));
    const plan = planRoute(world, wl, A1.distance);
    if (!plan) return { label, N, excluded: `world ${t} has no unique ${A1.distance}-hop route` };
    const phase = randInt(KINDS, makeStream(`${wl}|phase`));
    const kinds = signpostKinds(world, plan.route, SIGMA, phase, `${wl}|exact`);
    worlds.push(Object.freeze({ t, label: wl, world, plan, phase, kinds, stage: t < A1.warmup ? 'warmup' : 'eval' }));
  }
  return { label, N, excluded: null, worlds };
}

/**
 * Run the episodes of one world. makeAgent(env) builds the agent for this world (the full oracle needs the
 * environment's privileged channel). Returns per-episode { steps, done, truncated, path (world node ids, start first),
 * attempts (rows [node, action, movedTo] in world ids) } and the environment trace when asked.
 */
export function runWorldA1({ entry, p, makeAgent, episodes, cap, keepTrace = false }) {
  const env = new GraphEnv(entry.world, { seedLabel: `${entry.label}|env`, maxSteps: cap });
  if (p < 1) for (const [u, v] of entry.world.edges) env.setReliability(u, v, p);
  env.setRewardNode(entry.plan.goal);
  env.setCue(entry.plan.goal);
  const senv = new SignpostEnv(env, entry.world, entry.kinds);
  const agent = makeAgent(env);
  const out = [];
  for (let e = 0; e < episodes; e++) {
    const before = env.trace().length;
    const r = runEpisode(senv, agent, { start: entry.plan.start, maxSteps: cap });
    const rows = env.trace().slice(before);
    out.push({ steps: r.steps, done: r.done, truncated: r.truncated, path: [entry.plan.start, ...rows.filter((x) => x[4] !== x[2]).map((x) => x[4])] });
  }
  return { episodes: out, agent, trace: keepTrace ? env.trace() : null };
}

export { KINDS, SIGMA };
