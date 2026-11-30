// ==========================================================
// M17 — task-admission screen: configuration and one (label, cell, configuration) run (EVALUATION code)
// ==========================================================
// PROPOSAL.md (revision 1) is the design; SPEC.md fixes it. A RUN is one configuration (a baseline, a capability oracle
// KNOW, or the full ORACLE) on one label in one cell: 12 warm-up worlds (1 episode each), then 16 evaluation worlds
// (6 episodes each), task A1 (cognitive/testbed/task_a1.mjs). The relational belief is carried across the label's
// worlds; the world model is fresh in every world.
// ==========================================================
import { makeStream } from '../../cognitive/testbed/rng.mjs';
import { makeOracle } from '../../cognitive/agents/oracle.mjs';
import { A1, CELLS, CELL_ORDER, KINDS, SIGMA, planSequenceA1, runWorldA1, episodeCap, metricCeiling, oracleCost } from '../../cognitive/testbed/task_a1.mjs';
import { makeBeliefSet, makeFixedBeliefSet, uniqueMode, loopErase } from '../../cognitive/mind/relation_belief/belief.mjs';
import { makeAdmissionAgent } from '../../cognitive/admission/agent.mjs';

export const M17 = Object.freeze({
  tuneLabels: 40, pruneAfter: 10, pruneFactor: 3, carried: 2, admitLabels: 160,
  thresholds: Object.freeze({ T1: 0.99, T2: 0.25, T3: 0.5 }),
  bootstrap: 10000, alphaOneSided: 0.0125, workers: 4,
  budgetsHours: Object.freeze({ ND: 6, NS: 8, LD: 16, LS: 18 }),
});
export const LABEL_OF = Object.freeze({
  tune: (i) => `m17adm|tune|${i}`,
  admit: (i) => `m17adm|admit|${i}`,
  test: (i) => `m17adm|test|${i}`,
  smoke: (i) => `m17adm|smoke|${i}`,
});
export const labelIndex = (l) => Number(l.slice(l.lastIndexOf('|') + 1));
export function assertNumericOrder(labels) {
  for (let i = 1; i < labels.length; i++) if (!(labelIndex(labels[i - 1]) < labelIndex(labels[i]))) throw new Error(`labels out of numeric order at ${labels[i]}`);
}

// ---- configurations ----
export const RULES = Object.freeze({
  NEWEST: Object.freeze({ rule: 'NEWEST' }),
  WINDOW_w2: Object.freeze({ rule: 'WINDOW', w: 2, alpha: 0.5 }),
  WINDOW_w3: Object.freeze({ rule: 'WINDOW', w: 3, alpha: 0.5 }),
  WINDOW_w4: Object.freeze({ rule: 'WINDOW', w: 4, alpha: 0.5 }),
  FREQ: Object.freeze({ rule: 'FREQ', alpha: 0.5 }),
  M15: Object.freeze({ rule: 'BOCPD', h: 0.01, alpha: 0.5 }),
});
const nameOf = (c) => `${c.base === 'MBVI3' ? 'MBVI3' : c.rule ? `${c.rule}/${c.unit}` : 'ADOPTED'}${c.stop ? '+STOP' : ''}${c.persist ? '+PERSIST' : ''}`;

/** Every tuned configuration of a cell: 26 (deterministic; MBVI3 = ADOPTED there) or 56 (stochastic). */
export function configsFor(cell) {
  const det = CELLS[cell].p === 1;
  const bases = [
    ...(det ? [] : [{ base: 'MBVI3', rule: null, unit: 'FIRST' }]),
    { base: 'ADOPTED', rule: null, unit: 'FIRST' },
    ...Object.keys(RULES).flatMap((rule) => ['FIRST', 'ALL'].map((unit) => ({ base: 'ADOPTED', rule, unit }))),
  ];
  const mods = det ? [[false, false], [true, false]] : [[false, false], [true, false], [false, true], [true, true]];
  return bases.flatMap((b) => mods.map(([stop, persist]) => { const c = { ...b, stop, persist }; return Object.freeze({ ...c, name: nameOf(c) }); }));
}
/** The capability oracle of a configuration: the same configuration with the true relation as its belief. */
export const knowOf = (c) => Object.freeze({ ...c, know: true, name: `KNOW(${c.name})` });
export const ORACLE = Object.freeze({ name: 'ORACLE', oracle: true });

const onehot = (j) => Array.from({ length: KINDS }, (_, i) => (i === j ? 1 : 0));
function trueRelation() { const b = makeFixedBeliefSet(KINDS); b.setTheta((k) => onehot(SIGMA[k])); return b; }
function beliefOf(c) {
  if (c.oracle) return null;
  if (c.know) return trueRelation();
  return c.rule ? makeBeliefSet(RULES[c.rule], KINDS) : null;
}

/**
 * One run. Returns the per-label record: metric (mean over the 96 evaluation episodes of min(steps, ceiling)), raw mean,
 * capped counts, oracle success, and diagnostics (evaluation only). keepTraces: the environment trace of every world.
 */
export function runConfig(label, cell, config, { keepTraces = false } = {}) {
  const { N, p } = CELLS[cell];
  const seq = planSequenceA1(label, N);
  if (seq.excluded) return { label, cell, config: config.name, excluded: seq.excluded };
  const cap = episodeCap(N, p), ceiling = metricCeiling(p);
  const belief = beliefOf(config);
  const evalSteps = [], perWorld = [], traces = [];
  let cappedEval = 0, cappedWarm = 0, doneEval = 0, learnedWorlds = 0, enteredWrongOrTied = 0, stepsWrongOrTied = 0;
  let firstObs = 0, firstObsOff = 0, stopNotActivated = 0;
  for (const entry of seq.worlds) {
    const rngLabel = `${label}|N${N}|agent|${entry.t}`;
    let wrongOrTied = false;
    if (entry.stage === 'eval' && belief) {
      for (let k = 0; k < KINDS; k++) if (uniqueMode(belief.predictive(k)) !== SIGMA[k]) wrongOrTied = true;
      if (wrongOrTied) enteredWrongOrTied++;
    }
    const makeAgent = config.oracle
      ? (env) => makeOracle({ rng: makeStream(rngLabel), oracle: { bestAction: () => env.oracleBestAction() } })
      : () => makeAdmissionAgent({ rng: makeStream(rngLabel), base: config.base, belief, unit: config.unit, stop: config.stop, persist: config.persist });
    const episodes = entry.stage === 'warmup' ? A1.warmupEpisodes : A1.evalEpisodes;
    const r = runWorldA1({ entry, p, makeAgent, episodes, cap, keepTrace: keepTraces });
    if (keepTraces) traces.push({ t: entry.t, trace: r.trace });
    const firstDone = r.episodes.find((e) => e.done);
    if (firstDone && belief && belief.learnable) {
      learnedWorlds++;
      if (config.unit === 'FIRST') {            // where the FIRST observations came from (diagnostic)
        const path = loopErase(firstDone.path), seen = new Set(), route = new Set(entry.plan.route);
        for (let i = 0; i + 1 < path.length; i++) { const k = entry.kinds[path[i]]; if (seen.has(k)) continue; seen.add(k); firstObs++; if (!route.has(path[i])) firstObsOff++; }
      }
    }
    if (config.stop && !r.agent.inspect().stopActive) stopNotActivated++;
    if (entry.stage === 'warmup') { if (r.episodes[0].truncated) cappedWarm++; continue; }
    let worldSteps = 0;
    for (const e of r.episodes) {
      evalSteps.push(Math.min(e.steps, ceiling));
      worldSteps += e.steps;
      if (e.truncated) cappedEval++;
      if (e.done) doneEval++;
    }
    perWorld.push(worldSteps);
    if (wrongOrTied) stepsWrongOrTied += worldSteps;
  }
  const n = evalSteps.length;
  return {
    label, cell, config: config.name, excluded: null,
    metric: evalSteps.reduce((a, b) => a + b, 0) / n,
    rawMean: perWorld.reduce((a, b) => a + b, 0) / n,
    episodes: n, cappedEval, cappedWarm, successEval: doneEval / n,
    diag: { learnedWorlds, enteredWrongOrTied, stepsWrongOrTied, firstObs, firstObsOff, stopNotActivated, perWorld },
    ...(keepTraces ? { traces } : {}),
  };
}

export { A1, CELLS, CELL_ORDER, episodeCap, metricCeiling, oracleCost };
