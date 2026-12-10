import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sourceCandidates, collectReelText } from '../lib/reel-source.mjs';
import { prepareReel } from '../pipeline.mjs';

test('finds a Facebook-wrapped link at the end of a long caption and prioritizes manual source',()=>{
  const caption = 'First chapter. '.repeat(520)+'https://l.facebook.com/l.php?u='+encodeURIComponent('https://example.org/stories/one?utm_source=fb#start');
  const list = sourceCandidates({description:caption,comments:[{text:'https://example.org/stories/one https://example.org/blog/two https://www.facebook.com/reel/12'}]},'https://example.org/full');
  assert.deepEqual(list,[{url:'https://example.org/full',kind:'manual'},{url:'https://example.org/stories/one',kind:'caption'},{url:'https://example.org/blog/two',kind:'comment'}]);
});

test('checks another candidate when the caption link is unreadable, without inventing a continuation',async()=>{
  const packet = await collectReelText({description:'https://example.org/blog/broken',comments:[{text:'https://example.org/chapters/next'}]}, {}, async u=>{
    if (u.endsWith('broken')) throw Error('Not found');
    return [{url:u,text:'A chapter.'}];
  });
  assert.equal(packet.commentsAvailable,true); assert.equal(packet.linked.kind,'comment');
  assert.equal(packet.pages.length,1); assert.equal(packet.warnings.length,1);
});

test('comments failure does not discard an available long caption or stop the pipeline if video fails',async()=>{
  const dir = await mkdtemp(join(tmpdir(),'studio-source-'));
  try {
    const job = {provider:'codex',url:'https://www.facebook.com/reel/123',input:{}};
    const caption = 'A chapter of the source. '.repeat(320);
    const snapshots = [];
    await prepareReel(job,dir,async()=>snapshots.push(structuredClone(job)),{execute:async (_bin,args)=>{
      if (args.includes('--get-comments')) throw Error('comments unavailable');
      if (args.includes('--skip-download')) return {stdout:JSON.stringify({description:caption,duration:15})};
      assert(snapshots.some(j=>j.sourceIntake && !j.sourceRead));
      throw Error('video unavailable');
    }});
    assert.equal(job.sourceMode,'text-only'); assert.equal(job.sourceRead,true);
    assert.equal(job.sourceCaption,caption.trim()); assert.equal(job.sourceIntake.commentsAvailable,false);
    assert.equal(job.sourceWarnings.length,2); assert.equal(job.evidence,undefined);
  } finally { await rm(dir,{recursive:true,force:true}); }
});

test('stops instead of generating when neither media nor sufficient text is available',async()=>{
  const job = {provider:'codex',url:'https://www.facebook.com/reel/123',input:{}};
  await assert.rejects(()=>prepareReel(job,tmpdir(),async()=>{}, {execute:async()=>{throw Error('unavailable');}}),/Chưa đủ nguồn/);
  assert.equal(job.sourceRead,undefined); assert.equal(job.sourceIntake,undefined);
});
