import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';

try { process.loadEnvFile(); } catch {}

fs.mkdirSync('data', { recursive: true });
export const db = new DatabaseSync('data/cms.db');

// Three things are managed: stories, their reels (A/B/C variants, one row per Page it goes to),
// and the Pages/workers that post them. Story text and reel prompts are written by Claude and pasted in.
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS stories (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  genre TEXT DEFAULT 'Drama',
  idea TEXT DEFAULT '',
  body TEXT NOT NULL,            -- "## Part N: Title" markdown (blog seed format)
  exported_at TEXT,              -- last push to the blog
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS workers (
  id INTEGER PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  pin_hash TEXT NOT NULL,        -- scrypt; no Facebook/Gmail credentials are ever stored here
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS pages (
  id INTEGER PRIMARY KEY,
  name TEXT UNIQUE NOT NULL COLLATE NOCASE,
  url TEXT DEFAULT '',
  worker_id INTEGER REFERENCES workers(id) ON DELETE SET NULL,
  active INTEGER NOT NULL DEFAULT 1,  -- 0 = "Nghỉ": not suggested for new reels
  note TEXT DEFAULT ''
);
CREATE TABLE IF NOT EXISTS reels (
  id INTEGER PRIMARY KEY,
  story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  variant TEXT NOT NULL DEFAULT 'A',  -- A/B/C: genuinely different hook, opening, music, caption
  part INTEGER NOT NULL DEFAULT 1,
  hook TEXT DEFAULT '',
  cover_text TEXT DEFAULT '',
  caption TEXT DEFAULT '',
  prompt TEXT DEFAULT '',             -- Muse / CapCut prompt
  worker_id INTEGER REFERENCES workers(id) ON DELETE SET NULL,
  page_id INTEGER REFERENCES pages(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'todo', -- todo | doing | ready | posted | done
  reel_url TEXT DEFAULT '',
  posted_at TEXT,
  views INTEGER,
  views_updated_at TEXT,
  result TEXT DEFAULT '',             -- win | normal | fail (set when views are entered)
  part2_ordered INTEGER DEFAULT 0,    -- admin dismissed the "order Part 2" prompt
  note TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS reels_story ON reels (story_id);
CREATE INDEX IF NOT EXISTS reels_status ON reels (status, worker_id);
CREATE TABLE IF NOT EXISTS jobs (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,                 -- story | reels
  story_id INTEGER REFERENCES stories(id) ON DELETE SET NULL,
  input_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'running', -- running | done | error
  output TEXT DEFAULT '',
  error TEXT DEFAULT '',
  cost_usd REAL,
  created_at TEXT DEFAULT (datetime('now')),
  finished_at TEXT
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS images (
  id INTEGER PRIMARY KEY,
  story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  reel_id INTEGER REFERENCES reels(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,                 -- character | shot | cover_reel | cover_blog
  ref TEXT DEFAULT '',                -- character name or shot number
  aspect TEXT DEFAULT '9:16',
  prompt TEXT NOT NULL,
  file TEXT DEFAULT '',               -- data/images/<id>.<ext>
  provider TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'prompt', -- prompt (copy by hand) | running | done | error
  error TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE (story_id, reel_id, kind, ref)
);
`);

// Columns from the first release that are still used (ALTER fails harmlessly if present)
for (const sql of [
  "ALTER TABLE stories ADD COLUMN cover TEXT DEFAULT ''",       // uploaded cover image path (data/covers)
  "ALTER TABLE stories ADD COLUMN source_url TEXT DEFAULT ''",  // the original viral reel
  "ALTER TABLE jobs ADD COLUMN stage TEXT DEFAULT ''",
  "ALTER TABLE jobs ADD COLUMN source_json TEXT DEFAULT ''",
  "ALTER TABLE jobs ADD COLUMN heartbeat_at TEXT",
  "ALTER TABLE jobs ADD COLUMN outline_json TEXT DEFAULT ''",   // step 1 of the writing pipeline (kept for resume)
  "ALTER TABLE stories ADD COLUMN outline_json TEXT DEFAULT ''", // characters (looks for images), timeline, cliffhangers
  "ALTER TABLE stories ADD COLUMN review_json TEXT DEFAULT ''",  // editor report: score, issues, applied fixes
]) { try { db.exec(sql); } catch {} }

// A restarted server has no running Claude processes
db.exec("UPDATE jobs SET status = 'error', error = 'CMS khởi động lại khi đang viết', finished_at = datetime('now') WHERE status = 'running' AND kind != 'source-story'");

export const all = (sql: string, ...p: any[]) => db.prepare(sql).all(...p) as any[];
export const one = (sql: string, ...p: any[]) => db.prepare(sql).get(...p) as any;
export const run = (sql: string, ...p: any[]) => db.prepare(sql).run(...p);

export const getSetting = (k: string) => (one('SELECT value FROM settings WHERE key = ?', k)?.value ?? '') as string;
export const setSetting = (k: string, v: string) =>
  run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', k, v);

// One-time move of the old posting log (posts table) into reels: each logged post becomes a posted reel.
if (!getSetting('migrated_posts') && one("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'posts'")) {
  db.exec('BEGIN');
  for (const p of all('SELECT * FROM posts ORDER BY id')) {
    run('INSERT OR IGNORE INTO pages (name) VALUES (?)', p.page);
    const page = one('SELECT id FROM pages WHERE name = ?', p.page);
    const views = p.views_updated_at || p.views ? Number(p.views) || 0 : null;
    run(`INSERT INTO reels (story_id, variant, part, hook, page_id, status, reel_url, posted_at, views, views_updated_at, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      p.story_id, String(p.variant || 'A').toUpperCase().replace(/^V(\d)$/, (_: string, n: string) => 'ABCDE'[Number(n) - 1] ?? n),
      p.part, p.hook ?? '', page.id, views == null ? 'posted' : 'done', p.url ?? '', p.posted_at, views, p.views_updated_at,
      p.account ? `clone: ${p.account}` : '');
  }
  setSetting('migrated_posts', new Date().toISOString());
  db.exec('COMMIT');
}
