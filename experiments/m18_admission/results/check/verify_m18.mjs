// ==========================================================
// M18 independent check, written after the freeze (cb39779) and before the run.
// ==========================================================
// Recomputes, from the stored result alone and with its own code, everything the reading depends on:
//   C1  provenance: domain, the frozen constants (SPEC §§4-5), cell order AL24 then AL96, statuses;
//   C2  NOT RUN cells carry no statistic, no selection and no admission rows, and record why;
//   C3  tuning: the configuration set (derived here from SPEC §3, not from the library), row form, phase-1 coverage and
//       means, pruning (the two best always kept; others within 3 x the best), phase-2 coverage, tuning means, the two
//       carried (ties by name);
//   C4  admission rows: the five arms, every label in numeric order, 96 episodes, metric in [4, 200] (4 is the unique
//       shortest route, 200 the ceiling), raw mean >= metric, success in [0, 1];
//   C5  statistics: means, R and S, bootstrap percentile and BCa lower bounds at one-sided 97.5% (own bootstrap over the
//       frozen stream tags, own normal functions), T1-T3 and every verdict;
//   C6  the statement, character for character;
//   C7  integrity: SPEC.sha256 (own hashing), the pins, the result's SHA-256;
//   R   reproduction spot-check: a few runs re-executed with the pinned code (reproduction, not independence);
//   P   SPEC §7's construction predictions on admission labels (reported, not validity conditions): ORACLE = 4 steps,
//       no change declared and no archive opened.
// Imports from the repository: only the random-number primitives (needed to reproduce the frozen bootstrap streams)
// and, for R only, the pinned library.
//   node experiments/m18_admission/results/check/verify_m18.mjs                                   the official result
//   node experiments/m18_admission/results/check/verify_m18.mjs --rehearsal <file> [--no-repro]   a smoke result
// ==========================================================
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { makeStream, randInt } from '../../../../cognitive/testbed/rng.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const M18DIR = path.resolve(HERE, '..', '..');
const argi = process.argv.indexOf('--rehearsal');
const REHEARSAL = argi >= 0;
const FILE = REHEARSAL ? process.argv[argi + 1] : path.join(M18DIR, 'results', 'm18_result.json');
const NO_REPRO = process.argv.includes('--no-repro');
const r = JSON.parse(fs.readFileSync(FILE, 'utf8'));

// ---- the frozen values (SPEC §§2-5), stated here independently ----
const FROZEN = { T1: 0.99, T2: 0.25, T3: 0.5, B: 10000, alpha: 0.025, tune: 40, pruneAfter: 10, factor: 3, carried: 2, admit: 160, workers: 6, budgets: { AL24: 8, AL96: 48 } };
const SIZES = REHEARSAL ? { tune: 3, pruneAfter: 2, admit: 4 } : { tune: FROZEN.tune, pruneAfter: FROZEN.pruneAfter, admit: FROZEN.admit };
const LBL = REHEARSAL
  ? { tune: (i) => `m18adm|smoke|${i}`, admit: (i) => `m18adm|smoke|${1000 + i}` }
  : { tune: (i) => `m18adm|tune|${i}`, admit: (i) => `m18adm|admit|${i}` };
const ORDER = ['AL24', 'AL96'];
const EPISODES = 96, FLOOR = 4, CEILING = 200;

const checks = [];
const check = (id, ok, detail = '') => { checks.push({ id, ok: !!ok, detail }); if (!ok) console.log(`FAIL  ${id}${detail ? `: ${detail}` : ''}`); };
const notes = [];
const same = (x, y) => x === y || (Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= 1e-12 * Math.max(1, Math.abs(x)));
const idxOf = (l) => Number(l.slice(l.lastIndexOf('|') + 1));
const byIdx = (a, b) => idxOf(a.label) - idxOf(b.label);
const meanOf = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;

// ---- C1 provenance ----
check('C1 domain', r.domain === (REHEARSAL ? 'smoke' : 'm18') && r.m18 === true, `${r.domain}`);
const M = r.parameters && r.parameters.M18;
check('C1 thresholds', M && M.thresholds && M.thresholds.T1 === FROZEN.T1 && M.thresholds.T2 === FROZEN.T2 && M.thresholds.T3 === FROZEN.T3, JSON.stringify(M && M.thresholds));
check('C1 bootstrap and level', M && M.bootstrap === FROZEN.B && M.alphaOneSided === FROZEN.alpha, `${M && M.bootstrap}, ${M && M.alphaOneSided}`);
check('C1 procedure constants', M && M.tuneLabels === FROZEN.tune && M.pruneAfter === FROZEN.pruneAfter && M.pruneFactor === FROZEN.factor && M.carried === FROZEN.carried && M.admitLabels === FROZEN.admit && M.workers === FROZEN.workers);
check('C1 budgets', M && M.budgetsHours && ORDER.every((c) => M.budgetsHours[c] === FROZEN.budgets[c]) && Object.keys(M.budgetsHours).length === ORDER.length);
const P = r.parameters && r.parameters.P;
check('C1 sizes used', P && P.tune === SIZES.tune && P.pruneAfter === SIZES.pruneAfter && P.admit === SIZES.admit && (REHEARSAL || ORDER.every((c) => P.budgetsHours[c] === FROZEN.budgets[c])));
const cellNames = r.cells.map((c) => c.cell);
check('C1 cell order', REHEARSAL
  ? cellNames.length >= 1 && cellNames.every((c, i) => ORDER.includes(c) && (i === 0 || ORDER.indexOf(cellNames[i - 1]) < ORDER.indexOf(c)))
  : JSON.stringify(cellNames) === JSON.stringify(ORDER), cellNames.join(','));
check('C1 cells recorded as run', JSON.stringify(r.parameters && r.parameters.cells) === JSON.stringify(cellNames));
check('C1 statuses', r.cells.every((c) => c.status === 'COMPLETED' || c.status === 'NOT RUN'));

// ---- C3 helpers: the configuration set, derived from SPEC §3 ----
const KEYS = ['H0', 'H1', 'H2', 'H3'];
const MODS = ['', '+STOP', '+REPLAY1', '+REPLAY2', '+REPLAY3'];
const CONFIGS = KEYS.flatMap((k) => MODS.map((m) => k + m));
const idName = (n) => `IDENTITY(${n})`;

// ---- C5 helpers: own normal functions (series / continued fraction; Newton for the inverse) ----
function erfc(x) {
  if (x < 0) return 2 - erfc(-x);
  if (x < 3) {
    let term = x, sum = x, n = 0;
    while (Math.abs(term) > 1e-17 * Math.abs(sum)) { n++; term *= (-x * x) / n; sum += term / (2 * n + 1); }
    return 1 - (2 / Math.sqrt(Math.PI)) * sum;
  }
  let f = 0;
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
  const kPct = Math.round(FROZEN.alpha * FROZEN.B) - 1;            // 249
  const pct = s[kPct];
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
check('C5 percentile index', Math.round(FROZEN.alpha * FROZEN.B) - 1 === 249);

// ---- per cell ----
const reproduced = [];
let excludedTotal = 0;
for (const c of r.cells) {
  const cell = c.cell;
  if (c.status === 'NOT RUN') {
    check(`C2 ${cell} NOT RUN carries no statistic`, !['admission', 'admissionRows', 'carried', 'tuning', 'tuningRows', 'minutes'].some((k) => k in c), Object.keys(c).join(','));
    check(`C2 ${cell} NOT RUN records why`, c.incomplete && ['tuning-1', 'tuning-2', 'admission'].includes(c.incomplete.stage) && Number.isInteger(c.incomplete.runs));
    reproduced.push({ cell, status: 'NOT RUN' });
    continue;
  }
  check(`C2 ${cell} COMPLETED is complete`, !('incomplete' in c) && Number.isFinite(c.minutes));
  // C3 tuning
  const rows = c.tuningRows || [];
  const tuneLabels = [...Array(SIZES.tune).keys()].map(LBL.tune);
  const ph1 = tuneLabels.slice(0, SIZES.pruneAfter), ph2 = tuneLabels.slice(SIZES.pruneAfter);
  const byCfg = new Map(CONFIGS.map((n) => [n, rows.filter((x) => x.config === n)]));
  check(`C3 ${cell} configuration set`, new Set(rows.map((x) => x.config)).size === CONFIGS.length && rows.every((x) => CONFIGS.includes(x.config)), `${new Set(rows.map((x) => x.config)).size} of ${CONFIGS.length}`);
  check(`C3 ${cell} tuning rows well-formed`, rows.every((x) => tuneLabels.includes(x.label) && (x.excluded || (x.episodes === EPISODES && x.metric >= FLOOR - 1e-9 && x.metric <= CEILING + 1e-9 && x.rawMean >= x.metric - 1e-9))));
  check(`C3 ${cell} phase-1 coverage`, CONFIGS.every((n) => ph1.every((l) => byCfg.get(n).filter((x) => x.label === l).length === 1)));
  const live = (xs) => xs.filter((x) => !x.excluded).sort(byIdx).map((x) => x.metric);
  const m1 = Object.fromEntries(CONFIGS.map((n) => [n, meanOf(live(byCfg.get(n).filter((x) => ph1.includes(x.label))))]));
  check(`C3 ${cell} phase-1 means`, c.tuningPhase1 && CONFIGS.every((n) => same(m1[n], c.tuningPhase1[n])) && Object.keys(c.tuningPhase1).length === CONFIGS.length);
  const best = Math.min(...Object.values(m1));
  const two = [...CONFIGS].sort((a, b) => m1[a] - m1[b] || (a < b ? -1 : 1)).slice(0, FROZEN.carried);
  const kept = CONFIGS.filter((n) => two.includes(n) || m1[n] <= FROZEN.factor * best);
  check(`C3 ${cell} pruning`, JSON.stringify([...(c.pruned || [])].sort()) === JSON.stringify(CONFIGS.filter((n) => !kept.includes(n)).sort()), `${(c.pruned || []).length} pruned, expected ${CONFIGS.length - kept.length}`);
  check(`C3 ${cell} phase-2 coverage`, kept.every((n) => ph2.every((l) => byCfg.get(n).filter((x) => x.label === l).length === 1)) && CONFIGS.filter((n) => !kept.includes(n)).every((n) => byCfg.get(n).every((x) => ph1.includes(x.label))));
  const tmean = Object.fromEntries(kept.map((n) => [n, meanOf(live(byCfg.get(n)))]));
  check(`C3 ${cell} tuning means`, c.tuning && kept.every((n) => same(tmean[n], c.tuning[n])) && Object.keys(c.tuning).length === kept.length);
  const carried = [...kept].sort((a, b) => tmean[a] - tmean[b] || (a < b ? -1 : 1)).slice(0, FROZEN.carried);
  check(`C3 ${cell} carried`, JSON.stringify(carried) === JSON.stringify(c.carried), `${carried.join(' & ')} vs ${(c.carried || []).join(' & ')}`);

  // C4 admission rows
  const arms = [...carried, ...carried.map(idName), 'ORACLE'];
  const admitLabels = [...Array(SIZES.admit).keys()].map(LBL.admit);
  const AR = c.admissionRows || {};
  check(`C4 ${cell} arms`, JSON.stringify(Object.keys(AR).sort()) === JSON.stringify([...arms].sort()), Object.keys(AR).join(','));
  for (const a of arms) {
    const rs = AR[a] || [];
    check(`C4 ${cell} ${a} labels`, JSON.stringify(rs.map((x) => x.label)) === JSON.stringify(admitLabels), `${rs.length} rows`);
    check(`C4 ${cell} ${a} rows well-formed`, rs.every((x) => x.config === a && (x.excluded || (x.episodes === EPISODES && x.metric >= FLOOR - 1e-9 && x.metric <= CEILING + 1e-9 && x.rawMean >= x.metric - 1e-9 && x.successEval >= 0 && x.successEval <= 1))));
  }
  const liveLabels = admitLabels.filter((l) => arms.every((a) => (AR[a] || []).some((x) => x.label === l && !x.excluded)));
  excludedTotal += admitLabels.length - liveLabels.length;
  const col = (a) => liveLabels.map((l) => AR[a].find((x) => x.label === l).metric);
  const O = (AR.ORACLE || []).filter((x) => !x.excluded);
  const success = O.reduce((s, x) => s + x.successEval * x.episodes, 0) / O.reduce((s, x) => s + x.episodes, 0);
  const t1 = success >= FROZEN.T1;
  const ad = c.admission || {};
  check(`C5 ${cell} oracle success and T1`, same(success, ad.oracleSuccess) && t1 === ad.T1, `${success}`);
  check(`C5 ${cell} two carried statistics`, Array.isArray(ad.carried) && ad.carried.length === FROZEN.carried);

  // C5 statistics
  const passes = [];
  for (const [j, n] of carried.entries()) {
    const st = (ad.carried || [])[j] || {};
    check(`C5 ${cell} ${n} identity`, st.name === n && st.n === liveLabels.length, `${st.name} n ${st.n}`);
    const B = col(n), Oc = col('ORACLE'), K = col(idName(n));
    check(`C5 ${cell} ${n} means`, st.means && same(meanOf(B), st.means.B) && same(meanOf(Oc), st.means.O) && same(meanOf(K), st.means.K));
    const R = bound([B, Oc], fR, `m18adm|stats|${cell}|${n}|R`);
    const S = bound([B, Oc, K], fS, `m18adm|stats|${cell}|${n}|S`);
    for (const [nm, mine, theirs] of [['R', R, st.R || {}], ['S', S, st.S || {}]]) {
      check(`C5 ${cell} ${n} ${nm} estimate`, same(mine.est, theirs.estimate), `${mine.est} vs ${theirs.estimate}`);
      check(`C5 ${cell} ${n} ${nm} percentile bound`, same(mine.pct, theirs.percentile), `${mine.pct} vs ${theirs.percentile}`);
      check(`C5 ${cell} ${n} ${nm} degenerate flag`, mine.degenerate === theirs.degenerate);
      if (!mine.degenerate) {
        check(`C5 ${cell} ${n} ${nm} z0 and acceleration`, Math.abs(mine.z0 - theirs.z0) < 1e-6 && same(mine.a, theirs.acc));
        const bcaOk = same(mine.bca, theirs.bca) || (mine.nearBoundary && mine.neighbours.some((v) => same(v, theirs.bca)));
        if (!same(mine.bca, theirs.bca) && bcaOk) notes.push(`${cell} ${n} ${nm}: BCa index differs by one at a numerical boundary (accepted)`);
        check(`C5 ${cell} ${n} ${nm} BCa bound`, bcaOk, `${mine.bca} vs ${theirs.bca}`);
      }
      // SPEC §5: the smaller of the percentile and BCa bounds; for a degenerate bootstrap, min(percentile, estimate)
      const rule = mine.degenerate ? Math.min(theirs.percentile, theirs.estimate) : Math.min(theirs.percentile, theirs.bca);
      check(`C5 ${cell} ${n} ${nm} lower bound used`, same(theirs.lower, rule) && same(theirs.lower, mine.degenerate ? mine.lower : Math.min(mine.pct, theirs.bca)), `${theirs.lower}`);
    }
    const t2 = st.R && st.R.lower >= FROZEN.T2, t3 = st.S && st.S.lower >= FROZEN.T3;
    check(`C5 ${cell} ${n} T2 and T3`, t2 === st.T2 && t3 === st.T3 && (R.lower >= FROZEN.T2) === t2 && (S.lower >= FROZEN.T3) === t3, `T2 ${t2} T3 ${t3}`);
    passes.push(!!(t2 && t3));
  }
  const verdict = t1 && passes.length === FROZEN.carried && passes.every(Boolean) ? 'ADMITTED' : 'NOT ADMITTED';
  check(`C5 ${cell} verdict`, verdict === ad.verdict && ad.cell === cell, `${verdict} vs ${ad.verdict}`);
  reproduced.push({ cell, status: 'COMPLETED', verdict, carried, R: (ad.carried || []).map((x) => x.R && x.R.lower), S: (ad.carried || []).map((x) => x.S && x.S.lower), n: liveLabels.length });

  // P: construction predictions on admission labels (reported only)
  const oracleAt4 = O.filter((x) => x.metric === FLOOR).length;
  notes.push(`P ${cell}: ORACLE took 4 steps per episode in ${oracleAt4} of ${O.length} admission labels`);
  const agentRows = arms.filter((a) => a !== 'ORACLE').flatMap((a) => (AR[a] || []).filter((x) => !x.excluded));
  const quiet = agentRows.filter((x) => x.diag && x.diag.changesDown === 0 && x.diag.archives === 0).length;
  notes.push(`P ${cell}: no change declared and no archive opened in ${quiet} of ${agentRows.length} agent admission rows`);
}
notes.push(`excluded admission labels: ${excludedTotal}`);

// ---- C6 statement ----
const parts = reproduced.map((x) => `${x.cell} ${x.status === 'COMPLETED' ? x.verdict : 'NOT RUN (incomplete; not analysed)'}`);
const adm = reproduced.filter((x) => x.verdict === 'ADMITTED').map((x) => x.cell);
const statement = `${adm.length ? `ADMITTED: ${adm.join(', ')}` : 'NO COMPLETED CELL ADMITTED'} — ${parts.join('; ')}`;
check('C6 statement', statement === r.statement, `\n  mine:   ${statement}\n  stored: ${r.statement}`);

// ---- C7 integrity (own hashing of SPEC.sha256's entries; the pins through pins.mjs) ----
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const specLines = fs.readFileSync(path.join(M18DIR, 'SPEC.sha256'), 'utf8').split(/\r?\n/).filter((l) => l.trim());
const specOk = specLines.map((l) => { const m = l.trim().match(/^([0-9a-f]{64})\s+\*?(.+)$/); return m && fs.existsSync(path.join(M18DIR, m[2])) && sha(path.join(M18DIR, m[2])) === m[1] ? m[2] : null; });
check('C7 SPEC.sha256', specLines.length === 3 && specOk.every(Boolean) && ['SPEC.md', 'PINS.json', 'pins.mjs'].every((f) => specOk.includes(f)), specOk.join(', '));
check('C7 SPEC.md FROZEN', /^\*\*Status:\*\* FROZEN/m.test(fs.readFileSync(path.join(M18DIR, 'SPEC.md'), 'utf8')));
const pins = spawnSync(process.execPath, [path.join(M18DIR, 'pins.mjs'), '--check'], { encoding: 'utf8' });
check('C7 pins', pins.status === 0, pins.stdout.trim());
const gate = JSON.parse(fs.readFileSync(path.join(M18DIR, 'gate', 'gate_result.json'), 'utf8'));
check('C7 gate passed on these pins', gate.passed === true && gate.checks.length === 16 && gate.pinsSha256 === sha(path.join(M18DIR, 'PINS.json')));
const resultSha = sha(FILE);

// ---- R reproduction spot-check (pinned code; reproduction, not independence) ----
if (!NO_REPRO) {
  const { runConfigM18, configsM18, identityOf, ORACLE_M18 } = await import('../../m18_lib.mjs');
  const all = configsM18();
  const cfgOf = (name) => name === 'ORACLE' ? ORACLE_M18 : name.startsWith('IDENTITY(') ? identityOf(all.find((x) => x.name === name.slice(9, -1))) : all.find((x) => x.name === name);
  for (const c of r.cells.filter((x) => x.status === 'COMPLETED')) {
    const labs = c.cell === 'AL24' ? [LBL.admit(0), LBL.admit(SIZES.admit - 1)] : [LBL.admit(0)];
    const jobs = [...Object.keys(c.admissionRows).flatMap((a) => labs.map((l) => [a, l, c.admissionRows[a].find((x) => x.label === l)])),
      ...(c.cell === 'AL24' ? c.carried.map((a) => [a, LBL.tune(0), c.tuningRows.find((x) => x.config === a && x.label === LBL.tune(0))]) : [])];
    let okN = 0;
    for (const [a, l, stored] of jobs) {
      const again = runConfigM18(l, c.cell, cfgOf(a));
      const ok = stored && same(again.metric, stored.metric) && same(again.rawMean, stored.rawMean) && again.cappedEval === stored.cappedEval && same(again.successEval, stored.successEval);
      if (ok) okN++; else console.log(`  R mismatch ${c.cell} ${a} ${l}`);
    }
    check(`R ${c.cell} reproduction`, okN === jobs.length, `${okN} of ${jobs.length} runs reproduced exactly`);
  }
}

// ---- report ----
const failed = checks.filter((x) => !x.ok);
console.log(`M18 independent check${REHEARSAL ? ' (REHEARSAL on a smoke result)' : ''}: ${checks.length - failed.length}/${checks.length} checks pass`);
console.log(`result ${path.basename(FILE)} SHA-256 ${resultSha}`);
for (const x of reproduced) console.log(`  ${x.cell}: ${x.status === 'COMPLETED' ? `${x.verdict}; n ${x.n}; carried ${x.carried.join(' & ')}; lower bounds R ${x.R.map((v) => v.toFixed(4)).join(' / ')}, S ${x.S.map((v) => v.toFixed(4)).join(' / ')}` : 'NOT RUN'}`);
for (const n of notes) console.log(`  note: ${n}`);
console.log(`  statement: ${statement}`);
process.exit(failed.length ? 1 : 0);
