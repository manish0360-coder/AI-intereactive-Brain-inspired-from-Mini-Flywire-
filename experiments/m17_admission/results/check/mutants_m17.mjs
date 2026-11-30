// M17 check rehearsal with mutants (written with the check, before the run).
// Base: rehearsal_smoke_result.json (a smoke result on barred labels; not evidence).
// VALID variants (the check must PASS):
//   V-notrun   NS turned into a well-formed NOT RUN cell (statement updated as the driver would write it)
//   V-bca      admission metrics perturbed so the bootstrap is non-degenerate; statistics recomputed by the FROZEN
//              analysis (m17_analysis.mjs), so the check's own BCa must agree with the frozen one
//   V-admit    metrics set so that ND is ADMITTED under the frozen analysis
// MUTANTS (the check must FAIL): every field the reading depends on, tampered one at a time.
//   node experiments/m17_admission/results/check/mutants_m17.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { admitCell, statementOf } from '../../m17_analysis.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const base = JSON.parse(fs.readFileSync(path.join(HERE, 'rehearsal_smoke_result.json'), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(base));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'm17mut-'));
const verify = (obj, name) => {
  const f = path.join(tmp, `${name}.json`);
  fs.writeFileSync(f, JSON.stringify(obj));
  return spawnSync(process.execPath, [path.join(HERE, 'verify_m17.mjs'), '--rehearsal', f, '--no-repro'], { encoding: 'utf8' });
};
const recompute = (r) => {
  for (const c of r.cells.filter((x) => x.status === 'COMPLETED')) {
    const rows = (n) => c.admissionRows[n];
    c.admission = admitCell(c.cell, c.carried.map((n) => ({ name: n, rows: rows(n), knowRows: rows(`KNOW(${n})`) })), rows('ORACLE'));
  }
  r.statement = statementOf(r.cells);
  return r;
};

const valid = {
  'V-notrun': () => { const r = clone(); const c = r.cells.find((x) => x.cell === 'NS'); for (const k of ['pruned', 'tuning', 'tuningPhase1', 'tuningRows', 'carried', 'admissionRows', 'admission', 'minutes']) delete c[k]; c.status = 'NOT RUN'; c.incomplete = { stage: 'admission', runs: 10 }; r.statement = statementOf(r.cells); return r; },
  'V-bca': () => { const r = clone(); for (const c of r.cells) for (const n of c.carried) c.admissionRows[n].forEach((x, i) => { x.metric += 0.3 + 0.7 * i; }); return recompute(r); },
  'V-admit': () => { const r = clone(); const c = r.cells[0]; for (const n of c.carried) c.admissionRows[n].forEach((x, i) => { x.metric = 20 + 3 * i; }); return recompute(r); },
};
const first = (r) => r.cells[0];
const mutants = {
  'carried swapped': () => { const r = clone(); const c = first(r); const other = Object.keys(c.tuning).find((n) => !c.carried.includes(n)); c.carried[1] = other; return r; },
  'tuning row metric': () => { const r = clone(); first(r).tuningRows[0].metric += 1; return r; },
  'tuning row duplicated': () => { const r = clone(); const c = first(r); c.tuningRows.push({ ...c.tuningRows[0] }); return r; },
  'pruned list altered': () => { const r = clone(); first(r).pruned.push('ADOPTED'); return r; },
  'tuning mean altered': () => { const r = clone(); const c = first(r); const n = Object.keys(c.tuning)[0]; c.tuning[n] += 0.5; return r; },
  'oracle metric': () => { const r = clone(); first(r).admissionRows.ORACLE[0].metric += 0.25; return r; },
  'admission row dropped': () => { const r = clone(); const c = first(r); c.admissionRows[c.carried[0]].pop(); return r; },
  'episodes altered': () => { const r = clone(); const c = first(r); c.admissionRows[c.carried[0]][0].episodes = 95; return r; },
  'KNOW arm renamed': () => { const r = clone(); const c = first(r); const k = `KNOW(${c.carried[0]})`; c.admissionRows.KNOWX = c.admissionRows[k]; delete c.admissionRows[k]; return r; },
  'oracle success lowered': () => { const r = clone(); first(r).admissionRows.ORACLE.forEach((x) => { x.successEval = 0.9; }); return r; },
  'R lower bound altered': () => { const r = clone(); first(r).admission.carried[0].R.lower = 0.3; return r; },
  'percentile altered': () => { const r = clone(); first(r).admission.carried[0].S.percentile = 0.6; return r; },
  'verdict flipped': () => { const r = clone(); first(r).admission.verdict = 'ADMITTED'; return r; },
  'statement altered': () => { const r = clone(); r.statement = r.statement.replace('NOT ADMITTED', 'ADMITTED'); return r; },
  'threshold T2 changed': () => { const r = clone(); r.parameters.M17.thresholds.T2 = 0.2; return r; },
  'bootstrap size changed': () => { const r = clone(); r.parameters.M17.bootstrap = 1000; return r; },
  'cell order reversed': () => { const r = clone(); r.cells.reverse(); return r; },
  'NOT RUN with statistics': () => { const r = clone(); r.cells[1].status = 'NOT RUN'; r.statement = statementOf(r.cells); return r; },
  'BCa variant tampered': () => { const r = valid['V-bca'](); r.cells[0].admission.carried[0].R.bca += 0.05; r.cells[0].admission.carried[0].R.lower = Math.min(r.cells[0].admission.carried[0].R.percentile, r.cells[0].admission.carried[0].R.bca); return r; },
  'ADMITTED variant verdict flipped': () => { const r = valid['V-admit'](); r.cells[0].admission.verdict = 'NOT ADMITTED'; return r; },
};

let ok = 0, total = 0;
const lines = [];
for (const [name, make] of Object.entries(valid)) {
  total++; const res = verify(make(), name.replace(/\W/g, '_'));
  const pass = res.status === 0; if (pass) ok++;
  lines.push(`${pass ? 'ok  ' : 'BAD '} valid    ${name}: check ${res.status === 0 ? 'passes' : 'FAILS'}${res.status === 0 ? '' : `\n${res.stdout}`}`);
  if (name !== 'V-notrun') { const sum = res.stdout.split('\n').find((l) => l.startsWith('  ND:')); lines.push(`         ${sum ? sum.trim() : ''}`); }
}
for (const [name, make] of Object.entries(mutants)) {
  total++; const res = verify(make(), name.replace(/\W/g, '_'));
  const caught = res.status !== 0; if (caught) ok++;
  const first = res.stdout.split('\n').find((l) => l.startsWith('FAIL')) || '';
  lines.push(`${caught ? 'ok  ' : 'BAD '} mutant   ${name}: ${caught ? `caught (${first.slice(6, 90)})` : 'NOT CAUGHT'}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
for (const l of lines) console.log(l);
console.log(`${ok}/${total}: ${Object.keys(valid).length} valid variants pass, ${Object.keys(mutants).length} mutants caught`);
process.exit(ok === total ? 0 : 1);
