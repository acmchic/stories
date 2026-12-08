// Background writing jobs: Claude Code writes, the CMS saves the result as a draft story and/or reels.
import { one, run } from './db.ts';
import { runClaude } from './claude.ts';
import { system, reelsPrompt, CAST_SCHEMA, castPrompt, reelSeconds, videoPromptOnly, shotCount } from './prompts.ts';
import { writeStory, reviewStory } from './pipeline.ts';
import { parseClaude, splitParts, reelChecks } from './story.ts';
import { addReels, uniqueSlug } from './reels.ts';
import { autoImages } from './images.ts';

export type StoryInput = { source: string; source_url: string; blog_url?: string; parts: number; words: number; genre: string; notes: string; model: string; seconds?: number };

function finish(id: number, fn: () => Promise<{ text: string; cost?: number; storyId?: number }>) {
  fn().then(
    (r) => run("UPDATE jobs SET status = 'done', output = ?, cost_usd = ?, story_id = COALESCE(?, story_id), finished_at = datetime('now') WHERE id = ?", r.text, r.cost ?? null, r.storyId ?? null, id),
    (e) => run("UPDATE jobs SET status = 'error', error = ?, finished_at = datetime('now') WHERE id = ?", String(e?.message ?? e), id),
  );
}

/** Save Claude's block: errors keep the raw text on the job so it can be fixed and pasted by hand. */
async function save(id: number, text: string, sourceUrl = '', extra: { outline?: any; review?: any } = {}) {
  run('UPDATE jobs SET output = ? WHERE id = ?', text, id);
  const p = parseClaude(text);
  let storyId: number;
  if (p.story) {
    const r = run('INSERT INTO stories (slug, title, description, genre, body, source_url) VALUES (?, ?, ?, ?, ?, ?)',
      `draft-${Date.now()}`, p.story.title, p.story.description, p.story.genre, p.story.body, sourceUrl);
    storyId = Number(r.lastInsertRowid);
    run('UPDATE stories SET slug = ?, outline_json = ?, review_json = ? WHERE id = ?', uniqueSlug(p.story.slug || p.story.title, storyId),
      extra.outline ? JSON.stringify(extra.outline) : '', extra.review ? JSON.stringify(extra.review) : '', storyId);
  } else {
    storyId = one('SELECT id FROM stories WHERE slug = ?', p.slug)?.id;
    if (!storyId) throw new Error(`Không tìm thấy truyện slug "${p.slug}"`);
  }
  addReels(storyId, p.reels);
  return storyId;
}

export function startStoryJob(v: StoryInput) {
  const id = Number(run("INSERT INTO jobs (kind, input_json) VALUES ('story', ?)", JSON.stringify(v)).lastInsertRowid);
  const stage = (x: string) => run('UPDATE jobs SET stage = ? WHERE id = ?', x, id);
  finish(id, async () => {
    const r = await writeStory({ ...v, model: v.model || undefined, reels: 1, seconds: reelSeconds(v.seconds) }, stage);
    run('UPDATE jobs SET outline_json = ? WHERE id = ?', JSON.stringify(r.outline), id);
    const storyId = await save(id, r.text, v.source_url, r);
    const n = autoImages(storyId);
    stage(`Đã lưu nháp truyện, reel và báo cáo biên tập${n ? ` · đang tạo ${n} ảnh` : ''}`);
    return { text: r.text, cost: r.cost, storyId };
  });
  return id;
}

/** Character sheet (looks) for a story written before the outline step existed. */
export function startCastJob(storyId: number) {
  const s = one('SELECT * FROM stories WHERE id = ?', storyId);
  const reel = one("SELECT prompt FROM reels WHERE story_id = ? AND prompt != '' ORDER BY part, variant LIMIT 1", storyId);
  const id = Number(run("INSERT INTO jobs (kind, story_id, input_json, stage) VALUES ('cast', ?, '{}', 'Claude lập hồ sơ nhân vật')", storyId).lastInsertRowid);
  finish(id, async () => {
    const r = await runClaude(castPrompt({ title: s.title, body: s.body, reelPrompt: reel?.prompt }), system(), 8 * 60_000, 'sonnet', undefined, CAST_SCHEMA);
    const cur = s.outline_json ? JSON.parse(s.outline_json) : {};
    run('UPDATE stories SET outline_json = ? WHERE id = ?', JSON.stringify({ ...cur, ...JSON.parse(r.text) }), storyId);
    return r;
  });
  return id;
}

/** Editor pass on the saved story: small exact fixes are applied, the rest is reported. */
export function startReviewJob(storyId: number, model = '') {
  const id = Number(run("INSERT INTO jobs (kind, story_id, input_json, stage) VALUES ('review', ?, '{}', 'Biên tập viên đang đọc truyện')", storyId).lastInsertRowid);
  finish(id, async () => {
    const s = one('SELECT * FROM stories WHERE id = ?', storyId);
    const parts = splitParts(s.body);
    const r = await reviewStory(s, { parts: parts.length, words: 3000, model: model || undefined });
    run('UPDATE stories SET title = ?, body = ?, review_json = ? WHERE id = ?', r.title, r.body, JSON.stringify(r.review), storyId);
    return { text: JSON.stringify(r.review), cost: r.cost };
  });
  return id;
}

export function startReelsJob(storyId: number, part: number, notes: string, model = '') {
  const s = one('SELECT * FROM stories WHERE id = ?', storyId);
  const cast = (() => { try { return JSON.parse(s.outline_json || '{}').characters ?? []; } catch { return []; } })();
  if (cast.length) notes = `${notes}\nIn the reel's Characters list use exactly these character looks so every reel matches: ${cast.map((c: any) => `${c.name} (${c.age}): ${c.look}`).join('; ')}`.trim();
  const p = splitParts(s.body).find((x) => x.n === part);
  // Same length as the story's existing reels ("[FORMAT] Vertical 9:16, 30 s"), default 15 s.
  const prev = one("SELECT prompt FROM reels WHERE story_id = ? AND prompt != '' ORDER BY id LIMIT 1", storyId)?.prompt ?? '';
  const seconds = reelSeconds(/Run 2|\b30 s\b|30-second/.test(prev) ? 30 : 15);
  if (!p) throw new Error(`Truyện không có Part ${part}`);
  const id = Number(run("INSERT INTO jobs (kind, story_id, input_json) VALUES ('reels', ?, ?)", storyId, JSON.stringify({ part, notes })).lastInsertRowid);
  finish(id, async () => {
    const r = await runClaude(reelsPrompt({ title: s.title, slug: s.slug, part, partTitle: p.title, text: p.text, notes, seconds }), system(), 10 * 60_000, model || undefined);
    await save(id, r.text);
    return r;
  });
  return id;
}

/**
 * "Tạo lại prompt": rewrite only the video prompt of one reel (story, hook and caption stay).
 * The automatic reel checks run on the result; one more attempt gets the misses fed back, and the better one is kept.
 */
export function startPromptJob(reelId: number, model = '') {
  const r = one('SELECT * FROM reels WHERE id = ?', reelId);
  if (!r) throw new Error('Không tìm thấy reel');
  const s = one('SELECT * FROM stories WHERE id = ?', r.story_id);
  const p = splitParts(s.body).find((x) => x.n === r.part);
  if (!p) throw new Error(`Truyện không có Part ${r.part}`);
  const seconds = reelSeconds(/Run 2|\b30 s\b|30-second/.test(r.prompt) ? 30 : 15);
  const cast = (() => { try { return (JSON.parse(s.outline_json || '{}').characters ?? []).map((c: any) => `${c.name} (${c.age}): ${c.look}`).join('; '); } catch { return ''; } })();
  const id = Number(run("INSERT INTO jobs (kind, story_id, input_json, stage) VALUES ('prompt', ?, ?, 'Claude đang viết lại prompt video')", r.story_id, JSON.stringify({ part: r.part, reel: reelId })).lastInsertRowid);
  // Only issues about the prompt itself (hook and caption are not rewritten here).
  const issues = (prompt: string) => reelChecks({ hook: r.hook, caption: r.caption, prompt }, p.text, shotCount(seconds)).filter((x) => !/^(Hook|Caption|Reel thiếu hook)/.test(x));
  finish(id, async () => {
    let best = '', bestIssues: string[] = [], cost = 0;
    for (let i = 0; i < 2; i++) {
      run('UPDATE jobs SET stage = ? WHERE id = ?', i ? `Lần 2: sửa ${bestIssues.length} lỗi còn lại` : 'Claude đang viết lại prompt video', id);
      const out = await runClaude(videoPromptOnly({ title: s.title, part: r.part, text: p.text, hook: r.hook, seconds, cast, fix: bestIssues }), system(), 6 * 60_000, model || undefined);
      cost += out.cost ?? 0;
      const prompt = out.text.slice(Math.max(0, out.text.indexOf('Create a'))).replace(/```\w*\n?/g, '').trim();
      const found = issues(prompt);
      if (!best || found.length < bestIssues.length) { best = prompt; bestIssues = found; }
      if (!bestIssues.length) break;
    }
    if (!best.startsWith('Create a')) throw new Error('Claude không trả về prompt bắt đầu bằng "Create a 15-second…"');
    run("UPDATE reels SET prompt = ?, updated_at = datetime('now') WHERE id = ?", best, reelId);
    return { text: bestIssues.length ? `Còn ${bestIssues.length} lỗi: ${bestIssues.join(' | ')}` : 'Prompt đạt mọi kiểm tra tự động.', cost, storyId: r.story_id };
  });
  return id;
}
