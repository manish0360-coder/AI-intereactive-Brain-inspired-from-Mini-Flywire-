// ==========================================================
// M18 — statistics, admission criteria and the reading (EVALUATION code)
// ==========================================================
// Reuses M17's frozen statistics unchanged (experiments/m17_admission/m17_analysis.mjs: lowerBound = the smaller of the
// percentile and BCa bounds from a 10,000-resample label bootstrap; statR; statS), at M18's one-sided level 0.025
// (Bonferroni over two cells: sorted[249]) and with M18's own random-stream tags.
// For a cell and each carried configuration j, over the admission labels (numeric order):
//   R_j = (mean B_j - mean O) / mean O          S_j = (mean B_j - mean K_j) / (mean B_j - mean O)  (0 when mean B_j <= mean O)
// T1: ORACLE success >= 0.99; ADMITTED iff T1 and, for BOTH carried configurations, LB(R_j) >= 0.25 and LB(S_j) >= 0.50.
// ==========================================================
import { lowerBound, statR, statS } from '../m17_admission/m17_analysis.mjs';
import { M18 } from './m18_lib.mjs';

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Align per-label records of several arms by label (numeric order; a label excluded in any arm is dropped from all). */
export function alignM18(arms) {
  const idx = (l) => Number(l.slice(l.lastIndexOf('|') + 1));
  const labels = [...new Set(Object.values(arms).flatMap((rows) => rows.filter((r) => !r.excluded).map((r) => r.label)))]
    .filter((l) => Object.values(arms).every((rows) => rows.some((r) => r.label === l && !r.excluded)))
    .sort((x, y) => idx(x) - idx(y));
  return { labels, cols: Object.fromEntries(Object.entries(arms).map(([k, rows]) => [k, labels.map((l) => rows.find((r) => r.label === l).metric)])) };
}

export function admitCellM18(cell, carried, oracleRows) {
  const T = M18.thresholds;
  const oEps = oracleRows.filter((r) => !r.excluded);
  const success = oEps.reduce((s, r) => s + r.successEval * r.episodes, 0) / oEps.reduce((s, r) => s + r.episodes, 0);
  const t1 = success >= T.T1;
  const opts = { B: M18.bootstrap, alpha: M18.alphaOneSided };
  const perConfig = carried.map((c) => {
    const { labels, cols } = alignM18({ B: c.rows, O: oracleRows, K: c.knowRows });
    const R = lowerBound([cols.B, cols.O], statR, `m18adm|stats|${cell}|${c.name}|R`, opts);
    const S = lowerBound([cols.B, cols.O, cols.K], statS, `m18adm|stats|${cell}|${c.name}|S`, opts);
    return { name: c.name, n: labels.length, means: { B: mean(cols.B), O: mean(cols.O), K: mean(cols.K) }, R, S, T2: R.lower >= T.T2, T3: S.lower >= T.T3 };
  });
  const admitted = t1 && perConfig.length === M18.carried && perConfig.every((c) => c.T2 && c.T3);
  return { cell, oracleSuccess: success, T1: t1, carried: perConfig, verdict: admitted ? 'ADMITTED' : 'NOT ADMITTED' };
}

/** The summary statement: every cell named; NOT RUN never reads as NOT ADMITTED. */
export function statementOfM18(cells) {
  const parts = cells.map((c) => `${c.cell} ${c.status === 'COMPLETED' ? c.admission.verdict : 'NOT RUN (incomplete; not analysed)'}`);
  const admitted = cells.filter((c) => c.status === 'COMPLETED' && c.admission.verdict === 'ADMITTED').map((c) => c.cell);
  return `${admitted.length ? `ADMITTED: ${admitted.join(', ')}` : 'NO COMPLETED CELL ADMITTED'} — ${parts.join('; ')}`;
}
