// ==========================================================
// M18 testbed — task A2 (admission screen): aliased places under local perception
// ==========================================================
// Built from existing parts, none changed: the world generator, task E6's unique routes and uniform kinds (randomKinds),
// GraphEnv and the runner. One new observation wrapper, AliasEnv. env.mjs is not changed.
//
// A label is 16 worlds `${label}|N${N}|w|${t}` (t = 0..15), 6 episodes each from the same start; nothing carries across
// worlds. Moves are deterministic. Step cap round(200 N / 24); metric ceiling 50 * 4 = 200 steps per episode.
//
// What an agent observes (AliasEnv, mode 'aliased'):
//   node     the place TOKEN: "G" at the goal (the goal is perceptibly distinct: recognising it is not the capability
//            under test), otherwise "<kind>:<number of exits>"; no place label
//   nActions the number of exits (needed to act)
//   goal     null (no cue says where the goal is)
//   moved    whether the last action changed the agent's position (proprioception; false after a reset). It says
//            nothing about WHICH place the agent is in.
// Mode 'identity' (the capability oracle IDENTITY only): node is the true place label; everything else identical.
// The wrapper keeps the full GraphEnv underneath for the evaluator (traces, the full oracle's privileged channel).
// ==========================================================
import { generateWorld } from './worlds.mjs';
import { GraphEnv } from './env.mjs';
import { runEpisode } from './runner.mjs';
import { planRoute, randomKinds } from './task_e6.mjs';

export const A2 = Object.freeze({ worlds: 16, episodes: 6, distance: 4, density: 1.25, maxDegree: 4, baseNodes: 24, baseCap: 200, ceilingMultiple: 50, goalToken: 'G' });
export const A2_CELLS = Object.freeze({ AL24: Object.freeze({ N: 24 }), AL96: Object.freeze({ N: 96 }) });
export const A2_CELL_ORDER = Object.freeze(['AL24', 'AL96']);
export const worldOptionsA2 = (N) => ({ nodes: N, edges: Math.round(A2.density * N), maxDegree: A2.maxDegree });
export const episodeCapA2 = (N) => Math.round((A2.baseCap * N) / A2.baseNodes);
export const metricCeilingA2 = () => A2.ceilingMultiple * A2.distance;

/** The 16 worlds of a label at scale N. Pure function of (label, N). */
export function planSequenceA2(label, N) {
  const worlds = [];
  for (let t = 0; t < A2.worlds; t++) {
    const wl = `${label}|N${N}|w|${t}`;
    const world = generateWorld(wl, worldOptionsA2(N));
    const plan = planRoute(world, wl, A2.distance);
    if (!plan) return { label, N, excluded: `world ${t} has no unique ${A2.distance}-hop route` };
    const kinds = randomKinds(world, wl);
    const tokens = Object.freeze(Array.from({ length: world.n }, (_, u) => (u === plan.goal ? A2.goalToken : `${kinds[u]}:${world.adj[u].length}`)));
    worlds.push(Object.freeze({ t, label: wl, world, plan, kinds, tokens }));
  }
  return { label, N, excluded: null, worlds };
}

/** The observation wrapper. Agents see only { node, nActions, goal: null, moved }. */
export class AliasEnv {
  #env; #world; #tokens; #mode; #pos = null;
  constructor(env, world, tokens, mode = 'aliased') {
    if (!['aliased', 'identity'].includes(mode)) throw new Error(`unknown mode ${mode}`);
    this.#env = env; this.#world = world; this.#tokens = tokens; this.#mode = mode;
  }
  #view(obs, moved) {
    const u = this.#world.nodeOfLabel.get(obs.node);
    return Object.freeze({ node: this.#mode === 'identity' ? obs.node : this.#tokens[u], nActions: obs.nActions, goal: null, moved });
  }
  reset(opts) { const o = this.#env.reset(opts); this.#pos = o.node; return this.#view(o, false); }
  step(action) {
    const r = this.#env.step(action);
    const moved = r.obs.node !== this.#pos;
    this.#pos = r.obs.node;
    return { ...r, obs: this.#view(r.obs, moved) };
  }
}

/**
 * Run the episodes of one world. makeAgent(env) builds the agent (the full oracle needs the GraphEnv's privileged
 * channel). The goal is rewarded and ends the episode; no cue is set. Returns per-episode { steps, done, truncated,
 * actions } and the GraphEnv trace when asked.
 */
export function runWorldA2({ entry, mode = 'aliased', makeAgent, episodes = A2.episodes, cap, keepTrace = false }) {
  const env = new GraphEnv(entry.world, { seedLabel: `${entry.label}|env`, maxSteps: cap });
  env.setRewardNode(entry.plan.goal);
  env.setCue(null);
  const aenv = new AliasEnv(env, entry.world, entry.tokens, mode);
  const agent = makeAgent(env);
  const out = [];
  for (let e = 0; e < episodes; e++) {
    const before = env.trace().length;
    const r = runEpisode(aenv, agent, { start: entry.plan.start, maxSteps: cap });
    out.push({ steps: r.steps, done: r.done, truncated: r.truncated, actions: env.trace().slice(before).map((x) => x[3]) });
  }
  return { episodes: out, agent, trace: keepTrace ? env.trace() : null };
}
