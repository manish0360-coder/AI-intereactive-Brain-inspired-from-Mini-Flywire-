// ==========================================================
// M18 driver: the aliased-places admission screen, run once, cells in the order AL24, AL96
// ==========================================================
//   node experiments/m18_admission/run_m18.mjs --domain m18                                   the official run (refuses unless frozen)
//   node experiments/m18_admission/run_m18.mjs --domain smoke --out <dir> [--cells AL24] [--budget-minutes x]   pipeline rehearsal
// Official refusals, in this order: started from inside the test suite (M18_IN_SUITE; the driver sets it when it runs
// the suite, so no test can reach the official run); SPEC.md, SPEC.sha256 or PINS.json missing; SPEC.md not FROZEN;
// SPEC.sha256 mismatch; pins mismatch; experiments/m18_admission or cognitive differs from HEAD; a result already
// exists; the pre-tuning gate missing, failed, or run on other pins; the test suite failing.
// Per cell, under its own hard wall-clock budget (6 workers): tuning phase 1 (every configuration x tuning labels 0..9),
// pruning (drop a configuration whose mean exceeds 3 x the best; the two best are always kept), phase 2 (kept
// configurations x labels 10..39), selection of the two lowest tuning means, then admission (both carried configurations,
// each one's IDENTITY, and the ORACLE x admission labels 0..159). If the budget runs out, no new run is dispatched,
// running runs finish, and the cell is NOT RUN (incomplete): no statistic is computed for it; the next cell starts on
// its own budget. The result stores every tuning and admission row.
// ==========================================================
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Worker } from 'node:worker_threads';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { M18, LABEL_OF_M18, A2_CELL_ORDER, configsM18, identityOf, ORACLE_M18 } from './m18_lib.mjs';
import { admitCellM18, statementOfM18 } from './m18_analysis.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const arg = (k, d = null) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };
const domain = arg('--domain');
const refuse = (m) => { console.error(`REFUSED: ${m}`); process.exit(2); };
const idx = (l) => Number(l.slice(l.lastIndexOf('|') + 1));
const assertNumericOrder = (ls) => { for (let i = 1; i < ls.length; i++) if (!(idx(ls[i - 1]) < idx(ls[i]))) throw new Error(`labels out of order at ${ls[i]}`); };

const SMOKE = { tune: 3, pruneAfter: 2, admit: 4, budgetsHours: { AL24: 0.25, AL96: 0.5 } };
let outDir, cells, P;
if (domain === 'm18') {
  if (process.env.M18_IN_SUITE) refuse('the official run cannot be started from inside the test suite');
  for (const f of ['SPEC.md', 'SPEC.sha256', 'PINS.json']) if (!fs.existsSync(path.join(HERE, f))) refuse(`${f} is missing`);
  if (!/^\*\*Status:\*\* FROZEN/m.test(fs.readFileSync(path.join(HERE, 'SPEC.md'), 'utf8'))) refuse('SPEC.md is not FROZEN');
  for (const line of fs.readFileSync(path.join(HERE, 'SPEC.sha256'), 'utf8').trim().split(/\r?\n/)) {
    const [h, f] = line.trim().split(/\s+\*?/);
    if (sha(path.join(HERE, f)) !== h) refuse(`${f} does not match SPEC.sha256`);
  }
  const pins = spawnSync(process.execPath, [path.join(HERE, 'pins.mjs'), '--check'], { encoding: 'utf8' });
  if (pins.status !== 0) refuse(`pins: ${pins.stdout}${pins.stderr}`);
  const dirty = execFileSync('git', ['status', '--porcelain', '--', 'experiments/m18_admission', 'cognitive'], { cwd: ROOT, encoding: 'utf8' }).trim();
  if (dirty) refuse(`working tree differs from HEAD:\n${dirty}`);
  if (fs.existsSync(path.join(HERE, 'results', 'm18_result.json'))) refuse('a result already exists: M18 runs once');
  const gatePath = path.join(HERE, 'gate', 'gate_result.json');
  if (!fs.existsSync(gatePath)) refuse('no pre-tuning gate result');
  const gate = JSON.parse(fs.readFileSync(gatePath, 'utf8'));
  if (!gate.passed) refuse('the pre-tuning gate did not pass');
  if (gate.pinsSha256 !== sha(path.join(HERE, 'PINS.json'))) refuse('the gate was run on other pins');
  const suite = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'test_discover.mjs')], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, M18_IN_SUITE: '1' } });
  if (suite.status !== 0) refuse(`test suite failed:\n${suite.stdout.slice(-2000)}`);
  outDir = path.join(HERE, 'results');
  cells = [...A2_CELL_ORDER];
  P = { tune: M18.tuneLabels, pruneAfter: M18.pruneAfter, admit: M18.admitLabels, budgetsHours: M18.budgetsHours, label: (s, i) => LABEL_OF_M18[s](i) };
} else if (domain === 'smoke') {
  outDir = arg('--out');
  if (!outDir || path.resolve(outDir).startsWith(path.join(HERE, 'results'))) refuse('smoke needs --out outside results/');
  cells = arg('--cells', A2_CELL_ORDER.join(',')).split(',');
  P = { ...SMOKE, label: (s, i) => LABEL_OF_M18.smoke(s === 'tune' ? i : 1000 + i) };
  const minutes = arg('--budget-minutes');        // smoke only: rehearse the NOT RUN path
  if (minutes !== null) P.budgetsHours = Object.fromEntries(A2_CELL_ORDER.map((c) => [c, Number(minutes) / 60]));
} else refuse('--domain must be m18 or smoke');
fs.mkdirSync(outDir, { recursive: true });

const log = [];
const say = (m) => { const line = `${new Date().toISOString()} ${m}`; log.push(line); console.log(line); };

const workers = Array.from({ length: M18.workers }, () => new Worker(path.join(HERE, 'm18_worker.mjs')));
function runJobs(jobs, deadline) {
  return new Promise((resolve, reject) => {
    const rows = new Array(jobs.length);
    let next = 0, running = 0, done = 0, stopped = false;
    const idle = [...workers];
    const pump = () => {
      if (Date.now() >= deadline) stopped = true;
      while (!stopped && idle.length && next < jobs.length) {
        const w = idle.pop(), id = next++;
        running++;
        const onMsg = (m) => {
          w.off('message', onMsg);
          running--; idle.push(w);
          if (m.error) { reject(new Error(`job ${JSON.stringify(jobs[id])}: ${m.error}`)); return; }
          rows[id] = { ...m.row, ms: m.ms }; done++;
          if (done === jobs.length) resolve({ rows, completed: true });
          else if (stopped && running === 0) resolve({ rows: rows.filter(Boolean), completed: false });
          else pump();
        };
        w.on('message', onMsg);
        w.postMessage({ id, ...jobs[id] });
      }
      if (stopped && running === 0) resolve({ rows: rows.filter(Boolean), completed: false });
    };
    if (!jobs.length) resolve({ rows: [], completed: true }); else pump();
  });
}
const meanOf = (rows) => rows.reduce((s, r) => s + r.metric, 0) / rows.length;
const compact = (r) => ({ label: r.label, config: r.config, excluded: r.excluded, metric: r.metric, rawMean: r.rawMean, episodes: r.episodes, cappedEval: r.cappedEval, successEval: r.successEval, diag: r.diag });

const result = { m18: true, domain, startedAt: new Date().toISOString(), parameters: { M18, P: { ...P, label: undefined }, cells }, cells: [] };
for (const cell of cells) {
  const t0 = Date.now(), deadline = t0 + P.budgetsHours[cell] * 3600e3;
  const rec = { cell, status: 'NOT RUN', startedAt: new Date(t0).toISOString() };
  result.cells.push(rec);
  const configs = configsM18();
  const tuneLabels = Array.from({ length: P.tune }, (_, i) => P.label('tune', i));
  const admitLabels = Array.from({ length: P.admit }, (_, i) => P.label('admit', i));
  assertNumericOrder(tuneLabels); assertNumericOrder(admitLabels);
  say(`${cell}: ${configs.length} configurations, budget ${P.budgetsHours[cell]} h`);
  const job = (label, config) => ({ label, cell, config });
  const r1 = await runJobs(configs.flatMap((c) => tuneLabels.slice(0, P.pruneAfter).map((l) => job(l, c))), deadline);
  if (!r1.completed) { rec.incomplete = { stage: 'tuning-1', runs: r1.rows.length }; say(`${cell}: NOT RUN (budget reached in tuning phase 1)`); continue; }
  const m1 = Object.fromEntries(configs.map((c) => [c.name, meanOf(r1.rows.filter((r) => r.config === c.name && !r.excluded))]));
  const best1 = Math.min(...Object.values(m1));
  const floor = [...configs].sort((a, b) => m1[a.name] - m1[b.name] || (a.name < b.name ? -1 : 1)).slice(0, M18.carried);
  const kept = configs.filter((c) => floor.includes(c) || m1[c.name] <= M18.pruneFactor * best1);
  rec.pruned = configs.filter((c) => !kept.includes(c)).map((c) => c.name);
  const r2 = await runJobs(kept.flatMap((c) => tuneLabels.slice(P.pruneAfter).map((l) => job(l, c))), deadline);
  if (!r2.completed) { rec.incomplete = { stage: 'tuning-2', runs: r1.rows.length + r2.rows.length }; say(`${cell}: NOT RUN (budget reached in tuning phase 2)`); continue; }
  const tuneRows = [...r1.rows, ...r2.rows];
  rec.tuning = Object.fromEntries(kept.map((c) => [c.name, meanOf(tuneRows.filter((r) => r.config === c.name && !r.excluded))]));
  rec.tuningPhase1 = m1;
  rec.tuningRows = tuneRows.map(compact);
  const ranked = [...kept].sort((a, b) => rec.tuning[a.name] - rec.tuning[b.name] || (a.name < b.name ? -1 : 1));
  const carried = ranked.slice(0, M18.carried);
  rec.carried = carried.map((c) => c.name);
  say(`${cell}: tuning done; carried ${rec.carried.join(' and ')}`);
  const arms = [...carried, ...carried.map(identityOf), ORACLE_M18];
  const r3 = await runJobs(arms.flatMap((c) => admitLabels.map((l) => job(l, c))), deadline);
  if (!r3.completed) { rec.incomplete = { stage: 'admission', runs: tuneRows.length + r3.rows.length }; say(`${cell}: NOT RUN (budget reached in admission)`); continue; }
  const byArm = (name) => r3.rows.filter((r) => r.config === name);
  rec.admissionRows = Object.fromEntries(arms.map((c) => [c.name, byArm(c.name).map(compact)]));
  rec.admission = admitCellM18(cell, carried.map((c) => ({ name: c.name, rows: byArm(c.name), knowRows: byArm(identityOf(c).name) })), byArm('ORACLE'));
  rec.status = 'COMPLETED';
  rec.minutes = (Date.now() - t0) / 60e3;
  say(`${cell}: COMPLETED in ${rec.minutes.toFixed(1)} min: ${rec.admission.verdict}`);
}
for (const w of workers) await w.terminate();
result.statement = statementOfM18(result.cells);
result.finishedAt = new Date().toISOString();
const file = path.join(outDir, domain === 'm18' ? 'm18_result.json' : 'smoke_result.json');
fs.writeFileSync(file, JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(outDir, domain === 'm18' ? 'm18_run.log' : 'smoke_run.log'), log.join('\n') + '\n');
say(`statement: ${result.statement}`);
say(`written ${file} (SHA-256 ${sha(file)})`);
