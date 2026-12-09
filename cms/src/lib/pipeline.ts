// Story writing in 3 Claude calls: outline (structured) → write from the outline → editor review with small fixes.
// Used by "Viết bằng Claude" (jobs.ts) and "Từ link Facebook" (source-jobs.ts).
import { runClaude } from './claude.ts';
import { system, OUTLINE_SCHEMA, REVIEW_SCHEMA, outlinePrompt, writeFromOutlinePrompt, reviewPrompt, shotCount, type ReelSeconds } from './prompts.ts';
import { parseClaude, storyChecks, reelChecks, splitParts, applyEdits, setBlockTitle } from './story.ts';

export type WriteInput = { source: string; parts: number; words: number; genre: string; notes: string; model?: string; reels?: number; seconds?: ReelSeconds; visual?: string; adapt?: boolean };
export type Review = { score: number; verdict: string; adsense_ok: boolean; title?: string; issues: { part: number; kind: string; problem: string }[];
  edits: { find: string; replace: string }[]; checks: string[]; applied: string[]; skipped: string[] };

const EDITOR = 'You are a meticulous fiction editor. Reply with the structured review only.';

export async function writeStory(v: WriteInput, stage: (s: string) => void, saved: { outline?: any; text?: string } = {}) {
  let cost = 0;
  const model = v.model || undefined;
  let outline = saved.outline;
  if (!outline) {
    stage('1/3 Claude lập dàn ý: nhân vật, mốc thời gian, cliffhanger');
    const r = await runClaude(outlinePrompt(v), system(), 12 * 60_000, model, undefined, OUTLINE_SCHEMA);
    outline = JSON.parse(r.text); cost += r.cost ?? 0;
  }
  let text = saved.text;
  if (!text) {
    stage('2/3 Claude viết truyện theo dàn ý');
    const r = await runClaude(writeFromOutlinePrompt({ ...v, outline }), system(), 25 * 60_000, model);
    text = r.text; cost += r.cost ?? 0;
  }
  stage('3/3 Biên tập viên kiểm tra và sửa lỗi nhỏ');
  const p = parseClaude(text);
  if (!p.story) throw new Error('Claude chưa trả về truyện');
  const part1 = splitParts(p.story.body)[0]?.text ?? '';
  const checks = [...storyChecks(p.story, { parts: v.parts, words: v.words, source: v.source }),
    ...p.reels.flatMap((r) => reelChecks(r, part1, shotCount(v.seconds ?? 15)).map((x) => `Reel ${r.variant}: ${x}`))];
  let review: Review;
  try {
    const r = await runClaude(reviewPrompt({ title: p.story.title, body: p.story.body, outline, checks, reference: v.source ? v.source.slice(0, 6000) : '', adapt: v.adapt, reels: text.includes('=== REEL') ? text.slice(text.indexOf('=== REEL')) : '' }), EDITOR, 12 * 60_000, model, undefined, REVIEW_SCHEMA);
    cost += r.cost ?? 0;
    const j = JSON.parse(r.text);
    const e = applyEdits(text, j.edits || []);
    text = e.text;
    if (j.title && j.title.trim() && j.title.trim() !== p.story.title) text = setBlockTitle(text, j.title.trim());
    review = { ...j, checks, applied: e.applied, skipped: e.skipped };
  } catch (e: any) {
    // The story is still usable without the review; keep the automatic checks.
    review = { score: 0, verdict: `Không chạy được bước biên tập: ${String(e.message).slice(0, 200)}`, adsense_ok: true, issues: [], edits: [], checks, applied: [], skipped: [] };
  }
  return { text, outline, review, cost };
}

/** Editor pass on an existing story (button "Biên tập lại"). Returns the fixed title/body and the report. */
export async function reviewStory(s: { title: string; body: string; outline_json?: string; source?: string }, o: { parts: number; words: number; model?: string }) {
  const outline = s.outline_json ? JSON.parse(s.outline_json) : undefined;
  const checks = storyChecks(s, { parts: o.parts, words: o.words });
  const r = await runClaude(reviewPrompt({ title: s.title, body: s.body, outline, checks }), EDITOR, 12 * 60_000, o.model, undefined, REVIEW_SCHEMA);
  const j = JSON.parse(r.text);
  const e = applyEdits(s.body, j.edits || []);
  const title = j.title && j.title.trim() ? j.title.trim() : s.title;
  return { title, body: e.text, review: { ...j, checks, applied: e.applied, skipped: e.skipped } as Review, cost: r.cost };
}
