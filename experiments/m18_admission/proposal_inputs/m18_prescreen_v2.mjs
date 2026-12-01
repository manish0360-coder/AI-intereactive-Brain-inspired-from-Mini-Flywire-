// ==========================================================
// M18 pre-screen, structural, CORRECTED (correction pass after review/GEMINI_REVIEW.md, finding M3). Written 2026-12-01.
// ==========================================================
// Supersedes the route measurement of m18_prescreen_local.mjs (kept unchanged as reviewed). That script's
// "the route's own k-step history" skipped route positions j < k (`if (j < k) return;`), so its 1.000 for k = 3 covered
// only r3 and r4. Here every route position is measured, under the corrected task's perception (task A2, revision 1):
//   token(u) = "G" at the goal (the goal is perceptibly distinct); otherwise "<kind>:<number of exits>"; uniform kinds.
// Generator only; no agent; labels m18adm|feas|<N>|<i> (barred).
// Measured, N = 24 and 96, 100 worlds each, k = 0..3:
//   R-anchored  the key an H_k agent uses at route position j when re-walking the route from the start: the full
//               history since the start ("^"-anchored) while j < k, else the last-k window. Share of (world, j) whose key
//               belongs to that place alone (anchored keys: among anchored keys of the same length; windows: among all
//               windows of length k anywhere in the world).
//   R-window    the same without the anchor: the last min(j, k) steps as a plain window (the reviewed script's intent,
//               now over every position).
//   E-arrival   every arrival window of length k identifies the place (unchanged definition), all places.
//   hazards     share of edges whose two ends show the same token (where an H0 key cannot tell a move from staying),
//               all edges and route edges; and that the goal token is unique.
//   node experiments/m18_admission/proposal_inputs/m18_prescreen_v2.mjs > experiments/m18_admission/proposal_inputs/m18_prescreen_v2.out
// ==========================================================
import { generateWorld } from '../../../cognitive/testbed/worlds.mjs';
import { planRoute, randomKinds } from '../../../cognitive/testbed/task_e6.mjs';

const WORLDS = 100, KMAX = 3;
const opt = (N) => ({ nodes: N, edges: Math.round(1.25 * N), maxDegree: 4 });
console.log('M18 pre-screen v2 (corrected), structure only: perception token = "G" at the goal, else kind:exits\n');
for (const N of [24, 96]) {
  const rA = Array.from({ length: KMAX + 1 }, () => new Array(5).fill(0)), rW = Array.from({ length: KMAX + 1 }, () => new Array(5).fill(0));
  const eA = new Array(KMAX + 1).fill(0), keys = new Array(KMAX + 1).fill(0);
  let edges = 0, sameEdges = 0, routeEdges = 0, sameRoute = 0, goalUnique = 0;
  for (let i = 0; i < WORLDS; i++) {
    const label = `m18adm|feas|${N}|${i}`;
    const w = generateWorld(label, opt(N));
    const kinds = randomKinds(w, label);
    const plan = planRoute(w, label, 4);
    if (!plan) throw new Error(`${label}: no route`);
    const tok = Array.from({ length: N }, (_, u) => (u === plan.goal ? 'G' : `${kinds[u]}:${w.adj[u].length}`));
    if (tok.filter((t) => t === 'G').length === 1) goalUnique++;
    for (const [u, v] of w.edges) { edges++; if (tok[u] === tok[v]) sameEdges++; }
    plan.route.slice(0, -1).forEach((u, j) => { routeEdges++; if (tok[u] === tok[plan.route[j + 1]]) sameRoute++; });
    // all windows of length k (k-step token/action sequences along any walk), mapped to the places they end at
    const windows = [];
    let hist = Array.from({ length: N }, (_, u) => [tok[u]]);
    for (let k = 0; k <= KMAX; k++) {
      if (k > 0) {
        const next = Array.from({ length: N }, () => []);
        for (let v = 0; v < N; v++) w.exitOrder[v].forEach((u, a) => { for (const h of hist[v]) next[u].push(`${h}>${a}>${tok[u]}`); });
        hist = next.map((xs) => [...new Set(xs)]);
      }
      const ends = new Map();
      hist.forEach((xs, u) => { for (const h of xs) { if (!ends.has(h)) ends.set(h, new Set()); ends.get(h).add(u); } });
      windows.push(ends);
      keys[k] += ends.size;
      for (let u = 0; u < N; u++) if (hist[u].length && hist[u].every((h) => ends.get(h).size === 1)) eA[k]++;
    }
    // anchored histories from the start: every walk of length j from the start, mapped to its end place
    const anchored = [new Map([[`^${tok[plan.start]}`, new Set([plan.start])]])];
    let front = [[`^${tok[plan.start]}`, plan.start]];
    for (let j = 1; j <= 4; j++) {
      const nf = [], m = new Map();
      for (const [h, v] of front) w.exitOrder[v].forEach((u, a) => { const h2 = `${h}>${a}>${tok[u]}`; nf.push([h2, u]); if (!m.has(h2)) m.set(h2, new Set()); m.get(h2).add(u); });
      anchored.push(m); front = nf;
    }
    const route = plan.route;
    const windowAt = (j, len) => { let h = tok[route[j - len]]; for (let s = j - len; s < j; s++) h += `>${w.exitOrder[route[s]].indexOf(route[s + 1])}>${tok[route[s + 1]]}`; return h; };
    for (let k = 0; k <= KMAX; k++) for (let j = 0; j < 5; j++) {
      if (j < k) { const h = `^${windowAt(j, j)}`; if (anchored[j].get(h) && anchored[j].get(h).size === 1) rA[k][j]++; }
      else { const h = windowAt(j, k); if (windows[k].get(h).size === 1) rA[k][j]++; }
      const len = Math.min(j, k), h = windowAt(j, len);
      if (windows[len].get(h).size === 1) rW[k][j]++;
    }
  }
  const f = (x) => (x / WORLDS).toFixed(3);
  console.log(`N = ${N}: goal token unique in ${goalUnique}/${WORLDS} worlds; edges joining same-token places ${(sameEdges / edges).toFixed(3)} (route edges ${(sameRoute / routeEdges).toFixed(3)})`);
  for (let k = 0; k <= KMAX; k++) {
    console.log(`  k = ${k}: R-anchored by route position r0..r4 [${rA[k].map(f).join(' ')}]; R-window [${rW[k].map(f).join(' ')}]; E-arrival ${(eA[k] / (WORLDS * N)).toFixed(3)}; distinct ${k}-step windows ${(keys[k] / WORLDS).toFixed(0)} per world`);
  }
}
