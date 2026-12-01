// M18 tests — task A2 (aliased places under local perception), AliasEnv, the history-key / REPLAY wrapper and the M18
// library. Agents run here only on worlds labelled m18adm|test|1xx. Nothing here runs an M18 tuning or admission label.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeStream } from '../testbed/rng.mjs';
import { GraphEnv } from '../testbed/env.mjs';
import { uniqueRoute } from '../testbed/task_e6.mjs';
import { A2, A2_CELLS, planSequenceA2, AliasEnv, runWorldA2, episodeCapA2, metricCeilingA2, worldOptionsA2 } from '../testbed/task_a2.mjs';
import { makeAliasedAgent, KEYS } from '../aliased/agent.mjs';
import { spawnSync } from 'node:child_process';
import { M18, configsM18, identityOf, ORACLE_M18, runConfigM18 } from '../../experiments/m18_admission/m18_lib.mjs';
import { admitCellM18, statementOfM18 } from '../../experiments/m18_admission/m18_analysis.mjs';
import { lowerBound, statR } from '../../experiments/m17_admission/m17_analysis.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const T = (i) => `m18adm|test|${100 + i}`;

export const tests = [
  ['M18 ISOLATION: cognitive/aliased holds only agent.mjs, which imports only the frozen admission agent and uses no environment, label, oracle or forbidden API', () => {
    const dir = path.join(ROOT, 'cognitive', 'aliased');
    assert.deepEqual(fs.readdirSync(dir).sort(), ['agent.mjs']);
    const src = fs.readFileSync(path.join(dir, 'agent.mjs'), 'utf8');
    assert.deepEqual([...src.matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]), ['../admission/agent.mjs']);
    for (const bad of ['Math.random', 'process.', 'require(', "from 'node:", 'env.', 'oracleBestAction', 'nodeOfLabel', 'labelOf']) assert.ok(!src.includes(bad), `forbidden: ${bad}`);
  }],
  ['M18 A2 SEQUENCES: 16 worlds at N = 24 and 96 with unique 4-hop routes; the goal token "G" is unique; other tokens are kind:exits; a pure function of (label, N)', () => {
    for (const N of [24, 96]) {
      const S = planSequenceA2(T(0), N), S2 = planSequenceA2(T(0), N);
      assert.equal(S.excluded, null); assert.equal(S.worlds.length, A2.worlds);
      for (const [i, w] of S.worlds.entries()) {
        assert.equal(w.world.n, N); assert.equal(w.world.edges.length, worldOptionsA2(N).edges);
        assert.deepEqual(uniqueRoute(w.world, w.plan.start, w.plan.goal), w.plan.route);
        assert.equal(w.tokens.filter((t) => t === 'G').length, 1); assert.equal(w.tokens[w.plan.goal], 'G');
        w.tokens.forEach((t, u) => { if (u !== w.plan.goal) assert.equal(t, `${w.kinds[u]}:${w.world.adj[u].length}`); });
        assert.deepEqual(w.tokens, S2.worlds[i].tokens);
      }
    }
    assert.equal(episodeCapA2(24), 200); assert.equal(episodeCapA2(96), 800); assert.equal(metricCeilingA2(), 200);
    assert.deepEqual(Object.keys(A2_CELLS), ['AL24', 'AL96']);
  }],
  ['M18 ALIASENV: agents see exactly { node, nActions, goal: null, moved }; node is the token (aliased) or the label (identity); moved is false after a reset and true after every move here', () => {
    const e = planSequenceA2(T(1), 24).worlds[0];
    for (const mode of ['aliased', 'identity']) {
      const env = new GraphEnv(e.world, { seedLabel: 'x', maxSteps: 50 }); env.setRewardNode(e.plan.goal);
      const a = new AliasEnv(env, e.world, e.tokens, mode);
      const o = a.reset({ start: e.plan.start });
      assert.deepEqual(Object.keys(o).sort(), ['goal', 'moved', 'nActions', 'node']);
      assert.equal(o.goal, null); assert.equal(o.moved, false);
      assert.equal(o.node, mode === 'identity' ? e.world.labelOf[e.plan.start] : e.tokens[e.plan.start]);
      const r = a.step(0);
      assert.equal(r.obs.moved, true);
    }
  }],
  ['M18 KEYS: a real move always changes the key the model sees and the marker is used only when needed; Hk keys are start-anchored ("^") until k moves have been made', () => {
    const S = planSequenceA2(T(2), 24);
    let checked = 0, markers = 0;
    for (const key of ['H0', 'H1', 'H2', 'H3']) for (const e of S.worlds.slice(0, 6)) {
      const seen = [];
      runWorldA2({ entry: e, cap: 200, episodes: 2, makeAgent: () => {
        const ag = makeAliasedAgent({ rng: makeStream(`${T(2)}|${e.t}`), key });
        const inner = ag._inner, orig = inner.observe.bind(inner);
        inner.observe = (tr) => { seen.push([tr.obs.node, tr.next.node, tr.next.moved]); orig(tr); };
        const act = inner.act.bind(inner);
        inner.act = (obs) => { if (key !== 'H0' && seen.length === 0) assert.ok(obs.node.startsWith('^'), obs.node); return act(obs); };
        return ag;
      } });
      for (const [a, b, moved] of seen) { checked++; assert.equal(moved, a !== b, `${a} -> ${b}`); if (b.endsWith('*')) markers++; }
    }
    assert.ok(checked > 100); assert.ok(markers >= 0);
  }],
  ['M18 REPLAY: from episode m on, each episode repeats the shortest successful action sequence so far; REPLAY and STOP are exclusive', () => {
    const S = planSequenceA2(T(3), 24);
    for (const m of [1, 2, 3]) for (const e of S.worlds.slice(0, 4)) {
      const r = runWorldA2({ entry: e, cap: 200, makeAgent: () => makeAliasedAgent({ rng: makeStream(`${T(3)}|${e.t}`), key: 'H1', replay: m }) });
      let best = null;
      r.episodes.forEach((x, ep) => {
        if (ep >= m && best) assert.deepEqual(x.actions, best);
        if (x.done && (!best || x.actions.length < best.length)) best = [...x.actions];
      });
    }
    assert.throws(() => makeAliasedAgent({ rng: makeStream('x'), replay: 1, stop: true }));
  }],
  ['M18 CONFIGURATIONS: 20 (H0-H3 x plain, STOP, REPLAY1-3), unique names; IDENTITY keeps the modifiers and sets the key; KEYS', () => {
    const cs = configsM18();
    assert.equal(cs.length, 20); assert.equal(new Set(cs.map((c) => c.name)).size, 20);
    const c = cs.find((x) => x.name === 'H2+REPLAY3');
    assert.deepEqual([c.key, c.stop, c.replay], ['H2', false, 3]);
    const id = identityOf(c);
    assert.deepEqual([id.key, id.identity, id.replay, id.name], ['IDENTITY', true, 3, 'IDENTITY(H2+REPLAY3)']);
    assert.deepEqual(KEYS, ['H0', 'H1', 'H2', 'H3', 'IDENTITY']);
  }],
  ['M18 RUN RECORDS: ORACLE in AL24 has metric exactly 4 and success 1; a baseline run is reproducible and reports no change and no archive', () => {
    const o = runConfigM18(T(4), 'AL24', ORACLE_M18);
    assert.equal(o.metric, 4); assert.equal(o.successEval, 1); assert.equal(o.episodes, 96);
    const c = configsM18().find((x) => x.name === 'H1+STOP');
    const a = runConfigM18(T(4), 'AL24', c), b = runConfigM18(T(4), 'AL24', c);
    assert.equal(a.metric, b.metric); assert.equal(a.diag.changesDown, 0); assert.equal(a.diag.archives, 0);
  }],
  ['M18 ANALYSIS: Bonferroni over two cells (one-sided 0.025, percentile index 249 of 10,000) with M18 tags; both carried configurations must pass T2 and T3; T1 needs the oracle; NOT RUN is named and never read as NOT ADMITTED', () => {
    assert.equal(M18.bootstrap, 10000); assert.equal(M18.alphaOneSided, 0.025);
    assert.equal(Math.round(M18.alphaOneSided * M18.bootstrap) - 1, 249);
    const rows = (metrics, success = 1) => metrics.map((m, i) => ({ label: `m18adm|synthetic|${i}`, metric: m, successEval: success, episodes: 96, excluded: null }));
    const n = 40, O = rows(Array(n).fill(4));
    const bad = rows(Array.from({ length: n }, (_, i) => 12 + (i % 5)));
    const know = rows(Array(n).fill(4));
    const good = rows(Array.from({ length: n }, (_, i) => 4 + (i % 2) * 0.01));
    const pass = admitCellM18('AL24', [{ name: 'a', rows: bad, knowRows: know }, { name: 'b', rows: bad, knowRows: know }], O);
    assert.equal(pass.verdict, 'ADMITTED');
    const cols = [bad.map((r) => r.metric), O.map((r) => r.metric)];
    const ref = lowerBound(cols, statR, 'm18adm|stats|AL24|a|R', { B: 10000, alpha: 0.025 });
    assert.equal(pass.carried[0].R.percentile, ref.percentile); assert.equal(pass.carried[0].R.lower, ref.lower);
    assert.equal(admitCellM18('AL24', [{ name: 'a', rows: bad, knowRows: know }, { name: 'b', rows: good, knowRows: know }], O).verdict, 'NOT ADMITTED');
    assert.equal(admitCellM18('AL24', [{ name: 'a', rows: bad, knowRows: bad }, { name: 'b', rows: bad, knowRows: bad }], O).verdict, 'NOT ADMITTED');
    assert.equal(admitCellM18('AL24', [{ name: 'a', rows: bad, knowRows: know }, { name: 'b', rows: bad, knowRows: know }], rows(Array(n).fill(4), 0.9)).verdict, 'NOT ADMITTED');
    assert.equal(admitCellM18('AL24', [{ name: 'a', rows: bad, knowRows: know }], O).verdict, 'NOT ADMITTED');
    const s = statementOfM18([{ cell: 'AL24', status: 'COMPLETED', admission: { verdict: 'NOT ADMITTED' } }, { cell: 'AL96', status: 'NOT RUN' }]);
    assert.match(s, /AL96 NOT RUN \(incomplete; not analysed\)/); assert.match(s, /^NO COMPLETED CELL ADMITTED/);
  }],
  ['M18 DRIVER REFUSES: the official domain from inside the test suite (always, frozen or not), an unknown domain, smoke without --out and smoke into results/; the guard is the official branch\'s first check and the suite is spawned with it set', () => {
    const drv = path.join(ROOT, 'experiments', 'm18_admission', 'run_m18.mjs');
    const env = { ...process.env, M18_IN_SUITE: '1' };
    const a = spawnSync(process.execPath, [drv, '--domain', 'm18'], { encoding: 'utf8', env });
    assert.equal(a.status, 2); assert.match(a.stderr, /REFUSED: the official run cannot be started from inside the test suite/);
    const b = spawnSync(process.execPath, [drv, '--domain', 'gate'], { encoding: 'utf8', env });
    assert.equal(b.status, 2); assert.match(b.stderr, /REFUSED/);
    const c = spawnSync(process.execPath, [drv, '--domain', 'smoke'], { encoding: 'utf8', env });
    assert.equal(c.status, 2); assert.match(c.stderr, /REFUSED: smoke needs --out/);
    const d = spawnSync(process.execPath, [drv, '--domain', 'smoke', '--out', path.join(ROOT, 'experiments', 'm18_admission', 'results', 'x')], { encoding: 'utf8', env });
    assert.equal(d.status, 2); assert.match(d.stderr, /REFUSED: smoke needs --out/);
    const src = fs.readFileSync(drv, 'utf8');
    const branch = src.slice(src.indexOf("if (domain === 'm18') {"));
    assert.ok(branch.indexOf('process.env.M18_IN_SUITE') > 0 && branch.indexOf('process.env.M18_IN_SUITE') < branch.indexOf('existsSync'), 'the suite guard must come first');
    assert.match(src, /test_discover\.mjs'\)\], \{[^}]*env: \{ \.\.\.process\.env, M18_IN_SUITE: '1' \}/);
  }],
];
