// Descriptive tables of the M18 result for RESULTS.md (written after the run; no criterion; nothing is recomputed beyond
// formatting and simple aggregation of stored fields). Every figure is printed from the stored values.
//   node experiments/m18_admission/results/check/describe_m18.mjs > experiments/m18_admission/results/check/describe_m18.out
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const r = JSON.parse(fs.readFileSync(path.join(HERE, 'm18_result.json'), 'utf8'));
const f = (x, d = 4) => (x === null || x === undefined ? 'null' : Number(x).toFixed(d));
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const mean = (xs) => sum(xs) / xs.length;
const q = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const done = r.cells.filter((c) => c.status === 'COMPLETED');

console.log(`1. run: ${r.startedAt} -> ${r.finishedAt}; statement: ${r.statement}`);
for (const c of r.cells) console.log(`  ${c.cell}: ${c.status}, ${f(c.minutes, 1)} min; ${Object.keys(c.tuningPhase1 || {}).length} configurations, ${(c.pruned || []).length} pruned (${(c.pruned || []).join(', ') || 'none'}), carried ${(c.carried || []).join(' & ')}`);

console.log('\n2. admission (160 labels): metric = mean over 96 episodes of min(steps, 200); bounds as stored');
for (const c of done) {
  const a = c.admission;
  console.log(`  ${c.cell}: oracle mean ${f(a.carried[0].means.O)}, oracle success ${f(a.oracleSuccess, 6)}, T1 ${a.T1 ? 'pass' : 'FAIL'}; verdict ${a.verdict}`);
  for (const s of a.carried) {
    console.log(`    ${s.name.padEnd(10)} B ${f(s.means.B)}  K ${f(s.means.K)}  R ${f(s.R.estimate)} (lower ${f(s.R.lower)}; percentile ${f(s.R.percentile)}, BCa ${f(s.R.bca)}${s.R.degenerate ? ', degenerate' : ''})  S ${f(s.S.estimate)} (lower ${f(s.S.lower)}; percentile ${f(s.S.percentile)}, BCa ${f(s.S.bca)}${s.S.degenerate ? ', degenerate' : ''})  T2 ${s.T2 ? 'pass' : 'fail'}  T3 ${s.T3 ? 'pass' : 'fail'}`);
  }
}

console.log('\n3. per arm on the admission labels: capped episodes, goal rate, per-label metric quantiles, raw steps in the first episode and in episodes 2-6');
console.log('   (first = mean over labels of the stored first-episode mean; later = (6 x raw mean - first) / 5, raw steps, uncapped at the metric ceiling)');
for (const c of done) {
  console.log(`  ${c.cell}:`);
  for (const [arm, rows] of Object.entries(c.admissionRows)) {
    const first = mean(rows.map((x) => x.diag.firstEpisodeMean));
    const later = mean(rows.map((x) => (6 * x.rawMean - x.diag.firstEpisodeMean) / 5));
    const m = rows.map((x) => x.metric);
    console.log(`    ${arm.padEnd(18)} capped ${String(sum(rows.map((x) => x.cappedEval))).padStart(5)} of ${sum(rows.map((x) => x.episodes))}; goal rate ${f(mean(rows.map((x) => x.successEval)), 4)}; metric median ${f(q(m, 0.5), 2)}, 90th pct ${f(q(m, 0.9), 2)}, max ${f(Math.max(...m), 2)}; raw mean ${f(mean(rows.map((x) => x.rawMean)), 3)}; first episode ${f(first, 2)}; episodes 2-6 ${f(later, 3)}`);
  }
}

console.log('\n4. per label, each carried baseline against its IDENTITY (admission labels)');
for (const c of done) {
  for (const n of c.carried) {
    const B = c.admissionRows[n], K = c.admissionRows[`IDENTITY(${n})`], O = c.admissionRows.ORACLE;
    const d = B.map((x, i) => x.metric - K[i].metric);
    console.log(`  ${c.cell} ${n.padEnd(10)} B > K on ${d.filter((x) => x > 0).length}, B = K on ${d.filter((x) => x === 0).length}, B < K on ${d.filter((x) => x < 0).length} of ${d.length}; B - K median ${f(q(d, 0.5), 3)}, 10th pct ${f(q(d, 0.1), 3)}, 90th pct ${f(q(d, 0.9), 3)}; labels with B at the oracle ${B.filter((x, i) => x.metric === O[i].metric).length}`);
  }
  const [k1, k2] = c.carried.map((n) => c.admissionRows[`IDENTITY(${n})`]);
  const sameRow = (x, y) => x.label === y.label && x.metric === y.metric && x.rawMean === y.rawMean && x.cappedEval === y.cappedEval && x.successEval === y.successEval && JSON.stringify(x.diag) === JSON.stringify(y.diag);
  console.log(`  ${c.cell} the two IDENTITY arms: identical rows (metric, raw mean, capped, goal rate, diagnostics) on ${k1.filter((x, i) => sameRow(x, k2[i])).length} of ${k1.length} labels`);
}
console.log(`  excluded rows: tuning ${sum(r.cells.map((c) => (c.tuningRows || []).filter((x) => x.excluded).length))}, admission ${sum(done.map((c) => sum(Object.values(c.admissionRows).map((rows) => rows.filter((x) => x.excluded).length))))}`);

console.log('\n5. agent diagnostics on the admission labels (sums over 160 labels x 16 worlds)');
for (const c of done) {
  for (const [arm, rows] of Object.entries(c.admissionRows)) {
    if (arm === 'ORACLE') continue;
    const d = rows.map((x) => x.diag);
    console.log(`  ${c.cell} ${arm.padEnd(18)} markers ${sum(d.map((x) => x.markers))}; keys seen ${sum(d.map((x) => x.keysSeen))} (mean ${f(mean(d.map((x) => x.keysSeen)) / 16, 1)} per world); replayed episodes ${sum(d.map((x) => x.replayed))}; changes declared ${sum(d.map((x) => x.changesDown))}; archives opened ${sum(d.map((x) => x.archives))}`);
  }
}

console.log('\n6. tuning: every configuration, mean metric (40 tuning labels; pruned configurations: phase-1 mean over 10 labels, marked *)');
for (const c of r.cells) {
  if (!c.tuningPhase1) continue;
  const rows = Object.keys(c.tuningPhase1).map((n) => [n, c.tuning[n] ?? c.tuningPhase1[n], !(n in c.tuning)]).sort((a, b) => a[1] - b[1]);
  console.log(`  ${c.cell} (oracle ${f(c.admission ? c.admission.carried[0].means.O : NaN)}):`);
  for (const [n, m, pruned] of rows) console.log(`    ${f(m, 3).padStart(9)}${pruned ? '*' : ' '}  ${n}`);
}
