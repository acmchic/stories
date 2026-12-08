// Delete stories together with everything made for them, so nothing is left behind on the server:
// DB rows (reels, images, jobs), image files (data/images), source-reader folders (data/source-jobs/<job>),
// the uploaded cover, and the story's pages on the blog (seed file, content, cover).
import fs from 'node:fs/promises';
import path from 'node:path';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { all, one, db } from './db.ts';
import { blogDir, blogEnv } from './blog.ts';

const sh = promisify(exec);
const BUSY = "status IN ('running', 'queued')";
const safeSlug = (s: string) => /^[a-z0-9][a-z0-9-]*$/.test(s);

async function removeFromBlog(slugs: string[]) {
  const dir = blogDir();
  let n = 0;
  for (const slug of slugs.filter(safeSlug)) {
    const paths = [
      path.join(dir, 'seed', `${slug}.md`),
      path.join(dir, 'src/content/stories', `${slug}.md`),
      path.join(dir, 'src/content/parts', slug),
      path.join(dir, 'src/assets/covers', `${slug}.webp`),
    ];
    const imgs = await fs.readdir(path.join(dir, 'seed', 'images')).catch(() => [] as string[]);
    paths.push(...imgs.filter((f) => path.parse(f).name === slug).map((f) => path.join(dir, 'seed', 'images', f)));
    for (const p of paths) if (await fs.rm(p, { recursive: true }).then(() => true, () => false)) n++;
  }
  // dev: astro dev picks up deleted files by itself. live: rebuild (and deploy) so the pages disappear.
  if (n && blogEnv() === 'live') {
    const env = { ...process.env, PATH: `${path.dirname(process.execPath)}:${process.env.PATH}` };
    await sh('npm run build', { cwd: dir, env, maxBuffer: 20e6, timeout: 10 * 60_000 });
    if (process.env.BLOG_DEPLOY_CMD) await sh(process.env.BLOG_DEPLOY_CMD, { cwd: dir, env, maxBuffer: 20e6, timeout: 10 * 60_000 });
  }
}

async function removeFiles(files: string[], jobIds: number[]) {
  const data = path.resolve('data');
  for (const f of files) {
    const p = path.resolve(f);
    if (p.startsWith(data + path.sep)) await fs.rm(p, { force: true });
  }
  for (const j of jobIds) await fs.rm(path.join(data, 'source-jobs', String(j)), { recursive: true, force: true });
}

/** Delete stories and everything related to them. Blog rebuild and VACUUM run once for the whole batch. */
export async function deleteStories(ids: number[]) {
  ids = [...new Set(ids.filter((x) => Number.isInteger(x) && x > 0))];
  if (!ids.length) return 0;
  const q = ids.map(() => '?').join(',');
  const stories = all(`SELECT id, slug, cover FROM stories WHERE id IN (${q})`, ...ids);
  if (!stories.length) return 0;
  const busy = one(`SELECT s.title FROM jobs j JOIN stories s ON s.id = j.story_id WHERE j.story_id IN (${q}) AND j.${BUSY}`, ...ids);
  if (busy) throw new Error(`Truyện “${busy.title}” đang có việc chạy (viết/biên tập). Đợi xong rồi xoá.`);
  const files = [...stories.map((s) => s.cover), ...all(`SELECT file FROM images WHERE story_id IN (${q}) AND file != ''`, ...ids).map((i) => i.file)].filter(Boolean);
  const jobIds = all(`SELECT id FROM jobs WHERE story_id IN (${q})`, ...ids).map((j) => j.id);
  db.exec('BEGIN');
  try {
    db.prepare(`DELETE FROM jobs WHERE story_id IN (${q})`).run(...ids);
    db.prepare(`DELETE FROM stories WHERE id IN (${q})`).run(...ids); // reels + images go with it (ON DELETE CASCADE)
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  await removeFiles(files, jobIds);
  await removeFromBlog(stories.map((s) => s.slug));
  db.exec('VACUUM');
  return stories.length;
}

/** Delete one story and everything related to it. */
export const deleteStory = (id: number) => deleteStories([id]);

/** Delete every story, reel, image, job and their files. Pages, workers, hook rules and settings stay. */
export async function deleteAllStories() {
  if (one(`SELECT 1 FROM jobs WHERE ${BUSY}`)) throw new Error('Đang có truyện đang viết. Đợi xong rồi xoá.');
  const slugs = all('SELECT slug FROM stories').map((s) => s.slug);
  const n = slugs.length;
  db.exec('BEGIN');
  try {
    db.exec('DELETE FROM images; DELETE FROM reels; DELETE FROM jobs; DELETE FROM stories;');
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  for (const d of ['images', 'covers', 'source-jobs']) {
    const dir = path.resolve('data', d);
    for (const f of await fs.readdir(dir).catch(() => [] as string[])) await fs.rm(path.join(dir, f), { recursive: true, force: true });
  }
  await removeFromBlog(slugs);
  db.exec('VACUUM'); // give the freed space back to the disk
  return n;
}
