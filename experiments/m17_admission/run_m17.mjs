// ==========================================================
// M17 driver: the task-admission screen, run once, cells in the order ND, NS, LD, LS
// ==========================================================
//   node experiments/m17_admission/run_m17.mjs --domain m17                       the official run (refuses unless frozen)
//   node experiments/m17_admission/run_m17.mjs --domain smoke --out <dir> [--cells ND,NS]   pipeline rehearsal
// Official refusals: SPEC.md not FROZEN; SPEC.sha256 or PINS.json mismatch; pinned or M17 files differ from HEAD; a
// result already exists; the pre-tuning gate (gate/gate_result.json) missing, failed or for other pins; the test suite
// failing.
// Per cell, under its own hard wall-clock budget (4 workers): tuning phase 1 (every configuration x tuning labels
// 0..9), pruning (drop a configuration whose mean exceeds 3 x the best), phase 2 (kept configurations x labels
// 10..39), selection of the two lowest tuning means, then admission (both carried configurations, each one's KNOW, and
// the ORACLE x admission labels 0..159). If the budget runs out, no new run is dispatched, running runs finish, and the
// cell is NOT RUN (incomplete): no statistic is computed for it. The next cell starts on its own budget.
// ==========================================================
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Worker } from 'node:worker_threads';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { M17, LABEL_OF, CELL_ORDER, configsFor, knowOf, ORACLE, assertNumericOrder } from './m17_lib.mjs';
import { admitCell, statementOf } from './m17_analysis.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const arg = (k, d = null) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };
const domain = arg('--domain');
const refuse = (m) => { console.error(`REFUSED: ${m}`); process.exit(2); };

const SMOKE = { tune: 3, pruneAfter: 2, admit: 4, budgetsHours: { ND: 0.25, NS: 0.25, LD: 0.5, LS: 0.5 } };
let outDir, cells, P;
if (domain === 'm17') {
  // Never inside the test suite: the driver runs the suite below with M17_IN_SUITE set, and a test must not be able to
  // reach the official run (pre-freeze audit M1).
  if (process.env.M17_IN_SUITE) refuse('the official run cannot be started from inside the test suite');
  for (const f of ['SPEC.md', 'SPEC.sha256', 'PINS.json']) if (!fs.existsSync(path.join(HERE, f))) refuse(`${f} is missing`);
  const spec = fs.readFileSync(path.join(HERE, 'SPEC.md'), 'utf8');
  if (!/^\*\*Status:\*\* FROZEN/m.test(spec)) refuse('SPEC.md is not FROZEN');
  for (const line of fs.readFileSync(path.join(HERE, 'SPEC.sha256'), 'utf8').trim().split(/\r?\n/)) {
    const [h, f] = line.trim().split(/\s+\*?/);
    if (sha(path.join(HERE, f)) !== h) refuse(`${f} does not match SPEC.sha256`);
  }
  const pins = spawnSync(process.execPath, [path.join(HERE, 'pins.mjs'), '--check'], { encoding: 'utf8' });
  if (pins.status !== 0) refuse(`pins: ${pins.stdout}${pins.stderr}`);
  const dirty = execFileSync('git', ['status', '--porcelain', '--', 'experiments/m17_admission', 'cognitive'], { cwd: ROOT, encoding: 'utf8' }).trim();
  if (dirty) refuse(`working tree differs from HEAD:\n${dirty}`);
  if (fs.existsSync(path.join(HERE, 'results', 'm17_result.json'))) refuse('a result already exists: M17 runs once');
  const gatePath = path.join(HERE, 'gate', 'gate_result.json');
  if (!fs.existsSync(gatePath)) refuse('no pre-tuning gate result');
  const gate = JSON.parse(fs.readFileSync(gatePath, 'utf8'));
  if (!gate.passed) refuse('the pre-tuning gate did not pass');
  if (gate.pinsSha256 !== sha(path.join(HERE, 'PINS.json'))) refuse('the gate was run on other pins');
  const suite = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'test_discover.mjs')], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, M17_IN_SUITE: '1' } });
  if (suite.status !== 0) refuse(`test suite failed:\n${suite.stdout.slice(-2000)}`);
  outDir = path.join(HERE, 'results');
  cells = [...CELL_ORDER];
  P = { tune: M17.tuneLabels, pruneAfter: M17.pruneAfter, admit: M17.admitLabels, budgetsHours: M17.budgetsHours, label: (s, i) => LABEL_OF[s](i) };
} else if (domain === 'smoke') {
  outDir = arg('--out');
  if (!outDir || path.resolve(outDir).startsWith(path.join(HERE, 'results'))) refuse('smoke needs --out outside results/');
  cells = (arg('--cells', CELL_ORDER.join(','))).split(',');
  P = { ...SMOKE, label: (s, i) => LABEL_OF.smoke(s === 'tune' ? i : 1000 + i) };
  const minutes = arg('--budget-minutes');      // smoke only: rehearse the NOT RUN path with a tiny budget
  if (minutes !== null) P.budgetsHours = Object.fromEntries(CELL_ORDER.map((c) => [c, Number(minutes) / 60]));
} else refuse('--domain must be m17 or smoke');
fs.mkdirSync(outDir, { recursive: true });

const log = [];
const say = (m) => { const line = `${new Date().toISOString()} ${m}`; log.push(line); console.log(line); };

// ---- worker pool with a hard deadline ----
const workers = Array.from({ length: M17.workers }, () => new Worker(path.join(HERE, 'm17_worker.mjs')));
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

// ---- the screen ----
const result = { m17: true, domain, startedAt: new Date().toISOString(), parameters: { M17, P: { ...P, label: undefined }, cells }, cells: [] };
for (const cell of cells) {
  const t0 = Date.now(), deadline = t0 + P.budgetsHours[cell] * 3600e3;
  const rec = { cell, status: 'NOT RUN', startedAt: new Date(t0).toISOString() };
  result.cells.push(rec);
  const configs = configsFor(cell);
  const tuneLabels = Array.from({ length: P.tune }, (_, i) => P.label('tune', i));
  const admitLabels = Array.from({ length: P.admit }, (_, i) => P.label('admit', i));
  assertNumericOrder(tuneLabels); assertNumericOrder(admitLabels);
  say(`${cell}: ${configs.length} configurations, budget ${P.budgetsHours[cell]} h`);
  const job = (label, config) => ({ label, cell, config });
  const r1 = await runJobs(configs.flatMap((c) => tuneLabels.slice(0, P.pruneAfter).map((l) => job(l, c))), deadline);
  if (!r1.completed) { rec.incomplete = { stage: 'tuning-1', runs: r1.rows.length }; say(`${cell}: NOT RUN (budget reached in tuning phase 1)`); continue; }
  const m1 = Object.fromEntries(configs.map((c) => [c.name, meanOf(r1.rows.filter((r) => r.config === c.name && !r.excluded))]));
  const best1 = Math.min(...Object.values(m1));
  // The two best phase-1 configurations are always kept, so two can always be carried (pre-freeze audit M2).
  const floor = [...configs].sort((a, b) => m1[a.name] - m1[b.name] || (a.name < b.name ? -1 : 1)).slice(0, M17.carried);
  const kept = configs.filter((c) => floor.includes(c) || m1[c.name] <= M17.pruneFactor * best1);
  rec.pruned = configs.filter((c) => !kept.includes(c)).map((c) => c.name);
  const r2 = await runJobs(kept.flatMap((c) => tuneLabels.slice(P.pruneAfter).map((l) => job(l, c))), deadline);
  if (!r2.completed) { rec.incomplete = { stage: 'tuning-2', runs: r1.rows.length + r2.rows.length }; say(`${cell}: NOT RUN (budget reached in tuning phase 2)`); continue; }
  const tuneRows = [...r1.rows, ...r2.rows];
  rec.tuning = Object.fromEntries(kept.map((c) => [c.name, meanOf(tuneRows.filter((r) => r.config === c.name && !r.excluded))]));
  rec.tuningPhase1 = m1;
  // Every tuning run's per-label record, so the independent check can recompute pruning and selection (audit M3).
  rec.tuningRows = tuneRows.map((r) => ({ label: r.label, config: r.config, excluded: r.excluded, metric: r.metric, cappedEval: r.cappedEval, successEval: r.successEval }));
  const ranked = [...kept].sort((a, b) => rec.tuning[a.name] - rec.tuning[b.name] || (a.name < b.name ? -1 : 1));
  const carried = ranked.slice(0, M17.carried);
  rec.carried = carried.map((c) => c.name);
  say(`${cell}: tuning done; carried ${rec.carried.join(' and ')}`);
  const arms = [...carried, ...carried.map(knowOf), ORACLE];
  const r3 = await runJobs(arms.flatMap((c) => admitLabels.map((l) => job(l, c))), deadline);
  if (!r3.completed) { rec.incomplete = { stage: 'admission', runs: tuneRows.length + r3.rows.length }; say(`${cell}: NOT RUN (budget reached in admission)`); continue; }
  const byArm = (name) => r3.rows.filter((r) => r.config === name);
  rec.admissionRows = Object.fromEntries(arms.map((c) => [c.name, byArm(c.name).map(({ diag, ...r }) => ({ ...r, diag: { ...diag, perWorld: undefined } }))]));
  rec.admission = admitCell(cell, carried.map((c) => ({ name: c.name, rows: byArm(c.name), knowRows: byArm(knowOf(c).name) })), byArm('ORACLE'));
  rec.status = 'COMPLETED';
  rec.minutes = (Date.now() - t0) / 60e3;
  say(`${cell}: COMPLETED in ${rec.minutes.toFixed(1)} min: ${rec.admission.verdict}`);
}
for (const w of workers) await w.terminate();
result.statement = statementOf(result.cells);
result.finishedAt = new Date().toISOString();
const file = path.join(outDir, domain === 'm17' ? 'm17_result.json' : 'smoke_result.json');
fs.writeFileSync(file, JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(outDir, domain === 'm17' ? 'm17_run.log' : 'smoke_run.log'), log.join('\n') + '\n');
say(`statement: ${result.statement}`);
say(`written ${file} (SHA-256 ${sha(file)})`);
