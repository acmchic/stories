import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withRef, thumbPrompt, REF_LINE } from './thumb.ts';

const P = `Create a 15-second cinematic realistic video.
Use intense dramatic delivery.

Characters:
- Ann Lee: 30, red hair.
- Bob Lee: 35, gray suit.

Location:
Snowy driveway, gray light.

[0-3s] Low-angle tracking shot. Ann Lee storms down the steps.
Ann Lee: "Get out."

[8-11s] Slow-motion shot. Bob Lee drops his mug.`;

test('withRef adds the @Image1 line once, after the first line, and removes it', () => {
  const a = withRef(P, true);
  assert.equal(a.split('\n')[1], REF_LINE);
  assert.equal(withRef(a, true), a);
  assert.equal(withRef(a, false), P);
});

test('thumbPrompt uses the reel characters, location and beats without dialogue', () => {
  const t = thumbPrompt('Title', P);
  assert.match(t, /- Ann Lee: 30, red hair\.\n- Bob Lee: 35, gray suit\./);
  assert.match(t, /Location: Snowy driveway, gray light\./);
  assert.match(t, /: Ann Lee storms down the steps\.\n/);
  assert.doesNotMatch(t, /drops his mug/);
  assert.doesNotMatch(t, /Get out/);
});
