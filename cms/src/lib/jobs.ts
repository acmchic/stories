// Background writing jobs: Claude Code writes, the CMS saves the result as a draft story and/or reels.
import { one, run } from './db.ts';
import { runClaude } from './claude.ts';
import { SYSTEM, storyPrompt, reelsPrompt } from './prompts.ts';
import { parseClaude, splitParts } from './story.ts';
import { addReels, uniqueSlug } from './reels.ts';

export type StoryInput = { source: string; source_url: string; parts: number; words: number; genre: string; notes: string; model: string };

function finish(id: number, fn: () => Promise<{ text: string; cost?: number; storyId?: number }>) {
  fn().then(
    (r) => run("UPDATE jobs SET status = 'done', output = ?, cost_usd = ?, story_id = COALESCE(?, story_id), finished_at = datetime('now') WHERE id = ?", r.text, r.cost ?? null, r.storyId ?? null, id),
    (e) => run("UPDATE jobs SET status = 'error', error = ?, finished_at = datetime('now') WHERE id = ?", String(e?.message ?? e), id),
  );
}

/** Save Claude's block: errors keep the raw text on the job so it can be fixed and pasted by hand. */
async function save(id: number, text: string, sourceUrl = '') {
  run('UPDATE jobs SET output = ? WHERE id = ?', text, id);
  const p = parseClaude(text);
  let storyId: number;
  if (p.story) {
    const r = run('INSERT INTO stories (slug, title, description, genre, body, source_url) VALUES (?, ?, ?, ?, ?, ?)',
      `draft-${Date.now()}`, p.story.title, p.story.description, p.story.genre, p.story.body, sourceUrl);
    storyId = Number(r.lastInsertRowid);
    run('UPDATE stories SET slug = ? WHERE id = ?', uniqueSlug(p.story.slug || p.story.title, storyId), storyId);
  } else {
    storyId = one('SELECT id FROM stories WHERE slug = ?', p.slug)?.id;
    if (!storyId) throw new Error(`Không tìm thấy truyện slug "${p.slug}"`);
  }
  addReels(storyId, p.reels);
  return storyId;
}

export function startStoryJob(v: StoryInput) {
  const id = Number(run("INSERT INTO jobs (kind, input_json) VALUES ('story', ?)", JSON.stringify(v)).lastInsertRowid);
  finish(id, async () => {
    const r = await runClaude(storyPrompt(v), SYSTEM, 25 * 60_000, v.model || undefined);
    return { ...r, storyId: await save(id, r.text, v.source_url) };
  });
  return id;
}

export function startReelsJob(storyId: number, part: number, notes: string, model = '') {
  const s = one('SELECT * FROM stories WHERE id = ?', storyId);
  const p = splitParts(s.body).find((x) => x.n === part);
  if (!p) throw new Error(`Truyện không có Part ${part}`);
  const id = Number(run("INSERT INTO jobs (kind, story_id, input_json) VALUES ('reels', ?, ?)", storyId, JSON.stringify({ part, notes })).lastInsertRowid);
  finish(id, async () => {
    const r = await runClaude(reelsPrompt({ title: s.title, slug: s.slug, part, partTitle: p.title, text: p.text, notes }), SYSTEM, 10 * 60_000, model || undefined);
    await save(id, r.text);
    return r;
  });
  return id;
}
