// M17 correction pass, structure only (no agent, no outcome): how the signposting constraint's reach changes with
// world size. For each world in the feasibility namespace (m17adm|feas|<N>|<i>, already used, barred), with the same
// route and kinds as m17_feasibility.mjs: the share of off-route nodes adjacent to a non-goal route node (the only
// nodes whose kind is constrained: they may not carry the signpost kind of that route node), and the share of all
// nodes that lie on the route.
//   node experiments/m17_admission/proposal_inputs/m17_structure_check.mjs > experiments/m17_admission/proposal_inputs/m17_structure_check.out
import { generateWorld } from '../../../cognitive/testbed/worlds.mjs';
import { planRoute } from '../../../cognitive/testbed/task_e6.mjs';

for (const N of [24, 96]) {
  let adj = 0, off = 0, worlds = 0;
  for (let i = 0; i < 100; i++) {
    const label = `m17adm|feas|${N}|${i}`;
    const w = generateWorld(label, { nodes: N, edges: Math.round(1.25 * N), maxDegree: 4 });
    const plan = planRoute(w, label, 4);
    if (!plan) continue;
    worlds++;
    const onRoute = new Set(plan.route), near = new Set();
    plan.route.slice(0, -1).forEach((u) => { for (const v of w.adj[u]) if (!onRoute.has(v)) near.add(v); });
    adj += near.size; off += N - onRoute.size;
  }
  console.log(`N = ${N}: ${worlds} worlds; route nodes ${(5 / N).toFixed(3)} of all nodes; route-adjacent off-route nodes ${(adj / worlds).toFixed(2)} per world = ${(adj / off).toFixed(3)} of off-route nodes`);
}
