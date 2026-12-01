// Builds REVIEW_PACKAGE.md for the one independent adversarial review of the M18 design: the review prompt, the
// proposal, the pre-screen scripts and outputs (verbatim), and verbatim code excerpts (file, line range, SHA-256 of the
// whole file, the commit they were read at). Refuses if an excerpted repository file differs from HEAD, and refuses to
// overwrite an existing package (it is the record of exactly what the reviewer saw).
//   node experiments/m18_admission/review/build_review_package.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const M18 = path.resolve(HERE, '..');
const ROOT = path.resolve(M18, '..', '..');
const OUT = path.join(HERE, 'REVIEW_PACKAGE.md');
if (fs.existsSync(OUT)) throw new Error('REVIEW_PACKAGE.md exists: it is the reviewed record and must not be rebuilt');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const EXCERPTS = [
  ['cognitive/core/planner.mjs', 1, 41, 'the frozen core planner: Q values, value iteration'],
  ['cognitive/mind/v3/world_model.mjs', 36, 41, 'world model v3: defaults'],
  ['cognitive/mind/v3/world_model.mjs', 103, 133, 'v3: prediction for a pair (untried: N = 0), rewardProb/doneProb (unseen states predicted rewarding)'],
  ['cognitive/mind/v6/agent.mjs', 13, 36, 'the adopted agent loop: defaults; cue handling (goal null -> reward model)'],
  ['cognitive/admission/agent.mjs', 1, 114, 'M17 admission agent (frozen at 1917978): the loop M18 would reuse; STOP'],
  ['cognitive/testbed/env.mjs', 24, 93, 'GraphEnv: dynamics, observation, oracleBestAction'],
  ['cognitive/agents/oracle.mjs', 1, 15, 'the full oracle agent'],
  ['cognitive/testbed/task_e6.mjs', 31, 94, 'unique routes, signposting, randomKinds'],
  ['cognitive/testbed/worlds.mjs', 16, 51, 'the world generator'],
  ['cognitive/testbed/runner.mjs', 33, 44, 'one episode'],
  ['cognitive/testbed/agent_util.mjs', 1, 27, 'argmaxRandomTie'],
  ['experiments/m17_admission/m17_analysis.mjs', 1, 104, 'M17 frozen statistics and admission rule (reused; only the Bonferroni level changes)'],
];
const LOCAL = [
  ['experiments/m18_admission/PROPOSAL.md', 'The design document'],
  ['experiments/m18_admission/proposal_inputs/m18_prescreen.mjs', 'Pre-screen script 1 (families A look-ahead, B, C)'],
  ['experiments/m18_admission/proposal_inputs/m18_prescreen.out', 'Pre-screen output 1'],
  ['experiments/m18_admission/proposal_inputs/m18_prescreen_local.mjs', 'Pre-screen script 2 (local-perception aliasing)'],
  ['experiments/m18_admission/proposal_inputs/m18_prescreen_local.out', 'Pre-screen output 2'],
];

const head = git('rev-parse', 'HEAD');
const files = [...new Set(EXCERPTS.map((e) => e[0]))];
const dirty = git('status', '--porcelain', '--', ...files);
if (dirty) throw new Error(`excerpted files differ from HEAD:\n${dirty}`);

const out = [fs.readFileSync(path.join(HERE, 'REVIEW_PROMPT.md'), 'utf8').trimEnd(), '', '---', ''];
LOCAL.forEach(([f, title], i) => {
  const buf = fs.readFileSync(path.join(ROOT, f));
  const fence = f.endsWith('.md') ? null : f.endsWith('.mjs') ? 'js' : 'text';
  out.push(`# Material ${String.fromCharCode(65 + i)}. ${title} (verbatim)`, '', `Source: \`${f}\`, SHA-256 \`${sha(buf)}\` (not committed; design stage).`, '');
  if (fence) out.push('```' + fence, buf.toString('utf8').trimEnd(), '```'); else out.push('---', '', buf.toString('utf8').trimEnd());
  out.push('', '---', '');
});
out.push(`# Material ${String.fromCharCode(65 + LOCAL.length)}. Code excerpts (verbatim)`, '', `All read at commit \`${head}\`. Line numbers are the file's own; the SHA-256 is of the whole file.`, '');
for (const [f, a, b, why] of EXCERPTS) {
  const buf = fs.readFileSync(path.join(ROOT, f));
  const lines = buf.toString('utf8').split(/\r?\n/);
  if (b > lines.length) throw new Error(`${f} has ${lines.length} lines, excerpt asks for ${b}`);
  out.push(`## \`${f}\`, lines ${a}–${b}: ${why}`, '', `SHA-256 \`${sha(buf)}\``, '', '```js');
  for (let i = a; i <= b; i++) out.push(`${String(i).padStart(4)}  ${lines[i - 1]}`);
  out.push('```', '');
}
const text = out.join('\n') + '\n';
fs.writeFileSync(OUT, text);
console.log(`REVIEW_PACKAGE.md: ${text.split('\n').length - 1} lines, ${Buffer.byteLength(text)} bytes, SHA-256 ${sha(Buffer.from(text))}`);
console.log(`commit ${head}; ${EXCERPTS.length} excerpts from ${files.length} files; ${LOCAL.length} design files`);
