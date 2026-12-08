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

// ---------- Editor helpers (pipeline.ts) ----------

const wordsOf = (t: string) => t.split(/\s+/).filter(Boolean);

/** Share of the story's 8-word sequences that also appear in the source (0..1). High = copied text. */
export function overlap(story: string, source: string, n = 8) {
  const norm = (t: string) => wordsOf(t.toLowerCase().replace(/[^a-z0-9'\s]/g, ' '));
  const grams = (w: string[]) => { const s = new Set<string>(); for (let i = 0; i + n <= w.length; i++) s.add(w.slice(i, i + n).join(' ')); return s; };
  const a = grams(norm(story)), b = grams(norm(source));
  if (!a.size || !b.size) return 0;
  let hit = 0; for (const g of a) if (b.has(g)) hit++;
  return hit / a.size;
}

/** Rule checks that need no model. Messages are Vietnamese, shown in the CMS. */
export function storyChecks(s: { title: string; body: string }, o: { parts: number; words: number; source?: string }) {
  const out: string[] = [];
  const tw = wordsOf(s.title).length;
  if (tw > 10) out.push(`Tiêu đề dài ${tw} từ (nên ≤ 10).`);
  const parts = splitParts(s.body);
  if (parts.length !== o.parts) out.push(`Có ${parts.length} part, cấu hình là ${o.parts}.`);
  parts.forEach((p, i) => { if (p.n !== i + 1) out.push(`Part ${p.n} sai thứ tự.`); });
  for (const p of parts) {
    const w = wordsOf(p.text).length;
    if (w > o.words) out.push(`Part ${p.n} dài ${w} từ (giới hạn ${o.words}).`);
    else if (w < o.words * (p.n === 1 ? 0.6 : 0.75)) out.push(`Part ${p.n} chỉ ${w} từ, quá ngắn so với ${o.words}: thêm cảnh và thoại.`);
  }
  const tells = [/—/g, /it'?s not just\b/gi, /little did (i|we|she|he) know/gi, /a testament to/gi, /breath i didn'?t know/gi, /something shifted/gi];
  const tellHits = tells.reduce((n, r) => n + (s.body.match(r)?.length ?? 0), 0);
  if (tellHits >= 3) out.push(`Có ${tellHits} dấu hiệu văn AI (gạch ngang dài, "It's not just", "little did I know"...): nên sửa cho giống người viết.`);
  if (o.source) {
    const r = overlap(s.body, o.source);
    if (r > 0.02) out.push(`${Math.round(r * 100)}% cụm 8 từ trùng với truyện nguồn: có đoạn bị chép.`);
  }
  return out;
}

/** Apply editor find/replace edits that match exactly once; report the rest. */
export function applyEdits(text: string, edits: { find: string; replace: string }[]) {
  const applied: string[] = [], skipped: string[] = [];
  for (const e of edits) {
    const find = e.find?.trim();
    if (!find || find === e.replace?.trim()) continue;
    const first = text.indexOf(find);
    if (first < 0 || text.indexOf(find, first + 1) >= 0) { skipped.push(find); continue; }
    text = text.slice(0, first) + e.replace.trim() + text.slice(first + find.length);
    applied.push(find);
  }
  return { text, applied, skipped };
}

/** Replace the title: line of a Claude block's front matter. */
export const setBlockTitle = (text: string, title: string) =>
  text.replace(/^(---\n[\s\S]*?^title:)[^\n]*$/m, `$1 ${JSON.stringify(title)}`);

/**
 * Rule checks on a reel (no model), for the six-beat prompt format in prompts.ts:
 * "Characters:" list, "Location:", "[0-3s] ..." beats with dialogue lines as `Name: "line"`.
 */
export function reelChecks(r: { hook: string; caption: string; prompt: string }, partText: string, shots: number) {
  const out: string[] = [];
  const norm = (t: string) => t.toLowerCase().replace(/[“”"]/g, '').replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const hook = r.hook.replace(/^["“{]|["”}]$/g, '').trim();
  const hw = wordsOf(hook).length;
  if (!hook) out.push('Reel thiếu hook.');
  else {
    if (hw > 15) out.push(`Hook dài ${hw} từ (tối đa 15).`);
    if (!norm(partText).includes(norm(hook))) out.push(`Hook "${hook}" không phải câu thoại có trong Part: hook phải là câu nhân vật nói trong truyện.`);
  }
  const cw = wordsOf(r.caption).length;
  if (cw < 350 || cw > 750) out.push(`Caption dài ${cw} từ (cần 400-700 từ kể lại Part).`);
  const p = r.prompt;
  const runs = Math.max(1, Math.round(shots / 6));
  if (p.length > 2100 * runs) out.push(`Prompt dài ${p.length} ký tự (tối đa ${2100 * runs}): CapCut/Dreamina từ chối hoặc cắt prompt dài.`);
  const risky = [...new Set(p.toLowerCase().match(/\b(blood\w*|bleed\w*|wounds?|scratch\w*|bruis\w*|slap\w*|kill\w*|dead|rip(s|ped)?|tear(s)? off|tore|injur\w*|gun\w*|knife)\b/g) ?? [])];
  if (risky.length) out.push(`Prompt có từ dễ bị bộ lọc CapCut/Dreamina chặn: ${risky.join(', ')}.`);
  const beats = [...p.matchAll(/^\[(\d+)\s*-\s*(\d+)\s*s\]([^\n]*)((?:\n(?!\[)[^\n]*)*)/gm)];
  if (beats.length !== shots) out.push(`Prompt có ${beats.length} nhịp [0-3s]…, cần đúng ${shots}.`);
  if (!/^Characters:/m.test(p)) out.push('Prompt thiếu phần "Characters:".');
  if (!/^Location:/m.test(p)) out.push('Prompt thiếu phần "Location:".');
  const lines = [...p.matchAll(/^[A-Z][\w .'()-]{0,60}:\s*"([^"]+)"/gm)].map((m) => m[1]);
  if (lines.length < 2) out.push('Prompt có dưới 2 câu thoại dạng Tên: "câu".');
  for (const l of lines) if (wordsOf(l).length > 15) out.push(`Câu thoại "${l.slice(0, 60)}…" dài ${wordsOf(l).length} từ (tối đa 15).`);
  // One face per close-up: two named people in a close-up beat make Seedance squeeze their faces together.
  const names = [...(p.match(/^Characters:\s*([\s\S]*?)(?=\n\s*\n|\nLocation:)/m)?.[1] ?? '').matchAll(/^-\s*([A-Z][\w'-]+)/gm)].map((m) => m[1]);
  beats.forEach((b, i) => {
    if (!/close-up|macro/i.test(b[3].split('.')[0])) return;
    const action = b[3] + b[4].replace(/^[A-Z][\w .'()-]{0,60}:\s*"[^"]*"/gm, '');
    // A listener as a blurred shoulder in the foreground is fine (that is the recommended framing).
    const clauses = action.split(/[;,.]/).filter((c) => !/blurred|shoulder|foreground|out of focus|off-screen/i.test(c));
    const inShot = names.filter((n) => clauses.some((c) => new RegExp(`\\b${n}\\b`).test(c)));
    if (inShot.length > 1) out.push(`Nhịp [${b[1]}-${b[2]}s] là cận cảnh nhưng có ${inShot.join(' và ')}: dễ bị dính 2 mặt vào nhau, dùng Medium two-shot / Over-the-shoulder hoặc chỉ 1 người.`);
  });
  if (/video call|facetime|face fills the (screen|call)|on the (phone|laptop) screen, \w+'s face/i.test(p)) out.push('Prompt có video call / khuôn mặt trên màn hình: model hay render lỗi, cho nhân vật có mặt trực tiếp.');
  const action = beats.map((b) => b[3] + b[4].replace(/^[A-Z][\w .'()-]{0,60}:\s*"[^"]*"/gm, '')).join('\n');
  for (const m of action.matchAll(/"([^"]+)"/g)) if (wordsOf(m[1]).length > 2) out.push(`Chữ trên hình "${m[1]}" dài hơn 2 từ: model render chữ méo.`);
  if (beats[0] && !/:\s*"/.test(beats[0][4])) out.push('Nhịp [0-3s] chưa có câu thoại hook.');
  const last = beats.at(-1);
  if (last && /:\s*"([^"]+)"/.test(last[4]) && wordsOf(last[4].match(/:\s*"([^"]+)"/)![1]).length > 10) out.push('Câu cuối reel dài hơn 10 từ: nên là câu hỏi/đe doạ ngắn.');
  return out;
}
