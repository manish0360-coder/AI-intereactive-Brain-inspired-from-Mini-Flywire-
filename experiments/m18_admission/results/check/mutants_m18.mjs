// M18 check rehearsal with mutants (written with the check, before the run).
// Base: rehearsal_smoke_result.json (a smoke result on barred labels m18adm|smoke|*, cell AL24; not evidence) and
// rehearsal_notrun_result.json (the NOT RUN rehearsal, both cells).
// VALID variants (the check must PASS):
//   V-notrun        the AL96 NOT RUN cell appended after AL24 (statement as the driver would write it)
//   V-bca           carried admission metrics perturbed so the bootstrap is non-degenerate and different; statistics
//                   recomputed by the FROZEN analysis (m18_analysis.mjs), so the check's own BCa must agree with it
//   V-notadmitted   carried metrics set to the oracle's, so R = 0 and the bootstrap is degenerate; NOT ADMITTED under the
//                   frozen analysis
// MUTANTS (the check must FAIL): every field the reading depends on, tampered one at a time.
//   node experiments/m18_admission/results/check/mutants_m18.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { admitCellM18, statementOfM18 } from '../../m18_analysis.mjs';
import { lowerBound, statR } from '../../../m17_admission/m17_analysis.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const base = JSON.parse(fs.readFileSync(path.join(HERE, 'rehearsal_smoke_result.json'), 'utf8'));
const notrun = JSON.parse(fs.readFileSync(path.join(HERE, 'rehearsal_notrun_result.json'), 'utf8'));
const clone = (x = base) => JSON.parse(JSON.stringify(x));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'm18mut-'));
const verify = (obj, name) => {
  const f = path.join(tmp, `${name}.json`);
  fs.writeFileSync(f, JSON.stringify(obj));
  return spawnSync(process.execPath, [path.join(HERE, 'verify_m18.mjs'), '--rehearsal', f, '--no-repro'], { encoding: 'utf8' });
};
const recompute = (r) => {
  for (const c of r.cells.filter((x) => x.status === 'COMPLETED')) {
    const rows = (n) => c.admissionRows[n];
    c.admission = admitCellM18(c.cell, c.carried.map((n) => ({ name: n, rows: rows(n), knowRows: rows(`IDENTITY(${n})`) })), rows('ORACLE'));
  }
  r.statement = statementOfM18(r.cells);
  return r;
};
const setMetric = (x, m) => { x.metric = m; x.rawMean = Math.max(x.rawMean, m); };

const valid = {
  'V-notrun': () => { const r = clone(); r.cells.push(clone(notrun).cells.find((x) => x.cell === 'AL96')); r.parameters.cells = r.cells.map((x) => x.cell); r.statement = statementOfM18(r.cells); return r; },
  'V-bca': () => { const r = clone(); const c = r.cells[0]; for (const n of c.carried) c.admissionRows[n].forEach((x, i) => setMetric(x, x.metric + 0.3 + 0.7 * i)); return recompute(r); },
  'V-notadmitted': () => { const r = clone(); const c = r.cells[0]; for (const n of c.carried) c.admissionRows[n].forEach((x) => { x.metric = 4; x.rawMean = 4; }); return recompute(r); },
};
const first = (r) => r.cells[0];
const mutants = {
  'carried swapped': () => { const r = clone(); const c = first(r); c.carried[1] = Object.keys(c.tuning).find((n) => !c.carried.includes(n)); return r; },
  'tuning row metric': () => { const r = clone(); first(r).tuningRows[0].metric += 1; return r; },
  'tuning row duplicated': () => { const r = clone(); const c = first(r); c.tuningRows.push({ ...c.tuningRows[0] }); return r; },
  'tuning row of a pruned configuration in phase 2': () => { const r = clone(); const c = first(r); const p = c.pruned[0]; c.tuningRows.push({ ...c.tuningRows.find((x) => x.config === p), label: 'm18adm|smoke|2' }); return r; },
  'pruned list altered': () => { const r = clone(); first(r).pruned.push('H0'); return r; },
  'phase-1 mean altered': () => { const r = clone(); const c = first(r); c.tuningPhase1.H0 += 0.5; return r; },
  'tuning mean altered': () => { const r = clone(); const c = first(r); const n = Object.keys(c.tuning)[0]; c.tuning[n] += 0.5; return r; },
  'configuration renamed (a PATH key)': () => { const r = clone(); first(r).tuningRows.forEach((x) => { if (x.config === 'H0') x.config = 'PATH'; }); return r; },
  'oracle metric': () => { const r = clone(); first(r).admissionRows.ORACLE[0].metric += 0.25; return r; },
  'admission row dropped': () => { const r = clone(); const c = first(r); c.admissionRows[c.carried[0]].pop(); return r; },
  'admission labels reordered': () => { const r = clone(); const c = first(r); c.admissionRows[c.carried[0]].reverse(); return r; },
  'episodes altered': () => { const r = clone(); const c = first(r); c.admissionRows[c.carried[0]][0].episodes = 95; return r; },
  'metric below the route length (recomputed)': () => { const r = clone(); const c = first(r); c.admissionRows[`IDENTITY(${c.carried[0]})`][0].metric = 3; return recompute(r); },
  'metric above the ceiling (recomputed)': () => { const r = clone(); const c = first(r); setMetric(c.admissionRows[c.carried[0]][0], 250); return recompute(r); },
  'IDENTITY arm renamed': () => { const r = clone(); const c = first(r); const k = `IDENTITY(${c.carried[0]})`; c.admissionRows.KNOW = c.admissionRows[k]; delete c.admissionRows[k]; return r; },
  'oracle success lowered': () => { const r = clone(); first(r).admissionRows.ORACLE.forEach((x) => { x.successEval = 0.9; }); return r; },
  'R lower bound altered': () => { const r = clone(); first(r).admission.carried[0].R.lower = 0.1; return r; },
  'S percentile altered': () => { const r = clone(); first(r).admission.carried[0].S.percentile += 0.01; return r; },
  'R computed on the wrong stream tag': () => { const r = clone(); const c = first(r); const n = c.carried[0]; const col = (a) => c.admissionRows[a].map((x) => x.metric); c.admission.carried[0].R = lowerBound([col(n), col('ORACLE')], statR, `m17adm|stats|AL24|${n}|R`, { B: 10000, alpha: 0.025 }); return r; },
  'R computed at M17 level 0.0125': () => { const r = clone(); const c = first(r); const n = c.carried[0]; const col = (a) => c.admissionRows[a].map((x) => x.metric); c.admission.carried[0].R = lowerBound([col(n), col('ORACLE')], statR, `m18adm|stats|AL24|${n}|R`, { B: 10000, alpha: 0.0125 }); return r; },
  'verdict flipped': () => { const r = clone(); first(r).admission.verdict = 'NOT ADMITTED'; return r; },
  'statement altered': () => { const r = clone(); r.statement = r.statement.replace('ADMITTED: AL24', 'NO COMPLETED CELL ADMITTED'); return r; },
  'threshold T3 changed': () => { const r = clone(); r.parameters.M18.thresholds.T3 = 0.4; return r; },
  'level changed to 0.0125': () => { const r = clone(); r.parameters.M18.alphaOneSided = 0.0125; return r; },
  'bootstrap size changed': () => { const r = clone(); r.parameters.M18.bootstrap = 1000; return r; },
  'AL96 budget changed': () => { const r = clone(); r.parameters.M18.budgetsHours.AL96 = 24; return r; },
  'sizes changed': () => { const r = clone(); r.parameters.P.admit = 5; return r; },
  'domain changed': () => { const r = clone(); r.domain = 'm18'; return r; },
  'cell order reversed': () => { const r = valid['V-notrun'](); r.cells.reverse(); r.parameters.cells = r.cells.map((x) => x.cell); r.statement = statementOfM18(r.cells); return r; },
  'NOT RUN with statistics': () => { const r = valid['V-notrun'](); r.cells[0].status = 'NOT RUN'; r.statement = statementOfM18(r.cells); return r; },
  'BCa variant tampered': () => { const r = valid['V-bca'](); const st = r.cells[0].admission.carried[0].R; st.bca += 0.05; st.lower = Math.min(st.percentile, st.bca); return r; },
  'NOT ADMITTED variant verdict flipped': () => { const r = valid['V-notadmitted'](); r.cells[0].admission.verdict = 'ADMITTED'; return r; },
};

let ok = 0, total = 0;
const lines = [];
for (const [name, make] of Object.entries(valid)) {
  total++; const res = verify(make(), name.replace(/\W/g, '_'));
  const pass = res.status === 0; if (pass) ok++;
  lines.push(`${pass ? 'ok  ' : 'BAD '} valid    ${name}: check ${pass ? 'passes' : 'FAILS'}${pass ? '' : `\n${res.stdout}`}`);
  const sum = res.stdout.split('\n').filter((l) => /^ {2}AL(24|96):/.test(l)).map((l) => l.trim());
  for (const s of sum) lines.push(`         ${s}`);
}
for (const [name, make] of Object.entries(mutants)) {
  total++; const res = verify(make(), name.replace(/\W/g, '_'));
  const caught = res.status !== 0; if (caught) ok++;
  const f = res.stdout.split('\n').find((l) => l.startsWith('FAIL')) || res.stderr.split('\n').find((l) => l.trim()) || '';
  lines.push(`${caught ? 'ok  ' : 'BAD '} mutant   ${name}: ${caught ? `caught (${f.slice(6, 100)})` : 'NOT CAUGHT'}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
for (const l of lines) console.log(l);
console.log(`${ok}/${total}: ${Object.keys(valid).length} valid variants pass, ${Object.keys(mutants).length} mutants caught`);
process.exit(ok === total ? 0 : 1);
