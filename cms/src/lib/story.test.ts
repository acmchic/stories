import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseStory, splitParts, parseJson, toSrt, parseCsv, viewsFromCsv, slugify, fill, parseHookVersions, parseVideos, parseImages, durationRule } from './story.ts';

test('parseStory: TITLE style', () => {
  const s = parseStory('Sure!\nTITLE: **The Letter**\nDESCRIPTION: A teaser.\n### Part 1 - Start\nA\n\nB\n## Part 2: End\nC');
  assert.equal(s.title, 'The Letter');
  assert.equal(s.description, 'A teaser.');
  assert.deepEqual(splitParts(s.body).map((p) => [p.n, p.title, p.text]), [[1, 'Start', 'A\n\nB'], [2, 'End', 'C']]);
});

test('parseStory: docs all-in-one (4 code blocks)', () => {
  const r = 'Here you go\n```markdown\n**The Billionaire Froze**\n\nPart 1 - The Glass\nHe dropped it. Then silence.\n\nPart 2 - The Song\nShe sang.\n```\n```\nHOOK ONE!\n\nSummary one.\n```\n```\nHook two\nSummary two\n```\n```\nHook three\n\nSummary three\n```';
  const s = parseStory(r);
  assert.equal(s.title, 'The Billionaire Froze');
  assert.equal(s.description, 'He dropped it. Then silence.');
  assert.deepEqual(splitParts(s.body).map((p) => p.title), ['The Glass', 'The Song']);
  assert.deepEqual(s.versions.map((v) => v.hook), ['HOOK ONE!', 'Hook two', 'Hook three']);
  assert.equal(s.versions[0].summary, 'Summary one.');
});

test('parseStory: Chapter headings', () => {
  const s = parseStory('Nine Chairs\n\nChapter 1: Dinner\nx\nChapter 2\ny');
  assert.deepEqual(splitParts(s.body).map((p) => [p.n, p.title]), [[1, 'Dinner'], [2, 'Part 2']]);
});

test('hooks / videos / images sections', () => {
  const h = parseHookVersions('=== VERSION 1 ===\nHook A\n\nPara A\n=== VERSION 2 ===\nHook B\n\nPara B');
  assert.deepEqual(h, [{ hook: 'Hook A', summary: 'Para A' }, { hook: 'Hook B', summary: 'Para B' }]);
  assert.deepEqual(parseVideos('=== VIDEO 1 ===\n```text\n[FORMAT] a\n```\n=== VIDEO 2 ===\n[FORMAT] b'), ['[FORMAT] a', '[FORMAT] b']);
  assert.deepEqual(parseVideos('```text\nCreate a 15-second video\n```'), ['Create a 15-second video']);
  assert.deepEqual(parseImages('=== POSTER ===\nP\n=== REFERENCE 1 ===\nR1\n=== REFERENCE 2 ===\nR2'), { poster: 'P', refs: ['R1', 'R2'] });
});

test('durationRule', () => {
  assert.match(durationRule(15), /at most 4 shots/);
  assert.match(durationRule(40), /3 consecutive segments.*last one 10 s/);
});

test('parseJson strips think + fences', () => {
  assert.deepEqual(parseJson('<think>{x}</think>```json\n{"a":[1]}\n```'), { a: [1] });
});

test('toSrt timing', () => {
  const srt = toSrt([{ seconds: 15, subtitles: ['a', 'b', 'c'] }, { seconds: 15, voiceover: 'z' }]);
  assert.match(srt, /^1\n00:00:00,000 --> 00:00:05,000\na/);
  assert.match(srt, /4\n00:00:15,000 --> 00:00:30,000\nz/);
});

test('csv + views import', () => {
  assert.deepEqual(parseCsv('﻿a,"b,""c"""\r\n1,2\r\n'), [['a', 'b,"c"'], ['1', '2']]);
  const v = viewsFromCsv('Title,Permalink,Views\n"x, y",https://www.facebook.com/reel/1234567890123/,"1,204"\n');
  assert.deepEqual(v, [{ id: '1234567890123', views: 1204 }]);
});

test('slugify + fill', () => {
  assert.equal(slugify("My Husband's Second Phone!"), 'my-husbands-second-phone');
  assert.equal(fill('{{a}}-{{b}}', { a: 1 }), '1-{{b}}');
});
