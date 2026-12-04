// Seeder: turns each seed/<slug>.md (one file = one whole story) into
//   src/content/stories/<slug>.md        (story metadata)
//   src/content/parts/<slug>/part-<n>.md (one page per part)
//   src/assets/covers/<slug>.webp        (thumbnail, generated if missing)
//
// Seed file format (this is also the format an AI pipeline should output):
//   ---
//   title: "Story title"
//   description: "One or two sentence teaser"
//   genre: "Family Drama"
//   palette: ["#7c2d3a", "#f4a261"]   # optional, cover colours
//   cover: "path/to/image.jpg"         # optional, use a real image instead of generated one
//   ---
//   ## Part 1: Part title
//   text...
//   ## Part 2: Part title
//   text...
//
// Usage: npm run seed            (only writes covers that do not exist yet)
//        npm run seed -- --covers (regenerate all covers)

import fs from 'node:fs/promises';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import { makeCover } from './cover.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const SEED_DIR = path.join(ROOT, 'seed');
const STORIES_DIR = path.join(ROOT, 'src/content/stories');
const PARTS_DIR = path.join(ROOT, 'src/content/parts');
const COVERS_DIR = path.join(ROOT, 'src/assets/covers');
const MAX_WORDS = 3000; // docs: chapters up to ~3000 words
// In-article ad slots: after paragraph 3, then every 6 paragraphs, max 3, never near the end.
// The slot's height is reserved in CSS, so a loading ad never pushes the text (no CLS).
const AD = { first: 3, every: 6, max: 3 };
function withAdSlots(text) {
  const paras = text.split(/\n{2,}/);
  const out = [];
  let slots = 0;
  paras.forEach((p, i) => {
    out.push(p);
    const k = i + 1;
    if (slots < AD.max && k >= AD.first && (k - AD.first) % AD.every === 0 && k < paras.length - 2) {
      slots++;
      out.push(`<div class="ad-slot" data-ad-slot="in-article-${slots}"></div>`);
    }
  });
  return out.join('\n\n');
}

const forceCovers = process.argv.includes('--covers');

const countWords = (s) => (s.match(/[A-Za-z0-9'’-]+/g) || []).length;
const yamlStr = (s) => JSON.stringify(String(s));

async function exists(p) {
  try { await fs.access(p); return true; } catch { return false; }
}

const files = (await fs.readdir(SEED_DIR)).filter((f) => f.endsWith('.md')).sort();
if (!files.length) {
  console.error('No seed files found in seed/');
  process.exit(1);
}

await fs.rm(STORIES_DIR, { recursive: true, force: true });
await fs.rm(PARTS_DIR, { recursive: true, force: true });
await fs.mkdir(STORIES_DIR, { recursive: true });
await fs.mkdir(PARTS_DIR, { recursive: true });
await fs.mkdir(COVERS_DIR, { recursive: true });

// Stagger publish dates so "newest" ordering is stable.
const now = Date.now();
let problems = 0;

for (const [i, file] of files.entries()) {
  const slug = file.replace(/\.md$/, '');
  const raw = await fs.readFile(path.join(SEED_DIR, file), 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) { console.error(`✗ ${file}: missing frontmatter`); problems++; continue; }
  const meta = parseYaml(m[1]);
  const body = m[2];

  const chunks = body.split(/^## Part (\d+):\s*(.+)$/m);
  // chunks = [before, n1, title1, text1, n2, title2, text2, ...]
  const parts = [];
  for (let j = 1; j < chunks.length; j += 3) {
    parts.push({ n: Number(chunks[j]), title: chunks[j + 1].trim(), text: chunks[j + 2].trim() });
  }
  if (!parts.length) { console.error(`✗ ${file}: no "## Part N: Title" headings`); problems++; continue; }

  // Cover
  const coverFile = path.join(COVERS_DIR, `${slug}.webp`);
  if (meta.cover) {
    const sharp = (await import('sharp')).default;
    await sharp(path.resolve(SEED_DIR, meta.cover)).resize(1200, 675, { fit: 'cover' }).webp({ quality: 80 }).toFile(coverFile);
  } else if (forceCovers || !(await exists(coverFile))) {
    await makeCover({ title: meta.title, genre: meta.genre, palette: meta.palette, out: coverFile });
  }

  const publishedAt = new Date(now - i * 86400000).toISOString().slice(0, 10);
  await fs.writeFile(
    path.join(STORIES_DIR, `${slug}.md`),
    [
      '---',
      `title: ${yamlStr(meta.title)}`,
      `description: ${yamlStr(meta.description)}`,
      `genre: ${yamlStr(meta.genre || 'Drama')}`,
      `cover: ../../assets/covers/${slug}.webp`,
      `parts: ${parts.length}`,
      `publishedAt: ${publishedAt}`,
      '---',
      '',
    ].join('\n'),
  );

  await fs.mkdir(path.join(PARTS_DIR, slug), { recursive: true });
  const report = [];
  for (const p of parts) {
    const words = countWords(p.text);
    if (words > MAX_WORDS) { problems++; report.push(`part ${p.n} has ${words} words (> ${MAX_WORDS})`); }
    await fs.writeFile(
      path.join(PARTS_DIR, slug, `part-${p.n}.md`),
      ['---', `story: ${slug}`, `part: ${p.n}`, `title: ${yamlStr(p.title)}`, `words: ${words}`, '---', '', withAdSlots(p.text), ''].join('\n'),
    );
  }
  const wordsList = parts.map((p) => countWords(p.text)).join(', ');
  console.log(`✓ ${slug}: ${parts.length} parts (words: ${wordsList})`);
  report.forEach((r) => console.warn(`  ⚠ ${r}`));
}

console.log(problems ? `\nDone with ${problems} warning(s).` : '\nDone.');
