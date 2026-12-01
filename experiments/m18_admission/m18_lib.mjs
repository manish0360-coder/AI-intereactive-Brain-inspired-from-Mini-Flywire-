// ==========================================================
// M18 — admission screen on task A2 (aliased places): configuration and one (label, cell, configuration) run
// ==========================================================
// PROPOSAL.md (revision 1) is the design. A RUN is one configuration (a baseline, its capability oracle IDENTITY, or the
// full ORACLE) on one label in one cell: 16 worlds x 6 episodes of task A2 (cognitive/testbed/task_a2.mjs).
// ==========================================================
import { makeStream } from '../../cognitive/testbed/rng.mjs';
import { makeOracle } from '../../cognitive/agents/oracle.mjs';
import { A2, A2_CELLS, A2_CELL_ORDER, planSequenceA2, runWorldA2, episodeCapA2, metricCeilingA2 } from '../../cognitive/testbed/task_a2.mjs';
import { makeAliasedAgent } from '../../cognitive/aliased/agent.mjs';

// The frozen procedure (PROPOSAL revision 1, sections 4, 6 and 8): M17's admission machinery with Bonferroni over two
// cells, 6 workers, and the revised budgets.
export const M18 = Object.freeze({
  tuneLabels: 40, pruneAfter: 10, pruneFactor: 3, carried: 2, admitLabels: 160,
  thresholds: Object.freeze({ T1: 0.99, T2: 0.25, T3: 0.5 }),
  bootstrap: 10000, alphaOneSided: 0.025, workers: 6,
  budgetsHours: Object.freeze({ AL24: 8, AL96: 48 }),
});
export const LABEL_OF_M18 = Object.freeze({
  tune: (i) => `m18adm|tune|${i}`,
  admit: (i) => `m18adm|admit|${i}`,
  test: (i) => `m18adm|test|${i}`,
  smoke: (i) => `m18adm|smoke|${i}`,
});
const MODS = Object.freeze([['', { stop: false, replay: 0 }], ['+STOP', { stop: true, replay: 0 }], ['+REPLAY1', { replay: 1 }], ['+REPLAY2', { replay: 2 }], ['+REPLAY3', { replay: 3 }]]);

/** The 20 tuned configurations: history keys H0-H3 x {plain, STOP, REPLAY_1, REPLAY_2, REPLAY_3}. */
export function configsM18() {
  return ['H0', 'H1', 'H2', 'H3'].flatMap((key) => MODS.map(([suffix, m]) => Object.freeze({ key, stop: !!m.stop, replay: m.replay ?? 0, name: `${key}${suffix}` })));
}
/** The capability oracle of a configuration: the same modifiers, the true place label as its key. */
export const identityOf = (c) => Object.freeze({ ...c, key: 'IDENTITY', identity: true, name: `IDENTITY(${c.name})` });
export const ORACLE_M18 = Object.freeze({ name: 'ORACLE', oracle: true });

/** One run: 16 worlds x 6 episodes. metric = mean over the 96 episodes of min(steps, 200). */
export function runConfigM18(label, cell, config, { keepTraces = false } = {}) {
  const { N } = A2_CELLS[cell];
  const seq = planSequenceA2(label, N);
  if (seq.excluded) return { label, cell, config: config.name, excluded: seq.excluded };
  const cap = episodeCapA2(N), ceiling = metricCeilingA2();
  const steps = [], traces = [], perWorld = [];
  let capped = 0, done = 0, markers = 0, keysSeen = 0, replayed = 0, changesDown = 0, archives = 0, firstSteps = 0;
  for (const entry of seq.worlds) {
    const rngLabel = `${label}|N${N}|agent|${entry.t}`;
    const makeAgent = config.oracle
      ? (env) => makeOracle({ rng: makeStream(rngLabel), oracle: { bestAction: () => env.oracleBestAction() } })
      : () => makeAliasedAgent({ rng: makeStream(rngLabel), key: config.key, stop: config.stop, replay: config.replay });
    const r = runWorldA2({ entry, mode: config.identity ? 'identity' : 'aliased', makeAgent, cap, keepTrace: keepTraces });
    if (keepTraces) traces.push({ t: entry.t, trace: r.trace });
    let ws = 0;
    r.episodes.forEach((e, i) => { steps.push(Math.min(e.steps, ceiling)); ws += e.steps; if (e.truncated) capped++; if (e.done) done++; if (i === 0) firstSteps += e.steps; });
    perWorld.push(ws);
    if (!config.oracle) {
      const ins = r.agent.inspect();
      markers += ins.stats.markers; keysSeen += ins.stats.keysSeen; replayed += ins.stats.replayedEpisodes;
      changesDown += ins.inner.model.changesDown ?? 0; archives += ins.inner.model.archivesOpened ?? 0;
    }
  }
  const n = steps.length;
  return {
    label, cell, config: config.name, excluded: null,
    metric: steps.reduce((a, b) => a + b, 0) / n,
    rawMean: perWorld.reduce((a, b) => a + b, 0) / n,
    episodes: n, cappedEval: capped, successEval: done / n,
    diag: { markers, keysSeen, replayed, changesDown, archives, firstEpisodeMean: firstSteps / seq.worlds.length },
    ...(keepTraces ? { traces } : {}),
  };
}

export { A2, A2_CELLS, A2_CELL_ORDER };
