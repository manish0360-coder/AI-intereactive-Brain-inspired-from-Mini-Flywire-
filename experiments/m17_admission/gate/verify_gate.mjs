// ==========================================================
// M17 pre-tuning gate (PROPOSAL revision 1, section 7.2): V1-V4, on test labels m17adm|test|0..4 only.
// ==========================================================
// V1  deterministic (p = 1), N = 24 and 96: KNOW of a STOP configuration takes exactly the full oracle's moves (identical
//     environment traces) in every world of every test label (warm-up 1 episode, evaluation 6 episodes).
// V2  stochastic (p = 0.75), N = 24 and 96: KNOW of a STOP + PERSIST configuration takes exactly the oracle's moves, with
//     30 episodes per evaluation world so route exits pass v3's 5-try threshold; at least one v3 "worse" reset must occur
//     on a route exit during the test (otherwise the episodes are doubled, up to 240, until one does).
// V3  deterministic, N = 24 and 96: MBVI3 and ADOPTED (no belief) take identical moves (6 episodes per world).
// V4  identities: (a) with STOP and PERSIST off, the M15-belief configuration equals the existing belief agent over
//     one-episode worlds; (b) STOP changes nothing before the first goal-reaching episode; (c) PERSIST changes nothing
//     when no move fails.
// Writes gate/gate_result.json with every check, the pins it ran on, and passed = all checks pass.
//   node experiments/m17_admission/gate/verify_gate.mjs
// ==========================================================
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { makeStream } from '../../../cognitive/testbed/rng.mjs';
import { ADOPTED_AGENT } from '../../../cognitive/testbed/adopted_agent.mjs';
import { A1, SIGMA, KINDS, planSequenceA1, runWorldA1, episodeCap } from '../../../cognitive/testbed/task_a1.mjs';
import { makeBeliefSet, makeFixedBeliefSet } from '../../../cognitive/mind/relation_belief/belief.mjs';
import { makeBeliefAgent } from '../../../cognitive/mind/relation_belief/agent.mjs';
import { makeOracle } from '../../../cognitive/agents/oracle.mjs';
import { makeAdmissionAgent } from '../../../cognitive/admission/agent.mjs';
import { RULES } from '../m17_lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const M17DIR = path.resolve(HERE, '..');
const LABELS = [0, 1, 2, 3, 4].map((i) => `m17adm|test|${i}`);
const onehot = (j) => Array.from({ length: KINDS }, (_, i) => (i === j ? 1 : 0));
const trueRel = () => { const b = makeFixedBeliefSet(KINDS); b.setTheta((k) => onehot(SIGMA[k])); return b; };
const oracleOf = (lab) => (env) => makeOracle({ rng: makeStream(lab), oracle: { bestAction: () => env.oracleBestAction() } });
const checks = [];
const check = (name, ok, detail) => { checks.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---- V1 and V3: deterministic ----
for (const N of [24, 96]) {
  let worlds = 0, v1 = 0, v3 = 0;
  for (const label of LABELS) {
    const S = planSequenceA1(label, N);
    for (const entry of S.worlds) {
      const lab = `${label}|N${N}|agent|${entry.t}`, cap = episodeCap(N, 1), eps = entry.stage === 'warmup' ? A1.warmupEpisodes : A1.evalEpisodes;
      const k = runWorldA1({ entry, p: 1, cap, episodes: eps, keepTrace: true, makeAgent: () => makeAdmissionAgent({ rng: makeStream(lab), base: 'ADOPTED', belief: trueRel(), unit: 'FIRST', stop: true }) }).trace;
      const o = runWorldA1({ entry, p: 1, cap, episodes: eps, keepTrace: true, makeAgent: oracleOf(lab) }).trace;
      const m = runWorldA1({ entry, p: 1, cap, episodes: A1.evalEpisodes, keepTrace: true, makeAgent: () => makeAdmissionAgent({ rng: makeStream(lab), base: 'MBVI3' }) }).trace;
      const a = runWorldA1({ entry, p: 1, cap, episodes: A1.evalEpisodes, keepTrace: true, makeAgent: () => makeAdmissionAgent({ rng: makeStream(lab), base: 'ADOPTED' }) }).trace;
      worlds++; if (same(k, o)) v1++; if (same(m, a)) v3++;
    }
  }
  check(`V1 N = ${N}: KNOW(STOP) = ORACLE, identical traces`, v1 === worlds, `${v1} of ${worlds} worlds`);
  check(`V3 N = ${N}: MBVI3 = ADOPTED at p = 1, identical traces`, v3 === worlds, `${v3} of ${worlds} worlds`);
}

// ---- V2: stochastic, with v3 resets exercised ----
for (const N of [24, 96]) {
  let evalEps = 30, result = null;
  while (evalEps <= 240) {
    let worlds = 0, equal = 0, resets = 0;
    for (const label of LABELS) {
      const S = planSequenceA1(label, N);
      for (const entry of S.worlds) {
        const lab = `${label}|N${N}|agent|${entry.t}`, cap = episodeCap(N, 0.75), eps = entry.stage === 'warmup' ? A1.warmupEpisodes : evalEps;
        let ag;
        const k = runWorldA1({ entry, p: 0.75, cap, episodes: eps, keepTrace: true, makeAgent: () => (ag = makeAdmissionAgent({ rng: makeStream(lab), base: 'ADOPTED', belief: trueRel(), unit: 'FIRST', stop: true, persist: true })) }).trace;
        const o = runWorldA1({ entry, p: 0.75, cap, episodes: eps, keepTrace: true, makeAgent: oracleOf(lab) }).trace;
        worlds++; if (same(k, o)) equal++;
        resets += ag.inspect().model.changesDown;
      }
    }
    result = { worlds, equal, resets, evalEps };
    if (resets > 0) break;
    evalEps *= 2;
  }
  check(`V2 N = ${N}: KNOW(STOP + PERSIST) = ORACLE at p = 0.75, identical traces`, result.equal === result.worlds, `${result.equal} of ${result.worlds} worlds, ${result.evalEps} episodes per evaluation world`);
  check(`V2 N = ${N}: v3 change detection exercised (at least one "worse" reset)`, result.resets > 0, `${result.resets} resets`);
}

// ---- V4: identities ----
{
  let worlds = 0, equal = 0;
  for (const label of LABELS) {
    const S = planSequenceA1(label, 24);
    const b1 = makeBeliefSet(RULES.M15, KINDS), b2 = makeBeliefSet(RULES.M15, KINDS);
    for (const entry of S.worlds) {
      const lab = `${label}|N24|agent|${entry.t}`;
      let g1, g2;
      const t1 = runWorldA1({ entry, p: 1, cap: 200, episodes: 1, keepTrace: true, makeAgent: () => (g1 = makeAdmissionAgent({ rng: makeStream(lab), base: 'ADOPTED', belief: b1, unit: 'FIRST' })) }).trace;
      const t2 = runWorldA1({ entry, p: 1, cap: 200, episodes: 1, keepTrace: true, makeAgent: () => (g2 = makeBeliefAgent({ rng: makeStream(lab), params: { ...ADOPTED_AGENT.params }, belief: b2, learn: true })) }).trace;
      worlds++; if (same(t1, t2) && same(g1.absorbed(), g2.absorbed())) equal++;
    }
  }
  check('V4a: STOP and PERSIST off, M15 belief, FIRST unit = the existing belief agent (traces and absorbed observations)', equal === worlds, `${equal} of ${worlds} worlds`);
}
for (const p of [1, 0.75]) {
  let worlds = 0, stopEq = 0, persistEq = 0;
  for (const label of LABELS) {
    const S = planSequenceA1(label, 24);
    for (const entry of S.worlds.slice(A1.warmup)) {
      const lab = `${label}|N24|agent|${entry.t}`, cap = episodeCap(24, p);
      const base = (o) => () => makeAdmissionAgent({ rng: makeStream(lab), base: 'ADOPTED', belief: makeBeliefSet(RULES.FREQ, KINDS), ...o });
      const off = runWorldA1({ entry, p, cap, episodes: 1, keepTrace: true, makeAgent: base({}) }).trace;
      const on = runWorldA1({ entry, p, cap, episodes: 6, keepTrace: true, makeAgent: base({ stop: true }) }).trace;
      worlds++; if (same(on.slice(0, off.length), off)) stopEq++;
      if (p === 1 && same(runWorldA1({ entry, p, cap, episodes: 6, keepTrace: true, makeAgent: base({ persist: true }) }).trace, runWorldA1({ entry, p, cap, episodes: 6, keepTrace: true, makeAgent: base({}) }).trace)) persistEq++;
    }
  }
  check(`V4b p = ${p}: STOP changes nothing before the first goal-reaching episode`, stopEq === worlds, `${stopEq} of ${worlds} worlds`);
  if (p === 1) check('V4c p = 1: PERSIST changes nothing when no move fails', persistEq === worlds, `${persistEq} of ${worlds} worlds`);
}

const pins = path.join(M17DIR, 'PINS.json');
const out = {
  gate: 'M17 pre-tuning gate V1-V4', labels: LABELS, checks, passed: checks.every((c) => c.ok),
  pinsSha256: fs.existsSync(pins) ? crypto.createHash('sha256').update(fs.readFileSync(pins)).digest('hex') : null,
  at: new Date().toISOString(),
};
fs.writeFileSync(path.join(HERE, 'gate_result.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`gate ${out.passed ? 'PASSED' : 'FAILED'}: ${checks.filter((c) => c.ok).length} of ${checks.length} checks; pins ${out.pinsSha256 ?? 'not yet written'}`);
process.exit(out.passed ? 0 : 1);
