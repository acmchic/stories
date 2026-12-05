// Reel workflow: todo → doing → ready (video made) → posted → done (views entered, result set).
import { all, one, run, db } from './db.ts';
import { reelResult, slugify } from './story.ts';
import type { ReelDraft } from './story.ts';

export const STATUS = [
  ['todo', 'Chờ làm', 'secondary'],
  ['doing', 'Đang làm', 'blue'],
  ['ready', 'Có video', 'purple'],
  ['posted', 'Đã đăng', 'orange'],
  ['done', 'Có kết quả', 'green'],
] as const;
export const statusLabel = (s: string) => STATUS.find((x) => x[0] === s)?.[1] ?? s;
export const statusColor = (s: string) => STATUS.find((x) => x[0] === s)?.[2] ?? 'secondary';
export const RESULT: Record<string, [string, string]> = { win: ['Thắng', 'green'], normal: ['Bình thường', 'secondary'], fail: ['Trượt', 'red'] };

/** Next status for the worker's single "advance" button. */
export const NEXT: Record<string, [string, string]> = { todo: ['doing', 'Bắt đầu làm'], doing: ['ready', 'Đã có video'], ready: ['posted', 'Đã đăng'] };

export function uniqueSlug(title: string, id = 0) {
  let slug = slugify(title), i = 2;
  while (one('SELECT 1 FROM stories WHERE slug = ? AND id != ?', slug, id)) slug = `${slugify(title)}-${i++}`;
  return slug;
}

export function addReels(storyId: number, reels: ReelDraft[]) {
  const ins = db.prepare('INSERT INTO reels (story_id, variant, part, hook, cover_text, caption, prompt) VALUES (?, ?, ?, ?, ?, ?, ?)');
  for (const r of reels) ins.run(storyId, r.variant, r.part, r.hook, r.cover_text, r.caption, r.prompt);
}

/**
 * Pages a reel of this story part may go to: active, and holding no reel of the same story part yet
 * (a Page never gets the same video twice, and the 3 variants of one part go to 3 different Pages).
 * Order: for Part 2+, the Page that ran the same variant of the earlier part (keeps the series on one Page);
 * then the given worker's Pages; then the Page that posted least recently.
 */
export function suggestPages(storyId: number, workerId?: number | null, part = 1, variant = '') {
  return all(`
    SELECT p.*, w.name worker, (SELECT MAX(posted_at) FROM reels r WHERE r.page_id = p.id) last_post
    FROM pages p LEFT JOIN workers w ON w.id = p.worker_id
    WHERE p.active = 1 AND NOT EXISTS (SELECT 1 FROM reels r WHERE r.page_id = p.id AND r.story_id = ? AND r.part = ?)
    ORDER BY EXISTS (SELECT 1 FROM reels r WHERE r.page_id = p.id AND r.story_id = ? AND r.variant = ? AND r.part < ?) DESC,
      (p.worker_id IS ?) DESC, last_post IS NOT NULL, last_post, p.name`, storyId, part, storyId, variant, part, workerId ?? -1);
}

/** Reels of the same story part already on this Page (other than reel `exceptId`): non-empty means the rule is broken. */
export const pageConflicts = (storyId: number, part: number, pageId: number, exceptId = 0) =>
  all('SELECT * FROM reels WHERE story_id = ? AND part = ? AND page_id = ? AND id != ?', storyId, part, pageId, exceptId);

/** Give every unassigned reel of a story its own suggested Page (and that Page's worker). */
export function autoAssign(storyId: number) {
  let n = 0;
  for (const r of all('SELECT * FROM reels WHERE story_id = ? AND page_id IS NULL ORDER BY part, variant, id', storyId)) {
    const p = suggestPages(storyId, r.worker_id, r.part, r.variant)[0];
    if (!p) continue;
    run("UPDATE reels SET page_id = ?, worker_id = COALESCE(worker_id, ?), updated_at = datetime('now') WHERE id = ?", p.id, p.worker_id, r.id);
    n++;
  }
  return n;
}

export function setStatus(id: number, status: string, url = '') {
  if (status === 'posted') {
    run("UPDATE reels SET status = 'posted', reel_url = COALESCE(NULLIF(?, ''), reel_url), posted_at = COALESCE(posted_at, datetime('now')), updated_at = datetime('now') WHERE id = ?", url, id);
  } else run("UPDATE reels SET status = ?, updated_at = datetime('now') WHERE id = ?", status, id);
}

/** Record views and grade the reel against its Page's (or the account's) earlier reels. */
export function setViews(id: number, views: number) {
  const r = one('SELECT * FROM reels WHERE id = ?', id);
  if (!r) return;
  const page = one('SELECT AVG(views) avg, COUNT(*) n FROM reels WHERE page_id = ? AND id != ? AND views IS NOT NULL', r.page_id ?? -1, id);
  const glob = one('SELECT AVG(views) avg FROM reels WHERE id != ? AND views IS NOT NULL', id);
  const result = reelResult(views, page.avg, page.n, glob.avg);
  run(`UPDATE reels SET views = ?, views_updated_at = datetime('now'), result = ?, status = 'done',
       posted_at = COALESCE(posted_at, datetime('now')), updated_at = datetime('now') WHERE id = ?`, views, result, id);
}

/** Post an existing video to another Page: a new row with the same content, video already made. */
export function repost(id: number) {
  const r = one('SELECT * FROM reels WHERE id = ?', id);
  const ins = run(`INSERT INTO reels (story_id, variant, part, hook, cover_text, caption, prompt, status, note)
                   VALUES (?, ?, ?, ?, ?, ?, ?, 'ready', ?)`, r.story_id, r.variant, r.part, r.hook, r.cover_text, r.caption, r.prompt, `đăng lại từ reel #${id}`);
  return Number(ins.lastInsertRowid);
}

/** Grade reels that have views but no result yet (e.g. moved over from the old posting log). */
for (const r of all("SELECT id, views FROM reels WHERE views IS NOT NULL AND result = '' ORDER BY posted_at, id")) setViews(r.id, r.views);

export const REEL_SELECT = `
  SELECT r.*, s.title, s.slug, s.exported_at, p.name page, p.url page_url, w.name worker,
    CAST((julianday('now') - julianday(r.posted_at)) * 24 AS INT) hours_since_post,
    CAST((julianday('now') - julianday(r.updated_at)) * 24 AS INT) hours_in_status
  FROM reels r JOIN stories s ON s.id = r.story_id
  LEFT JOIN pages p ON p.id = r.page_id LEFT JOIN workers w ON w.id = r.worker_id`;

/** Story status, derived from its reels so the admin never sets it by hand. */
export function storyStatus(s: { exported_at?: string | null }, reels: { status: string }[]): [string, string] {
  if (!s.exported_at) return ['Nháp', 'yellow'];
  if (!reels.some((r) => r.status === 'posted' || r.status === 'done')) return ['Đã lên blog', 'blue'];
  if (reels.every((r) => r.status === 'done')) return ['Xong', 'green'];
  return ['Đang chạy reel', 'orange'];
}
