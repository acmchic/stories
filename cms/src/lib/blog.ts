import fs from 'node:fs/promises';
import path from 'node:path';
import { exec, spawn } from 'node:child_process';
import { openSync } from 'node:fs';
import { promisify } from 'node:util';
import { toSeedFile } from './story.ts';

const sh = promisify(exec);
export const blogDir = () => path.resolve(process.env.BLOG_DIR || '../blog');
export const blogEnv = () => (process.env.BLOG_ENV === 'live' ? 'live' : 'dev');
/** Active blog origin from .env: BLOG_URL_DEV / BLOG_URL_LIVE picked by BLOG_ENV. */
export const blogUrl = () =>
  ((blogEnv() === 'live' ? process.env.BLOG_URL_LIVE : process.env.BLOG_URL_DEV) || 'http://localhost:4321').replace(/\/+$/, '');

/** dev: make sure `astro dev` is up (it hot-reloads new content), starting it in the background if not. */
async function ensureDevServer(dir: string, env: NodeJS.ProcessEnv) {
  if (await fetch(blogUrl(), { signal: AbortSignal.timeout(3000) }).then(() => true, () => false)) return 'dev server đang chạy';
  const port = new URL(blogUrl()).port || '4321';
  const log = openSync('/tmp/astro-dev.log', 'a');
  spawn('npx', ['astro', 'dev', '--host', '--port', port], { cwd: dir, env, detached: true, stdio: ['ignore', log, log] }).unref();
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    if (await fetch(blogUrl()).then(() => true, () => false)) return 'đã khởi động dev server';
  }
  throw new Error('Không khởi động được blog dev server, xem /tmp/astro-dev.log');
}

/** Write blog/seed/<slug>.md, then `npm run seed && npm run build` with this same Node. */
export async function exportToBlog(s: { slug: string; title: string; description: string; genre: string; body: string; cover?: string }) {
  const dir = blogDir();
  await fs.mkdir(path.join(dir, 'seed', 'images'), { recursive: true });
  // Optional cover image goes next to the seed file; the seeder resizes it to 1200x675 webp
  let cover = '';
  if (s.cover) {
    cover = `images/${s.slug}${path.extname(s.cover)}`;
    await fs.copyFile(s.cover, path.join(dir, 'seed', cover));
  }
  await fs.writeFile(path.join(dir, 'seed', `${s.slug}.md`), toSeedFile({ ...s, cover }));
  const env = { ...process.env, PATH: `${path.dirname(process.execPath)}:${process.env.PATH}` };
  const run = async (cmd: string) => {
    const { stdout, stderr } = await sh(cmd, { cwd: dir, env, maxBuffer: 20e6, timeout: 10 * 60_000 });
    return (stdout + stderr).split('\n').filter((l) => /✓|⚠|✗|error|page\(s\) built/i.test(l)).slice(-15).join('\n');
  };
  let out = await run('npm run seed');
  if (blogEnv() === 'dev') return `${out}\n${await ensureDevServer(dir, env)}`;
  // ponytail: synchronous rebuild of whole blog per publish; move to a queue if builds get slow (thousands of stories).
  out += '\n' + (await run('npm run build'));
  if (process.env.BLOG_DEPLOY_CMD) {
    const { stdout, stderr } = await sh(process.env.BLOG_DEPLOY_CMD, { cwd: dir, env, maxBuffer: 20e6, timeout: 10 * 60_000 });
    out += '\n' + (stdout + stderr).trim().split('\n').slice(-10).join('\n');
  }
  return out;
}

/** Take a story off the blog: seed file, generated content and cover; live blogs are rebuilt and deployed. */
export async function removeFromBlog(slug: string) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) return;
  const dir = blogDir();
  const imgs = (await fs.readdir(path.join(dir, 'seed', 'images')).catch(() => [] as string[])).filter((f) => path.parse(f).name === slug);
  for (const p of [`seed/${slug}.md`, `src/content/stories/${slug}.md`, `src/content/parts/${slug}`, `src/assets/covers/${slug}.webp`, ...imgs.map((f) => `seed/images/${f}`)])
    await fs.rm(path.join(dir, p), { recursive: true, force: true });
  if (blogEnv() !== 'live') return; // astro dev picks up deleted files by itself
  const env = { ...process.env, PATH: `${path.dirname(process.execPath)}:${process.env.PATH}` };
  await sh('npm run build', { cwd: dir, env, maxBuffer: 20e6, timeout: 10 * 60_000 });
  if (process.env.BLOG_DEPLOY_CMD) await sh(process.env.BLOG_DEPLOY_CMD, { cwd: dir, env, maxBuffer: 20e6, timeout: 10 * 60_000 });
}

export const part1Url = (slug: string) => `${blogUrl()}/stories/${slug}/part-1/`;
/** Text for the first Facebook comment (link to part 1 of the blog story). */
export const commentText = (slug: string) => `Full story here 👉👉👉👉: ${part1Url(slug)}`;
