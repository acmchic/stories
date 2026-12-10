import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDialoguePrompts } from '../lib/dialogue.mjs';
import { timingGrid } from '../lib/domain.mjs';
import { srtFor } from '../lib/media.mjs';

const cue = (start,end,speaker,line)=>({ start,end,speaker,line,delivery:'quiet but firm' });
function variant(duration = 15) {
  return {
    visual:{ style:'Warm practical lighting.',continuity:'Mara in an olive coat; Dean in a work jacket.',ambience:'Low room tone.' },
    dialogue:[cue(0,2,'Mara','Put the key down.'),cue(3,5,'Dean','It opens my room.')],
    shots:timingGrid(duration).map(s=>({...s,camera:'Eye-level close-up',action:'Watch the key.',reaction:'A held look.'})),
    video:'No intelligible speech.',segments:[{prompt:'No intelligible speech.'}]
  };
}

test('builds matching spoken lines in the full prompt, render prompt and dialogue SRT',()=>{
  const v = buildDialoguePrompts(variant(),{duration:15});
  for (const prompt of [v.video,v.segments[0].prompt]) {
    assert.match(prompt,/Seedance, single 15-second 9:16 clip, exactly 4 timed shots/);
    assert.match(prompt,/sync lips to the exact on-camera dialogue/);
    assert.match(prompt,/\[DIALOGUE 0–2s\] Mara \(quiet but firm\): "Put the key down\."/);
    assert.match(prompt,/\[DIALOGUE 3–5s\] Dean/);
    assert.doesNotMatch(prompt,/No intelligible speech/);
  }
  assert.match(srtFor(v),/00:00:03,000 --> 00:00:05,000\nIt opens my room\./);
});

test('rejects silence, a missing spoken hook, overlap and unrealistic reading speed',()=>{
  const mutations = [v=>v.dialogue=[],v=>v.dialogue[0]=cue(2,3,'Mara','Stop.'),v=>v.dialogue[1]=cue(1,2,'Dean','No.'),v=>v.dialogue[0].line='That key is mine and it opens my own room.'];
  for (const mutate of mutations) { const v = variant(); mutate(v); assert.throws(()=>buildDialoguePrompts(v,{duration:15}),/thoại|Thoại/); }
});

test('uses clip-relative dialogue time on multi-clip render and absolute time in SRT',()=>{
  const v = variant(30);
  v.dialogue.push(cue(16,18,'Mara','Then open it.'));
  buildDialoguePrompts(v,{duration:30,videoTool:'capcut'});
  assert.match(v.video,/\[DIALOGUE 16–18s\] Mara/);
  assert.match(v.segments[1].prompt,/\[DIALOGUE 1–3s\] Mara/);
  assert.doesNotMatch(v.segments[0].prompt,/Then open it/);
  assert.match(srtFor(v),/00:00:16,000 --> 00:00:18,000\nThen open it\./);
});
