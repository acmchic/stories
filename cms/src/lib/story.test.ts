import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseStory, splitParts, parseCsv, viewsFromCsv, slugify, parseClaude, reelResult } from './story.ts';

test('parseStory: TITLE style', () => {
  const s = parseStory('Sure!\nTITLE: **The Letter**\nDESCRIPTION: A teaser.\n### Part 1 - Start\nA\n\nB\n## Part 2: End\nC');
  assert.equal(s.title, 'The Letter');
  assert.equal(s.description, 'A teaser.');
  assert.deepEqual(splitParts(s.body).map((p) => [p.n, p.title, p.text]), [[1, 'Start', 'A\n\nB'], [2, 'End', 'C']]);
});

test('parseStory: Chapter headings', () => {
  const s = parseStory('Nine Chairs\n\nChapter 1: Dinner\nx\nChapter 2\ny');
  assert.deepEqual(splitParts(s.body).map((p) => [p.n, p.title]), [[1, 'Dinner'], [2, 'Part 2']]);
});

const BLOCK = `---
title: "My Husband's Second Phone"
slug: my-husbands-second-phone
description: She found it in his jacket.
genre: Betrayal
---
## Part 1: The Buzz
It buzzed.

## Part 2: The Name
A name.
=== REEL A ===
hook: She found the phone.
cover_text: HIS SECOND PHONE
caption: Line one.
Line two.
prompt:
\`\`\`
[FORMAT] Vertical 9:16, 15 s
[SHOT 1] x
\`\`\`
=== REEL B ===
part: 2
hook: B hook
prompt: [FORMAT] b
`;

test('parseClaude: story + reels', () => {
  const r = parseClaude(BLOCK);
  assert.equal(r.story!.title, "My Husband's Second Phone");
  assert.equal(r.story!.slug, 'my-husbands-second-phone');
  assert.equal(r.story!.genre, 'Betrayal');
  assert.equal(r.story!.description, 'She found it in his jacket.');
  assert.deepEqual(splitParts(r.story!.body).map((p) => p.title), ['The Buzz', 'The Name']);
  assert.equal(r.reels.length, 2);
  assert.deepEqual(r.reels[0], { variant: 'A', part: 1, hook: 'She found the phone.', cover_text: 'HIS SECOND PHONE', caption: 'Line one.\nLine two.', prompt: '[FORMAT] Vertical 9:16, 15 s\n[SHOT 1] x' });
  assert.equal(r.reels[1].part, 2);
  assert.equal(r.reels[1].prompt, '[FORMAT] b');
});

test('parseClaude: reels only, and nothing', () => {
  const r = parseClaude('---\nslug: abc\n---\n=== REEL D ===\nhook: h');
  assert.equal(r.story, null);
  assert.equal(r.slug, 'abc');
  assert.equal(r.reels[0].variant, 'D');
  assert.throws(() => parseClaude('just text'));
});

test('reelResult', () => {
  assert.equal(reelResult(5000, null, 0, null), 'win');
  assert.equal(reelResult(100, null, 0, null), 'fail');
  assert.equal(reelResult(300, 200, 3, 9999), 'win');      // page avg used when >= 3 reels
  assert.equal(reelResult(400, 200, 2, 1000), 'normal');   // else global
  assert.equal(reelResult(50, 200, 5, null), 'fail');
});

test('csv + views import', () => {
  assert.deepEqual(parseCsv('﻿a,"b,""c"""\r\n1,2\r\n'), [['a', 'b,"c"'], ['1', '2']]);
  const v = viewsFromCsv('Title,Permalink,Views\n"x, y",https://www.facebook.com/reel/1234567890123/,"1,204"\n');
  assert.deepEqual(v, [{ id: '1234567890123', views: 1204 }]);
});

test('slugify', () => {
  assert.equal(slugify("My Husband's Second Phone!"), 'my-husbands-second-phone');
});

import { overlap, storyChecks, applyEdits, setBlockTitle } from './story.ts';

test('editor helpers', () => {
  const src = 'the quick brown fox jumps over the lazy dog every single morning before work';
  assert.ok(overlap(src, src) > 0.9);
  assert.equal(overlap('a completely different sentence about a farm and a phone call at night', src), 0);
  const c = storyChecks({ title: 'One two three four five six seven eight nine ten eleven', body: '## Part 1: A\nx\n## Part 3: B\ny' }, { parts: 2, words: 100 });
  assert.ok(c.some((m) => m.includes('11 từ')));
  assert.ok(c.some((m) => m.includes('sai thứ tự')));
  const e = applyEdits('Hello world. Hello world. Unique line.', [{ find: 'Unique line.', replace: 'Fixed line.' }, { find: 'Hello world.', replace: 'x' }, { find: 'Missing', replace: 'y' }]);
  assert.equal(e.text, 'Hello world. Hello world. Fixed line.');
  assert.equal(e.applied.length, 1);
  assert.equal(e.skipped.length, 2);
  assert.equal(setBlockTitle('---\ntitle: Old\nslug: s\n---\n## Part 1: A', 'New "One"'), '---\ntitle: "New \\"One\\""\nslug: s\n---\n## Part 1: A');
});

test('reelChecks: Seedance format rules', async () => {
  const { reelChecks } = await import('./story.ts');
  const good = `Format: Vertical 9:16, 15 s, 4 shots.
Characters: MAYA: woman, 34, auburn bob, green scrubs. DEREK: man, 40, gray suit. Nobody else on screen.
Scene: hospital hallway, night, cold blue light.
Shot 1 (close-up, hook): Fixed camera. MAYA slams the folder down, says {You sold my mother's house.}
Shot 2 (medium, conflict): Cut to DEREK, a slow smirk, says {It was mine to sell.}
Shot 3 (close-up, twist): Slow push-in on the deed in MAYA's hand.
Shot 4 (close-up, cliffhanger): The camera holds on DEREK's pale face.
Style: cinematic HD. (low tense strings)
Constraints: Keep it subtitle-free.`;
  const part = 'She stood up. "You sold my mother\'s house," I said.';
  const ok = reelChecks({ hook: "You sold my mother's house.", caption: 'x '.repeat(500), prompt: good }, part, 4);
  assert.deepEqual(ok, []);
  const bad = reelChecks({ hook: 'Nobody says this', caption: 'x', prompt: '[SHOT 1 · 0.0–3.8 s] MAYA says {a} {b}\nShot 1 (x): {one} {two}' }, part, 4);
  for (const k of ['Hook "Nobody', 'Caption', 'cần đúng 4', 'Characters:', 'ngoặc vuông', 'mốc giây', 'hơn 1 câu thoại']) assert.ok(bad.some((x) => x.includes(k)), k);
});
