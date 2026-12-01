// Builds REVIEW_PACKAGE_R2.md for the second review of M18 (revision 1): the R2 prompt, the round-1 review and ledger,
// the revised proposal, the corrected structural and timing measurements, the gate (script, result, output), the new
// code and tests in full, and the frozen code they rely on in full. Repository files must equal HEAD; untracked design
// files are included with their SHA-256. Refuses to overwrite an existing package.
//   node experiments/m18_admission/review/build_review_package_r2.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const OUT = path.join(HERE, 'REVIEW_PACKAGE_R2.md');
if (fs.existsSync(OUT)) throw new Error('REVIEW_PACKAGE_R2.md exists: it is the reviewed record and must not be rebuilt');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const DESIGN = [                               // untracked design-stage files, whole
  ['experiments/m18_admission/review/GEMINI_REVIEW.md', 'Round-1 review (verbatim)', 'text'],
  ['experiments/m18_admission/review/CORRECTION_LEDGER.md', 'Correction ledger', 'md'],
  ['experiments/m18_admission/PROPOSAL.md', 'The design, revision 1', 'md'],
  ['experiments/m18_admission/proposal_inputs/m18_prescreen_v2.mjs', 'Corrected structural pre-screen (script)', 'js'],
  ['experiments/m18_admission/proposal_inputs/m18_prescreen_v2.out', 'Corrected structural pre-screen (output)', 'text'],
  ['experiments/m18_admission/proposal_inputs/m18_timing.mjs', 'Planner timing (script)', 'js'],
  ['experiments/m18_admission/proposal_inputs/m18_timing.out', 'Planner timing (output; stopped by its 500-s limit at the 1,000-state model)', 'text'],
  ['cognitive/testbed/task_a2.mjs', 'Task A2 and AliasEnv (new)', 'js'],
  ['cognitive/aliased/agent.mjs', 'History keys, move marker, REPLAY (new)', 'js'],
  ['experiments/m18_admission/m18_lib.mjs', 'M18 library (new)', 'js'],
  ['experiments/m18_admission/gate/verify_gate.mjs', 'Pre-tuning gate (script)', 'js'],
  ['experiments/m18_admission/gate/verify_gate.out', 'Pre-tuning gate (output)', 'text'],
  ['experiments/m18_admission/gate/gate_result.json', 'Pre-tuning gate (result)', 'json'],
  ['cognitive/tests/test_m18_aliased.mjs', 'M18 tests (new)', 'js'],
];
const FROZEN = [                               // committed files, whole
  'cognitive/admission/agent.mjs', 'cognitive/mind/v3/world_model.mjs', 'cognitive/mind/v6/world_model.mjs', 'cognitive/mind/v6/agent.mjs',
  'cognitive/mind/v3/agent.mjs', 'cognitive/testbed/adopted_agent.mjs', 'cognitive/testbed/registry_v6.mjs', 'cognitive/core/planner.mjs', 'cognitive/mind/v4/planner.mjs',
  'cognitive/testbed/env.mjs', 'cognitive/agents/oracle.mjs', 'cognitive/testbed/task_e6.mjs', 'cognitive/testbed/worlds.mjs',
  'cognitive/testbed/runner.mjs', 'cognitive/testbed/agent_util.mjs', 'experiments/m17_admission/m17_analysis.mjs',
];
const head = git('rev-parse', 'HEAD');
const dirty = git('status', '--porcelain', '--', ...FROZEN);
if (dirty) throw new Error(`excerpted files differ from HEAD:\n${dirty}`);

const out = [fs.readFileSync(path.join(HERE, 'REVIEW_PROMPT_R2.md'), 'utf8').trimEnd(), '', '---', ''];
let n = 0;
const letter = () => String.fromCharCode(65 + n++);
for (const [f, title, kind] of DESIGN) {
  const buf = fs.readFileSync(path.join(ROOT, f));
  out.push(`# Material ${letter()}. ${title}`, '', `Source: \`${f}\`, SHA-256 \`${sha(buf)}\` (untracked; design stage).`, '');
  if (kind === 'md') out.push('---', '', buf.toString('utf8').trimEnd()); else out.push('```' + (kind === 'text' ? 'text' : kind), buf.toString('utf8').trimEnd(), '```');
  out.push('', '---', '');
}
out.push(`# Material ${letter()}. Frozen code the design relies on (whole files)`, '', `All read at commit \`${head}\`; the SHA-256 is of the whole file.`, '');
for (const f of FROZEN) {
  const buf = fs.readFileSync(path.join(ROOT, f));
  const lines = buf.toString('utf8').split(/\r?\n/);
  out.push(`## \`${f}\` (${lines.length} lines)`, '', `SHA-256 \`${sha(buf)}\``, '', '```js');
  lines.forEach((l, i) => out.push(`${String(i + 1).padStart(4)}  ${l}`));
  out.push('```', '');
}
const text = out.join('\n') + '\n';
fs.writeFileSync(OUT, text);
console.log(`REVIEW_PACKAGE_R2.md: ${text.split('\n').length - 1} lines, ${Buffer.byteLength(text)} bytes, SHA-256 ${sha(Buffer.from(text))}`);
console.log(`commit ${head}; ${DESIGN.length} design files; ${FROZEN.length} frozen files in full`);
