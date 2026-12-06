// Run alongside the Astro server: npm run worker. Node >=22.23.4.
import { setTimeout as pause } from 'node:timers/promises';
import { db, one, run } from '../src/lib/db.ts';
import { processSourceJob } from '../src/lib/source-jobs.ts';

// Atomic claim + heartbeat lets a replacement worker recover interrupted jobs.
let stopping = false;
process.on('SIGTERM', () => { stopping = true; });
process.on('SIGINT', () => { stopping = true; });
console.log('Source worker ready');
while (!stopping) {
  run("UPDATE jobs SET status = 'queued', stage = 'Khôi phục sau gián đoạn' WHERE kind = 'source-story' AND status = 'running' AND (heartbeat_at IS NULL OR heartbeat_at < datetime('now', '-2 minutes'))");
  db.exec('BEGIN IMMEDIATE');
  let job: any;
  try {
    job = one("SELECT * FROM jobs WHERE kind = 'source-story' AND status = 'queued' ORDER BY id LIMIT 1");
    if (job) run("UPDATE jobs SET status = 'running', heartbeat_at = datetime('now') WHERE id = ? AND status = 'queued'", job.id);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  if (!job) { await pause(1500); continue; }
  const timer = setInterval(() => run("UPDATE jobs SET heartbeat_at = datetime('now') WHERE id = ? AND status = 'running'", job.id), 10000);
  try { await processSourceJob(job); } finally { clearInterval(timer); }
}
