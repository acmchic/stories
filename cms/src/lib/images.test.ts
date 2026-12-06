import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseReelPrompt, castIn, shotSpecs, characterSpec, blogCoverSpec } from './image-prompts.ts';

const P = `[FORMAT] Vertical 9:16, 30 s.
[STYLE] Photorealistic cinematic drama, warm light.
[CONTINUITY] NORA, 44...
[SHOT 1 · 0.0–5.0 s · close-up · hook] Derek holds up the brooch. "There it is, Nora."
[SHOT 2 · 5.0–13.0 s · medium · conflict] Nora shakes her head while Constance folds a napkin.
[AUDIO] tense strings`;
const cast = [{ name: 'Nora Whitfield', age: 44, look: 'chestnut hair, cream sweater' }, { name: 'Derek Whitfield', age: 42, look: 'buzz cut' }, { name: 'Constance Whitfield', age: 69, look: 'silver bob' }];

test('parse reel prompt', () => {
  const r = parseReelPrompt(P);
  assert.equal(r.style, 'Photorealistic cinematic drama, warm light.');
  assert.deepEqual(r.shots.map((s) => s.n), [1, 2]);
  assert.match(r.shots[0].meta, /close-up · hook/);
  assert.match(r.shots[1].text, /Constance folds/);
});

test('image specs', () => {
  assert.deepEqual(castIn('Derek holds it. Nora stares.', cast).map((c) => c.name), ['Nora Whitfield', 'Derek Whitfield']);
  const s = shotSpecs(P, cast, 'CUFFED AT DINNER');
  assert.equal(s.length, 3);
  assert.deepEqual(s[0].refs, ['Nora Whitfield', 'Derek Whitfield']);
  assert.equal(s[2].kind, 'cover_reel');
  assert.match(s[2].prompt, /CUFFED AT DINNER/);
  assert.match(characterSpec(cast[0]).prompt, /44 years old/);
  assert.equal(blogCoverSpec({ title: 'T', reel_scene: 'Nora is handcuffed' }, cast).aspect, '16:9');
});
