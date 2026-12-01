// ==========================================================
// M18 pre-tuning gate (PROPOSAL revision 1, section 7): G1-G6 on test labels m18adm|test|0..4 only.
// ==========================================================
// G1  the full oracle takes exactly 4 steps in every episode (AL24 and AL96).
// G2  REPLAY_m: from episode m on, every episode of a world in which a goal-reaching episode exists takes exactly the
//     actions of the shortest successful sequence so far (so its length equals that sequence's length).
// G3  IDENTITY is the same for every history key: IDENTITY(Hk + modifier) traces equal IDENTITY(H0 + modifier), each
//     built through identityOf from the library's configurations, for all five modifiers.
// G4  IDENTITY(plain) reproduces the adopted agent (makeAdoptedAgent) on the raw environment with no goal cue, draw for
//     draw (identical traces).
// G5  review finding M1: for every history key, after every REAL move the wrapped world model receives a different key,
//     and after every failed move the same key; v3 declares no change and v6 opens no archive in these static,
//     deterministic worlds; and same-key moves did occur (the marker was exercised).
// G6  review finding M2: the goal token is unique in every world, and in every aliased run that reached the goal the
//     model's arrival table records the reward at the arrival key (rewardProb >= 0.9 after the episode).
// AL96 checks use worlds 0..3 of labels 0..2 (compute); AL24 checks use all 16 worlds of labels 0..4.
// Writes gate/gate_result.json (checks, labels, pins hash if PINS.json exists, passed).
//   node experiments/m18_admission/gate/verify_gate.mjs
// ==========================================================
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { makeStream } from '../../../cognitive/testbed/rng.mjs';
import { makeAdoptedAgent } from '../../../cognitive/testbed/adopted_agent.mjs';
import { GraphEnv } from '../../../cognitive/testbed/env.mjs';
import { runEpisode } from '../../../cognitive/testbed/runner.mjs';
import { A2, planSequenceA2, runWorldA2, episodeCapA2 } from '../../../cognitive/testbed/task_a2.mjs';
import { makeOracle } from '../../../cognitive/agents/oracle.mjs';
import { makeAliasedAgent } from '../../../cognitive/aliased/agent.mjs';
import { configsM18, identityOf } from '../m18_lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const M18DIR = path.resolve(HERE, '..');
const checks = [];
const check = (name, ok, detail) => { checks.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const SETS = { AL24: { N: 24, labels: [0, 1, 2, 3, 4], worlds: 16 }, AL96: { N: 96, labels: [0, 1, 2], worlds: 4 } };
const entries = (cell) => SETS[cell].labels.flatMap((i) => planSequenceA2(`m18adm|test|${i}`, SETS[cell].N).worlds.slice(0, SETS[cell].worlds).map((e) => ({ i, e })));
const rngOf = (i, N, t) => `m18adm|test|${i}|N${N}|agent|${t}`;

for (const cell of ['AL24', 'AL96']) {
  const { N } = SETS[cell], cap = episodeCapA2(N), list = entries(cell);
  // G1
  let g1 = 0;
  for (const { e, i } of list) { const r = runWorldA2({ entry: e, cap, makeAgent: (env) => makeOracle({ rng: makeStream(rngOf(i, N, e.t)), oracle: { bestAction: () => env.oracleBestAction() } }) }); if (r.episodes.every((x) => x.steps === 4 && x.done)) g1++; }
  check(`G1 ${cell}: ORACLE 4 steps every episode`, g1 === list.length, `${g1} of ${list.length} worlds`);
  // G2 and G5/G6 on aliased baselines
  let g2ok = 0, g2n = 0, g5pairs = 0, g5bad = 0, markers = 0, changes = 0, archives = 0, g6ok = 0, g6n = 0;
  for (const key of ['H0', 'H1', 'H2', 'H3']) for (const replay of [0, 1, 2, 3]) {
    for (const { e, i } of list) {
      let ag;
      const r = runWorldA2({ entry: e, cap, makeAgent: () => {
        ag = makeAliasedAgent({ rng: makeStream(rngOf(i, N, e.t)), key, replay });
        const inner = ag._inner, orig = inner.observe.bind(inner);
        inner.observe = (tr) => {
          g5pairs++;
          if (tr.next.moved === (tr.obs.node === tr.next.node)) g5bad++;           // moved must mean "different key"
          orig(tr);
          if (tr.done && tr.reward > 0) { g6n++; if (inner._model.rewardProb(tr.next.node) >= 0.9 && /^(\^.*)?G\*?$|>G\*?$/.test(tr.next.node)) g6ok++; }
        };
        return ag;
      } });
      const ins = ag.inspect();
      markers += ins.stats.markers; changes += ins.inner.model.changesDown ?? 0; archives += ins.inner.model.archivesOpened ?? 0;
      if (replay) {
        let best = null;
        r.episodes.forEach((x, ep) => {
          if (ep >= replay && best) { g2n++; if (same(x.actions, best) && x.done) g2ok++; }
          if (x.done && (!best || x.actions.length < best.length)) best = [...x.actions];
        });
      }
    }
  }
  check(`G2 ${cell}: REPLAY_m replays exactly the shortest successful sequence so far`, g2n > 0 && g2ok === g2n, `${g2ok} of ${g2n} replay episodes`);
  check(`G5 ${cell}: a real move always changes the key, a failed one never does`, g5bad === 0, `${g5pairs} transitions checked, ${g5bad} violations`);
  check(`G5 ${cell}: no change declared, no archive opened (static deterministic worlds)`, changes === 0 && archives === 0, `changes ${changes}, archives ${archives}`);
  check(`G5 ${cell}: the move marker was exercised (same-key moves occurred)`, markers > 0, `${markers} markers`);
  const goalUnique = list.every(({ e }) => e.tokens.filter((t) => t === A2.goalToken).length === 1);
  check(`G6 ${cell}: goal token unique, and the reward is recorded at the arrival key`, goalUnique && g6n > 0 && g6ok === g6n, `${g6ok} of ${g6n} goal arrivals`);
  // G3: IDENTITY invariant to the key (round-2 minor finding fixed: each IDENTITY arm is now built through the library,
  // identityOf, from the configurations H0-H3 that share a modifier, run as the driver runs it, and its trace must equal
  // the one built from H0's configuration)
  let g3 = 0, g3n = 0;
  const idTrace = (cfg, e, i) => runWorldA2({ entry: e, mode: cfg.identity ? 'identity' : 'aliased', cap, keepTrace: true, makeAgent: () => makeAliasedAgent({ rng: makeStream(rngOf(i, N, e.t)), key: cfg.key, stop: cfg.stop, replay: cfg.replay }) }).trace;
  const byMod = new Map();
  for (const c of configsM18()) { const mod = c.name.slice(2); if (!byMod.has(mod)) byMod.set(mod, []); byMod.get(mod).push(c); }
  for (const group of byMod.values()) for (const { e, i } of list) {
    const ids = group.map(identityOf);
    const t0 = idTrace(ids[0], e, i);
    for (const id of ids.slice(1)) { g3n++; if (id.identity && id.key === 'IDENTITY' && same(t0, idTrace(id, e, i))) g3++; }
  }
  check(`G3 ${cell}: IDENTITY arms built from H0-H3 are identical (key-independent)`, g3n > 0 && g3 === g3n, `${g3} of ${g3n} comparisons over ${byMod.size} modifiers`);
  // G4: IDENTITY(plain) = the adopted agent on the raw environment, no cue
  let g4 = 0;
  for (const { e, i } of list) {
    const a = runWorldA2({ entry: e, mode: 'identity', cap, keepTrace: true, makeAgent: () => makeAliasedAgent({ rng: makeStream(rngOf(i, N, e.t)), key: 'IDENTITY' }) }).trace;
    const env = new GraphEnv(e.world, { seedLabel: `${e.label}|env`, maxSteps: cap });
    env.setRewardNode(e.plan.goal); env.setCue(null);
    const agent = makeAdoptedAgent(null, rngOf(i, N, e.t));
    for (let ep = 0; ep < A2.episodes; ep++) runEpisode(env, agent, { start: e.plan.start, maxSteps: cap });
    if (same(a, env.trace())) g4++;
  }
  check(`G4 ${cell}: IDENTITY(plain) = the adopted agent with no goal cue, draw for draw`, g4 === list.length, `${g4} of ${list.length} worlds`);
}

const pins = path.join(M18DIR, 'PINS.json');
const out = { gate: 'M18 pre-tuning gate G1-G6', sets: SETS, checks, passed: checks.every((c) => c.ok), pinsSha256: fs.existsSync(pins) ? crypto.createHash('sha256').update(fs.readFileSync(pins)).digest('hex') : null };
fs.writeFileSync(path.join(HERE, 'gate_result.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`gate ${out.passed ? 'PASSED' : 'FAILED'}: ${checks.filter((c) => c.ok).length} of ${checks.length} checks`);
process.exit(out.passed ? 0 : 1);
