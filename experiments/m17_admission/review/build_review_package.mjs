// Builds REVIEW_PACKAGE.md for the one independent adversarial review of the M17 design: the review prompt, the
// proposal, the feasibility output, and verbatim code excerpts (file, line range, SHA-256 of the whole source file,
// and the commit they were read at). Refuses if any excerpted source file differs from HEAD, so the excerpts are the
// committed code. Writes only review/REVIEW_PACKAGE.md.
//   node experiments/m17_admission/review/build_review_package.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const M17 = path.resolve(HERE, '..');
const ROOT = path.resolve(M17, '..', '..');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const EXCERPTS = [
  ['cognitive/core/planner.mjs', 1, 41, 'the frozen core planner: Q values, value iteration'],
  ['cognitive/mind/v4/planner.mjs', 1, 42, 'the planner with the predictOf hook (STOP would use it)'],
  ['cognitive/mind/v3/world_model.mjs', 36, 41, 'world model v3: defaults (changeMinN, changeHazard)'],
  ['cognitive/mind/v3/world_model.mjs', 103, 122, 'v3: prediction for a pair (untried pairs: N = 0)'],
  ['cognitive/mind/v3/world_model.mjs', 135, 180, 'v3: CUSUM change detection and update'],
  ['cognitive/mind/v6/world_model.mjs', 48, 60, 'v6: defaults and the regime belief'],
  ['cognitive/mind/v6/world_model.mjs', 94, 126, 'v6: prediction with archives, update'],
  ['cognitive/mind/v6/agent.mjs', 13, 36, 'the adopted agent loop (defaults; act)'],
  ['cognitive/testbed/adopted_agent.mjs', 20, 31, 'the adopted agent (AD-13): rho fixed at 1/2'],
  ['cognitive/mind/schema/agent.mjs', 23, 76, 'the tie-break agent used by every relational baseline'],
  ['cognitive/mind/relation_belief/agent.mjs', 15, 34, 'the belief adapter (score = predictive probability)'],
  ['cognitive/mind/relation_belief/belief.mjs', 27, 136, 'uniqueMode; NEWEST, WINDOW, FREQ, BOCPD; belief sets; FIXED (KNOW)'],
  ['cognitive/mind/relation_belief/belief.mjs', 138, 169, 'loop erasure and the observation unit'],
  ['cognitive/testbed/agent_util.mjs', 1, 27, 'argmaxRandomTie'],
  ['cognitive/testbed/env.mjs', 24, 93, 'GraphEnv: dynamics, shared edge draws, oracleBestAction'],
  ['cognitive/agents/oracle.mjs', 1, 15, 'the full oracle agent'],
  ['cognitive/testbed/task_e6.mjs', 31, 88, 'unique routes and signposting'],
  ['cognitive/testbed/task_e6.mjs', 117, 128, 'SignpostEnv: the kind observations'],
  ['cognitive/testbed/worlds.mjs', 16, 51, 'the world generator'],
  ['cognitive/testbed/runner.mjs', 33, 44, 'one episode'],
];

// REVIEW_PACKAGE.md is the record of exactly what the reviewer saw (revision 0, SHA-256 5accf383...). Never overwrite it.
if (fs.existsSync(path.join(HERE, 'REVIEW_PACKAGE.md'))) throw new Error('REVIEW_PACKAGE.md exists: it is the reviewed record and must not be rebuilt');
const head = git('rev-parse', 'HEAD');
const files = [...new Set(EXCERPTS.map((e) => e[0]))];
const dirty = git('status', '--porcelain', '--', ...files);
if (dirty) throw new Error(`excerpted files differ from HEAD:\n${dirty}`);

const out = [];
out.push(fs.readFileSync(path.join(HERE, 'REVIEW_PROMPT.md'), 'utf8').trimEnd(), '', '---', '');
out.push('# Material A. The design document (verbatim)', '', `Source: \`experiments/m17_admission/PROPOSAL.md\`, SHA-256 \`${sha(fs.readFileSync(path.join(M17, 'PROPOSAL.md')))}\`.`, '', '---', '');
out.push(fs.readFileSync(path.join(M17, 'PROPOSAL.md'), 'utf8').trimEnd(), '', '---', '');
const feas = fs.readFileSync(path.join(M17, 'proposal_inputs', 'm17_feasibility.out'));
out.push('# Material B. The feasibility output (verbatim)', '', `Source: \`experiments/m17_admission/proposal_inputs/m17_feasibility.out\`, SHA-256 \`${sha(feas)}\`.`, '', '```text', feas.toString('utf8').trimEnd(), '```', '', '---', '');
out.push('# Material C. Code excerpts (verbatim)', '', `All read at commit \`${head}\`. Line numbers are the file's own. The SHA-256 is of the whole file.`, '');
for (const [f, a, b, why] of EXCERPTS) {
  const buf = fs.readFileSync(path.join(ROOT, f));
  const lines = buf.toString('utf8').split(/\r?\n/);
  if (b > lines.length) throw new Error(`${f} has ${lines.length} lines, excerpt asks for ${b}`);
  out.push(`## \`${f}\`, lines ${a}–${b}: ${why}`, '', `SHA-256 \`${sha(buf)}\``, '', '```js');
  for (let i = a; i <= b; i++) out.push(`${String(i).padStart(4)}  ${lines[i - 1]}`);
  out.push('```', '');
}
const text = out.join('\n') + '\n';
fs.writeFileSync(path.join(HERE, 'REVIEW_PACKAGE.md'), text);
console.log(`REVIEW_PACKAGE.md: ${text.split('\n').length - 1} lines, ${Buffer.byteLength(text)} bytes, SHA-256 ${sha(Buffer.from(text))}`);
console.log(`commit ${head}; ${EXCERPTS.length} excerpts from ${files.length} files`);
