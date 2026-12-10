const $ = id => document.getElementById(id);
const node = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined && text !== null) n.textContent = text; if (cls) n.className = cls; return n; };
const add = (parent,...children) => { parent.append(...children.filter(Boolean)); return parent; };
const paragraph = text => node('p',text);
const format = number => new Intl.NumberFormat('vi-VN',{ maximumFractionDigits:2 }).format(number || 0);
const words = text => (String(text || '').match(/[A-Za-z0-9'’-]+/g) || []).length;
const names = { running:'Đang tạo',ready:'Chờ duyệt',published:'Đã đăng',error:'Cần xử lý' };
let config, currentJob, currentTab = new URLSearchParams(location.search).get('tab') || 'overview', variantId = new URLSearchParams(location.search).get('variant') || 'A', poll, mediaRights = false;
const validTabs = ['overview','story','campaign','media','publish','performance'];
if (!validTabs.includes(currentTab)) currentTab = 'overview';
if (!['A','B','C'].includes(variantId)) variantId = 'A';
function tell(text) { $('notice').textContent = text; $('notice').hidden = false; $('error').hidden = true; }
function fail(error) { $('error').textContent = error.message || String(error); $('error').hidden = false; $('notice').hidden = true; $('error').scrollIntoView({ block:'nearest' }); }
async function api(url,body) {
  const response = await fetch(url,body === undefined ? {} : { method:'POST',headers:{ 'content-type':'application/json' },body:JSON.stringify(body) });
  let data; try { data = await response.json(); } catch { throw Error('Máy chủ chưa phản hồi JSON. Kiểm tra kết nối hoặc khởi động lại Studio.'); }
  if (!response.ok) throw Error(data.error || 'Không thực hiện được thao tác'); return data;
}
function button(text, action, cls = '') {
  const b = node('button',text,cls); b.type = 'button';
  b.onclick = async()=>{
    const label = b.textContent; b.disabled = true; b.setAttribute('aria-busy','true');
    try { $('error').hidden = true; await action(b); } catch(e) { fail(e); }
    finally { b.disabled = false; b.removeAttribute('aria-busy'); if (b.textContent === 'Đang xử lý…') b.textContent = label; }
  }; return b;
}
function link(text,href,cls = '',external = false) { const a = node('a',text,cls); a.href = href; if (external) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } return a; }
function download(text,href) { const a = link(text,href,'button small'); a.download = ''; return a; }
function badge(text,type) { return node('span',text,'badge '+(type || '')); }
function card(title,body,cls = '') { const c = node('section',undefined,'card '+cls); if (title) c.append(node('h2',title)); if (typeof body === 'string') c.append(paragraph(body)); else if (body) c.append(body); return c; }
function details(title,body,open = false) { const d = node('details'); d.open = open; d.append(node('summary',title),typeof body === 'string'?node('div',body,'prose'):body); return d; }
function list(items,cls = 'bullet-list') { const ul = node('ul',undefined,cls); items.filter(Boolean).forEach(item=>ul.append(node('li',item))); return ul; }
function copyButton(text,value) { return button(text,async b=>{ await navigator.clipboard.writeText(value); b.textContent = 'Đã sao chép ✓'; setTimeout(()=>{ if (b.isConnected) b.textContent = text; },1800); },'small'); }
function image(job,file,alt,cls = 'media-image') { const img = node('img',undefined,cls); img.src = '/jobs/'+job.id+'/'+file; img.alt = alt; img.loading = 'lazy'; return img; }
function labeled(text,input) { return add(node('label'),node('span',text),input); }
function field(name,value,type = 'text') { const input = node('input'); input.name = name; input.type = type; input.value = value ?? ''; return input; }
function textArea(name,value,cls = '') { const input = node('textarea',undefined,cls); input.name = name; input.value = value || ''; return input; }
function check(text,name,checked = false) { const label = node('label',undefined,'check'); const input = field(name,'','checkbox'); input.checked = checked; label.append(input,node('span',text)); return { label,input }; }
function actions(...children) { return add(node('div',undefined,'actions'),...children); }
function callout(text,type = '') { return node('div',text,'callout '+type); }
function promptBlock(title,text) { const body = node('div'); body.append(node('div',text,'prompt'),actions(copyButton('Sao chép tiếng Anh',text))); return details(title,body); }
function setRouteState() { const url = new URL(location.href); url.searchParams.set('tab',currentTab); url.searchParams.set('variant',variantId); history.replaceState(null,'',url); }
function changeTab(tab) { currentTab = tab; setRouteState(); renderProject(); }
async function refreshProject(id = currentJob?.id) {
  clearTimeout(poll); const job = await api('/jobs/'+id); currentJob = job; renderProject();
  if (job.busy || job.status === 'running') poll = setTimeout(()=>refreshProject(id).catch(fail),3000);
}
async function jobAction(action,body = {}) { await api('/jobs/'+currentJob.id+'/'+action,body); await refreshProject(); }
function stat(value,label) { return add(node('div',undefined,'stat'),node('strong',value),node('span',label)); }
function renderProject() {
  const j = currentJob, base = '/jobs/'+j.id, head = $('project-heading');
  head.replaceChildren(link('← Dự án của bạn','/stories','hint'),node('h1',j.story?.title || 'Đang phát triển câu chuyện','project-heading-title'));
  head.append(add(node('div',undefined,'project-heading-meta'),badge(names[j.status] || j.status,j.status === 'error'?'error':j.status === 'running'?'running':''),node('span',j.chapters+' chương · '+(j.input?.duration || 15)+'s · '+(j.input?.aspect || '9:16')),node('span',j.provider),node('span','ID '+j.id.slice(0,8))));
  const progress = $('project-progress'); progress.replaceChildren();
  if (j.status === 'running') {
    const wrap = card('',undefined,'progress-card'); wrap.append(node('strong',j.stage),paragraph('Đã lưu checkpoint sau mỗi bước. Bạn có thể rời trang và quay lại.'));
    const bar = node('progress'); bar.max = 100; bar.value = j.progress || 0; bar.setAttribute('aria-label','Tiến độ sản xuất'); wrap.append(bar); progress.append(wrap);
  } else if (j.status === 'error') {
    progress.append(callout(j.error || 'Tác vụ bị gián đoạn.','danger'));
    if (j.input) progress.append(actions(button('Tiếp tục từ checkpoint',()=>jobAction('retry'),'primary')));
    else progress.append(actions(link('Tạo dự án mới từ truyện mẫu','/','button primary')));
  }
  for (const [key,label] of [['promptState','Đang viết lại hook và prompt theo truyện…'],['videoState','Đang dựng video '+(j.renderVariant || '')+'…'],['coverState','Đang tạo bìa gốc…'],['auditState','Đang kiểm duyệt…'],['publishState','Đang seed, build, deploy và xác minh trang đọc…']]) {
    if (j[key] === 'running' && j.busy) progress.append(callout(label));
    if (j[key+'Error']) progress.append(callout(j[key+'Error'],'danger'));
  }
  const tabs = $('project-tabs'); tabs.replaceChildren();
  [['overview','01 · Tổng quan'],['story','02 · Truyện'],['campaign','03 · Hook & prompt'],['media','04 · Ảnh & video'],['publish','05 · Duyệt & đăng'],['performance','06 · Đo lường']].forEach(([key,title])=>{
    const b = button(title,()=>changeTab(key)); if (key === currentTab) b.setAttribute('aria-current','page'); tabs.append(b);
  });
  const pane = $('project-body'); pane.replaceChildren();
  if (!j.story?.chapters?.length) { renderOverview(pane); return; }
  ({ overview:renderOverview,story:renderStory,campaign:renderCampaign,media:renderMedia,publish:renderPublish,performance:renderPerformance })[currentTab](pane);
}
function variantSelector(pane) {
  const selector = node('div',undefined,'variant-select');
  for (const v of currentJob.creative?.variants || []) {
    const b = button('',()=>{ variantId = v.id; setRouteState(); renderProject(); }); b.setAttribute('aria-pressed',String(v.id === variantId));
    b.append(node('strong','Biến thể '+v.id),node('span',v.angle)); selector.append(b);
  }
  pane.append(selector); return currentJob.creative?.variants?.find(v=>v.id === variantId);
}
function ensureCampaign(pane) {
  if (currentJob.campaignVersion !== 2 || !currentJob.creative?.variants?.length) {
    pane.append(callout('Bộ prompt chưa đồng bộ với truyện hiện tại. Bản cũ có thể mô phỏng reel nguồn; cần tạo lại trước khi dựng hoặc đăng.','warning'));
    const b = button('Tạo 3 hook & prompt từ truyện này',()=>jobAction('regenerate-prompt'),'primary'); b.disabled = currentJob.busy; pane.append(b); return false;
  } return true;
}
function renderOverview(pane) {
  const j = currentJob;
  const counts = node('div',undefined,'stats-grid'); counts.append(stat((j.story?.chapters?.length || 0)+'/'+j.chapters,'Chương đã lưu'),stat(format(j.story?.chapters?.reduce((n,c)=>n+words(c.body),0)),'Từ tiếng Anh'),stat(String(j.creative?.variants?.length || 0),'Góc hook'),stat(String(Object.values(j.media || {}).filter(m=>m.video).length),'Video đã có')); pane.append(counts);
  const layout = node('div',undefined,'project-layout');
  const story = card('Một câu chuyện, một lời hứa'); story.append(paragraph(j.story?.description || j.stage));
  if (j.blueprint?.originalityChanges) story.append(details('Những điểm khác biệt với mẫu',list(j.blueprint.originalityChanges),true));
  if (j.blueprint?.referenceAnalysis) story.append(details('Cơ chế cảm xúc học từ mẫu',node('div',JSON.stringify(j.blueprint.referenceAnalysis,null,2),'prompt')));
  if (j.blueprint?.bible) story.append(details('Story bible · nhân vật & continuity',node('div',JSON.stringify(j.blueprint.bible,null,2),'prompt')));
  if (j.blueprint?.outline) story.append(details('Outline từng chương',node('div',JSON.stringify(j.blueprint.outline,null,2),'prompt')));
  const next = card('Bước tiếp theo');
  const tasks = [ ['Truyện đã hoàn chỉnh',j.story?.chapters?.length === j.chapters,'story'],['Hook & Reel khớp chương 1',j.campaignVersion === 2,'campaign'],['Bìa gốc đã có',['uploaded','generated'].includes(j.coverSource),'media'],['Đã có video',Object.values(j.media || {}).some(m=>m.video),'media'],['6 mục duyệt đã xác nhận',j.checklist.checks.every(c=>c.passed),'publish'],['Trang đọc đã đăng',j.status === 'published','publish'] ];
  for (const [text,done,tab] of tasks) next.append(actions(badge(done?'✓':'○',done?'':'neutral'),button(text,()=>changeTab(tab),'text-link')));
  if (j.published) next.append(actions(link('Mở trang đọc ↗',j.published,'button small',true)));
  next.append(actions(download('Tải truyện .md','/jobs/'+j.id+'/story.md'),download('Campaign pack .json','/jobs/'+j.id+'/pack.json')));
  layout.append(story,next); pane.append(layout);
  if (j.evidence?.timeline?.length) pane.append(details('Phân tích reel nguồn · chỉ tham khảo nhịp, không phải tài sản đăng',list(j.evidence.timeline.map(b=>b.second+'s · '+b.action))));
  if (j.frames?.length) { const frames = node('div',undefined,'grid-3'); j.frames.forEach(f=>frames.append(image(j,f,'Khung hình nguồn chỉ để phân tích'))); pane.append(details('Khung hình nguồn · không dùng làm bìa đăng',frames)); }
  if (j.url) pane.append(paragraph('Nguồn tham khảo: '+j.url));
  if (j.sourceMode) pane.append(callout(j.sourceMode === 'visual' ? 'Đã phân tích video nguồn.' : 'Chỉ dùng văn bản nguồn; không suy diễn cảnh hoặc lời thoại từ video.',j.sourceMode === 'visual'?'':'warning'));
  if (j.sourceWarnings?.length) pane.append(details('Tình trạng nguồn Reel',list(j.sourceWarnings),true));
  if (j.referenceLink) pane.append(paragraph('Link truyện được phát hiện: '+j.referenceLink));
  if (j.sourcePages?.length) pane.append(details('Trang truyện đã đọc',list(j.sourcePages)));
  if (j.sourceCaption) pane.append(details('Mô tả Reel thu được',node('div',j.sourceCaption,'prompt')));
  if (j.events?.length) pane.append(details('Nhật ký sản xuất',list(j.events.map(e=>new Date(e.at).toLocaleTimeString('vi-VN')+' · '+e.text),'event-list')));
}
function renderStory(pane) {
  const j = currentJob;
  pane.append(callout('Sửa truyện sẽ hủy bộ duyệt, đánh dấu hook/prompt cũ và tách media cũ khỏi bản hiện tại. Hãy tạo lại campaign sau khi lưu.','warning'));
  const form = node('form',undefined,'stack'), meta = card('Thông tin truyện'), grid = node('div',undefined,'grid-2');
  grid.append(labeled('Tên truyện (tiếng Anh)',field('title',j.story.title)),labeled('Thể loại',field('genre',j.story.genre)));
  meta.append(grid,labeled('Mô tả ngắn',textArea('description',j.story.description))); form.append(meta);
  j.story.chapters.forEach((c,i)=>{
    const box = card(''); const heading = node('div',undefined,'chapter-header'); heading.append(node('h3','Part '+(i+1)),node('span',format(words(c.body))+' / 3.000 từ','chapter-wordcount'));
    const title = field('title-'+i,c.title), body = textArea('body-'+i,c.body,'chapter-editor');
    body.addEventListener('input',()=>{ heading.lastChild.textContent = format(words(body.value))+' / 3.000 từ'; });
    box.append(heading,labeled('Tên chương',title),labeled('Nội dung',body));
    form.append(details('Part '+(i+1)+' · '+c.title+' · '+format(words(c.body))+' từ',box,i === 0));
  });
  const save = node('button','Lưu truyện & đánh dấu campaign cần làm lại','primary'); save.type = 'submit'; save.disabled = j.busy; form.append(actions(save,download('Tải Markdown','/jobs/'+j.id+'/story.md')));
  form.onsubmit = async e=>{
    e.preventDefault(); if (!confirm('Lưu thay đổi? Bộ hook, trạng thái duyệt và liên kết media hiện tại sẽ cần làm lại.')) return;
    save.disabled = true;
    try { const data = new FormData(form); const story = { title:data.get('title'),genre:data.get('genre'),description:data.get('description'),chapters:j.story.chapters.map((c,i)=>({ title:data.get('title-'+i),body:data.get('body-'+i) })) }; await jobAction('story',{ story }); tell('Đã lưu truyện. Sang Hook & prompt để tạo lại campaign khớp nội dung mới.'); } catch(e) { fail(e); } finally { save.disabled = false; }
  }; pane.append(form);
  if (j.vi?.chapters?.length) { const translations = node('div',undefined,'stack'); j.vi.chapters.forEach((c,i)=>translations.append(details('Part '+(i+1)+' · '+c.title,node('div',c.body,'prose story-prose')))); pane.append(details('Bản tiếng Việt để duyệt',translations)); }
}
function renderCampaign(pane) {
  if (!ensureCampaign(pane)) return;
  const j = currentJob, v = variantSelector(pane), base = '/jobs/'+j.id;
  const c = card(''); c.append(badge('GÓC '+v.angle.toUpperCase()),node('h2',v.hook,'hook'),paragraph(v.promise),node('div','CTA: '+v.cta,'inline-meta'),node('div',v.landingQuote,'quote'));
  c.append(actions(copyButton('Copy hook',v.hook),copyButton('Copy caption',v.caption),download('Tải subtitle .srt',base+'/'+v.id+'.srt'),download('Tải campaign pack',base+'/pack.json'))); pane.append(c);
  const hasDialogue = Boolean(v.dialogue?.length);
  const handoff = card('Xuất prompt để dựng video');
  const tool = j.input?.videoTool || 'seedance';
  if (tool === 'seedance' || tool === 'capcut') {
    handoff.append(paragraph(hasDialogue ? 'Dán prompt vào công cụ có hỗ trợ âm thanh, bật tạo âm thanh nếu có. Kiểm lời thoại và khẩu hình, rồi nhập SRT khi dựng. Studio không tự gửi prompt hay mua credit.' : 'Prompt cũ chưa có lời thoại. Bấm Tạo lại ở cuối tab để lấy prompt và SRT có thoại.'));
    handoff.append(actions(...v.segments.map((segment,i)=>copyButton(v.segments.length === 1 ? 'Copy prompt 15s' : 'Copy prompt clip '+(i+1),segment.prompt)),link('Mở CapCut ↗','https://www.capcut.com/tools/ai-video-generator','button small',true)));
  } else {
    handoff.append(actions(...v.segments.map((segment,i)=>copyButton('Copy prompt clip '+(i+1),segment.prompt))));
  }
  if (j.reelComments?.[v.id]) handoff.append(actions(copyButton('Copy comment có link blog',j.reelComments[v.id])));
  else handoff.append(paragraph('Link blog sẽ xuất hiện ở đây sau khi bạn duyệt, đăng và Studio xác minh trang đọc.'));
  pane.append(handoff);
  pane.append(details('Caption đăng Facebook',add(node('div'),node('div',v.caption,'prose'),actions(copyButton('Copy caption tiếng Anh',v.caption))),true));
  pane.append(details('Teaser summary · '+format(words(v.summary))+' từ',add(node('div'),node('div',v.summary,'prose'),actions(copyButton('Copy summary',v.summary)))));
  if (hasDialogue) pane.append(details('Lời thoại trong cảnh',list(v.dialogue.map(c=>`${c.start}–${c.end}s · ${c.speaker} (${c.delivery}): ${c.line}`)),true));
  pane.append(details('Voiceover tùy chọn · '+words(v.narration)+' từ / '+(j.input?.duration || 15)+'s',add(node('div'),node('div',v.narration,'prose'),actions(copyButton('Copy voiceover',v.narration))),!hasDialogue));
  pane.append(node('h2','Storyboard · 4 cảnh, một sự kiện','spaced'));
  const shots = node('div',undefined,'shot-grid'); v.shots.forEach((s,i)=>{
    const shot = node('article',undefined,'shot-card'); shot.append(node('span',`SHOT ${i+1} / ${s.start}–${s.end}s`,'time'),node('h3',s.action),paragraph(s.camera+' · '+s.reaction),badge(s.caption,'neutral'),details('Bằng chứng trong Part 1',node('div',s.sourceQuote,'quote')),promptBlock('Prompt ảnh gốc cho cảnh này',s.imagePrompt)); shots.append(shot);
  }); pane.append(shots);
  pane.append(promptBlock('Prompt video đầy đủ · '+(j.input?.duration || 15)+' giây',v.video));
  v.segments.forEach((s,i)=>pane.append(promptBlock(`Clip ${i+1} · ${s.start}–${s.end}s · copy vào công cụ tạo video`,s.prompt)));
  pane.append(promptBlock('Character reference sheet · 5 panel',v.characterSheet),promptBlock('Prompt ảnh bìa gốc · 16:9',j.creative.cover));
  pane.append(callout('Tạo lại sẽ thay hook, storyboard, prompt và gỡ liên kết media cũ của cả ba biến thể; không lấy lại cảnh từ reel nguồn.','warning'));
  const regenerate = button('Tạo lại 3 biến thể có thoại',async()=>{ if (confirm('Tạo lại campaign và gỡ liên kết media cũ?')) await jobAction('regenerate-prompt'); }); regenerate.disabled = j.busy; pane.append(regenerate);
}
async function fileBase64(file) { return new Promise((resolve,reject)=>{ const reader = new FileReader(); reader.onload = ()=>resolve(String(reader.result).split(',')[1]); reader.onerror = ()=>reject(Error('Không đọc được file')); reader.readAsDataURL(file); }); }
function uploadForm(kind,variant = 'A',index = 0) {
  const form = node('form',undefined,'upload'), input = field('file','','file'); input.required = true;
  input.accept = kind === 'audio'?'audio/*':kind === 'video'?'video/mp4,video/quicktime':'image/jpeg,image/png,image/webp'; input.setAttribute('aria-label','Tải '+kind+' '+variant+' '+(index+1));
  const submit = node('button','Tải lên'); submit.type = 'submit'; submit.disabled = currentJob.busy; form.append(input,submit);
  form.onsubmit = async e=>{
    e.preventDefault(); if (!mediaRights) return fail(Error('Hãy xác nhận quyền sử dụng media ở đầu mục Ảnh & video.'));
    const file = input.files[0]; if (!file) return;
    const max = kind === 'video'?80:kind === 'audio'?20:10;
    if (file.size > max*1024*1024) return fail(Error(`File vượt ${max} MB`));
    submit.disabled = true; submit.textContent = 'Đang tải…';
    try { await jobAction('asset',{ kind,variant,index,data:await fileBase64(file),rightsConfirmed:true }); tell('Đã lưu và kiểm tra file.'); } catch(e) { fail(e); } finally { submit.disabled = false; submit.textContent = 'Tải lên'; }
  }; return form;
}
function renderMedia(pane) {
  const j = currentJob;
  const rights = check('Tôi có quyền dùng các ảnh, video và giọng đọc tải lên; không dùng mặt/giọng người thật khi chưa được phép.','media-rights',mediaRights); rights.input.onchange = ()=>{ mediaRights = rights.input.checked; }; pane.append(callout('Có hai đường dựng: ảnh gốc → animatic MP4 cục bộ để thử nhịp; hoặc prompt → Seedance/Kling/Gemini → CapCut để có phim diễn xuất. Không tái sử dụng reel nguồn.')); pane.append(rights.label);
  const cover = card('Ảnh bìa truyện · 16:9');
  if (j.cover) cover.append(image(j,j.cover,'Bìa truyện','cover-image'));
  if (!['uploaded','generated'].includes(j.coverSource)) cover.append(paragraph('Chưa có bìa gốc. Khung hình reel nguồn không được xem là bìa đủ quyền xuất bản.'));
  cover.append(uploadForm('cover'),node('p','JPEG/PNG/WebP · tối đa 10 MB. Upload được kiểm tra và chuyển thành JPEG.','hint'));
  if (j.creative?.cover) cover.append(promptBlock('Prompt tạo bìa gốc',j.creative.cover));
  if (config.imageEnabled && j.creative?.cover) { const b = button('Tạo ảnh bìa với Gemini · có phí API',()=>jobAction('cover')); b.disabled = j.busy; cover.append(actions(b)); }
  pane.append(cover); if (!ensureCampaign(pane)) return;
  pane.append(node('h2','Tài sản cho từng biến thể','spaced')); const v = variantSelector(pane), m = j.media?.[v.id] || {};
  const sceneGrid = node('div',undefined,'shot-grid'); v.shots.forEach((s,i)=>{
    const c = card('Cảnh '+(i+1)+' · '+s.start+'–'+s.end+'s');
    if (m.scenes?.[i]) c.append(image(j,m.scenes[i],s.action)); else c.append(node('div','Chưa có ảnh gốc cho cảnh này','media-slot'));
    c.append(paragraph(s.action),promptBlock('Copy prompt tạo ảnh',s.imagePrompt),uploadForm('scene',v.id,i)); sceneGrid.append(c);
  }); pane.append(sceneGrid);
  const audio = card('Voiceover / thoại thu riêng · không bắt buộc'); audio.append(paragraph(v.narration),actions(copyButton('Copy lời đọc',v.narration)),uploadForm('audio',v.id));
  if (m.audio) { const player = node('audio'); player.controls = true; player.src = '/jobs/'+j.id+'/'+m.audio; audio.append(player); }
  audio.append(node('p','MP3/WAV/M4A · tối đa 20 MB, 120s. Khi dựng sẽ cắt/pad theo độ dài Reel; hãy nghe lại nhịp. Không có voiceover: video nháp dùng track im lặng.','hint')); pane.append(audio);
  const render = card('Dựng & nhận video'); render.append(paragraph('Animatic: 4 ảnh gốc, pan/zoom nhẹ, hard cut và caption trong vùng an toàn tương đối. Xuất H.264/AAC, 720×1280 hoặc 1280×720. Đây là bản nháp nhịp kể, không phải phim AI có diễn xuất.'));
  const local = button('Dựng animatic MP4 · không phí API',()=>jobAction('animatic',{ variant:v.id }),'primary'); local.disabled = j.busy || !v.shots.every((_,i)=>m.scenes?.[i]); render.append(actions(local,download('Subtitle .srt','/jobs/'+j.id+'/'+v.id+'.srt')));
  if (!v.shots.every((_,i)=>m.scenes?.[i])) render.append(node('p','Cần tải đủ 4 ảnh gốc trước khi dựng animatic.','hint'));
  if (config.videoEnabled) {
    const generate = button('Tạo clip đầu với Gemini · tối đa 15s · có phí',async()=>{ if (confirm('Gọi API tạo video có phí cho clip đầu của biến thể '+v.id+'?')) await jobAction('video',{ variant:v.id }); }); generate.disabled = j.busy; render.append(actions(generate));
    render.append(node('p','Reel dài hơn 15s: đây chỉ là segment đầu. Copy các prompt clip ở tab Hook & prompt, ghép ngoài và tải bản hoàn chỉnh.','hint'));
  }
  render.append(details('Đã dựng ngoài? Tải video hoàn chỉnh',add(node('div'),paragraph('MP4/MOV · tối đa 80 MB, 120s. Studio chuẩn hóa H.264/AAC; kiểm tra bản xem trước trước khi đăng.'),uploadForm('video',v.id))));
  if (m.video) {
    render.append(badge(m.videoKind === 'animatic'?'Animatic · motion storyboard':m.videoKind === 'ai-clip'?'Clip AI · segment đầu':'Video tải lên'));
    const video = node('video'); video.controls = true; video.preload = 'metadata'; video.src = '/jobs/'+j.id+'/'+m.video; render.append(video,actions(download('Tải MP4','/jobs/'+j.id+'/'+m.video)));
  }
  pane.append(render);
}
const reviewLabels = {
  originality:'Truyện mới có premise, nhân vật, cảnh và kết thúc khác mẫu; không chỉ đổi tên.',
  continuity:'Đã đọc toàn bộ truyện: nhân vật, bằng chứng, thời gian và kết thúc nhất quán.',
  promise:'Hook, narration, cảnh Reel và CTA khớp chính xác chương 1; không có lời hứa giả.',
  rights:'Bìa và mọi tài sản định đăng đều là gốc hoặc được cấp phép; giọng đọc có quyền sử dụng.',
  fiction:'Nội dung được thể hiện là truyện hư cấu, không giả làm tin tức hoặc sự kiện thật.',
  policy:'Đã kiểm tra nội dung, traffic và bố trí quảng cáo theo chính sách Google / Meta hiện hành.'
};
function renderPublish(pane) {
  const j = currentJob;
  const audit = card('Kiểm duyệt lời hứa & chất lượng');
  if (j.audit) {
    audit.append(badge(j.audit.passed?'AI: không thấy lỗi chặn':'AI: cần xem lại',j.audit.passed?'':'error'),paragraph(j.audit.editorSummary || 'Kết quả tham khảo; cần duyệt thủ công.'));
    for (const issue of j.audit.issues || []) { const div = node('div',undefined,'audit-issue '+issue.severity); div.append(node('strong',(issue.severity === 'blocker'?'CHẶN · ':'LƯU Ý · ')+issue.area),paragraph(issue.detail),node('div','Gợi ý: '+issue.fix)); audit.append(div); }
    if (j.audit.strengths?.length) audit.append(details('Điểm tốt',list(j.audit.strengths)));
  } else audit.append(paragraph('Chưa có kiểm duyệt cho nội dung hiện tại. Tạo hoặc làm lại campaign trước.'));
  const rescan = button('Chạy lại kiểm duyệt AI',()=>jobAction('audit')); rescan.disabled = j.busy || j.campaignVersion !== 2; audit.append(actions(rescan)); pane.append(audit);
  const form = node('form',undefined,'card spaced'); form.append(node('h2','Duyệt thủ công · 6 mục bắt buộc'),paragraph('Các ô này là xác nhận của bạn, không phải chứng nhận pháp lý hay bảo đảm kiếm tiền.'));
  const checks = node('div',undefined,'review-list'); Object.entries(reviewLabels).forEach(([key,text])=>checks.append(check(text,key,j.review?.[key]).label)); form.append(checks);
  const save = node('button','Lưu checklist duyệt'); save.type = 'submit'; save.disabled = j.busy; form.append(save);
  form.onsubmit = async e=>{ e.preventDefault(); save.disabled = true; try { const f = new FormData(form); await jobAction('review',Object.fromEntries(Object.keys(reviewLabels).map(key=>[key,f.has(key)]))); tell('Đã lưu checklist duyệt.'); } catch(e) { fail(e); } finally { save.disabled = false; } }; pane.append(form);
  const publication = card('Xuất bản truyện & lấy link đích');
  if (j.published) publication.append(callout('Trang đọc đã được xác minh khi xuất bản.'),link(j.published,j.published,'safe-link',true),actions(copyButton('Copy link đích',j.published)));
  else publication.append(paragraph('Đích CTA: Part '+(j.input?.landingPart || 1)+'. Chỉ cấp URL sau khi deploy và xác minh.'));
  if (j.checklist.blockers.length && j.status !== 'published') publication.append(list(j.checklist.blockers));
  if (!config.publishEnabled) publication.append(callout('Chưa bật deploy: cấu hình BLOG_DIR, BLOG_ORIGIN và BLOG_DEPLOY_CMD trong .env rồi khởi động lại. Bạn vẫn có thể tải Markdown và campaign pack để dùng ngoài.','warning'));
  const publish = button(j.status === 'published'?'Đã đăng lên blog':'Seed → build → deploy → xác minh trang đọc',async()=>{ if (confirm('Xuất bản truyện tiếng Anh lên '+config.blogOrigin+'?')) await jobAction('publish'); },'primary'); publish.disabled = j.busy || !j.checklist.canPublish || !config.publishEnabled || j.status === 'published';
  publication.append(actions(publish,download('Tải Markdown','/jobs/'+j.id+'/story.md'),download('Tải campaign pack','/jobs/'+j.id+'/pack.json')));
  publication.append(node('p','Studio không đăng Facebook. Chỉ gắn link sau khi landing đã live; không đề nghị độc giả click quảng cáo.','hint')); pane.append(publication);
  if (j.published) {
    const links = card('Link UTM & comment cho ba biến thể');
    for (const [id,url] of Object.entries(j.trackedLinks)) links.append(details('Biến thể '+id,add(node('div'),node('div',url,'prompt'),actions(copyButton('Copy link UTM',url),copyButton('Copy comment',j.reelComments[id]))),id === 'A'));
    pane.append(links);
  }
}
const baseMetricLabels = { views:'Lượt xem Reel',threeSecondViews:'Xem ≥3 giây',completedViews:'Xem hết',linkClicks:'Click link truyện',landingSessions:'Phiên vào trang đích',nextPartReaders:'Người đọc tiếp chương sau',pageviews:'Pageviews blog',revenue:'AdSense thực nhận (USD)',cost:'Chi phí sản xuất (USD)' };
function renderPerformance(pane,edit) {
  const j = currentJob, landing = j.input?.landingPart || 1;
  const metricLabels = { ...baseMetricLabels, landingSessions:'Phiên vào Part '+landing, nextPartReaders:'Người đọc tiếp Part '+(landing+1) };
  pane.append(callout('Nhập số liệu thực từ Meta / GA4 / AdSense trong cùng cửa sổ đo. UTM chỉ gắn nhãn link, Studio chưa tự thu analytics. Lịch ở đây là sổ kế hoạch, không phải lịch tự đăng Facebook.'));
  if (!j.published) pane.append(callout('Chưa có landing đã xác minh. Có thể xem biểu mẫu, nhưng chỉ lưu lịch khi truyện đã đăng và biến thể đã có video.','warning'));
  const form = node('form',undefined,'card stack'); form.append(node('h2',edit?'Cập nhật số liệu · '+edit.page:'Lịch phát hành & kết quả'));
  const select = node('select'); select.name = 'variant'; for (const id of ['A','B','C']) { const option = node('option','Biến thể '+id); option.value = id; select.append(option); } select.value = edit?.variant || variantId;
  const grid = node('div',undefined,'grid-2'); grid.append(labeled('Facebook Page',field('page',edit?.page)),labeled('Biến thể',select),labeled('Dự kiến đăng (giờ địa phương)',field('scheduledAt',edit?.scheduledAt?new Date(new Date(edit.scheduledAt).getTime()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16):'','datetime-local')),labeled('Link Reel đã đăng',field('postedUrl',edit?.postedUrl,'url'))); form.append(grid);
  const metrics = node('div',undefined,'metric-grid'); for (const [key,label] of Object.entries(metricLabels)) { const input = field(key,edit?.metrics?.[key] ?? (key === 'nextPartReaders' ? edit?.metrics?.part2Readers : undefined) ?? 0,'number'); input.min = '0'; input.step = ['revenue','cost'].includes(key)?'.01':'1'; metrics.append(labeled(label,input)); } form.append(metrics,labeled('Ghi chú · khoảng thời gian đo',textArea('note',edit?.note)));
  const submit = node('button',edit?'Cập nhật kết quả':'Lưu kế hoạch / kết quả','primary'); submit.type = 'submit'; submit.disabled = j.busy || !j.published; form.append(actions(submit,edit?button('Hủy chỉnh sửa',()=>{ pane.replaceChildren(); renderPerformance(pane); }):null));
  form.onsubmit = async e=>{
    e.preventDefault(); submit.disabled = true;
    try { const f = new FormData(form), body = { id:edit?.id,page:f.get('page'),variant:f.get('variant'),scheduledAt:f.get('scheduledAt')?new Date(f.get('scheduledAt')).toISOString():'',postedUrl:f.get('postedUrl'),note:f.get('note'),metrics:Object.fromEntries(Object.keys(metricLabels).map(k=>[k,Number(f.get(k))])) }; await jobAction('distribution',body); tell('Đã lưu. Một Page chỉ có một biến thể của cùng truyện; không tự đăng lại theo mốc view.'); } catch(e) { fail(e); } finally { submit.disabled = !j.published; }
  }; pane.append(form);
  if (j.distribution?.length) pane.append(node('h2','Sổ phát hành','spaced'));
  j.distribution?.forEach(d=>{
    const record = node('article',undefined,'record'); record.append(node('h3',d.page+' · biến thể '+d.variant),paragraph(d.scheduledAt?'Dự kiến: '+new Date(d.scheduledAt).toLocaleString('vi-VN'):'Chưa đặt giờ'),node('div',d.link,'prompt'));
    const rates = d.summary || {}; record.append(node('div',`Views ${format(d.metrics.views)} · Click ${format(d.metrics.linkClicks)} · Pageviews ${format(d.metrics.pageviews)}`,'stat-line'));
    record.append(node('div',`Giữ 3s: ${rates.holdRate ?? '—'}% · Xem hết: ${rates.completionRate ?? '—'}% · Click/view: ${rates.clickRate ?? '—'}% · Đọc tiếp: ${rates.readThroughRate ?? '—'}%`,'stat-line'));
    record.append(node('div',`Page RPM: $${rates.rpm ?? '—'} · Thu − chi sản xuất: $${rates.profit ?? 0} (chưa trừ thuế/phí khác)`,'stat-line'));
    record.append(actions(copyButton('Copy link theo Page',d.link),copyButton('Copy comment',d.comment || `View full story here: ${d.link}`),button('Cập nhật số liệu',()=>{ pane.replaceChildren(); renderPerformance(pane,d); pane.scrollIntoView({ block:'start' }); },'small'),d.postedUrl?link('Xem Reel ↗',d.postedUrl,'',true):null)); pane.append(record);
  });
}
function updateBrief() {
  const c = Number($('chapters').value), w = Number($('words').value), d = Number($('duration').value);
  $('brief-total').replaceChildren(document.createTextNode(c+' chương.'),node('br'),document.createTextNode('3 góc hook.'));
  $('brief-words').textContent = '~'+format(c*w)+' từ'; $('brief-duration').textContent = d+'s · 4 shot'; $('brief-clips').textContent = Math.ceil(d/15)+' clip ≤15s';
}
function initCreate() {
  const form = $('create-form');
  function updateLanding() {
    const single = Number(form.elements.chapters.value) < 2;
    form.elements.landingPart.options[1].disabled = single;
    if (single) form.elements.landingPart.value = '1';
    $('brief-landing').textContent = 'Part '+form.elements.landingPart.value;
  }
  function source(type) {
    form.elements.sourceType.value = type;
    const reel = type === 'reel';
    $('source-text').setAttribute('aria-pressed',String(!reel)); $('source-reel').setAttribute('aria-pressed',String(reel));
    $('url-field').hidden = !reel; form.elements.url.required = reel; form.elements.url.disabled = !reel;
    $('source-story-field').hidden = !reel; form.elements.sourceStoryUrl.disabled = !reel;
    $('source-options').open = !reel; form.elements.reference.required = !reel; form.elements.reference.minLength = reel?0:200;
    $('reference-label').textContent = reel?'Mô tả Reel / truyện mẫu':'Truyện mẫu / Part 1 *';
    form.elements.landingPart.value = reel?'2':'1'; updateLanding();
  }
  $('source-text').onclick = ()=>source('text'); $('source-reel').onclick = ()=>source('reel');
  $('landing-part').onchange = updateLanding;
  source(form.elements.sourceType.value);
  $('reference').oninput = ()=>{ $('reference-count').textContent = format($('reference').value.length)+' / 80.000 ký tự'; };
  ['chapters','words','duration'].forEach(id=>$(id).onchange = ()=>{updateBrief();updateLanding();}); updateBrief();
  $('provider').onchange = ()=>{ const p = config.providers.find(p=>p.id === $('provider').value); $('provider-note').textContent = p.note+(p.defaultModel?' · '+p.defaultModel:''); }; $('provider').onchange();
  form.onsubmit = async e=>{
    e.preventDefault(); const b = $('create-submit'); b.disabled = true; b.textContent = 'Đang tạo dự án…';
    try { const data = new FormData(form), input = Object.fromEntries(data); ['chapters','words','duration','landingPart'].forEach(k=>input[k] = Number(input[k])); input.translate = data.has('translate'); input.rightsConfirmed = data.has('rightsConfirmed'); if (data.has('useCustomTemplates')) input.templateOverrides = JSON.parse(localStorage.getItem('drama-studio-templates-v1') || '{}'); const job = await api('/jobs',input); location.assign('/stories/'+job.id); } catch(e) { fail(e); } finally { b.disabled = false; b.textContent = 'Tạo truyện & bộ Reel ↗'; }
  };
}
async function initLibrary() {
  let rows = [];
  function filter() {
    const q = $('search').value.trim().toLowerCase(), status = $('status-filter').value;
    const visible = rows.filter(j=>(!status || status === j.status) && [j.title,j.id,j.slug,j.url].some(t=>t?.toLowerCase().includes(q)));
    $('results').textContent = visible.length+' dự án'; const grid = $('story-list'); grid.replaceChildren();
    for (const j of visible) {
      const a = link('','/stories/'+j.id,'project-card'), visual = node('div',undefined,'project-visual');
      if (j.cover) visual.append(image(j,j.cover,'Bìa '+(j.title || 'dự án'),'')); else visual.append(node('span',j.sourceType === 'text'?'Aa':'▶'));
      visual.append(badge(names[j.status],j.status === 'error'?'error':j.status === 'running'?'running':''));
      const info = node('div',undefined,'project-info'); info.append(node('h3',j.title || 'Đang phát triển câu chuyện'),node('span',j.status === 'running'?j.stage:j.chapters+' chương · '+j.variants+' biến thể','hint'),add(node('div',undefined,'meta-row'),node('span',j.id.slice(0,8)),node('span',new Date(j.createdAt).toLocaleDateString('vi-VN')))); a.append(visual,info); grid.append(a);
    }
    if (!visible.length) { const empty = node('div',undefined,'empty'); empty.append(node('h2',rows.length?'Không tìm thấy dự án':'Câu chuyện đầu tiên bắt đầu ở đây.'),paragraph(rows.length?'Thử đổi từ khóa hoặc trạng thái lọc.':'Dán truyện mẫu, chọn hướng sáng tạo và để Studio xây bộ truyện + Reel thống nhất.'),link('＋ Tạo dự án','/','button primary')); grid.append(empty); }
  }
  async function load() {
    rows = await api('/jobs'); $('library-stats').replaceChildren(stat(String(rows.length),'Tổng dự án'),stat(String(rows.filter(j=>j.status === 'running').length),'Đang sản xuất'),stat(String(rows.filter(j=>j.status === 'ready').length),'Chờ duyệt'),stat(String(rows.filter(j=>j.status === 'published').length),'Đã đăng blog')); filter();
    if (rows.some(j=>j.status === 'running')) poll = setTimeout(()=>load().catch(fail),5000);
  }
  $('search').oninput = filter; $('status-filter').onchange = filter; await load();
}
async function initTemplates() {
  const data = await api('/api/templates'); let custom = {}; try { custom = JSON.parse(localStorage.getItem('drama-studio-templates-v1') || '{}'); } catch { /* Corrupt local customization does not affect defaults. */ }
  for (const [key,t] of Object.entries(data.templates)) { const c = card(t.label); c.append(paragraph(t.purpose),textArea(key,custom[key] || t.text,'template-editor')); c.lastChild.id = 'template-'+key; $('template-list').append(c); }
  $('save-templates').onclick = ()=>{ try { const values = Object.fromEntries(Object.keys(data.templates).map(key=>[key,$('template-'+key).value])); localStorage.setItem('drama-studio-templates-v1',JSON.stringify(values)); tell('Đã lưu template tùy chỉnh trên trình duyệt này.'); } catch(e) { fail(e); } };
  $('reset-templates').onclick = ()=>{ if (!confirm('Khôi phục tất cả template mặc định?')) return; try { localStorage.removeItem('drama-studio-templates-v1'); Object.entries(data.templates).forEach(([key,t])=>{ $('template-'+key).value = t.text; }); tell('Đã khôi phục template mặc định.'); } catch(e) { fail(e); } };
}
async function initTools() {
  const data = await api('/api/research'); $('research-date').textContent = data.date;
  for (const t of data.tools) { const c = card(''); c.append(node('div',t.mode,'mode'),node('h3',t.name),badge(t.role,'neutral'),paragraph(t.strengths),details('Giới hạn & điều cần kiểm tra',t.caveat),details('Cách dùng trong workflow',t.workflow),actions(link('Tài liệu chính thức ↗',t.docs,'',true),link('Mở công cụ ↗',t.url,'',true))); $('tool-list').append(c); }
  data.bestPractices.forEach((p,i)=>{ const c = card(String(i+1).padStart(2,'0')+' · '+p.title,p.text); $('practice-list').append(c); });
  data.policySources.forEach(p=>{ const c = card(p.name,p.note); c.append(link('Đọc chính sách gốc ↗',p.url,'',true)); $('policy-list').append(c); });
}
async function main() {
  config = await api('/api/config'); $('connection').textContent = '● Studio cục bộ';
  const route = location.pathname.replace(/\/$/,''); let nav;
  if (!route) { $('create-page').hidden = false; nav = 'create'; $('breadcrumb').textContent = 'Dự án mới / Production brief'; initCreate(); }
  else if (route === '/stories') { $('library-page').hidden = false; nav = 'library'; $('breadcrumb').textContent = 'Dự án / Thư viện'; await initLibrary(); }
  else if (route.startsWith('/stories/')) { $('project-page').hidden = false; nav = 'library'; $('breadcrumb').textContent = 'Dự án / Xưởng sản xuất'; $('project-body').append(node('p','Đang mở dự án…','loading')); await refreshProject(route.split('/').at(-1)); }
  else if (route === '/templates') { $('templates-page').hidden = false; nav = 'templates'; $('breadcrumb').textContent = 'Prompt Lab / Templates'; await initTemplates(); }
  else if (route === '/tools') { $('tools-page').hidden = false; nav = 'tools'; $('breadcrumb').textContent = 'Research / Công cụ & thực hành'; await initTools(); }
  document.querySelector(`[data-nav="${nav}"]`)?.setAttribute('aria-current','page');
}
main().catch(fail);
