import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import { DEFAULT_TEMPLATES, DOC_TEMPLATES } from './defaults.ts';

try { process.loadEnvFile(); } catch {}

fs.mkdirSync('data', { recursive: true });
export const db = new DatabaseSync('data/cms.db');

db.exec(`
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS templates (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,            -- story | hooks | video
  name TEXT NOT NULL,
  version INTEGER NOT NULL,
  body TEXT NOT NULL,
  note TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE (kind, name, version)
);
CREATE TABLE IF NOT EXISTS stories (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  genre TEXT DEFAULT 'Drama',
  idea TEXT DEFAULT '',
  body TEXT NOT NULL,            -- "## Part N: Title" markdown (blog seed format)
  template_id INTEGER,
  hooks_json TEXT,               -- {"hooks":[],"captions":[]}
  video_json TEXT DEFAULT '{}',  -- {"<part>": {"characters":"","shots":[]}}
  exported_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY,
  story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  part INTEGER NOT NULL DEFAULT 1,
  variant TEXT NOT NULL DEFAULT 'v1',  -- which video cut was posted
  page TEXT NOT NULL,
  url TEXT DEFAULT '',
  hook TEXT DEFAULT '',
  views INTEGER DEFAULT 0,
  posted_at TEXT DEFAULT (date('now')),
  views_updated_at TEXT
);
CREATE INDEX IF NOT EXISTS posts_dup ON posts (story_id, part, variant, page);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
`);

if (!(db.prepare('SELECT COUNT(*) n FROM templates').get() as any).n) {
  const ins = db.prepare('INSERT INTO templates (kind, name, version, body, note) VALUES (?, ?, 1, ?, ?)');
  for (const t of DEFAULT_TEMPLATES) ins.run(t.kind, t.name, t.body, 'default');
}

// Migrations for columns added after the first release (ALTER fails harmlessly if present)
for (const sql of [
  "ALTER TABLE stories ADD COLUMN reference TEXT DEFAULT ''",      // pasted source chapter 1
  "ALTER TABLE stories ADD COLUMN config_json TEXT DEFAULT '{}'",  // per-story video settings, model overrides
  "ALTER TABLE stories ADD COLUMN images_json TEXT",               // {"poster":"","refs":[]}
  "ALTER TABLE stories ADD COLUMN cover TEXT DEFAULT ''",          // uploaded cover image path (data/covers)
  "ALTER TABLE stories ADD COLUMN job TEXT DEFAULT ''",            // running background step
  "ALTER TABLE stories ADD COLUMN job_error TEXT DEFAULT ''",
  "ALTER TABLE posts ADD COLUMN account TEXT DEFAULT ''",          // clone/account label (no credentials)
]) { try { db.exec(sql); } catch {} }
// A crashed/restarted server leaves no job running
db.exec("UPDATE stories SET job = '' WHERE job != ''");

// Templates from docs/: inserted once by name (v1), never overwritten so user edits survive.
{
  const has = db.prepare('SELECT 1 FROM templates WHERE kind = ? AND name = ?');
  const ins = db.prepare('INSERT INTO templates (kind, name, version, body, note) VALUES (?, ?, 1, ?, ?)');
  for (const t of DOC_TEMPLATES) if (!has.get(t.kind, t.name)) ins.run(t.kind, t.name, t.body, t.note);
  // v2 of the 8-chapter template (reel description as the source) for DBs created before it existed
  const t8 = DOC_TEMPLATES.find((t) => t.name.startsWith('Docs · 8 chương'))!;
  const latest = db.prepare('SELECT body, version FROM templates WHERE kind = ? AND name = ? ORDER BY version DESC').get('story', t8.name) as any;
  if (latest && !latest.body.includes('Mô tả reel gốc'))
    db.prepare('INSERT INTO templates (kind, name, version, body, note) VALUES (?, ?, ?, ?, ?)').run('story', t8.name, latest.version + 1, t8.body, 'nguồn = mô tả reel gốc, truyện phải nguyên bản');
}
try { db.exec("ALTER TABLE stories ADD COLUMN source_url TEXT DEFAULT ''"); } catch {}

export const all = (sql: string, ...p: any[]) => db.prepare(sql).all(...p) as any[];
export const one = (sql: string, ...p: any[]) => db.prepare(sql).get(...p) as any;
export const run = (sql: string, ...p: any[]) => db.prepare(sql).run(...p);

export const getSetting = (k: string) => (one('SELECT value FROM settings WHERE key = ?', k)?.value ?? '') as string;
export const setSetting = (k: string, v: string) =>
  run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', k, v);

/** Latest version of each template, optionally filtered by kind. */
export const latestTemplates = (kind?: string) =>
  all(
    `SELECT t.* FROM templates t
     JOIN (SELECT kind, name, MAX(version) v FROM templates GROUP BY kind, name) m
       ON m.kind = t.kind AND m.name = t.name AND m.v = t.version
     ${kind ? 'WHERE t.kind = ?' : ''} ORDER BY t.kind, t.name NOT LIKE 'Docs ·%', t.name`,
    ...(kind ? [kind] : []),
  );
