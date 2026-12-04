// Story workflow from docs/: B1 story → B2 hooks → poster/reference image prompts → B3 video prompts.
// Each step is one LLM call; startJob() runs a list of steps in the background so the admin
// can close the tab (the story page polls while `job` is set).
import { one, run, latestTemplates, getSetting } from './db.ts';
import { chat, STEP_LABEL } from './llm.ts';
import { exportToBlog, blogUrl } from './blog.ts';
import { fill, parseStory, parseHookVersions, parseVideos, parseImages, splitParts, slugify, durationRule } from './story.ts';

export const DEFAULT_CONFIG = {
  parts: 8, words: 3000,                                   // docs: 8 chương, ≤3000 từ
  seconds: 15, aspect: '9:16', resolution: '480p', seedance: 'Seedance 2.0', variants: 3, // docs: B3
  tpl: {} as Record<string, number>,                       // template id per step
  model: {} as Record<string, string>,                     // per-story model override per step
  effort: {} as Record<string, string>,
  publish: true,                                           // auto-publish to blog after the story is written
};
export type Config = typeof DEFAULT_CONFIG;
export const configOf = (s: any): Config => ({ ...DEFAULT_CONFIG, ...JSON.parse(s?.config_json || '{}') });

export function uniqueSlug(title: string, id: number) {
  let slug = slugify(title), i = 2;
  while (one('SELECT 1 FROM stories WHERE slug = ? AND id != ?', slug, id)) slug = `${slugify(title)}-${i++}`;
  return slug;
}

const load = (id: number) => one('SELECT * FROM stories WHERE id = ?', id);
const template = (cfg: Config, kind: string) =>
  (cfg.tpl[kind] && one('SELECT body FROM templates WHERE id = ?', cfg.tpl[kind])?.body) || latestTemplates(kind)[0]?.body || '';
const opts = (cfg: Config, step: string) => ({ model: cfg.model[step] || undefined, effort: cfg.effort[step] || undefined });

function vars(s: any, cfg: Config, part = 1) {
  const parts = splitParts(s.body || '');
  const p = parts.find((x) => x.n === part) ?? parts[0];
  const p1 = parts[0];
  return {
    reference: s.reference || '', description: s.idea || '', idea: s.idea || '', genre: s.genre || 'Drama',
    parts: cfg.parts, words: cfg.words, title: s.title,
    part1: p1 ? `Part 1 - ${p1.title}\n\n${p1.text}` : '',
    story: p ? `${s.title} - Part ${p.n}: ${p.title}\n\n${p.text}` : '', part: p?.n ?? part,
    hook: JSON.parse(s.hooks_json || '{}').hooks?.[0] ?? '',
    seconds: cfg.seconds, aspect: cfg.aspect, resolution: cfg.resolution, seedance: cfg.seedance, variants: cfg.variants,
    duration_rule: durationRule(Number(cfg.seconds) || 15),
  };
}

const STEPS: Record<string, (id: number, part: number) => Promise<void>> = {
  publish: async (id) => {
    await exportToBlog(load(id));
    run("UPDATE stories SET exported_at = datetime('now') WHERE id = ?", id);
  },
  async story(id) {
    const s = load(id), cfg = configOf(s);
    const out = await chat('story', fill(template(cfg, 'story'), vars(s, cfg)), opts(cfg, 'story'));
    const p = parseStory(out);
    run('UPDATE stories SET title = ?, slug = ?, description = ?, body = ? WHERE id = ?', p.title, uniqueSlug(p.title, id), p.description, p.body, id);
    // all-in-one docs prompt already returns the 3 hook versions
    if (p.versions.length) run('UPDATE stories SET hooks_json = ? WHERE id = ?', JSON.stringify({ hooks: p.versions.map((v) => v.hook), captions: p.versions.map((v) => v.summary) }), id);
  },
  async hooks(id) {
    const s = load(id), cfg = configOf(s);
    const v = parseHookVersions(await chat('hooks', fill(template(cfg, 'hooks'), vars(s, cfg)), opts(cfg, 'hooks')));
    run('UPDATE stories SET hooks_json = ? WHERE id = ?', JSON.stringify({ hooks: v.map((x) => x.hook), captions: v.map((x) => x.summary) }), id);
  },
  async images(id) {
    const s = load(id), cfg = configOf(s);
    const r = parseImages(await chat('images', fill(template(cfg, 'images'), vars(s, cfg)), opts(cfg, 'images')));
    run('UPDATE stories SET images_json = ? WHERE id = ?', JSON.stringify(r), id);
  },
  async video(id, part) {
    const s = load(id), cfg = configOf(s);
    const variants = parseVideos(await chat('video', fill(template(cfg, 'video'), vars(s, cfg, part)), opts(cfg, 'video')));
    const all = JSON.parse(s.video_json || '{}');
    all[part] = { variants, settings: { seconds: cfg.seconds, aspect: cfg.aspect, resolution: cfg.resolution, seedance: cfg.seedance } };
    run('UPDATE stories SET video_json = ? WHERE id = ?', JSON.stringify(all), id);
  },
};

const running = new Set<number>();

/** Run steps in order in the background. `hooks` is skipped when `skipHooksIfPresent` and hooks exist. */
export function startJob(id: number, steps: string[], part = 1, skipHooksIfPresent = false) {
  if (running.has(id)) throw new Error('Truyện này đang chạy một bước khác, chờ xong đã.');
  // Auto-publish right after the story is (re)written, before the slower optional steps
  if (configOf(load(id)).publish && steps.includes('story') && !steps.includes('publish')) steps = [...steps.slice(0, steps.indexOf('story') + 1), 'publish', ...steps.slice(steps.indexOf('story') + 1)];
  running.add(id);
  run("UPDATE stories SET job = ?, job_error = '' WHERE id = ?", steps[0], id);
  (async () => {
    let step = steps[0];
    try {
      for (step of steps) {
        if (step === 'hooks' && skipHooksIfPresent && load(id).hooks_json) continue;
        run('UPDATE stories SET job = ? WHERE id = ?', step, id);
        await STEPS[step](id, part);
      }
    } catch (e: any) {
      run('UPDATE stories SET job_error = ? WHERE id = ?', `${STEP_LABEL[step] ?? step}: ${e.message}`, id);
    } finally {
      run("UPDATE stories SET job = '' WHERE id = ?", id);
      running.delete(id);
    }
  })();
}

/** Text for the first Facebook comment (docs: link to part 1 of the blog story). */
export const commentText = (slug: string) => {
  const base = blogUrl();
  return `Full story here 👉👉👉👉: ${base}/stories/${slug}/part-1/`;
};
