// ==========================================================
// M17 independent check, written after the freeze (1917978) and before the run.
// ==========================================================
// Recomputes, from the stored result alone and with its own code, everything the reading depends on:
//   C1  provenance: domain, frozen parameters, cell order, statuses;
//   C2  NOT RUN cells carry no statistic, no selection and no admission rows;
//   C3  tuning: the configuration set (derived here from SPEC §3, not from the library), phase-1 coverage, phase-1 means,
//       pruning (two best always kept; others within 3 x the best), phase-2 coverage, tuning means, the two carried;
//   C4  admission rows: arms, labels (all, numeric order), episodes, metric range, oracle success;
//   C5  statistics: means, R and S, bootstrap percentile and BCa lower bounds (own bootstrap, own normal functions),
//       T1-T3 and every verdict;
//   C6  the statement, character for character;
//   C7  integrity: SPEC.sha256, the pins, the result's SHA-256;
//   R   reproduction spot-check: a few runs re-executed with the pinned code (reproduction, not independence);
//   P   the prediction "KNOW of a STOP configuration = ORACLE per label" (reported, not a validity condition).
// Imports from the repository: only the random-number primitives (needed to reproduce the frozen bootstrap stream) and,
// for R only, the pinned runner.
//   node experiments/m17_admission/results/check/verify_m17.mjs                       the official result
//   node experiments/m17_admission/results/check/verify_m17.mjs --rehearsal <file>    a smoke result (rehearsal)
// ==========================================================
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { makeStream, randInt } from '../../../../cognitive/testbed/rng.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const M17DIR = path.resolve(HERE, '..', '..');
const argi = process.argv.indexOf('--rehearsal');
const REHEARSAL = argi >= 0;
const FILE = REHEARSAL ? process.argv[argi + 1] : path.join(M17DIR, 'results', 'm17_result.json');
const NO_REPRO = process.argv.includes('--no-repro');
const r = JSON.parse(fs.readFileSync(FILE, 'utf8'));

// ---- the frozen values (SPEC §§2-5), stated here independently ----
const FROZEN = { T1: 0.99, T2: 0.25, T3: 0.5, B: 10000, alpha: 0.0125, tune: 40, pruneAfter: 10, factor: 3, carried: 2, admit: 160, budgets: { ND: 6, NS: 8, LD: 16, LS: 18 } };
const SIZES = REHEARSAL ? { tune: 3, pruneAfter: 2, admit: 4 } : { tune: FROZEN.tune, pruneAfter: FROZEN.pruneAfter, admit: FROZEN.admit };
const LBL = REHEARSAL
  ? { tune: (i) => `m17adm|smoke|${i}`, admit: (i) => `m17adm|smoke|${1000 + i}` }
  : { tune: (i) => `m17adm|tune|${i}`, admit: (i) => `m17adm|admit|${i}` };
const CELLS = { ND: { N: 24, p: 1 }, NS: { N: 24, p: 0.75 }, LD: { N: 96, p: 1 }, LS: { N: 96, p: 0.75 } };
const ORDER = ['ND', 'NS', 'LD', 'LS'];
const ceilingOf = (p) => 50 * (4 / p);

const checks = [];
const check = (id, ok, detail = '') => { checks.push({ id, ok: !!ok, detail }); if (!ok) console.log(`FAIL  ${id}${detail ? `: ${detail}` : ''}`); };
const notes = [];

// ---- C1 provenance ----
check('C1 domain', r.domain === (REHEARSAL ? 'smoke' : 'm17'), r.domain);
const M = r.parameters && r.parameters.M17;
check('C1 thresholds', M && M.thresholds && M.thresholds.T1 === FROZEN.T1 && M.thresholds.T2 === FROZEN.T2 && M.thresholds.T3 === FROZEN.T3, JSON.stringify(M && M.thresholds));
check('C1 bootstrap and level', M && M.bootstrap === FROZEN.B && M.alphaOneSided === FROZEN.alpha);
check('C1 procedure constants', M && M.tuneLabels === FROZEN.tune && M.pruneAfter === FROZEN.pruneAfter && M.pruneFactor === FROZEN.factor && M.carried === FROZEN.carried && M.admitLabels === FROZEN.admit);
check('C1 budgets', M && ORDER.every((c) => M.budgetsHours[c] === FROZEN.budgets[c]));
const cellNames = r.cells.map((c) => c.cell);
check('C1 cell order', REHEARSAL ? cellNames.every((c, i) => i === 0 || ORDER.indexOf(cellNames[i - 1]) < ORDER.indexOf(c)) : JSON.stringify(cellNames) === JSON.stringify(ORDER), cellNames.join(','));
check('C1 statuses', r.cells.every((c) => c.status === 'COMPLETED' || c.status === 'NOT RUN'));

// ---- C3 helpers: the configuration set, derived from SPEC §3 ----
function expectedConfigs(cell) {
  const det = CELLS[cell].p === 1;
  const rules = ['NEWEST', 'WINDOW_w2', 'WINDOW_w3', 'WINDOW_w4', 'FREQ', 'M15'];
  const bases = [...(det ? [] : ['MBVI3']), 'ADOPTED', ...rules.flatMap((x) => [`${x}/FIRST`, `${x}/ALL`])];
  const mods = det ? ['', '+STOP'] : ['', '+STOP', '+PERSIST', '+STOP+PERSIST'];
  return bases.flatMap((b) => mods.map((m) => b + m));
}
const meanOfRows = (rows) => rows.reduce((s, x) => s + x.metric, 0) / rows.length;
const idxOf = (l) => Number(l.slice(l.lastIndexOf('|') + 1));

// ---- C5 helpers: own normal functions (series / continued fraction; Newton for the inverse) ----
function erfc(x) {
  if (x < 0) return 2 - erfc(-x);
  if (x < 3) {                                   // series for erf
    let term = x, sum = x, n = 0;
    while (Math.abs(term) > 1e-17 * Math.abs(sum)) { n++; term *= (-x * x) / n; sum += term / (2 * n + 1); }
    return 1 - (2 / Math.sqrt(Math.PI)) * sum;
  }
  let f = 0;                                     // continued fraction for erfc (Lentz, backwards)
  for (let k = 60; k >= 1; k--) f = (k / 2) / (x + f);
  return Math.exp(-x * x) / Math.sqrt(Math.PI) / (x + f);
}
const Phi = (z) => 0.5 * erfc(-z / Math.SQRT2);
function PhiInv(p) {
  let z = 0;
  for (let i = 0; i < 100; i++) { const step = (Phi(z) - p) / (Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI)); z -= step; if (Math.abs(step) < 1e-13) break; }
  return z;
}
const sumIdx = (col, idx) => { let s = 0; for (const i of idx) s += col[i]; return s; };
const fR = ([b, o], idx) => { const so = sumIdx(o, idx); return (sumIdx(b, idx) - so) / so; };
const fS = ([b, o, k], idx) => { const sb = sumIdx(b, idx), so = sumIdx(o, idx); return sb - so > 0 ? (sb - sumIdx(k, idx)) / (sb - so) : 0; };
function bound(cols, f, tag) {
  const n = cols[0].length, all = [...Array(n).keys()];
  const est = f(cols, all);
  const rnd = makeStream(tag);
  const bs = [];
  for (let b = 0; b < FROZEN.B; b++) { const idx = []; for (let i = 0; i < n; i++) idx.push(randInt(n, rnd)); bs.push(f(cols, idx)); }
  const s = [...bs].sort((x, y) => x - y);
  const pct = s[Math.round(FROZEN.alpha * FROZEN.B) - 1];
  if (s[0] === s[FROZEN.B - 1]) return { est, pct, bca: pct, lower: Math.min(pct, est), degenerate: true };
  const below = bs.filter((x) => x < est).length;
  const z0 = PhiInv(Math.min(1 - 0.5 / FROZEN.B, Math.max(0.5 / FROZEN.B, below / FROZEN.B)));
  const jack = all.map((i) => f(cols, all.filter((j) => j !== i)));
  const jm = jack.reduce((a, b) => a + b, 0) / n;
  const num = jack.reduce((acc, x) => acc + (jm - x) ** 3, 0), den = 6 * jack.reduce((acc, x) => acc + (jm - x) ** 2, 0) ** 1.5;
  const a = den > 0 ? num / den : 0;
  const za = PhiInv(FROZEN.alpha);
  const a1 = Phi(z0 + (z0 + za) / (1 - a * (z0 + za)));
  const pos = a1 * FROZEN.B;
  const k = Math.min(FROZEN.B - 1, Math.max(0, Math.floor(pos + 1e-9) - 1));
  const nearBoundary = Math.abs(pos - Math.round(pos)) < 1e-3;     // the run's normal CDF is accurate to ~1.5e-7
  return { est, pct, bca: s[k], lower: Math.min(pct, s[k]), degenerate: false, z0, a, nearBoundary, neighbours: [s[Math.max(0, k - 1)], s[Math.min(FROZEN.B - 1, k + 1)]] };
}
const same = (x, y) => x === y || (Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= 1e-12 * Math.max(1, Math.abs(x)));

// ---- per cell ----
const reproduced = [];
for (const c of r.cells) {
  const cell = c.cell;
  if (c.status === 'NOT RUN') {
    check(`C2 ${cell} NOT RUN carries no statistic`, !('admission' in c) && !('admissionRows' in c) && !('carried' in c) && !('tuning' in c) && !('tuningRows' in c), Object.keys(c).join(','));
    check(`C2 ${cell} NOT RUN records why`, c.incomplete && typeof c.incomplete.stage === 'string' && Number.isInteger(c.incomplete.runs));
    reproduced.push({ cell, status: 'NOT RUN' });
    continue;
  }
  // C3 tuning
  const exp = expectedConfigs(cell);
  const rows = c.tuningRows || [];
  const tuneLabels = [...Array(SIZES.tune).keys()].map(LBL.tune);
  const ph1Labels = tuneLabels.slice(0, SIZES.pruneAfter), ph2Labels = tuneLabels.slice(SIZES.pruneAfter);
  const byCfg = new Map(exp.map((n) => [n, rows.filter((x) => x.config === n)]));
  check(`C3 ${cell} configuration set`, new Set(rows.map((x) => x.config)).size === exp.length && rows.every((x) => exp.includes(x.config)), `${new Set(rows.map((x) => x.config)).size} of ${exp.length}`);
  check(`C3 ${cell} phase-1 coverage`, exp.every((n) => ph1Labels.every((l) => byCfg.get(n).filter((x) => x.label === l).length === 1)));
  const m1 = Object.fromEntries(exp.map((n) => [n, meanOfRows(byCfg.get(n).filter((x) => ph1Labels.includes(x.label) && !x.excluded).sort((a, b) => idxOf(a.label) - idxOf(b.label)))]));
  check(`C3 ${cell} phase-1 means`, exp.every((n) => same(m1[n], c.tuningPhase1[n])));
  const best = Math.min(...Object.values(m1));
  const two = [...exp].sort((a, b) => m1[a] - m1[b] || (a < b ? -1 : 1)).slice(0, FROZEN.carried);
  const kept = exp.filter((n) => two.includes(n) || m1[n] <= FROZEN.factor * best);
  check(`C3 ${cell} pruning`, JSON.stringify([...c.pruned].sort()) === JSON.stringify(exp.filter((n) => !kept.includes(n)).sort()), `${c.pruned.length} pruned`);
  check(`C3 ${cell} phase-2 coverage`, kept.every((n) => ph2Labels.every((l) => byCfg.get(n).filter((x) => x.label === l).length === 1)) && exp.filter((n) => !kept.includes(n)).every((n) => byCfg.get(n).every((x) => ph1Labels.includes(x.label))));
  const tmean = Object.fromEntries(kept.map((n) => [n, meanOfRows(byCfg.get(n).filter((x) => !x.excluded).sort((a, b) => idxOf(a.label) - idxOf(b.label)))]));
  check(`C3 ${cell} tuning means`, kept.every((n) => same(tmean[n], c.tuning[n])) && Object.keys(c.tuning).length === kept.length);
  const carried = [...kept].sort((a, b) => tmean[a] - tmean[b] || (a < b ? -1 : 1)).slice(0, FROZEN.carried);
  check(`C3 ${cell} carried`, JSON.stringify(carried) === JSON.stringify(c.carried), `${carried.join(' & ')} vs ${(c.carried || []).join(' & ')}`);

  // C4 admission rows
  const arms = [...carried, ...carried.map((n) => `KNOW(${n})`), 'ORACLE'];
  const admitLabels = [...Array(SIZES.admit).keys()].map(LBL.admit);
  check(`C4 ${cell} arms`, JSON.stringify(Object.keys(c.admissionRows).sort()) === JSON.stringify([...arms].sort()));
  const ceiling = ceilingOf(CELLS[cell].p);
  for (const a of arms) {
    const rs = c.admissionRows[a] || [];
    check(`C4 ${cell} ${a} labels`, JSON.stringify(rs.map((x) => x.label)) === JSON.stringify(admitLabels), `${rs.length} rows`);
    check(`C4 ${cell} ${a} rows well-formed`, rs.every((x) => x.excluded || (x.episodes === 96 && x.metric >= 0 && x.metric <= ceiling + 1e-9 && x.successEval >= 0 && x.successEval <= 1 && x.config === a)));
  }
  const live = admitLabels.filter((l) => arms.every((a) => (c.admissionRows[a] || []).some((x) => x.label === l && !x.excluded)));
  const col = (a) => live.map((l) => c.admissionRows[a].find((x) => x.label === l).metric);
  const O = c.admissionRows.ORACLE.filter((x) => !x.excluded);
  const success = O.reduce((s, x) => s + x.successEval * x.episodes, 0) / O.reduce((s, x) => s + x.episodes, 0);
  const t1 = success >= FROZEN.T1;
  check(`C5 ${cell} oracle success`, same(success, c.admission.oracleSuccess) && t1 === c.admission.T1, `${success}`);

  // C5 statistics
  const verdictParts = [];
  for (const [j, n] of carried.entries()) {
    const st = c.admission.carried[j];
    check(`C5 ${cell} ${n} identity`, st && st.name === n && st.n === live.length);
    const B = col(n), Oc = col('ORACLE'), K = col(`KNOW(${n})`);
    const mean = (x) => x.reduce((a, b) => a + b, 0) / x.length;
    check(`C5 ${cell} ${n} means`, same(mean(B), st.means.B) && same(mean(Oc), st.means.O) && same(mean(K), st.means.K));
    const R = bound([B, Oc], fR, `m17adm|stats|${cell}|${n}|R`);
    const S = bound([B, Oc, K], fS, `m17adm|stats|${cell}|${n}|S`);
    for (const [nm, mine, theirs] of [['R', R, st.R], ['S', S, st.S]]) {
      check(`C5 ${cell} ${n} ${nm} estimate`, same(mine.est, theirs.estimate));
      check(`C5 ${cell} ${n} ${nm} percentile bound`, same(mine.pct, theirs.percentile), `${mine.pct} vs ${theirs.percentile}`);
      check(`C5 ${cell} ${n} ${nm} degenerate flag`, mine.degenerate === theirs.degenerate);
      if (!mine.degenerate) {
        check(`C5 ${cell} ${n} ${nm} z0 and acceleration`, Math.abs(mine.z0 - theirs.z0) < 1e-6 && same(mine.a, theirs.acc));
        const bcaOk = same(mine.bca, theirs.bca) || (mine.nearBoundary && mine.neighbours.some((v) => same(v, theirs.bca)));
        if (!same(mine.bca, theirs.bca) && bcaOk) notes.push(`${cell} ${n} ${nm}: BCa index differs by one at a numerical boundary (accepted)`);
        check(`C5 ${cell} ${n} ${nm} BCa bound`, bcaOk, `${mine.bca} vs ${theirs.bca}`);
      }
      check(`C5 ${cell} ${n} ${nm} lower bound used`, same(theirs.lower, Math.min(theirs.percentile, theirs.bca)));
    }
    const t2 = st.R.lower >= FROZEN.T2, t3 = st.S.lower >= FROZEN.T3;
    check(`C5 ${cell} ${n} T2 and T3`, t2 === st.T2 && t3 === st.T3 && (Math.min(R.pct, R.bca) >= FROZEN.T2) === t2 && (Math.min(S.pct, S.bca) >= FROZEN.T3) === t3);
    verdictParts.push(t2 && t3);
    // P: the prediction for STOP configurations (reported)
    if (n.includes('+STOP')) {
      const mism = live.filter((l) => c.admissionRows[`KNOW(${n})`].find((x) => x.label === l).metric !== c.admissionRows.ORACLE.find((x) => x.label === l).metric).length;
      notes.push(`P ${cell}: KNOW(${n}) equals ORACLE in ${live.length - mism} of ${live.length} admission labels`);
    }
  }
  const verdict = t1 && verdictParts.length === FROZEN.carried && verdictParts.every(Boolean) ? 'ADMITTED' : 'NOT ADMITTED';
  check(`C5 ${cell} verdict`, verdict === c.admission.verdict, `${verdict} vs ${c.admission.verdict}`);
  reproduced.push({ cell, status: 'COMPLETED', verdict, carried, R: carried.map((_, j) => c.admission.carried[j].R.lower), S: carried.map((_, j) => c.admission.carried[j].S.lower) });
}

// ---- C6 statement ----
const parts = reproduced.map((x) => `${x.cell} ${x.status === 'COMPLETED' ? x.verdict : 'NOT RUN (incomplete; not analysed)'}`);
const adm = reproduced.filter((x) => x.verdict === 'ADMITTED').map((x) => x.cell);
const statement = `${adm.length ? `ADMITTED: ${adm.join(', ')}` : 'NO COMPLETED CELL ADMITTED'} — ${parts.join('; ')}`;
check('C6 statement', statement === r.statement, `\n  mine:   ${statement}\n  stored: ${r.statement}`);

// ---- C7 integrity ----
const spec = spawnSync('sha256sum', ['-c', 'SPEC.sha256'], { cwd: M17DIR, encoding: 'utf8' });
check('C7 SPEC.sha256', spec.status === 0, spec.stdout.trim().replace(/\n/g, '; '));
const pins = spawnSync(process.execPath, [path.join(M17DIR, 'pins.mjs'), '--check'], { encoding: 'utf8' });
check('C7 pins', pins.status === 0, pins.stdout.trim());
const resultSha = crypto.createHash('sha256').update(fs.readFileSync(FILE)).digest('hex');

// ---- R reproduction spot-check (pinned code; reproduction, not independence) ----
if (!NO_REPRO) {
  const { runConfig, configsFor, knowOf, ORACLE } = await import('../../m17_lib.mjs');
  for (const c of r.cells.filter((x) => x.status === 'COMPLETED')) {
    const all = configsFor(c.cell);
    const cfgOf = (name) => name === 'ORACLE' ? ORACLE : name.startsWith('KNOW(') ? knowOf(all.find((x) => x.name === name.slice(5, -1))) : all.find((x) => x.name === name);
    const labs = CELLS[c.cell].N === 24 ? [LBL.admit(0), LBL.admit(SIZES.admit - 1)] : [LBL.admit(0)];
    const jobs = [...Object.keys(c.admissionRows).flatMap((a) => labs.map((l) => [a, l, c.admissionRows[a].find((x) => x.label === l)])),
      ...c.carried.map((a) => [a, LBL.tune(0), c.tuningRows.find((x) => x.config === a && x.label === LBL.tune(0))])];
    let okN = 0;
    for (const [a, l, stored] of jobs) {
      const again = runConfig(l, c.cell, cfgOf(a));
      const ok = stored && same(again.metric, stored.metric) && again.cappedEval === stored.cappedEval && same(again.successEval, stored.successEval);
      if (ok) okN++; else console.log(`  R mismatch ${c.cell} ${a} ${l}`);
    }
    check(`R ${c.cell} reproduction`, okN === jobs.length, `${okN} of ${jobs.length} runs reproduced exactly`);
  }
}

// ---- report ----
const failed = checks.filter((x) => !x.ok);
console.log(`M17 independent check${REHEARSAL ? ' (REHEARSAL on a smoke result)' : ''}: ${checks.length - failed.length}/${checks.length} checks pass`);
console.log(`result ${path.basename(FILE)} SHA-256 ${resultSha}`);
for (const x of reproduced) console.log(`  ${x.cell}: ${x.status === 'COMPLETED' ? `${x.verdict}; carried ${x.carried.join(' & ')}; lower bounds R ${x.R.map((v) => v.toFixed(4)).join(' / ')}, S ${x.S.map((v) => v.toFixed(4)).join(' / ')}` : 'NOT RUN'}`);
for (const n of notes) console.log(`  note: ${n}`);
console.log(`  statement: ${statement}`);
process.exit(failed.length ? 1 : 0);
