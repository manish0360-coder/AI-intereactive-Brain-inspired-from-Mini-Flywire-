// ==========================================================
// M17 admission — the admission agent: existing agent loops with two simple rules and a second observation rule
// ==========================================================
// BASELINE code for the M17 admission screen, not a cognitive mechanism. It changes no existing file.
//
// The loop is M14's tie-break loop (cognitive/mind/schema/agent.mjs, makeSchemaAgent), reproduced here because two
// simple rules need hooks the original does not have:
//   base 'ADOPTED'  world model v6 with rho fixed at 1/2 (AD-13), VOL_DEFAULTS
//   base 'MBVI3'    world model v3, MBVI3_DEFAULTS (the programme's baseline)
//   belief          optional relational belief (M15's belief sets, or the FIXED set for the capability oracle KNOW);
//                   it breaks exact ties among the planner's best exits by the belief's predictive probability, as
//                   makeSchemaAgent does with schema.score
//   unit            'FIRST' (M15's observation unit: one observation per kind) or 'ALL' (every consecutive kind pair on
//                   the loop-erased path); either way only from the world's FIRST goal-reaching episode
//   stop            STOP: after the world's first goal-reaching episode, the planner's unknown-outcome mass is set to 0
//                   (v4 planner, predictOf hook): no further optimistic exploration in this world
//   persist         PERSIST: after a move that failed (the agent did not move), the next action is the same action
// With stop = false, persist = false and no learning after the first episode, it reproduces makeSchemaAgent (and,
// without a belief, the adopted agent or MBVI3) draw for draw on any first episode (tests: test_m17_admission.mjs).
// One agent per world (world models cannot be carried across worlds); the belief object is carried by the caller.
// ==========================================================
import { argmaxRandomTie } from '../testbed/agent_util.mjs';
import { qValues, valueIteration } from '../core/planner.mjs';
import { qValues4, valueIteration4 } from '../mind/v4/planner.mjs';
import { makeWorldModel6 } from '../mind/v6/world_model.mjs';
import { VOL_DEFAULTS } from '../mind/v6/agent.mjs';
import { makeWorldModel3 } from '../mind/v3/world_model.mjs';
import { MBVI3_DEFAULTS } from '../mind/v3/agent.mjs';
import { loopErase, observationsOfEpisode } from '../mind/relation_belief/belief.mjs';

/** The ALL unit: every consecutive kind pair (k, y) along the loop-erased path, in path order. */
export function observationsAllOfEpisode(visits) {
  const kindOf = new Map(visits.map((v) => [v.node, v.kind]));
  const path = loopErase(visits.map((v) => v.node));
  const out = [];
  for (let i = 0; i + 1 < path.length; i++) out.push([kindOf.get(path[i]), kindOf.get(path[i + 1])]);
  return out;
}

export function makeAdmissionAgent({ rng, base = 'ADOPTED', belief = null, unit = 'FIRST', stop = false, persist = false, kind = 'ADMISSION' }) {
  if (!['ADOPTED', 'MBVI3'].includes(base)) throw new Error(`unknown base ${base}`);
  if (!['FIRST', 'ALL'].includes(unit)) throw new Error(`unknown unit ${unit}`);
  const P = base === 'MBVI3' ? { ...MBVI3_DEFAULTS } : { ...VOL_DEFAULTS, rhoFixed: 0.5 };
  const model = base === 'MBVI3' ? makeWorldModel3(P) : makeWorldModel6(P);
  const V = new Map();
  let cue;
  let visits = [];
  let learned = false, stopActive = false, repeat = null;
  const absorbed = [];
  const stats = { decisions: 0, ties: 0, persisted: 0, learnedObservations: 0, stopActivatedAt: null, episodes: 0 };
  const noUnknown = (s, a) => { const p = model.predict(s, a); return p.unknown ? { ...p, unknown: 0 } : p; };
  const planOpts = () => ({
    gamma: P.gamma, vOpt: P.vOpt,
    rewardOf: cue !== null ? (s2) => (s2 === cue ? 1 : 0) : (s2) => model.rewardProb(s2),
    doneOf: cue !== null ? (s2) => (s2 === cue ? 1 : 0) : (s2) => model.doneProb(s2),
    ...(stopActive ? { predictOf: noUnknown } : {}),
  });
  const note = (o) => { if (o && o.exitKinds) visits.push({ node: o.node, kind: o.kind, exitKinds: [...o.exitKinds] }); };
  return {
    kind,
    act(obs) {
      model.visit(obs.node, obs.nActions);
      if (obs.goal !== cue) { cue = obs.goal; V.clear(); }
      if (!visits.length) note(obs);
      const opts = planOpts();
      if (stopActive) valueIteration4(model, V, { budget: P.budget, theta: P.theta, ...opts });
      else valueIteration(model, V, { budget: P.budget, theta: P.theta, ...opts });
      stats.decisions++;
      if (repeat !== null) { stats.persisted++; return repeat; }
      const q = stopActive ? qValues4(model, V, obs.node, opts) : qValues(model, V, obs.node, opts);
      const best = Math.max(...q);
      const tied = q.map((x, i) => (x === best ? i : -1)).filter((i) => i >= 0);
      if (tied.length > 1) {
        stats.ties++;
        if (belief && obs.exitKinds) {
          const p = belief.predictive(obs.kind);
          const sc = tied.map((a) => p[obs.exitKinds[a]]);
          const top = Math.max(...sc);
          const keep = tied.filter((_, i) => sc[i] === top);
          if (keep.length < tied.length) {
            if (keep.length === 1) return keep[0];
            return keep[Math.floor(rng() * keep.length)];
          }
        }
      }
      return argmaxRandomTie(q, rng);
    },
    observe(tr) {
      const { obs, action, reward, next, done, truncated } = tr;
      model.visit(next.node, next.nActions);
      model.update(obs.node, action, next.node, reward, done);
      const moved = next.node !== obs.node;
      if (moved) note(next);
      repeat = persist && !moved && !(done || truncated) ? action : null;
      if (done || truncated) {
        stats.episodes++;
        if (done && reward > 0) {
          if (!learned && belief && belief.learnable && visits.length > 1) {
            const obsList = unit === 'FIRST' ? observationsOfEpisode(visits, belief.K) : observationsAllOfEpisode(visits);
            for (const [k, y] of obsList) { belief.observe(k, y); absorbed.push([k, y]); }
            stats.learnedObservations += obsList.length;
          }
          if (!learned) learned = true;
          if (stop && !stopActive) { stopActive = true; stats.stopActivatedAt = stats.episodes; }
        }
        visits = [];
        repeat = null;
      }
    },
    absorbed: () => absorbed.map((x) => [...x]),
    inspect: () => ({ stats: { ...stats }, stopActive, learned, model: model.stats() }),
    _model: model, _V: V,
  };
}
