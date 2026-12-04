// Pure helpers (no DB), covered by story.test.ts.

export const fill = (tpl: string, vars: Record<string, string | number>) =>
  tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? String(vars[k]) : m));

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
  if (!first) throw new Error('Không tìm thấy tiêu đề phần "Part 1 - …" trong câu trả lời của model');
  const head = src.slice(0, first.index);
  const title = clean(head.match(/^\W*TITLE:?\**:?\s*(.+)$/im)?.[1] ?? head.split('\n').map(clean).find((l) => l && !/^(sure|here|okay|block|description)/i.test(l)) ?? '');
  let description = clean(head.match(/^\W*DESCRIPTION:?\**:?\s*(.+)$/im)?.[1] ?? '');
  const body = src.slice(first.index).replace(PART_RE, (_m, n, t) => `## Part ${n}: ${clean(t ?? '') || `Part ${n}`}`).trim();
  if (!title) throw new Error('Không tìm thấy tên truyện (dòng đầu tiên) trong câu trả lời của model');
  if (!description) description = (splitParts(body)[0]?.text.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ') ?? '').slice(0, 220);
  // All-in-one docs prompt: blocks after the story are "hook line + summary"
  const extra = blocks.filter((b) => b !== src);
  const versions = extra.length ? extra.map(hookVersion).filter((v) => v.hook) : [];
  return { title, description, body, versions };
}

const hookVersion = (b: string) => {
  const lines = b.split('\n');
  const i = lines.findIndex((l) => clean(l));
  return { hook: clean(lines[i] ?? '').replace(/^(\d+\.|hook\s*\d*\s*:)\s*/i, ''), summary: lines.slice(i + 1).join('\n').trim() };
};

/** "=== LABEL n ===" sections, e.g. VIDEO / VERSION / REFERENCE / POSTER. Returns {label, n, text}. */
export function sections(text: string) {
  text = text.replace(/<think>[\s\S]*?<\/think>/g, '');
  const parts = text.split(/^[ \t]*\**={2,}[ \t]*([A-Z]+)(?:[ \t]+(\d+))?[ \t]*={2,}\**[ \t]*$/m);
  const out: { label: string; n: number; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 3) out.push({ label: parts[i], n: Number(parts[i + 1] ?? 0), text: unfence(parts[i + 2]) });
  return out;
}
const unfence = (t: string) => { const b = codeBlocks(t); return (b.length === 1 ? b[0] : t).trim(); };

/** Hook step reply → [{hook, summary}] (=== VERSION n === sections, else code blocks). */
export function parseHookVersions(text: string) {
  const s = sections(text).filter((x) => x.label === 'VERSION');
  const v = (s.length ? s.map((x) => x.text) : codeBlocks(text)).map(hookVersion).filter((x) => x.hook);
  if (!v.length) throw new Error('Model không trả về hook theo định dạng "=== VERSION n ==="');
  return v;
}

/** Video step reply → prompt per video variant (=== VIDEO n ===, else code blocks, else whole text). */
export function parseVideos(text: string) {
  const s = sections(text).filter((x) => x.label === 'VIDEO').map((x) => x.text);
  if (s.length) return s;
  const b = codeBlocks(text);
  return b.length ? b : [text.replace(/<think>[\s\S]*?<\/think>/g, '').trim()];
}

/** Images step reply → {poster, refs[]} */
export function parseImages(text: string) {
  const s = sections(text);
  const poster = s.find((x) => x.label === 'POSTER')?.text ?? '';
  const refs = s.filter((x) => x.label === 'REFERENCE').map((x) => x.text);
  if (!poster && !refs.length) throw new Error('Model không trả về "=== POSTER ===" / "=== REFERENCE n ==="');
  return { poster, refs };
}

/** Seedance clips are max 15 s: longer videos are written as consecutive 15 s segments. */
export function durationRule(seconds: number) {
  const n = Math.ceil(seconds / 15);
  if (n <= 1) return `Total length ${seconds} s, at most 4 shots.`;
  return `Total length ${seconds} s but each clip is max 15 s: split every video into ${n} consecutive segments labelled "SEGMENT 1/${n}" … "SEGMENT ${n}/${n}" (the last one ${seconds - 15 * (n - 1)} s). Each segment is a complete standalone prompt that repeats the same character/continuity block, has at most 4 shots with timestamps starting at 0 s, and continues exactly where the previous segment ended. Only the last segment ends on the cliffhanger.`;
}

export function splitParts(body: string) {
  const c = body.split(/^## Part (\d+):\s*(.+)$/m);
  const parts = [];
  for (let j = 1; j < c.length; j += 3) parts.push({ n: Number(c[j]), title: c[j + 1].trim(), text: c[j + 2].trim() });
  return parts;
}

/** Strip <think> blocks and markdown fences, return first JSON object. */
export function parseJson(text: string) {
  const s = text.replace(/<think>[\s\S]*?<\/think>/g, '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('Model did not return JSON');
  return JSON.parse(s.slice(a, b + 1));
}

const ts = (sec: number) => {
  const ms = Math.round(sec * 1000);
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

/** CapCut-importable SRT: each shot's subtitle lines spread evenly over its duration. */
export function toSrt(shots: { seconds?: number; voiceover?: string; subtitles?: string[] }[]) {
  const out: string[] = [];
  let n = 1, t = 0;
  for (const s of shots) {
    const dur = Number(s.seconds) || 15;
    const lines = s.subtitles?.length ? s.subtitles : [s.voiceover ?? ''];
    const d = dur / lines.length;
    lines.forEach((l, i) => out.push(`${n++}\n${ts(t + i * d)} --> ${ts(t + (i + 1) * d)}\n${l}\n`));
    t += dur;
  }
  return out.join('\n');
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
