// M17 pins: the SHA-256 of every file the screen runs, found as the closure of relative imports from the entry files.
//   node experiments/m17_admission/pins.mjs           write PINS.json
//   node experiments/m17_admission/pins.mjs --check   verify PINS.json (exit 1 on any mismatch or missing file)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const ENTRIES = [
  'experiments/m17_admission/run_m17.mjs',
  'experiments/m17_admission/m17_worker.mjs',
  'experiments/m17_admission/gate/verify_gate.mjs',
  'cognitive/tests/test_m17_admission.mjs',
  'scripts/test_discover.mjs',
];
const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');
// Line endings normalised before hashing (as M15's pins): files outside experiments/m17_admission/ are checked out with
// CRLF under core.autocrlf=true, and the pins must hold on any checkout.
const sha = (f) => crypto.createHash('sha256').update(Buffer.from(fs.readFileSync(f).toString('utf8').replace(/\r\n/g, '\n'), 'utf8')).digest('hex');

function closure() {
  const seen = new Set(), stack = ENTRIES.map((e) => path.join(ROOT, e));
  while (stack.length) {
    const f = stack.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/(?:import|export)\s[^'"]*?from\s*['"](\.{1,2}\/[^'"]+)['"]/g)) stack.push(path.resolve(path.dirname(f), m[1]));
    for (const m of src.matchAll(/new Worker\(path\.join\(HERE,\s*'([^']+)'\)\)/g)) stack.push(path.resolve(path.dirname(f), m[1]));
  }
  return [...seen].map(rel).sort();
}

const files = closure();
if (process.argv.includes('--check')) {
  const pinned = JSON.parse(fs.readFileSync(path.join(HERE, 'PINS.json'), 'utf8'));
  const bad = [];
  for (const [f, h] of Object.entries(pinned.files)) { const p = path.join(ROOT, f); if (!fs.existsSync(p)) bad.push(`missing ${f}`); else if (sha(p) !== h) bad.push(`changed ${f}`); }
  for (const f of files) if (!(f in pinned.files)) bad.push(`not pinned ${f}`);
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
  console.log(`PINS.json matches every pinned file (${Object.keys(pinned.files).length})`);
} else {
  const out = { note: 'M17: SHA-256 of every file in the import closure of the entry files', entries: ENTRIES, files: Object.fromEntries(files.map((f) => [f, sha(path.join(ROOT, f))])) };
  fs.writeFileSync(path.join(HERE, 'PINS.json'), JSON.stringify(out, null, 1) + '\n');
  console.log(`PINS.json written: ${files.length} files`);
}
