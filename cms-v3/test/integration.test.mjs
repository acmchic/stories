import { createServer } from 'node:http';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,mkdir,writeFile,readFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fixtureJob,fixtureId } from './fixtures.mjs';
import { exec } from '../pipeline.mjs';
const project=path.resolve(import.meta.dirname,'..');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function start(root,port,password='',extra={}) {
  const child=spawn(process.execPath,['server.mjs'],{cwd:project,env:{...process.env,PORT:String(port),STUDIO_DATA_DIR:root,STUDIO_ORIGIN:'http://127.0.0.1:'+port,STUDIO_PASSWORD:password,BLOG_DEPLOY_CMD:'',GEMINI_API_KEY:'',OPENAI_API_KEY:'',ANTHROPIC_API_KEY:'',XAI_API_KEY:'',...extra},stdio:['ignore','pipe','pipe']});
  let logs='';child.stdout.on('data',d=>logs+=d);child.stderr.on('data',d=>logs+=d);
  for(let i=0;i<100;i++){try{const r=await fetch('http://127.0.0.1:'+port+'/api/config');if(r.status===200||r.status===401)return child;}catch{}if(child.exitCode!==null)throw Error(logs);await pause(30);}
  child.kill();throw Error('Server did not start: '+logs);
}
async function seed(root,job){await mkdir(path.join(root,job.id),{recursive:true});await writeFile(path.join(root,job.id,'job.json'),JSON.stringify(job));}
test('HTTP workflow: validation, uploads, MP4, review gates, export and edit invalidation',async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'studio-integration-')),port=19441;
  const j=fixtureJob();await seed(root,j);
  const legacy=fixtureJob({id:'22222222-2222-4222-a222-222222222222',status:'running'});await seed(root,legacy);
  await mkdir(path.join(root,'33333333-3333-4333-a333-333333333333'));await writeFile(path.join(root,'33333333-3333-4333-a333-333333333333','job.json'),'broken');
  const child=await start(root,port);t.after(async()=>{child.kill();await new Promise(r=>child.once('close',r));await rm(root,{recursive:true,force:true});});
  const base='http://127.0.0.1:'+port,jobUrl=base+'/jobs/'+fixtureId;
  const post=(url,data={},origin=base)=>fetch(url,{method:'POST',headers:{'content-type':'application/json',Origin:origin},body:JSON.stringify(data)});
  assert.equal((await fetch(base+'/')).status,200); assert.match((await (await fetch(base+'/studio.js')).text()),/renderProject/);
  assert.equal((await fetch(base+'/jobs')).status,200); assert.equal((await (await fetch(base+'/jobs/'+legacy.id)).json()).status,'error');
  assert.equal((await post(base+'/jobs',{},'https://evil.test')).status,403);
  assert.equal((await post(base+'/jobs',{sourceType:'text',reference:'short',provider:'codex',rightsConfirmed:true})).status,400);
  assert.equal((await post(base+'/jobs',{...j.input,provider:'openai'})).status,500);
  assert.equal((await post(jobUrl+'/publish')).status,409);
  assert.equal((await post(jobUrl+'/asset',{kind:'cover',data:Buffer.from('junk').toString('base64'),rightsConfirmed:false})).status,400);
  const cover=path.join(root,'test.jpg');await exec('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','color=c=0x426b45:s=720x1280','-frames:v','1',cover]);const image=(await readFile(cover)).toString('base64');
  let r=await post(jobUrl+'/asset',{kind:'cover',data:image,rightsConfirmed:true});assert.equal(r.status,200);let saved=await r.json();assert.equal(saved.coverSource,'uploaded');
  for(let index=0;index<4;index++){r=await post(jobUrl+'/asset',{kind:'scene',variant:'A',index,data:image,rightsConfirmed:true});assert.equal(r.status,200);}
  r=await post(jobUrl+'/animatic',{variant:'A'});assert.equal(r.status,202);
  for(let i=0;i<180;i++){saved=await(await fetch(jobUrl)).json();if(!saved.busy)break;await pause(150);}
  assert.equal(saved.videoState,'done',saved.videoStateError);assert(saved.media.A.video);
  const videoUrl=jobUrl+'/'+saved.media.A.video; r=await fetch(videoUrl,{headers:{Range:'bytes=0-31'}});assert.equal(r.status,206);assert.equal((await r.arrayBuffer()).byteLength,32);
  const full=await fetch(videoUrl);assert.equal((await full.arrayBuffer()).byteLength,(await readFile(path.join(root,fixtureId,saved.media.A.video))).length);
  assert.equal((await fetch(videoUrl,{headers:{Range:'bytes=999999999-'}})).status,416);
  const info=JSON.parse((await exec('ffprobe',['-v','error','-show_format','-show_streams','-of','json',path.join(root,fixtureId,saved.media.A.video)])).stdout);
  assert(Math.abs(Number(info.format.duration)-15)<.2); assert.equal(info.streams.find(s=>s.codec_type==='video').width,720);assert.equal(info.streams.find(s=>s.codec_type==='video').height,1280);assert(info.streams.some(s=>s.codec_type==='audio'));
  const uploadVideo=await post(jobUrl+'/asset',{kind:'video',variant:'A',data:(await readFile(path.join(root,fixtureId,saved.media.A.video))).toString('base64'),rightsConfirmed:true});assert.equal(uploadVideo.status,200);assert.equal((await uploadVideo.json()).media.A.videoKind,'uploaded');
  const review=Object.fromEntries(['originality','continuity','promise','rights','fiction','policy'].map(k=>[k,true]));
  saved=await(await post(jobUrl+'/review',review)).json();assert.equal(saved.checklist.canPublish,true);
  assert.equal((await post(jobUrl+'/publish')).status,409); // No deploy configured; never claims published.
  assert.match(await(await fetch(jobUrl+'/A.srt')).text(),/00:00:02,000/);assert.equal((await(await fetch(jobUrl+'/pack.json')).json()).variants.length,3);
  saved=await(await post(jobUrl+'/story',{story:j.story})).json();assert.equal(saved.campaignVersion,0);assert.deepEqual(saved.review,{});assert.deepEqual(saved.media,{});assert.equal(saved.audit,null);
  assert.equal((await post(jobUrl+'/animatic',{variant:'A'})).status,400);
});
test('Basic auth protects HTML and data when enabled',async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'studio-auth-')),port=19442;const child=await start(root,port,'test-password');t.after(async()=>{child.kill();await new Promise(r=>child.once('close',r));await rm(root,{recursive:true,force:true});});
  assert.equal((await fetch('http://127.0.0.1:'+port+'/')).status,401);
  assert.equal((await fetch('http://127.0.0.1:'+port+'/api/config',{headers:{Authorization:'Basic '+Buffer.from('studio:test-password').toString('base64')}})).status,200);
});
test('local POST accepts both loopback names on the same host and port only',async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'studio-origin-')),port=19447;
  const child=await start(root,port,'',{STUDIO_ORIGIN:''});
  t.after(async()=>{child.kill();await new Promise(r=>child.once('close',r));await rm(root,{recursive:true,force:true});});
  const ip='http://127.0.0.1:'+port, local='http://localhost:'+port;
  const post=(base,origin)=>fetch(base+'/jobs',{method:'POST',headers:{'content-type':'application/json',...(origin===undefined?{}:{Origin:origin})},body:'{}'});
  assert.equal((await post(ip,ip)).status,400); // Allowed through to the input validator.
  assert.equal((await post(local,local)).status,400);
  for (const origin of [local,'http://127.0.0.1:19448','https://localhost:'+port,'https://evil.test','null',undefined]) assert.equal((await post(ip,origin)).status,403);
});
test('configured proxy origin is normalized and remains exclusive',async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'studio-proxy-origin-')),port=19448;
  const child=await start(root,port,'test-password',{STUDIO_ORIGIN:'https://studio.example.test/'});
  t.after(async()=>{child.kill();await new Promise(r=>child.once('close',r));await rm(root,{recursive:true,force:true});});
  const base='http://127.0.0.1:'+port;
  const post=origin=>fetch(base+'/jobs',{method:'POST',headers:{'content-type':'application/json',Authorization:'Basic '+Buffer.from('studio:test-password').toString('base64'),Origin:origin},body:'{}'});
  assert.equal((await post('https://studio.example.test')).status,400);
  assert.equal((await post('https://another.example.test')).status,403);
  assert.equal((await post(base)).status,403);
});
test('distribution uses published landing, unique Page per story and editable metrics',async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'studio-distribution-')),port=19443;
  const j=fixtureJob({cover:'cover.jpg',coverSource:'uploaded',review:Object.fromEntries(['originality','continuity','promise','rights','fiction','policy'].map(k=>[k,true])),status:'published',published:'https://stories.example.com/stories/test-story/part-1/',media:{A:{video:'a.mp4',videoKind:'uploaded'},B:{video:'b.mp4',videoKind:'uploaded'}}});await seed(root,j);
  const child=await start(root,port);t.after(async()=>{child.kill();await new Promise(r=>child.once('close',r));await rm(root,{recursive:true,force:true});});const base='http://127.0.0.1:'+port,url=base+'/jobs/'+fixtureId+'/distribution';
  const post=data=>fetch(url,{method:'POST',headers:{Origin:base,'content-type':'application/json'},body:JSON.stringify(data)});
  let r=await post({variant:'A',page:'Drama Page',metrics:{views:1000,linkClicks:20,revenue:1,cost:.5}});assert.equal(r.status,200);const saved=await r.json(),entry=saved.distribution[0];assert.equal(entry.summary.clickRate,2);assert.equal(entry.summary.profit,.5);assert.match(entry.link,/utm_content=A-Drama/);
  assert.equal((await post({variant:'B',page:'  DRAMA   PAGE  '})).status,409);
  assert.equal((await post({variant:'C',page:'Other'})).status,409);
  assert.equal((await post({variant:'A',page:'Another',metrics:{cost:-1}})).status,400);
  r=await post({id:entry.id,variant:'A',page:'Drama Page',metrics:{views:2000}});assert.equal(r.status,200);assert.equal((await r.json()).distribution.length,1);
});

test('Part 2 CTA stays hidden until both Part 1 and Part 2 canonicals are verified',async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'studio-publish-')),port=19445,livePort=19446,blog=path.join(root,'blog');
  await mkdir(path.join(blog,'scripts'),{recursive:true});await writeFile(path.join(blog,'scripts/seed.mjs'),'// expected blog marker');
  await writeFile(path.join(blog,'package.json'),JSON.stringify({type:'module',scripts:{seed:'node verify-seed.mjs',build:'node -e "require(\'fs\').writeFileSync(\'built\',\'ok\')"'}}));
  await writeFile(path.join(blog,'verify-seed.mjs'),`import {readdir,readFile,writeFile} from 'node:fs/promises';const files=(await readdir('seed')).filter(f=>f.endsWith('.md'));const s=await readFile('seed/'+files[0],'utf8');if(!/^---\\n/.test(s)||!s.includes('cover: "images/')||!s.includes('## Part 1:'))throw Error('Invalid seed');await writeFile('seeded','ok');`);
  const a=fixtureJob({cover:'cover.jpg',coverSource:'uploaded',review:Object.fromEntries(['originality','continuity','promise','rights','fiction','policy'].map(k=>[k,true]))});await seed(root,a);await writeFile(path.join(root,a.id,a.cover),'test-image');
  a.chapters = 2; a.input = {...a.input,chapters:2,landingPart:2}; a.story.chapters.push({...a.story.chapters[0],title:'The Reckoning'}); await seed(root,a);
  let wrongCanonical=true;
  const live=createServer((req,res)=>{const href='http://127.0.0.1:'+livePort+req.url;res.writeHead(200,{'content-type':'text/html'});res.end(`<html><head><link rel="canonical" href="${wrongCanonical && req.url.endsWith('/part-2/')?'https://wrong.test/':href}"></head><body><a href="${href}">Part 1</a></body></html>`);});
  await new Promise(r=>live.listen(livePort,'127.0.0.1',r));
  const child=await start(root,port,'',{BLOG_DIR:blog,BLOG_ORIGIN:'http://127.0.0.1:'+livePort,BLOG_DEPLOY_CMD:'node -e "require(\'fs\').writeFileSync(\'deployed\',\'ok\')"'});
  t.after(async()=>{child.kill();await new Promise(r=>child.once('close',r));await new Promise(r=>live.close(r));await rm(root,{recursive:true,force:true});});
  const base='http://127.0.0.1:'+port,url=base+'/jobs/'+fixtureId;
  const publish=()=>fetch(url+'/publish',{method:'POST',headers:{Origin:base,'content-type':'application/json'},body:'{}'});
  async function done(){let j;for(let i=0;i<100;i++){j=await(await fetch(url)).json();if(!j.busy)return j;await pause(100);}throw Error('Publish timeout');}
  assert.equal((await publish()).status,202);let saved=await done();assert.equal(saved.status,'ready');assert.equal(saved.publishState,'error');assert.match(saved.publishStateError,/canonical/);assert(!saved.published);assert.equal(saved.reelComments.A,'');assert.equal(await readFile(path.join(blog,'seeded'),'utf8'),'ok');assert.equal(await readFile(path.join(blog,'built'),'utf8'),'ok');assert.equal(await readFile(path.join(blog,'deployed'),'utf8'),'ok');
  wrongCanonical=false;assert.equal((await publish()).status,202);saved=await done();assert.equal(saved.status,'published');assert.equal(saved.publishState,'done');assert.match(saved.published,/part-2\/$/);assert.match(saved.publishedParts[1],/part-1\/$/);assert.match(saved.trackedLinks.A,/utm_source=facebook/);assert.match(saved.reelComments.A,/View full story here.*part-2\//);
});
