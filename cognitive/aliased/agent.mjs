// ==========================================================
// M18 baselines — history keys and REPLAY around the frozen admission agent (BASELINE code, not a cognitive mechanism)
// ==========================================================
// Wraps M17's frozen makeAdmissionAgent (cognitive/admission/agent.mjs, unchanged) for task A2. The wrapper only
// rewrites the state key the agent sees and, for REPLAY, chooses actions itself; the agent's world model and planner are
// untouched. It reads only the agent-facing observation { node, nActions, goal, moved }.
//
// History: the tokens seen and the actions that MOVED the agent since the episode start (t0, a1, t1, a2, t2, ...). A
// failed move (moved = false) adds nothing: the agent is where it was. History resets at every episode start.
// State key:
//   H0        the current token
//   Hk        k = 1..3: while fewer than k moves have been made in this episode, the whole history since the start,
//             marked "^" (the agent knows its buffer is not yet full); afterwards the last k moves and tokens
//   IDENTITY  the observation's node, which in observation mode 'identity' is the true place label (capability oracle)
// Move marker (review finding M1): world models v3/v6 treat "same key before and after" as a FAILED move (no outcome
// recorded, no arrival reward learned, change detection fed a failure). Under aliasing a real move can join two places
// that show the same key. Using the observation's `moved` bit (proprioception, not identity), the wrapper appends "*"
// when a real move leaves the key unchanged, alternating within runs of such moves, so the model always sees a different
// key after a real move and the same key after a failed one. Nothing else is added.
// REPLAY_m (m = 1, 2, 3): the first m episodes of a world are run by the wrapped agent (plain); from episode m on, if any
// episode has reached the goal, the wrapper replays the SHORTEST successful action sequence so far (earliest on a tie);
// if a replay ends without the goal (impossible with deterministic moves) the wrapped agent takes over for the rest of
// that episode. During a replay the wrapped agent is not consulted.
// ==========================================================
import { makeAdmissionAgent } from '../admission/agent.mjs';

export const KEYS = Object.freeze(['H0', 'H1', 'H2', 'H3', 'IDENTITY']);

export function makeAliasedAgent({ rng, key = 'H0', stop = false, replay = 0, base = 'ADOPTED', kind = 'ALIASED' }) {
  if (!KEYS.includes(key)) throw new Error(`unknown key ${key}`);
  if (![0, 1, 2, 3].includes(replay)) throw new Error('replay must be 0..3');
  if (replay && stop) throw new Error('REPLAY and STOP are separate modifiers');
  const k = key === 'H0' || key === 'IDENTITY' ? 0 : Number(key.slice(1));
  const inner = makeAdmissionAgent({ rng, base, stop });
  let toks = [], acts = [], prevBase = null, starred = false, lastKeyed = null;
  let episode = 0, current = [], best = null, plan = null, planAt = 0, replaying = false;
  const stats = { markers: 0, replayedEpisodes: 0, fallbacks: 0, keysSeen: new Set() };

  const render = (from) => { let s = toks[from]; for (let i = from; i < acts.length; i++) s += `>${acts[i]}>${toks[i + 1]}`; return s; };
  const baseKey = () => { const j = acts.length; if (k === 0) return toks[j]; return j < k ? `^${render(0)}` : render(j - k); };
  const keyed = (obs, moved) => {
    const b = baseKey();
    if (moved && b === prevBase) { starred = !starred; if (starred) stats.markers++; }
    else if (b !== prevBase) starred = false;
    prevBase = b;
    const node = starred ? `${b}*` : b;
    stats.keysSeen.add(node);
    return { ...obs, node };
  };
  return {
    kind,
    act(obs) {
      if (lastKeyed === null) {                          // first act of an episode
        toks = [obs.node]; acts = []; prevBase = null; starred = false;
        lastKeyed = keyed(obs, false);
        current = []; planAt = 0; plan = best;
        replaying = !!(replay && episode >= replay && best);
        if (replaying) stats.replayedEpisodes++;
      }
      if (replaying) {
        if (planAt < plan.length) return plan[planAt++];
        replaying = false; stats.fallbacks++;
      }
      return inner.act(lastKeyed);
    },
    observe(tr) {
      const { action, reward, next, done, truncated } = tr;
      current.push(action);
      if (next.moved) { acts.push(action); toks.push(next.node); }
      const prevKeyed = lastKeyed;
      const nextKeyed = keyed(next, next.moved);
      if (!replaying) inner.observe({ obs: prevKeyed, action, reward, next: nextKeyed, done, truncated });
      lastKeyed = nextKeyed;
      if (done || truncated) {
        if (done && reward > 0 && (!best || current.length < best.length)) best = [...current];
        episode++; lastKeyed = null;
      }
    },
    inspect: () => ({ stats: { markers: stats.markers, replayedEpisodes: stats.replayedEpisodes, fallbacks: stats.fallbacks, keysSeen: stats.keysSeen.size }, inner: inner.inspect(), best: best ? best.length : null }),
    _inner: inner,
  };
}
