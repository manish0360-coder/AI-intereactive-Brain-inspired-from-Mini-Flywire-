// M17 tests — task A1, the admission baseline agent (STOP, PERSIST, the ALL unit), the M17 library and analysis.
// Agents run here only on worlds labelled m17adm|test|1xx (the namespace the M17 run never uses). No test starts the
// official run: the driver is only spawned to check that it refuses.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { makeStream } from '../testbed/rng.mjs';
import { ADOPTED_AGENT, makeAdoptedAgent } from '../testbed/adopted_agent.mjs';
import { checkSignposts, uniqueRoute } from '../testbed/task_e6.mjs';
import { A1, CELLS, SIGMA, KINDS, planSequenceA1, runWorldA1, episodeCap, metricCeiling, oracleCost, worldOptions } from '../testbed/task_a1.mjs';
import { makeBeliefSet, makeFixedBeliefSet, observationsOfEpisode } from '../mind/relation_belief/belief.mjs';
import { makeBeliefAgent } from '../mind/relation_belief/agent.mjs';
import { makeMBVI3 } from '../mind/v3/agent.mjs';
import { makeOracle } from '../agents/oracle.mjs';
import { makeAdmissionAgent, observationsAllOfEpisode } from '../admission/agent.mjs';
import { M17, RULES, configsFor, knowOf, ORACLE, runConfig } from '../../experiments/m17_admission/m17_lib.mjs';
import { normCdf, normInv, lowerBound, statR, statS, admitCell, statementOf } from '../../experiments/m17_admission/m17_analysis.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const T = (i) => `m17adm|test|${100 + i}`;
const traceOf = (entry, p, makeAgent, episodes) => runWorldA1({ entry, p, makeAgent, episodes, cap: episodeCap(entry.world.n, p), keepTrace: true }).trace;
const onehot = (j) => Array.from({ length: KINDS }, (_, i) => (i === j ? 1 : 0));
const trueRel = () => { const b = makeFixedBeliefSet(KINDS); b.setTheta((k) => onehot(SIGMA[k])); return b; };

export const tests = [
  ['M17 ISOLATION: cognitive/admission holds only agent.mjs, which imports only the planners, world models, agent utilities and belief module, and no environment, task, oracle or forbidden API', () => {
    const dir = path.join(ROOT, 'cognitive', 'admission');
    assert.deepEqual(fs.readdirSync(dir).sort(), ['agent.mjs']);
    const src = fs.readFileSync(path.join(dir, 'agent.mjs'), 'utf8');
    const imports = [...src.matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]).sort();
    assert.deepEqual(imports, ['../core/planner.mjs', '../mind/relation_belief/belief.mjs', '../mind/v3/agent.mjs', '../mind/v3/world_model.mjs', '../mind/v4/planner.mjs', '../mind/v6/agent.mjs', '../mind/v6/world_model.mjs', '../testbed/agent_util.mjs']);
    for (const bad of ['Math.random', 'process.', 'require(', "from 'node:", 'env.', 'oracleBestAction']) assert.ok(!src.includes(bad), `forbidden: ${bad}`);
  }],
  ['M17 A1 SEQUENCES: 28 worlds at N = 24 and 96, unique 4-hop routes signposted exactly by SIGMA, edges 1.25 N, degree <= 4, a pure function of (label, N)', () => {
    for (const N of [24, 96]) {
      const S = planSequenceA1(T(0), N), S2 = planSequenceA1(T(0), N);
      assert.equal(S.excluded, null);
      assert.equal(S.worlds.length, A1.warmup + A1.evaluation);
      for (const [i, w] of S.worlds.entries()) {
        assert.equal(w.world.n, N);
        assert.equal(w.world.edges.length, worldOptions(N).edges);
        assert.ok(w.world.adj.every((a) => a.length <= A1.maxDegree));
        assert.deepEqual(uniqueRoute(w.world, w.plan.start, w.plan.goal), w.plan.route);
        assert.equal(w.plan.route.length, A1.distance + 1);
        assert.deepEqual(checkSignposts(w.world, w.plan.route, w.kinds, SIGMA), []);
        assert.deepEqual(w.kinds, S2.worlds[i].kinds);
        assert.equal(w.label, `${T(0)}|N${N}|w|${w.t}`);
      }
    }
  }],
  ['M17 A1 CAPS AND CEILING: episode cap 200, 267, 800, 1067; metric ceiling 50 x the oracle cost (200 and 266.67)', () => {
    assert.deepEqual(['ND', 'NS', 'LD', 'LS'].map((c) => episodeCap(CELLS[c].N, CELLS[c].p)), [200, 267, 800, 1067]);
    assert.equal(metricCeiling(1), 200);
    assert.ok(Math.abs(metricCeiling(0.75) - 800 / 3) < 1e-9);
    assert.ok(Math.abs(oracleCost(0.75) - 16 / 3) < 1e-12);
  }],
  ['M17 CONFIGURATIONS: 26 in deterministic cells (no MBVI3), 56 in stochastic cells, unique names, 6 relational rules x 2 units', () => {
    for (const c of ['ND', 'LD']) { const cs = configsFor(c); assert.equal(cs.length, 26); assert.ok(!cs.some((x) => x.base === 'MBVI3')); assert.ok(!cs.some((x) => x.persist)); }
    for (const c of ['NS', 'LS']) { const cs = configsFor(c); assert.equal(cs.length, 56); assert.equal(cs.filter((x) => x.base === 'MBVI3').length, 4); }
    for (const c of ['ND', 'NS']) { const names = configsFor(c).map((x) => x.name); assert.equal(new Set(names).size, names.length); }
    assert.equal(Object.keys(RULES).length, 6);
    assert.equal(knowOf(configsFor('ND')[3]).name, `KNOW(${configsFor('ND')[3].name})`);
  }],
  ['M17 ALL UNIT: every consecutive kind pair of the loop-erased path, in order; FIRST keeps only the first occurrence of each kind', () => {
    const v = (node, kind) => ({ node, kind });
    const visits = [v(1, 0), v(2, 1), v(3, 2), v(2, 1), v(4, 3), v(5, 0), v(6, 1), v(7, 2)];   // loop 2-3-2 erased: 1 2 4 5 6 7
    assert.deepEqual(observationsAllOfEpisode(visits), [[0, 1], [1, 3], [3, 0], [0, 1], [1, 2]]);
    assert.deepEqual(observationsOfEpisode(visits, 4), [[0, 1], [1, 3], [3, 0]]);
  }],
  ['M17 IDENTITY: the admission agent without a belief equals the adopted agent draw for draw over multi-episode worlds (p = 1 and 0.75)', () => {
    for (const p of [1, 0.75]) {
      const S = planSequenceA1(T(1), 24);
      for (const entry of S.worlds.slice(10, 14)) {
        const lab = `${T(1)}|agent|${entry.t}`;
        const a = traceOf(entry, p, () => makeAdmissionAgent({ rng: makeStream(lab), base: 'ADOPTED' }), 6);
        const b = traceOf(entry, p, () => makeAdoptedAgent(null, lab), 6);
        assert.deepEqual(a, b, `p = ${p}, world ${entry.t}`);
      }
    }
  }],
  ['M17 IDENTITY: base MBVI3 without a belief equals makeMBVI3 draw for draw (p = 1 and 0.75)', () => {
    for (const p of [1, 0.75]) {
      const S = planSequenceA1(T(2), 24);
      for (const entry of S.worlds.slice(12, 15)) {
        const lab = `${T(2)}|agent|${entry.t}`;
        const a = traceOf(entry, p, () => makeAdmissionAgent({ rng: makeStream(lab), base: 'MBVI3' }), 6);
        const b = traceOf(entry, p, () => makeMBVI3({ rng: makeStream(lab), params: {} }), 6);
        assert.deepEqual(a, b, `p = ${p}, world ${entry.t}`);
      }
    }
  }],
  ['M17 IDENTITY: with M15\'s belief and FIRST unit, STOP and PERSIST off, it equals makeBeliefAgent over one-episode worlds (traces and absorbed observations)', () => {
    const S = planSequenceA1(T(3), 24);
    const b1 = makeBeliefSet(RULES.M15, KINDS), b2 = makeBeliefSet(RULES.M15, KINDS);
    for (const entry of S.worlds) {
      const lab = `${T(3)}|agent|${entry.t}`;
      let ag1, ag2;
      const t1 = traceOf(entry, 1, () => (ag1 = makeAdmissionAgent({ rng: makeStream(lab), base: 'ADOPTED', belief: b1, unit: 'FIRST' })), 1);
      const t2 = traceOf(entry, 1, () => (ag2 = makeBeliefAgent({ rng: makeStream(lab), params: { ...ADOPTED_AGENT.params }, belief: b2, learn: true })), 1);
      assert.deepEqual(t1, t2, `world ${entry.t}`);
      assert.deepEqual(ag1.absorbed(), ag2.absorbed());
    }
  }],
  ['M17 STOP: inert in the first episode; active after the first goal-reaching episode; with the true relation the later deterministic episodes take the 4-step route', () => {
    const S = planSequenceA1(T(4), 24);
    for (const entry of S.worlds.slice(12, 16)) {
      const lab = `${T(4)}|agent|${entry.t}`;
      const off = traceOf(entry, 1, () => makeAdmissionAgent({ rng: makeStream(lab), base: 'ADOPTED', belief: trueRel(), stop: false }), 1);
      let ag;
      const r = runWorldA1({ entry, p: 1, makeAgent: () => (ag = makeAdmissionAgent({ rng: makeStream(lab), base: 'ADOPTED', belief: trueRel(), stop: true })), episodes: 6, cap: 200, keepTrace: true });
      assert.deepEqual(r.trace.slice(0, off.length), off);
      assert.equal(ag.inspect().stopActive, true);
      assert.deepEqual(r.episodes.map((e) => e.steps), [4, 4, 4, 4, 4, 4]);
    }
  }],
  ['M17 PERSIST: inert when no move fails (p = 1); with p = 0.75 every failed move is followed by the same action', () => {
    const S = planSequenceA1(T(5), 24);
    for (const entry of S.worlds.slice(12, 15)) {
      const lab = `${T(5)}|agent|${entry.t}`;
      const mk = (persist) => () => makeAdmissionAgent({ rng: makeStream(lab), base: 'ADOPTED', belief: makeBeliefSet(RULES.FREQ, KINDS), persist });
      assert.deepEqual(traceOf(entry, 1, mk(true), 6), traceOf(entry, 1, mk(false), 6));
      const tr = traceOf(entry, 0.75, mk(true), 6);
      let failures = 0;
      for (let i = 0; i + 1 < tr.length; i++) {
        const [ep, , s, a, pos] = tr[i];
        if (pos === s && tr[i + 1][0] === ep) { failures++; assert.equal(tr[i + 1][3], a, `row ${i}`); }
      }
      assert.ok(failures > 0);
    }
  }],
  ['M17 ORACLE: shortest route, 4 steps per episode at p = 1, and after a failed move it repeats the same action at p = 0.75', () => {
    const S = planSequenceA1(T(6), 24);
    const entry = S.worlds[20];
    const mk = (env) => makeOracle({ rng: makeStream('x'), oracle: { bestAction: () => env.oracleBestAction() } });
    const r = runWorldA1({ entry, p: 1, makeAgent: mk, episodes: 6, cap: 200 });
    assert.deepEqual(r.episodes.map((e) => e.steps), [4, 4, 4, 4, 4, 4]);
    const tr = runWorldA1({ entry, p: 0.75, makeAgent: mk, episodes: 6, cap: 267, keepTrace: true }).trace;
    for (let i = 0; i + 1 < tr.length; i++) if (tr[i][4] === tr[i][2] && tr[i + 1][0] === tr[i][0]) assert.equal(tr[i + 1][3], tr[i][3]);
  }],
  ['M17 RUN RECORDS: ORACLE in ND has metric exactly 4 and success 1; KNOW of a STOP configuration equals it exactly in ND', () => {
    const o = runConfig(T(7), 'ND', ORACLE);
    assert.equal(o.metric, 4); assert.equal(o.successEval, 1); assert.equal(o.episodes, 96);
    const stopCfg = configsFor('ND').find((c) => c.name === 'M15/FIRST+STOP');
    const k = runConfig(T(7), 'ND', knowOf(stopCfg));
    assert.equal(k.metric, 4);
  }],
  ['M17 STATISTICS: normal functions; percentile index 124; degenerate bootstrap returns the estimate; R and S; S = 0 without a gap', () => {
    assert.ok(Math.abs(normInv(0.0125) + 2.241403) < 1e-5);
    assert.ok(Math.abs(normCdf(1.959964) - 0.975) < 1e-6);
    assert.ok(Math.abs(normInv(normCdf(-0.7)) + 0.7) < 1e-6);
    const flat = lowerBound([[4, 4, 4], [4, 4, 4]], statR, 'm17adm|test|stats|flat');
    assert.equal(flat.degenerate, true); assert.equal(flat.lower, 0);
    assert.equal(statR([[6, 6], [4, 4]], [0, 1]), 0.5);
    assert.equal(statS([[6, 6], [4, 4], [5, 5]], [0, 1]), 0.5);
    assert.equal(statS([[4, 4], [4, 4], [3, 3]], [0, 1]), 0);
  }],
  ['M17 ADMISSION RULE: both carried configurations must pass T2 and T3; T1 needs the oracle; NOT RUN is named and never read as NOT ADMITTED', () => {
    const rows = (metrics, success = 1) => metrics.map((m, i) => ({ label: `m17adm|admit|${i}`, metric: m, successEval: success, episodes: 96, excluded: null }));
    const n = 40, O = rows(Array(n).fill(4));
    const bad = rows(Array.from({ length: n }, (_, i) => 12 + (i % 5)));
    const know = rows(Array(n).fill(4));
    const good = rows(Array.from({ length: n }, (_, i) => 4 + (i % 2) * 0.01));
    assert.equal(admitCell('ND', [{ name: 'a', rows: bad, knowRows: know }, { name: 'b', rows: bad, knowRows: know }], O).verdict, 'ADMITTED');
    assert.equal(admitCell('ND', [{ name: 'a', rows: bad, knowRows: know }, { name: 'b', rows: good, knowRows: know }], O).verdict, 'NOT ADMITTED');
    assert.equal(admitCell('ND', [{ name: 'a', rows: bad, knowRows: bad }, { name: 'b', rows: bad, knowRows: bad }], O).verdict, 'NOT ADMITTED');
    assert.equal(admitCell('ND', [{ name: 'a', rows: bad, knowRows: know }, { name: 'b', rows: bad, knowRows: know }], rows(Array(n).fill(4), 0.9)).verdict, 'NOT ADMITTED');
    const s = statementOf([{ cell: 'ND', status: 'COMPLETED', admission: { verdict: 'NOT ADMITTED' } }, { cell: 'LS', status: 'NOT RUN' }]);
    assert.match(s, /LS NOT RUN/); assert.match(s, /NO COMPLETED CELL ADMITTED/);
  }],
  ['M17 DRIVER REFUSES: the official domain from inside the test suite (always, frozen or not), an unknown domain, and smoke without --out; the guard is the official branch\'s first check and the suite is spawned with it set', () => {
    const drv = path.join(ROOT, 'experiments', 'm17_admission', 'run_m17.mjs');
    const env = { ...process.env, M17_IN_SUITE: '1' };
    const a = spawnSync(process.execPath, [drv, '--domain', 'm17'], { encoding: 'utf8', env });
    assert.equal(a.status, 2); assert.match(a.stderr, /REFUSED: the official run cannot be started from inside the test suite/);
    const b = spawnSync(process.execPath, [drv, '--domain', 'gate'], { encoding: 'utf8', env });
    assert.equal(b.status, 2); assert.match(b.stderr, /REFUSED/);
    const c = spawnSync(process.execPath, [drv, '--domain', 'smoke'], { encoding: 'utf8', env });
    assert.equal(c.status, 2); assert.match(c.stderr, /REFUSED/);
    const src = fs.readFileSync(drv, 'utf8');
    const branch = src.slice(src.indexOf("if (domain === 'm17') {"));
    assert.ok(branch.indexOf('process.env.M17_IN_SUITE') < branch.indexOf('existsSync'), 'the suite guard must come first');
    assert.match(src, /test_discover\.mjs'\)\], \{[^}]*env: \{ \.\.\.process\.env, M17_IN_SUITE: '1' \}/);
  }],
];
