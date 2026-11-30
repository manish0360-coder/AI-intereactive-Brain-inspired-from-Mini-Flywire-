// M17 worker thread: runs one (label, cell, configuration) job at a time for the driver (run_m17.mjs).
import { parentPort } from 'node:worker_threads';
import { runConfig } from './m17_lib.mjs';

parentPort.on('message', (job) => {
  const t0 = process.hrtime.bigint();
  let row, error = null;
  try { row = runConfig(job.label, job.cell, job.config); } catch (e) { error = String(e && e.stack ? e.stack : e); }
  parentPort.postMessage({ id: job.id, row, error, ms: Number(process.hrtime.bigint() - t0) / 1e6 });
});
