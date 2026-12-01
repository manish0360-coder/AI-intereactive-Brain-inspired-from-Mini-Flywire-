// ==========================================================
// M18 analytic pre-screen, structural part 2: aliasing under LOCAL perception (PROPOSAL stage). Written 2026-12-01.
// ==========================================================
// Generator only: no agent acts, no outcome. Labels m18adm|feas|<N>|<i> (barred).
// Perception: own kind and own number of exits only, token(u) = kind(u):degree(u) (the number of exits cannot be hidden:
// an agent must know how many actions it has). Kinds uniform (no relation).
// Measured, for history length k = 0..4: the share of places that EVERY arrival history of length k identifies
// (no other place is reached by the same k-step token/action sequence), over all places and over route places; and
// the share of route places so identified when the history is the route itself from the start (what an agent that
// re-walks a route it knows would see).
//   node experiments/m18_admission/proposal_inputs/m18_prescreen_local.mjs > experiments/m18_admission/proposal_inputs/m18_prescreen_local.out
// ==========================================================
import { generateWorld } from '../../../cognitive/testbed/worlds.mjs';
import { planRoute, randomKinds } from '../../../cognitive/testbed/task_e6.mjs';

const WORLDS = 100, KMAX = 4;
const opt = (N) => ({ nodes: N, edges: Math.round(1.25 * N), maxDegree: 4 });
console.log('M18 pre-screen, aliasing under local perception (token = own kind : number of exits), structure only\n');
for (const N of [24, 96]) {
  const always = new Array(KMAX + 1).fill(0), routeAlways = new Array(KMAX + 1).fill(0), routeOwn = new Array(KMAX + 1).fill(0), routeOwnN = new Array(KMAX + 1).fill(0);
  let places = 0, routePlaces = 0, tokens = 0;
  const keys = new Array(KMAX + 1).fill(0);           // distinct k-step histories per world (the state space of a k-history agent)
  for (let i = 0; i < WORLDS; i++) {
    const label = `m18adm|feas|${N}|${i}`;
    const w = generateWorld(label, opt(N));
    const kinds = randomKinds(w, label);
    const plan = planRoute(w, label, 4);
    const tok = Array.from({ length: N }, (_, u) => `${kinds[u]}:${w.adj[u].length}`);
    tokens += new Set(tok).size;
    // histories of length k ending at u: sequences tok(x0) a1 tok(x1) ... ak tok(u) along walks (revisits allowed)
    let ends = Array.from({ length: N }, (_, u) => new Map([[tok[u], new Set([u])]]));   // per end place: history -> set of ends (all equal u)
    let all = new Map(); for (let u = 0; u < N; u++) { const h = tok[u]; if (!all.has(h)) all.set(h, new Set()); all.get(h).add(u); }
    let hist = Array.from({ length: N }, (_, u) => [tok[u]]);                           // histories (strings) ending at u
    for (let k = 0; k <= KMAX; k++) {
      if (k > 0) {
        const next = Array.from({ length: N }, () => []);
        for (let v = 0; v < N; v++) w.exitOrder[v].forEach((u, a) => { for (const h of hist[v]) next[u].push(`${h}>${a}>${tok[u]}`); });
        hist = next.map((xs) => [...new Set(xs)]);
        all = new Map();
        hist.forEach((xs, u) => { for (const h of xs) { if (!all.has(h)) all.set(h, new Set()); all.get(h).add(u); } });
      }
      const route = plan.route;
      keys[k] += all.size;
      for (let u = 0; u < N; u++) {
        const ok = hist[u].length > 0 && hist[u].every((h) => all.get(h).size === 1);
        if (ok) always[k]++;
        if (route.includes(u) && ok) routeAlways[k]++;
      }
      // the route's own history: tokens and actions along the route from the start, last k steps
      route.forEach((u, j) => {
        if (j < k) return;
        let h = tok[route[j - k]];
        for (let s = j - k; s < j; s++) h += `>${w.exitOrder[route[s]].indexOf(route[s + 1])}>${tok[route[s + 1]]}`;
        routeOwnN[k]++;
        if (all.get(h) && all.get(h).size === 1) routeOwn[k]++;
      });
    }
    places += N; routePlaces += plan.route.length;
  }
  console.log(`  N = ${N}: distinct tokens ${(tokens / WORLDS).toFixed(1)} per ${N} places`);
  for (let k = 0; k <= KMAX; k++) console.log(`    history ${k}: every arrival identifies the place ${(always[k] / places).toFixed(3)} (route places ${(routeAlways[k] / routePlaces).toFixed(3)}); the route's own last-${k}-step history identifies its place ${(routeOwn[k] / Math.max(1, routeOwnN[k])).toFixed(3)} (route positions with ${k} earlier steps); distinct ${k}-step histories ${(keys[k] / WORLDS).toFixed(0)} per world`);
}
