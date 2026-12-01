// ==========================================================
// M18 analytic pre-screen, structural part (PROPOSAL stage). Written 2026-12-01.
// ==========================================================
// Generator only: no agent acts, no outcome is produced. Labels m18adm|feas|<N>|<i> (barred from any later M18 run).
// For each candidate family it measures the structure that decides whether a strong simple rule can solve the task.
//
// A  ALIASED PLACES: no place labels; the agent sees only its place's kind and the kinds behind its exits (in action
//    order), i.e. the signature sig(u) = kind(u) : kinds of exitOrder[u]. Kinds are uniform (E6 randomKinds; no relation).
//    Measured: distinct signatures per world; share of places whose signature is unique; share of places identified by
//    ONE step of history: every arrival triple (sig(v), action at v, sig(u)) into u is shared with no other place
//    ("always identified") or at least one is ("sometimes identified").
// B  CONTEXT-DEPENDENT RELATION: per world, SIGMA or SIGMA^-1 is active (exact signposts under the active one). Measured:
//    at the four non-goal route places, how often the OTHER relation's next kind is also present among the exits
//    (a hypothesis-consistent decoy) or absent (an immediate contradiction for a wrong hypothesis).
// C  PARTIAL SIGNPOSTS: each route step is signposted with probability 1/2; an unsigned step's successor and the
//    other neighbours get unconstrained kinds. Measured, at unsigned steps: no exit of the signpost kind (detectably
//    unsigned), exactly one (looks signed), two or more; and how often a lone signpost-kind exit is the route exit.
//   node experiments/m18_admission/proposal_inputs/m18_prescreen.mjs > experiments/m18_admission/proposal_inputs/m18_prescreen.out
// ==========================================================
import { generateWorld } from '../../../cognitive/testbed/worlds.mjs';
import { planRoute, signpostKinds, randomKinds, SIGMA, SIGMA_INV, KINDS } from '../../../cognitive/testbed/task_e6.mjs';
import { makeStream, randInt } from '../../../cognitive/testbed/rng.mjs';

const WORLDS = 100;
const opt = (N) => ({ nodes: N, edges: Math.round(1.25 * N), maxDegree: 4 });
const f = (x, d = 3) => x.toFixed(d);

console.log('M18 pre-screen, structure only (no agent; no outcome)\n');
console.log('A. Aliased places (signature = own kind + kinds behind the exits, in action order; uniform kinds)');
for (const N of [24, 96]) {
  let distinct = 0, unique = 0, always1 = 0, some1 = 0, routeUnique = 0, routeAlways1 = 0, places = 0, routePlaces = 0;
  for (let i = 0; i < WORLDS; i++) {
    const label = `m18adm|feas|${N}|${i}`;
    const w = generateWorld(label, opt(N));
    const kinds = randomKinds(w, label);
    const plan = planRoute(w, label, 4);
    const sig = (u) => `${kinds[u]}:${w.exitOrder[u].map((v) => kinds[v]).join('')}`;
    const sigs = Array.from({ length: N }, (_, u) => sig(u));
    const count = new Map(); sigs.forEach((s) => count.set(s, (count.get(s) ?? 0) + 1));
    distinct += count.size;
    const triples = new Map();                                  // triple -> set of arrival places
    for (let v = 0; v < N; v++) w.exitOrder[v].forEach((u, a) => { const t = `${sigs[v]}>${a}>${sigs[u]}`; if (!triples.has(t)) triples.set(t, new Set()); triples.get(t).add(u); });
    const into = Array.from({ length: N }, () => []);
    for (let v = 0; v < N; v++) w.exitOrder[v].forEach((u, a) => into[u].push(`${sigs[v]}>${a}>${sigs[u]}`));
    const route = new Set(plan ? plan.route : []);
    for (let u = 0; u < N; u++) {
      const uniq = count.get(sigs[u]) === 1;
      const ids = into[u].map((t) => triples.get(t).size === 1);
      places++; if (uniq) unique++; if (ids.length && ids.every(Boolean)) always1++; if (ids.some(Boolean)) some1++;
      if (route.has(u)) { routePlaces++; if (uniq) routeUnique++; if (ids.length && ids.every(Boolean)) routeAlways1++; }
    }
  }
  console.log(`  N = ${String(N).padStart(2)}: distinct signatures ${f(distinct / WORLDS, 1)} per ${N} places; signature unique ${f(unique / places)} (route places ${f(routeUnique / routePlaces)}); one step of history always identifies ${f(always1 / places)} (route ${f(routeAlways1 / routePlaces)}), sometimes ${f(some1 / places)}`);
}

console.log('\nB. Context-dependent relation (exact signposts under the active relation; the other relation as a wrong hypothesis)');
for (const N of [24, 96]) {
  let steps = 0, decoy = 0, absent = 0;
  for (let i = 0; i < WORLDS; i++) {
    const label = `m18adm|feas|${N}|${i}`;
    const w = generateWorld(label, opt(N));
    const plan = planRoute(w, label, 4);
    const phase = randInt(KINDS, makeStream(`${label}|phase`));
    for (const [active, other] of [[SIGMA, SIGMA_INV], [SIGMA_INV, SIGMA]]) {
      const kinds = signpostKinds(w, plan.route, active, phase, `${label}|ctx`);
      plan.route.slice(0, -1).forEach((u) => {
        steps++;
        const n = w.exitOrder[u].filter((v) => kinds[v] === other[kinds[u]]).length;
        if (n > 0) decoy++; else absent++;
      });
    }
  }
  console.log(`  N = ${String(N).padStart(2)}: at route places, the wrong relation's next kind is present ${f(decoy / steps)} (a consistent decoy), absent ${f(absent / steps)} (an immediate contradiction)`);
}

console.log('\nC. Partial signposts (each route step signposted with probability 1/2)');
for (const N of [24, 96]) {
  let unsigned = 0, zero = 0, one = 0, many = 0, oneIsRoute = 0;
  for (let i = 0; i < WORLDS; i++) {
    const label = `m18adm|feas|${N}|${i}`;
    const w = generateWorld(label, opt(N));
    const plan = planRoute(w, label, 4);
    const rnd = makeStream(`${label}|partial`);
    const kinds = new Array(N).fill(-1), signed = [];
    let k = randInt(KINDS, rnd);
    plan.route.forEach((u, j) => { kinds[u] = k; if (j < plan.route.length - 1) { const s = rnd() < 0.5; signed.push(s); k = s ? SIGMA[k] : randInt(KINDS, rnd); } });
    const forbidden = Array.from({ length: N }, () => new Set());
    plan.route.slice(0, -1).forEach((u, j) => { if (signed[j]) for (const v of w.adj[u]) if (v !== plan.route[j + 1]) forbidden[v].add(SIGMA[kinds[u]]); });
    for (let v = 0; v < N; v++) if (kinds[v] < 0) { const ok = Array.from({ length: KINDS }, (_, j) => j).filter((j) => !forbidden[v].has(j)); kinds[v] = ok[randInt(ok.length, rnd)]; }
    plan.route.slice(0, -1).forEach((u, j) => {
      if (signed[j]) return;
      unsigned++;
      const hits = w.exitOrder[u].filter((v) => kinds[v] === SIGMA[kinds[u]]);
      if (hits.length === 0) zero++; else if (hits.length === 1) { one++; if (hits[0] === plan.route[j + 1]) oneIsRoute++; } else many++;
    });
  }
  console.log(`  N = ${String(N).padStart(2)}: unsigned steps: no signpost-kind exit ${f(zero / unsigned)}, exactly one ${f(one / unsigned)} (of which the route exit ${f(oneIsRoute / Math.max(1, one))}), two or more ${f(many / unsigned)}`);
}
