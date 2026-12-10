import test from 'node:test';
import assert from 'node:assert/strict';
import { validateInput,timingGrid,clipGrid,validateChapter,validateCampaign,validateStory,checklist,reviewKeys,trackedUrl,metricSummary,wordCount } from '../lib/domain.mjs';
import { fixtureJob } from './fixtures.mjs';
import { storyMarkdown,campaignPack } from '../lib/export.mjs';
import { srtFor } from '../lib/media.mjs';
const input = { sourceType:'text',reference:'a story '.repeat(40),provider:'codex',rightsConfirmed:true };
test('text intake supports 8 parts and cannot omit source rights',()=>{
  const v = validateInput(input); assert.equal(v.chapters,8); assert.equal(v.words,1200); assert.equal(v.duration,15);
  assert.throws(()=>validateInput({...input,rightsConfirmed:false}),/quyền/);
  assert.throws(()=>validateInput({...input,reference:'short'}),/200/);
  for (const chapters of [0,11,2.5,'oops']) assert.throws(()=>validateInput({...input,chapters}));
  assert.throws(()=>validateInput({...input,words:3001})); assert.throws(()=>validateInput({...input,duration:20}));
});
test('reel URL validation blocks unsafe or unrelated locations',()=>{
  assert.equal(validateInput({...input,sourceType:'reel',url:'https://www.facebook.com/reel/123/?x=y'}).url,'https://www.facebook.com/reel/123/');
  for (const url of ['http://facebook.com/reel/123','https://facebook.com.evil.test/reel/1','https://127.0.0.1/reel/1','https://user:pass@facebook.com/reel/1','https://facebook.com:8443/reel/1','https://facebook.com/watch/1','bad']) assert.throws(()=>validateInput({...input,sourceType:'reel',url}));
});
test('Part 2 is opt-in and needs a second chapter; a manual source URL is normalized',()=>{
  const reel={...input,sourceType:'reel',url:'https://www.facebook.com/reel/123',sourceStoryUrl:'https://example.org/story?utm_source=facebook',landingPart:2};
  assert.equal(validateInput(reel).sourceStoryUrl,'https://example.org/story');
  assert.equal(validateInput(reel).landingPart,2);
  assert.throws(()=>validateInput({...reel,chapters:1}),/ít nhất 2/);
  assert.throws(()=>validateInput({...reel,sourceStoryUrl:'https://127.0.0.1/secret'}),/HTTPS/);
});
test('templates are constrained and unknown model/provider is rejected',()=>{
  assert.throws(()=>validateInput({...input,provider:'unknown'}));
  assert.throws(()=>validateInput({...input,model:'bad\nmodel'}));
  assert.throws(()=>validateInput({...input,templateOverrides:{bad:'hello'}}));
  assert.equal(validateInput({...input,templateOverrides:{chapter:'Custom'}}).templateOverrides.chapter,'Custom');
});
test('time grids cover full reel and split provider-limited segments',()=>{
  for (const d of [15,30,45,60]) { const shots = timingGrid(d),clips = clipGrid(d); assert.equal(shots[0].start,0); assert.equal(shots[0].end,2); assert.equal(shots.at(-1).end,d); shots.forEach((s,i)=>{ assert(s.end>s.start); if(i)assert.equal(s.start,shots[i-1].end); }); assert.equal(clips.length,d/15); clips.forEach(c=>assert(c.end-c.start<=15)); }
});
test('chapter validation enforces complete prose, safe output and 3000-word ceiling',()=>{
  const j = fixtureJob(); assert(validateStory(j.story,1)); assert(wordCount(j.story.chapters[0].body)>300);
  assert.throws(()=>validateChapter({title:'x',body:'word '.repeat(3001)}));
  assert.throws(()=>validateChapter({title:'x',body:'word '.repeat(300)+'<script>alert(1)</script>'}));
  assert.throws(()=>validateChapter({title:'x',body:'word '.repeat(300)+'[click](javascript:alert(1))'}));
});
test('campaign requires exact landing and scene quotes, timings and word budget',()=>{
  const j=fixtureJob(); assert(validateCampaign(j.creative,j.story,15));
  for (const mutate of [c=>c.variants[0].landingQuote='invented event',c=>c.variants[0].shots[0].sourceQuote='no such scene',c=>c.variants[0].shots[2].start=9,c=>c.variants[0].narration='word '.repeat(60),c=>c.variants[0].segments=[]]) { const c=structuredClone(j.creative); mutate(c); assert.throws(()=>validateCampaign(c,j.story,15)); }
});
test('publish gate rejects missing audit, borrowed cover and stale campaign',()=>{
  const j=fixtureJob({cover:'cover.jpg',coverSource:'uploaded',review:Object.fromEntries(reviewKeys.map(k=>[k,true]))}); assert.equal(checklist(j).canPublish,true);
  for(const changes of [{coverSource:'reel-frame'},{audit:null},{campaignVersion:0},{review:{}},{audit:{passed:true,issues:[{severity:'blocker'}]}}]) assert.equal(checklist({...j,...changes}).canPublish,false);
});
test('UTM exists only after publishing and metrics use the correct denominators',()=>{
  const j=fixtureJob(); assert.equal(trackedUrl(j),''); j.published='https://example.com/stories/a/part-1/';
  const u=new URL(trackedUrl(j,'B','Page 1')); assert.equal(u.searchParams.get('utm_content'),'B-Page 1');
  assert.deepEqual(metricSummary({views:1000,threeSecondViews:300,completedViews:120,linkClicks:20,landingSessions:18,part2Readers:9,pageviews:30,revenue:.3,cost:.1}),{holdRate:30,completionRate:12,clickRate:2,readThroughRate:50,rpm:10,profit:.2});
  assert.equal(metricSummary({}).rpm,null); assert.equal(metricSummary({}).clickRate,null);
});
test('exports preserve one story and contain honest publication status',()=>{
  const j=fixtureJob(); assert.match(storyMarkdown(j),/^---\ntitle:/); assert.match(storyMarkdown(j),/## Part 1: The Brass Key/);
  const pack=campaignPack(j); assert.equal(pack.variants.length,3); assert.equal(pack.published,null); assert.equal(pack.variants[0].link,''); assert.match(pack.variants[0].firstComment,/Publish/);
  assert.match(srtFor(j.creative.variants[0]),/00:00:00,000 --> 00:00:02,000/);
});

// Disclosure is a product invariant, not a model's optional wording.
test('fiction disclosure is explicit and idempotent in story, captions and exports',async()=>{
  const {discloseStory,discloseCreative,FICTION_LABEL}=await import('../lib/disclosure.mjs');
  const j=fixtureJob();discloseStory(j.story);discloseStory(j.story);assert.match(j.story.description,/^Fictional drama\./);
  discloseCreative(j.creative);const text=j.creative.variants[0].caption;discloseCreative(j.creative);assert.equal(j.creative.variants[0].caption,text);assert(text.includes(FICTION_LABEL));assert.equal(j.creative.variants[0].summaryType,'teaser');
});
