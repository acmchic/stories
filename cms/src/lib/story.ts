// Pure helpers (no DB), covered by story.test.ts.

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'story';

const PART_RE = /^[ \t]*(?:#+[ \t]*)?\**[ \t]*(?:Part|Chapter)[ \t]+(\d+)[ \t]*(?:[:.\-–—][ \t]*(.*?))?[ \t]*\**[ \t]*$/gim;
const clean = (t: string) => t.replace(/^[#>*\s"]+|[*\s"]+$/g, '').trim();

/** Fenced ``` blocks in order (language tag dropped). */
export const codeBlocks = (text: string) => [...text.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((m) => m[1].trim());

/**
 * Story reply into fields. Accepts "TITLE:/DESCRIPTION:" style, or the docs style
 * (title on the first line, "Part 1 - Title" / "Chapter 1: Title" headings, optionally inside a code block).
 */
export function parseStory(text: string) {
  text = text.replace(/<think>[\s\S]*?<\/think>/g, '');
  const blocks = codeBlocks(text);
  const src = blocks.find((b) => PART_RE.test(b) && !(PART_RE.lastIndex = 0)) ?? text;
  PART_RE.lastIndex = 0;
  const first = PART_RE.exec(src);
  PART_RE.lastIndex = 0;
  if (!first) throw new Error('Không tìm thấy tiêu đề phần "Part 1 - …" trong nội dung đã dán');
  const head = src.slice(0, first.index);
  const title = clean(head.match(/^\W*TITLE:?\**:?\s*(.+)$/im)?.[1] ?? head.split('\n').map(clean).find((l) => l && !/^(sure|here|okay|block|description)/i.test(l)) ?? '');
  let description = clean(head.match(/^\W*DESCRIPTION:?\**:?\s*(.+)$/im)?.[1] ?? '');
  const body = src.slice(first.index).replace(PART_RE, (_m, n, t) => `## Part ${n}: ${clean(t ?? '') || `Part ${n}`}`).trim();
  if (!title) throw new Error('Không tìm thấy tên truyện (dòng đầu tiên) trong nội dung đã dán');
  if (!description) description = (splitParts(body)[0]?.text.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ') ?? '').slice(0, 220);
  return { title, description, body };
}

export function splitParts(body: string) {
  const c = body.split(/^## Part (\d+):\s*(.+)$/m);
  const parts = [];
  for (let j = 1; j < c.length; j += 3) parts.push({ n: Number(c[j]), title: c[j + 1].trim(), text: c[j + 2].trim() });
  return parts;
}

export function toSeedFile(s: { title: string; description: string; genre: string; body: string; cover?: string }) {
  const q = (v: string) => JSON.stringify(v ?? '');
  const cover = s.cover ? `cover: ${q(s.cover)}\n` : '';
  return `---\ntitle: ${q(s.title)}\ndescription: ${q(s.description)}\ngenre: ${q(s.genre)}\n${cover}---\n\n${s.body.trim()}\n`;
}

/** Minimal RFC4180 CSV parser (quotes, escaped quotes, CRLF, BOM). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], f = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
      else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

/** Stable id for a reel/video URL: the longest digit run (Facebook video/reel id). */
export const videoId = (url: string) => (String(url).match(/\d{8,}/g) ?? []).sort((a, b) => b.length - a.length)[0] ?? String(url).trim();

/** Map Meta Business Suite export rows to {id, views}. Finds link + views columns by header name. */
export function viewsFromCsv(text: string) {
  const [head, ...rows] = parseCsv(text);
  if (!head) return [];
  const h = head.map((x) => x.toLowerCase());
  const li = h.findIndex((x) => /permalink|link|url/.test(x));
  const ii = h.findIndex((x) => /^(post id|video id|id)$/.test(x.trim()));
  const vi = h.findIndex((x) => /views|plays/.test(x));
  if (vi < 0 || (li < 0 && ii < 0)) throw new Error('CSV needs a link/permalink (or Post ID) column and a Views/Plays column');
  return rows
    .map((r) => ({ id: videoId(r[li >= 0 ? li : ii] ?? ''), views: Number(String(r[vi]).replace(/[^\d]/g, '')) || 0 }))
    .filter((r) => r.id);
}

// ---------- Paste-in from Claude ----------

const REEL_RE = /^[ \t]*\**[ \t]*={2,}[ \t]*REEL[ \t]+([A-Z0-9]+)[ \t]*={2,}\**[ \t]*$/gim;
const REEL_KEYS = ['part', 'hook', 'cover_text', 'caption', 'prompt'] as const;
export type ReelDraft = { variant: string; part: number; hook: string; cover_text: string; caption: string; prompt: string };

/** "key: value" blocks; a value runs until the next known key line. */
function keyed(text: string, keys: readonly string[]) {
  const out: Record<string, string> = {};
  const re = new RegExp(`^[ \\t]*\\**(${keys.join('|')})\\**[ \\t]*:[ \\t]*`, 'gim');
  const hits = [...text.matchAll(re)];
  hits.forEach((m, i) => {
    const end = i + 1 < hits.length ? hits[i + 1].index : text.length;
    out[m[1].toLowerCase()] = unfence(text.slice(m.index! + m[0].length, end));
  });
  return out;
}
const unfence = (t: string) => { const b = codeBlocks(t); return (b.length === 1 && t.trim().startsWith('```') ? b[0] : t).trim(); };

/** "=== REEL A ===" sections → reel drafts. */
export function parseReels(text: string): ReelDraft[] {
  const parts = text.split(REEL_RE);
  const out: ReelDraft[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const k = keyed(parts[i + 1], REEL_KEYS);
    out.push({ variant: parts[i].toUpperCase(), part: Number(k.part) || 1, hook: k.hook ?? '', cover_text: k.cover_text ?? '', caption: k.caption ?? '', prompt: k.prompt ?? '' });
  }
  return out;
}

/**
 * The whole block Claude returns: optional front matter (title/slug/description/genre),
 * "## Part N: Title" story, then "=== REEL A ===" sections. Story part is optional (reels for an existing story).
 */
export function parseClaude(text: string) {
  text = text.replace(/\r\n/g, '\n').trim();
  REEL_RE.lastIndex = 0;
  const m = REEL_RE.exec(text);
  REEL_RE.lastIndex = 0;
  const storyText = (m ? text.slice(0, m.index) : text).trim();
  const reels = m ? parseReels(text.slice(m.index)) : [];
  const fm = storyText.match(/^---\n([\s\S]*?)\n---\n?/);
  const meta = fm ? keyed(fm[1], ['title', 'slug', 'description', 'genre']) : {};
  for (const k in meta) meta[k] = meta[k].replace(/^["']|["']$/g, '');
  let story: { title: string; slug: string; description: string; genre: string; body: string } | null = null;
  const rest = fm ? storyText.slice(fm[0].length) : storyText;
  if (/^[ \t]*(?:#+[ \t]*)?\**[ \t]*(?:Part|Chapter)[ \t]+\d+/im.test(rest)) {
    const p = parseStory((meta.title ? `TITLE: ${meta.title}\n` : '') + (meta.description ? `DESCRIPTION: ${meta.description}\n` : '') + rest);
    story = { title: p.title, slug: meta.slug ? slugify(meta.slug) : slugify(p.title), description: p.description, genre: meta.genre || 'Family Drama', body: p.body };
  }
  if (!story && !reels.length) throw new Error('Không thấy truyện ("## Part 1: …") hay khối "=== REEL A ===" nào trong nội dung đã dán');
  return { story, reels, slug: story?.slug ?? (meta.slug ? slugify(meta.slug) : '') };
}

// ---------- Reel results ----------

/**
 * Win / normal / fail for a reel's views, against the average of the Page's earlier measured reels
 * (or the whole account's when the Page has fewer than 3). No history at all: fixed 1,000 / 200.
 */
export function reelResult(views: number, pageAvg: number | null, pageCount: number, globalAvg: number | null) {
  const avg = pageCount >= 3 && pageAvg != null ? pageAvg : globalAvg;
  if (avg == null || avg <= 0) return views >= 1000 ? 'win' : views < 200 ? 'fail' : 'normal';
  return views > avg ? 'win' : views < avg / 3 ? 'fail' : 'normal';
}
