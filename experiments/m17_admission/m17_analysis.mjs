// ==========================================================
// M17 — statistics, admission criteria and the reading (EVALUATION code)
// ==========================================================
// For a cell and each carried configuration j, over the admission labels (numeric order; per-label metric rows):
//   R_j = (mean B_j - mean O) / mean O                       (relative headroom)
//   S_j = (mean B_j - mean K_j) / (mean B_j - mean O)        (share of the gap closed by KNOW; 0 when mean B_j <= mean O)
// Lower bounds: cluster bootstrap over labels, 10,000 resamples. The bound used is the SMALLER of the percentile bound
// (sorted[124], one-sided 98.75%) and the BCa bound at the same level (z0 from the bootstrap distribution, acceleration
// from the leave-one-label-out jackknife). Bonferroni over the four cells gives the 98.75% level.
// T1: the full oracle reaches the goal in >= 0.99 of evaluation episodes (pooled). ADMITTED: T1 and, for BOTH carried
// configurations, LB(R_j) >= 0.25 and LB(S_j) >= 0.50. Otherwise NOT ADMITTED.
// ==========================================================
import { makeStream, randInt } from '../../cognitive/testbed/rng.mjs';
import { M17 } from './m17_lib.mjs';

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Standard normal CDF (Abramowitz-Stegun 7.1.26 erf; |error| < 1.5e-7) and its inverse (Acklam; |rel. error| < 1.2e-9). */
export function normCdf(z) {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}
export function normInv(p) {
  if (!(p > 0 && p < 1)) throw new RangeError('normInv needs 0 < p < 1');
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.383577518672690e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425;
  if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - pl) { const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/**
 * Lower confidence bound of a statistic of per-label columns. stat(cols, idx) computes the statistic from the labels at
 * positions idx (with repetition). Returns { estimate, percentile, bca, lower, B, degenerate }.
 */
export function lowerBound(cols, stat, tag, { B = M17.bootstrap, alpha = M17.alphaOneSided } = {}) {
  const n = cols[0].length;
  const all = Array.from({ length: n }, (_, i) => i);
  const estimate = stat(cols, all);
  const rnd = makeStream(tag);
  const boots = new Array(B);
  for (let b = 0; b < B; b++) { const idx = new Array(n); for (let i = 0; i < n; i++) idx[i] = randInt(n, rnd); boots[b] = stat(cols, idx); }
  const sorted = [...boots].sort((x, y) => x - y);
  const percentile = sorted[Math.round(alpha * B) - 1];            // B = 10,000: sorted[124]
  if (sorted[0] === sorted[B - 1]) return { estimate, percentile, bca: percentile, lower: Math.min(percentile, estimate), B, degenerate: true };
  const below = boots.filter((x) => x < estimate).length;
  const z0 = normInv(Math.min(1 - 0.5 / B, Math.max(0.5 / B, below / B)));
  const jack = all.map((i) => stat(cols, all.filter((j) => j !== i)));
  const jm = mean(jack);
  const num = jack.reduce((s, x) => s + (jm - x) ** 3, 0), den = 6 * jack.reduce((s, x) => s + (jm - x) ** 2, 0) ** 1.5;
  const acc = den > 0 ? num / den : 0;
  const za = normInv(alpha);
  const a1 = normCdf(z0 + (z0 + za) / (1 - acc * (z0 + za)));
  const bca = sorted[Math.min(B - 1, Math.max(0, Math.floor(a1 * B + 1e-9) - 1))];   // same convention as the percentile
  return { estimate, percentile, bca, lower: Math.min(percentile, bca), B, degenerate: false, z0, acc };
}

const sumAt = (col, idx) => idx.reduce((s, i) => s + col[i], 0);
export const statR = ([b, o], idx) => { const so = sumAt(o, idx); return (sumAt(b, idx) - so) / so; };
export const statS = ([b, o, k], idx) => { const sb = sumAt(b, idx), so = sumAt(o, idx); return sb - so > 0 ? (sb - sumAt(k, idx)) / (sb - so) : 0; };

/** Align per-label records of several arms by label (numeric order, excluded labels dropped from every arm). */
export function align(arms) {
  const labels = [...new Set(Object.values(arms).flatMap((rows) => rows.filter((r) => !r.excluded).map((r) => r.label)))]
    .filter((l) => Object.values(arms).every((rows) => rows.some((r) => r.label === l && !r.excluded)))
    .sort((x, y) => Number(x.slice(x.lastIndexOf('|') + 1)) - Number(y.slice(y.lastIndexOf('|') + 1)));
  const col = (rows) => labels.map((l) => rows.find((r) => r.label === l).metric);
  return { labels, cols: Object.fromEntries(Object.entries(arms).map(([k, rows]) => [k, col(rows)])) };
}

/**
 * The admission criteria of one cell. carried: [{ name, rows, knowRows }] (two), oracleRows. Returns every bound and
 * the verdict.
 */
export function admitCell(cell, carried, oracleRows) {
  const T = M17.thresholds;
  const oEps = oracleRows.filter((r) => !r.excluded);
  const success = oEps.reduce((s, r) => s + r.successEval * r.episodes, 0) / oEps.reduce((s, r) => s + r.episodes, 0);
  const t1 = success >= T.T1;
  const perConfig = carried.map((c) => {
    const { labels, cols } = align({ B: c.rows, O: oracleRows, K: c.knowRows });
    const R = lowerBound([cols.B, cols.O], statR, `m17adm|stats|${cell}|${c.name}|R`);
    const S = lowerBound([cols.B, cols.O, cols.K], statS, `m17adm|stats|${cell}|${c.name}|S`);
    return {
      name: c.name, n: labels.length,
      means: { B: mean(cols.B), O: mean(cols.O), K: mean(cols.K) },
      R, S, T2: R.lower >= T.T2, T3: S.lower >= T.T3,
    };
  });
  const admitted = t1 && perConfig.length === M17.carried && perConfig.every((c) => c.T2 && c.T3);
  return { cell, oracleSuccess: success, T1: t1, carried: perConfig, verdict: admitted ? 'ADMITTED' : 'NOT ADMITTED' };
}

/** The summary statement: every cell named with its status; NOT RUN never reads as NOT ADMITTED. */
export function statementOf(cells) {
  const parts = cells.map((c) => `${c.cell} ${c.status === 'COMPLETED' ? c.admission.verdict : 'NOT RUN (incomplete; not analysed)'}`);
  const admitted = cells.filter((c) => c.status === 'COMPLETED' && c.admission.verdict === 'ADMITTED').map((c) => c.cell);
  return `${admitted.length ? `ADMITTED: ${admitted.join(', ')}` : 'NO COMPLETED CELL ADMITTED'} — ${parts.join('; ')}`;
}
