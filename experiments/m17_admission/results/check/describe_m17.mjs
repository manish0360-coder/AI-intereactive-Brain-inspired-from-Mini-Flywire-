// Descriptive tables of the M17 result for RESULTS.md (written after the run; no criterion; nothing is recomputed beyond
// formatting and simple aggregation of stored fields). Every figure is printed from the stored values.
//   node experiments/m17_admission/results/check/describe_m17.mjs > experiments/m17_admission/results/check/describe_m17.out
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const r = JSON.parse(fs.readFileSync(path.join(HERE, 'm17_result.json'), 'utf8'));
const f = (x, d = 4) => (x === null || x === undefined ? 'null' : Number(x).toFixed(d));
const sum = (xs) => xs.reduce((a, b) => a + b, 0);

console.log(`1. run: ${r.startedAt} -> ${r.finishedAt}; statement: ${r.statement}`);
for (const c of r.cells) console.log(`  ${c.cell}: ${c.status}, ${f(c.minutes, 1)} min; ${Object.keys(c.tuningPhase1 || {}).length} configurations, ${(c.pruned || []).length} pruned, carried ${(c.carried || []).join(' & ')}`);

console.log('\n2. admission (160 labels): mean steps per evaluation episode (metric), oracle success, capped evaluation episodes per arm');
for (const c of r.cells) {
  if (c.status !== 'COMPLETED') continue;
  const a = c.admission;
  console.log(`  ${c.cell}: oracle mean ${f(a.carried[0].means.O)}, oracle success ${f(a.oracleSuccess, 6)}, T1 ${a.T1 ? 'pass' : 'FAIL'}; verdict ${a.verdict}`);
  for (const s of a.carried) {
    console.log(`    ${s.name.padEnd(28)} B ${f(s.means.B)}  K ${f(s.means.K)}  R ${f(s.R.estimate)} (lower ${f(s.R.lower)}; percentile ${f(s.R.percentile)}, BCa ${f(s.R.bca)}${s.R.degenerate ? ', degenerate' : ''})  S ${f(s.S.estimate)} (lower ${f(s.S.lower)})  T2 ${s.T2 ? 'pass' : 'fail'}  T3 ${s.T3 ? 'pass' : 'fail'}`);
  }
  for (const [arm, rows] of Object.entries(c.admissionRows)) {
    const capped = sum(rows.map((x) => x.cappedEval)), same4 = rows.filter((x) => x.metric === a.carried[0].means.O).length;
    console.log(`    ${arm.padEnd(34)} capped ${capped}; labels at exactly the oracle mean ${rows.filter((x, i) => x.metric === c.admissionRows.ORACLE[i].metric).length} of ${rows.length}`);
  }
}

console.log('\n3. diagnostics of the carried configurations on the admission labels (sums over 160 labels x 16 evaluation worlds)');
for (const c of r.cells) {
  if (c.status !== 'COMPLETED') continue;
  for (const n of c.carried) {
    const d = c.admissionRows[n].map((x) => x.diag);
    const fo = sum(d.map((x) => x.firstObs)), foo = sum(d.map((x) => x.firstObsOff));
    console.log(`  ${c.cell} ${n.padEnd(28)} evaluation worlds entered with a wrong or tied route kind ${sum(d.map((x) => x.enteredWrongOrTied))} of ${16 * d.length}; warm-up+evaluation worlds learned from ${sum(d.map((x) => x.learnedWorlds))}; capped warm-up episodes ${sum(c.admissionRows[n].map((x) => x.cappedWarm))}; STOP not activated in ${sum(d.map((x) => x.stopNotActivated))} worlds${fo ? `; FIRST observations from off-route places ${foo} of ${fo} (${f(foo / fo, 3)})` : ''}`);
  }
}

console.log('\n4. tuning: every configuration, mean steps per evaluation episode (40 tuning labels; pruned configurations: phase-1 mean over 10 labels, marked *)');
for (const c of r.cells) {
  if (!c.tuningPhase1) continue;
  const rows = Object.keys(c.tuningPhase1).map((n) => [n, c.tuning[n] ?? c.tuningPhase1[n], !(n in c.tuning)]).sort((a, b) => a[1] - b[1]);
  console.log(`  ${c.cell} (oracle ${f(c.admission ? c.admission.carried[0].means.O : NaN)}):`);
  for (const [n, m, pruned] of rows) console.log(`    ${f(m, 3).padStart(9)}${pruned ? '*' : ' '}  ${n}`);
}
