import { createServer } from 'node:http';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, writeFile, rename, readdir, stat } from 'node:fs/promises';
import { createReadStream, existsSync } from 'node:fs';
import path from 'node:path';
import { exec, produce, renderVideo, generateImage, regenerateReelPrompt, auditCampaign, preflight } from './pipeline.mjs';
import { normalizePrompts } from './prompt-format.mjs';
import { templates, resolveTemplates, TEMPLATE_VERSION } from './lib/templates.mjs';
import { tools, bestPractices, policySources, researchDate } from './lib/tools.mjs';
import { HttpError, validateInput, validateStory, reviewKeys, checklist, slugFor, trackedUrl, reelComment, metricSummary } from './lib/domain.mjs';
import { storeAsset, renderAnimatic, srtFor, stampFictionVideo } from './lib/media.mjs';
import { storyMarkdown, campaignPack } from './lib/export.mjs';

const root = path.resolve(process.env.STUDIO_DATA_DIR || new URL('./data',import.meta.url).pathname);
await mkdir(root,{ recursive:true,mode:0o700 });
const jobs = new Map(), active = new Set(), saves = new Map();
let publishing = false;
const password = process.env.STUDIO_PASSWORD;
const port = Number(process.env.PORT || 4411);
const localOrigins = new Map(['127.0.0.1','localhost'].map(host => {
  const url = new URL(`http://${host}:${port}`);
  return [url.origin,url.host];
}));
const studioUrl = new URL(process.env.STUDIO_ORIGIN || `http://127.0.0.1:${port}`);
if (!['http:','https:'].includes(studioUrl.protocol) || studioUrl.pathname !== '/' || studioUrl.search || studioUrl.hash || studioUrl.username || studioUrl.password) throw new Error('STUDIO_ORIGIN chỉ gồm giao thức, hostname và cổng (nếu có)');
const origin = studioUrl.origin;
if (!['localhost','127.0.0.1'].includes(studioUrl.hostname) && !password) throw new Error('STUDIO_ORIGIN công khai cần STUDIO_PASSWORD trước khi chạy');
function validPostOrigin(req) {
  const requestOrigin = req.headers.origin;
  // In local mode accept either loopback spelling, but only when it matches the request host.
  if (localOrigins.has(origin)) return localOrigins.has(requestOrigin) && req.headers.host === localOrigins.get(requestOrigin);
  // A configured reverse proxy can rewrite Host; trust only the exact configured Origin.
  return requestOrigin === origin;
}
const blogOrigin = new URL(process.env.BLOG_ORIGIN || 'https://secret.gameofdrama.com').origin;
async function save(job) {
  // Serialize immutable snapshots: progress, media and review can never race on job.json.tmp.
  const file = path.join(root,job.id,'job.json'), snapshot = JSON.stringify(job);
  const pending = (saves.get(job.id) || Promise.resolve()).catch(()=>{}).then(async()=>{
    await writeFile(file+'.tmp',snapshot,{ mode:0o600 }); await rename(file+'.tmp',file);
  });
  saves.set(job.id,pending); await pending;
  if (saves.get(job.id) === pending) saves.delete(job.id);
}
for (const id of await readdir(root)) {
  if (!/^[a-f0-9-]{36}$/.test(id)) continue;
  try {
    const job = JSON.parse(await readFile(path.join(root,id,'job.json'),'utf8'));
    if (job.id !== id) continue;
    if (job.status === 'running') { job.status = 'error'; job.error = 'Tiến trình đã dừng. Bấm Tiếp tục để chạy từ checkpoint đã lưu.'; }
    for (const key of ['promptState','videoState','auditState','coverState','publishState']) if (job[key] === 'running') job[key] = 'error';
    job.createdAt ||= (await stat(path.join(root,id))).birthtime.toISOString();
    normalizePrompts(job.creative); normalizePrompts(job.vi);
    jobs.set(id,job);
  } catch (e) { console.error(`Bỏ qua bản ghi hỏng ${id}: ${e.message}`); }
}
function view(job) { return { ...job,slug:slugFor(job),busy:active.has(job.id),checklist:checklist(job),trackedLinks:Object.fromEntries(['A','B','C'].map(v=>[v,trackedUrl(job,v)])),reelComments:Object.fromEntries(['A','B','C'].map(v=>[v,reelComment(job,v)])) }; }
async function readJSON(req, max = 300000) {
  if (!req.headers['content-type']?.startsWith('application/json')) throw new HttpError(415,'Cần gửi JSON');
  const chunks = []; let size = 0;
  for await (const chunk of req) { size += chunk.length; if (size > max) throw new HttpError(413,'Nội dung quá lớn'); chunks.push(chunk); }
  try { const body = JSON.parse(Buffer.concat(chunks).toString('utf8')); if (!body || typeof body !== 'object' || Array.isArray(body)) throw Error(); return body; }
  catch { throw new HttpError(400,'JSON không hợp lệ'); }
}
function availableMedia(job) {
  return new Set([...(job.frames || []),job.cover,job.video,...Object.values(job.media || {}).flatMap(m=>[...(m.scenes || []),m.audio,m.video])].filter(f=>typeof f === 'string' && /^[\w.-]+$/.test(f)));
}
function launch(job, state, work) {
  if (active.has(job.id) || active.size >= 2) throw new HttpError(409,'Đang xử lý tác vụ. Tối đa hai tác vụ đồng thời.');
  active.add(job.id); job[state] = 'running'; delete job[state+'Error'];
  const pending = (async()=>{
    try { await save(job); await work(); job[state] = state === 'status' ? 'ready' : 'done'; if (state === 'status') delete job.error; }
    catch (e) { console.error(`[${job.id}] ${e.message}`); job[state] = 'error'; job[state === 'status' ? 'error' : state+'Error'] = e.message.split('\n')[0].slice(0,500); }
    finally { active.delete(job.id); await save(job).catch(console.error); }
  })();
  return pending;
}
const config = { providers:[
  { id:'codex',name:'Codex · tài khoản ChatGPT',available:true,note:'Cần codex login; không dùng API key.',defaultModel:process.env.CODEX_MODEL || '' },
  ...[['gemini','Gemini','GEMINI_API_KEY','gemini-3.5-flash'],['openai','OpenAI','OPENAI_API_KEY','gpt-5.2'],['claude','Claude','ANTHROPIC_API_KEY','claude-sonnet-4-5'],['grok','Grok','XAI_API_KEY','grok-4']].map(([id,name,key,model])=>({ id,name,available:Boolean(process.env[key]),note:process.env[key]?'Đã cấu hình khóa':'Chưa cấu hình '+key,defaultModel:process.env[id.toUpperCase()+'_MODEL'] || model }))
], imageEnabled:Boolean(process.env.GEMINI_API_KEY),videoEnabled:Boolean(process.env.GEMINI_API_KEY),publishEnabled:Boolean(process.env.BLOG_DEPLOY_CMD),blogOrigin,templateVersion:TEMPLATE_VERSION,researchDate };
const assets = new Map(await Promise.all([['/','studio.html','text/html; charset=utf-8'],['/favicon.svg','favicon.svg','image/svg+xml'],['/studio.js','studio.js','text/javascript; charset=utf-8'],['/studio.css','studio.css','text/css; charset=utf-8']].map(async([url,file,type])=>[url,{ data:await readFile(new URL(file,import.meta.url)),type }])));
const server = createServer(async(req,res)=>{
  const reply = (status,value,type = 'application/json; charset=utf-8')=>{
    res.writeHead(status,{ 'content-type':type,'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'same-origin','x-frame-options':'DENY',
      'content-security-policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'" });
    res.end(type.startsWith('application/json')?JSON.stringify(value):value);
  };
  if (password) {
    const actual = Buffer.from(req.headers.authorization || ''), expected = Buffer.from('Basic '+Buffer.from('studio:'+password).toString('base64'));
    if (actual.length !== expected.length || !timingSafeEqual(actual,expected)) { res.setHeader('www-authenticate','Basic realm="Drama Studio"'); return reply(401,{ error:'Cần đăng nhập' }); }
  }
  try {
    if (req.method === 'POST' && !validPostOrigin(req)) throw new HttpError(403,'Origin không hợp lệ');
    const url = new URL(req.url,origin);
    if (req.method === 'GET') {
      const asset = assets.get(url.pathname) || (/^\/(?:stories(?:\/[a-f0-9-]{36})?|tools|templates)\/?$/.test(url.pathname)?assets.get('/'):null);
      if (asset) return reply(200,asset.data,asset.type);
      if (url.pathname === '/api/config') return reply(200,config);
      if (url.pathname === '/api/templates') return reply(200,{ version:TEMPLATE_VERSION,templates });
      if (url.pathname === '/api/research') return reply(200,{ date:researchDate,tools,bestPractices,policySources });
      if (url.pathname === '/jobs') return reply(200,[...jobs.values()].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map(job=>({ id:job.id,url:job.url,sourceType:job.input?.sourceType || 'reel',stage:job.stage,status:job.status,title:job.story?.title,slug:slugFor(job),createdAt:job.createdAt,cover:job.cover,chapters:job.chapters,progress:job.progress,published:job.published,variants:job.creative?.variants?.length || 0 })));
    }
    if (req.method === 'POST' && url.pathname === '/jobs') {
      if (active.size >= 2) throw new HttpError(409,'Studio đang chạy hai tác vụ');
      const input = validateInput(await readJSON(req)); preflight(input);
      const id = randomUUID(), job = { id,createdAt:new Date().toISOString(),url:input.url,chapters:input.chapters,provider:input.provider,input,status:'running',stage:'Đang chuẩn bị',progress:0,review:{},templateVersion:TEMPLATE_VERSION,templates:resolveTemplates(input.templateOverrides) };
      const dir = path.join(root,id); await mkdir(dir); await save(job);
      if (active.size >= 2) throw new HttpError(409,'Studio đang chạy hai tác vụ; thử lại sau');
      jobs.set(id,job);
      void launch(job,'status',()=>produce(job,dir,()=>save(job)));
      return reply(202,view(job));
    }
    const match = url.pathname.match(/^\/jobs\/([a-f0-9-]{36})(?:\/([\w.-]+))?$/), job = match && jobs.get(match[1]);
    if (!job) throw new HttpError(404,'Không tìm thấy');
    const action = match[2], dir = path.join(root,job.id);
    if (req.method === 'GET') {
      if (!action) return reply(200,view(job));
      if (action === 'pack.json') { res.setHeader('content-disposition',`attachment; filename="${slugFor(job) || job.id}-campaign.json"`); return reply(200,campaignPack(job)); }
      if (action === 'story.md' && job.story?.chapters?.length) { res.setHeader('content-disposition',`attachment; filename="${slugFor(job)}.md"`); return reply(200,storyMarkdown(job),'text/markdown; charset=utf-8'); }
      if (/^[ABC]\.srt$/.test(action)) {
        const v = job.creative?.variants?.find(v=>v.id === action[0]); if (!v) throw new HttpError(404,'Chưa có storyboard');
        res.setHeader('content-disposition',`attachment; filename="${action}"`); return reply(200,srtFor(v),'text/plain; charset=utf-8');
      }
      if (availableMedia(job).has(action)) {
        const file = path.join(dir,action), meta = await stat(file), mime = { mp4:'video/mp4',m4a:'audio/mp4',jpeg:'image/jpeg',jpg:'image/jpeg',webp:'image/webp',png:'image/png' }[action.split('.').at(-1)] || 'application/octet-stream';
        const headers = { 'content-type':mime,'accept-ranges':'bytes','x-content-type-options':'nosniff','cache-control':'private, max-age=300' };
        if (req.headers.range) {
          const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range); if (!range || (!range[1] && !range[2])) { res.setHeader('content-range',`bytes */${meta.size}`); return reply(416,{ error:'Range không hợp lệ' }); }
          const start = range[1] ? Number(range[1]) : Math.max(0,meta.size-Number(range[2])), end = range[1] && range[2] ? Math.min(Number(range[2]),meta.size-1) : meta.size-1;
          if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= meta.size) { res.setHeader('content-range',`bytes */${meta.size}`); return reply(416,{ error:'Range ngoài file' }); }
          res.writeHead(206,{ ...headers,'content-range':`bytes ${start}-${end}/${meta.size}`,'content-length':end-start+1 });
          const stream = createReadStream(file,{ start,end }); stream.on('error',()=>res.destroy()); res.on('close',()=>stream.destroy()); return stream.pipe(res);
        }
        res.writeHead(200,{ ...headers,'content-length':meta.size }); const stream = createReadStream(file); stream.on('error',()=>res.destroy()); res.on('close',()=>stream.destroy()); return stream.pipe(res);
      }
      throw new HttpError(404,'Không tìm thấy tài sản');
    }
    if (req.method !== 'POST') throw new HttpError(405,'Phương thức không hỗ trợ');
    if (active.has(job.id)) throw new HttpError(409,'Bản thảo đang được xử lý; chờ hoàn tất trước khi sửa');
    if (action === 'retry') {
      if (job.status !== 'error' || !job.input) throw new HttpError(409,'Chỉ tiếp tục được bản lỗi có checkpoint mới. Bản cũ: tạo dự án mới từ mẫu.');
      preflight(job.input); void launch(job,'status',()=>produce(job,dir,()=>save(job))); return reply(202,view(job));
    }
    if (!['ready','published'].includes(job.status)) throw new HttpError(409,'Bản thảo chưa sẵn sàng');
    if (action === 'story') {
      const body = await readJSON(req); try { validateStory(body.story,job.chapters); } catch (e) { throw new HttpError(400,e.message); }
      job.story = body.story; job.status = 'ready'; job.review = {}; job.campaignVersion = 0; delete job.campaignDraft; delete job.pendingCreative; delete job.campaignFeedback; job.audit = null; job.vi = null; job.media = {}; job.updatedAt = new Date().toISOString(); await save(job); return reply(200,view(job));
    }
    if (action === 'regenerate-prompt') {
      void launch(job,'promptState',async()=>{
        Object.assign(job,await regenerateReelPrompt(job,()=>save(job))); job.stage = 'Sẵn sàng duyệt truyện và dựng Reel'; job.review = {}; job.media = {}; job.updatedAt = new Date().toISOString();
      }); return reply(202,view(job));
    }
    if (action === 'audit') { void launch(job,'auditState',async()=>{ job.audit = await auditCampaign(job); job.review = {}; }); return reply(202,view(job)); }
    if (action === 'review') {
      const body = await readJSON(req); job.review = Object.fromEntries(reviewKeys.map(k=>[k,body[k] === true])); job.reviewedAt = new Date().toISOString(); await save(job); return reply(200,view(job));
    }
    if (action === 'asset') {
      const input = await readJSON(req,113*1024*1024);
      if (active.has(job.id) || active.size >= 2) throw new HttpError(409,'Studio đang xử lý; thử tải lại khi hoàn tất');
      active.add(job.id);
      try { await storeAsset(job,dir,input); job.review = {}; await save(job); return reply(200,view(job)); } finally { active.delete(job.id); }
    }
    if (action === 'cover') {
      if (!config.imageEnabled) throw new HttpError(409,'Cần GEMINI_API_KEY hoặc tải bìa có bản quyền');
      void launch(job,'coverState',async()=>{
        const image = await generateImage(job.creative.cover), ext = image.mimeType.split('/')[1], file = `cover-${randomUUID()}.${ext}`;
        await writeFile(path.join(dir,file),Buffer.from(image.data,'base64')); job.cover = file; job.coverSource = 'generated'; job.review = {};
      }); return reply(202,view(job));
    }
    if (action === 'video' || action === 'animatic') {
      const body = await readJSON(req), v = job.creative?.variants?.find(v=>v.id === body.variant);
      if (!v || job.campaignVersion !== 2) throw new HttpError(400,'Cần chọn biến thể A/B/C của bộ prompt hiện hành');
      if (action === 'video' && !config.videoEnabled) throw new HttpError(409,'Cần GEMINI_API_KEY để tạo clip AI');
      job.renderVariant = v.id;
      void launch(job,'videoState',async()=>{
        let file;
        if (action === 'animatic') file = await renderAnimatic(job,dir,v.id);
        else {
          file = `ai-${v.id}-${randomUUID()}.mp4`;
          const imageFile = job.media?.[v.id]?.scenes?.[0];
          const image = imageFile ? { data:(await readFile(path.join(dir,imageFile))).toString('base64'),mimeType:'image/jpeg' } : undefined;
          await writeFile(path.join(dir,file),await renderVideo(v.segments[0].prompt,job.input?.aspect || '9:16',Math.min(15,job.input?.duration || 15),image));
          await stampFictionVideo(dir,file);
        }
        job.review = {}; job.media ||= {}; job.media[v.id] ||= {}; Object.assign(job.media[v.id],{ video:file,videoKind:action === 'animatic'?'animatic':'ai-clip',videoDuration:action === 'animatic'?(job.input?.duration || 15):Math.min(15,job.input?.duration || 15) });
      }); return reply(202,view(job));
    }
    if (action === 'distribution') {
      const body = await readJSON(req), page = String(body.page || '').trim(), variant = body.variant;
      if (!page || page.length > 100 || !['A','B','C'].includes(variant)) throw new HttpError(400,'Chọn biến thể và tên Page tối đa 100 ký tự');
      if (!job.published || job.status !== 'published') throw new HttpError(409,'Đăng truyện và xác minh landing trước khi ghi lịch phát hành');
      if (!checklist(job).canPublish) throw new HttpError(409,'Media/campaign đã thay đổi hoặc chưa duyệt đủ. Hoàn tất lại checklist trước khi phát hành.');
      if (!job.media?.[variant]?.video) throw new HttpError(409,'Tải hoặc tạo video cho biến thể trước');
      if (job.media[variant].videoKind === 'ai-clip' && (job.input?.duration || 15) > 15) throw new HttpError(409,'Clip AI mới chỉ là segment đầu; hãy ghép và tải video hoàn chỉnh');
      job.distribution ||= [];
      const existing = body.id && job.distribution.find(d=>d.id === body.id);
      const norm = s=>s.normalize('NFKC').replace(/\s+/g,' ').toLocaleLowerCase();
      if (job.distribution.some(d=>d.id !== existing?.id && norm(d.page) === norm(page))) throw new HttpError(409,'Page này đã có một biến thể của truyện. Không đăng lặp cùng truyện trên cùng Page.');
      const metrics = {};
      for (const key of ['views','threeSecondViews','completedViews','linkClicks','landingSessions','nextPartReaders','pageviews','revenue','cost']) {
        const n = Number(body.metrics?.[key] ?? (key === 'nextPartReaders' ? body.metrics?.part2Readers : undefined) ?? 0); if (!Number.isFinite(n) || n < 0 || n > 1e12) throw new HttpError(400,'Chỉ số phải là số không âm'); metrics[key] = n;
      }
      let postedUrl = '';
      if (body.postedUrl) { let u; try { u = new URL(body.postedUrl); } catch { throw new HttpError(400,'Link bài đăng không hợp lệ'); } if (u.protocol !== 'https:' || !['facebook.com','www.facebook.com','web.facebook.com','m.facebook.com','fb.watch'].includes(u.hostname)) throw new HttpError(400,'Chỉ nhận link bài đăng Facebook'); postedUrl = u.href; }
      const scheduledAt = body.scheduledAt ? new Date(body.scheduledAt) : null;
      if (scheduledAt && !Number.isFinite(scheduledAt.getTime())) throw new HttpError(400,'Thời gian không hợp lệ');
      const entry = { id:existing?.id || randomUUID(),page,variant,postedUrl,scheduledAt:scheduledAt?.toISOString() || '',metrics,summary:metricSummary(metrics),link:trackedUrl(job,variant,page),comment:reelComment(job,variant,page),updatedAt:new Date().toISOString(),note:String(body.note || '').slice(0,2000) };
      if (existing) Object.assign(existing,entry); else job.distribution.push(entry);
      await save(job); return reply(200,view(job));
    }
    if (action !== 'publish') throw new HttpError(404,'Không tìm thấy thao tác');
    if (job.status === 'published') return reply(200,view(job));
    const gate = checklist(job); if (!gate.canPublish) throw new HttpError(409,gate.blockers.join('. '));
    if (!config.publishEnabled) throw new HttpError(409,'Chưa cấu hình BLOG_DEPLOY_CMD. Có thể tải Markdown và campaign pack trước.');
    if (publishing) throw new HttpError(409,'Đang xuất bản một truyện khác');
    const blog = path.resolve(process.env.BLOG_DIR || new URL('../blog',import.meta.url).pathname);
    if (!existsSync(path.join(blog,'scripts/seed.mjs'))) throw new HttpError(409,'BLOG_DIR không phải blog của dự án');
    publishing = true; active.add(job.id);
    // Publish is a background job: the browser can reconnect without interrupting deployment.
    job.publishState = 'running'; delete job.publishStateError;
    void (async()=>{
      try {
        const slug = slugFor(job), cover = 'images/'+slug+path.extname(job.cover);
        await mkdir(path.join(blog,'seed/images'),{ recursive:true });
        await writeFile(path.join(blog,'seed',cover),await readFile(path.join(dir,job.cover)));
        const markdown = storyMarkdown(job).replace(/\n---\n/,`\ncover: ${JSON.stringify(cover)}\n---\n`);
        await writeFile(path.join(blog,'seed',slug+'.md'),markdown);
        const opts = { cwd:blog,timeout:600000,maxBuffer:4*1024*1024,env:{ ...process.env,SITE_URL:blogOrigin } };
        await exec('npm',['run','seed'],opts); await exec('npm',['run','build'],opts); await exec('/bin/sh',['-c',process.env.BLOG_DEPLOY_CMD],opts);
        const targetPart = job.input?.landingPart || 1;
        const parts = {};
        for (const part of targetPart === 2 ? [1,2] : [1]) {
          const live = blogOrigin+'/stories/'+slug+'/part-'+part+'/';
          const check = await fetch(live,{ signal:AbortSignal.timeout(20000),redirect:'error' });
          const body = await check.text();
          const canonicalTag = body.match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i)?.[0];
          const canonical = canonicalTag?.match(/\bhref=["']([^"']+)["']/i)?.[1];
          if (!check.ok || canonical !== live) throw new Error('Deploy đã chạy nhưng chưa xác minh canonical của Part '+part+' trên production');
          parts[part] = live;
        }
        job.status = 'published'; job.published = parts[targetPart]; job.publishedParts = parts; job.publishedAt = new Date().toISOString(); job.publishState = 'done';
      } catch(e) { job.publishState = 'error'; job.publishStateError = e.message.split('\n')[0].slice(0,500); }
      finally { publishing = false; active.delete(job.id); await save(job).catch(console.error); }
    })();
    await save(job); return reply(202,view(job));
  } catch(e) { if (!res.headersSent) reply(e.status || 500,{ error:e.message.split('\n')[0].slice(0,500) }); else res.destroy(); }
});
server.requestTimeout = 180000;
server.listen(port,'127.0.0.1',()=>console.log('Drama Studio: '+origin));
