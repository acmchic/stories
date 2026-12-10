import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp,mkdir,writeFile,rm } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fixtureJob,fixtureId } from './fixtures.mjs';
const project=path.resolve(import.meta.dirname,'..'),root=await mkdtemp(path.join(tmpdir(),'studio-browser-')),port=19444,base='http://127.0.0.1:'+port;
const j=fixtureJob();await mkdir(path.join(root,j.id));await writeFile(path.join(root,j.id,'job.json'),JSON.stringify(j));
const child=spawn(process.execPath,['server.mjs'],{cwd:project,env:{...process.env,PORT:String(port),STUDIO_ORIGIN:base,STUDIO_PASSWORD:'',STUDIO_DATA_DIR:root,BLOG_DEPLOY_CMD:'',GEMINI_API_KEY:''},stdio:['ignore','pipe','pipe']});
let browser;
try {
  await new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('error',reject);child.once('exit',code=>reject(Error('Server exited '+code)));});
  browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROME_PATH?{executablePath:process.env.PLAYWRIGHT_CHROME_PATH}:process.platform==='darwin'?{executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}:{})});
  const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage(); const errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text());});
  await page.goto(base);await page.getByRole('heading',{name:/Câu chuyện cuốn hút/}).waitFor();
  assert(await page.locator('#url-field').isVisible());assert.equal(await page.locator('#chapters').inputValue(),'3');assert.equal(await page.locator('#landing-part').inputValue(),'2');
  await page.locator('#production-options > summary').click();await page.locator('#provider-note').filter({hasText:/codex/i}).waitFor();
  await page.locator('#duration').selectOption('60');assert.match(await page.locator('#brief-clips').textContent(),/4 clip/);
  await page.locator('#chapters').selectOption('1');assert.equal(await page.locator('#landing-part').inputValue(),'1');
  await page.getByRole('button',{name:'Dán truyện mẫu',exact:true}).click();assert(!await page.locator('#url-field').isVisible());assert(await page.locator('#reference').isVisible());
  const shots=path.join(project,'test-results');await mkdir(shots,{recursive:true});await page.screenshot({path:path.join(shots,'create-desktop.png'),fullPage:true});
  await page.goto(base+'/stories');await page.getByRole('link',{name:/The Room She Paid For/}).waitFor();await page.getByRole('link',{name:/The Room She Paid For/}).click();await page.getByRole('heading',{name:'The Room She Paid For',exact:true}).waitFor();
  await page.getByRole('button',{name:'03 · Hook & prompt',exact:true}).click();await page.getByRole('button',{name:/Biến thể B/}).click();assert.match(page.url(),/variant=B/);assert.equal(await page.locator('.shot-card').count(),4);
  await page.getByRole('button',{name:'04 · Ảnh & video',exact:true}).click();assert(await page.getByRole('button',{name:'Dựng animatic MP4 · không phí API',exact:true}).isDisabled());assert.equal(await page.locator('input[type=file]').count(),7);
  await page.getByRole('button',{name:'05 · Duyệt & đăng',exact:true}).click();assert(await page.getByRole('button',{name:/Seed → build/}).isDisabled());assert.equal(await page.locator('.review-list input[type=checkbox]').count(),6);
  await page.getByRole('button',{name:'06 · Đo lường',exact:true}).click();assert(await page.getByRole('button',{name:'Lưu kế hoạch / kết quả',exact:true}).isDisabled());
  await page.getByRole('button',{name:'02 · Truyện',exact:true}).click();assert.equal(await page.locator('.chapter-editor').count(),1);
  await page.goto(base+'/templates');await page.locator('.template-editor').first().waitFor();assert.equal(await page.locator('.template-editor').count(),5);await page.locator('#template-blueprint').fill('Custom blueprint test');await page.getByRole('button',{name:'Lưu tùy chỉnh',exact:true}).click();await page.reload();await page.locator('#template-blueprint').filter({visible:true}).waitFor();assert.equal(await page.locator('#template-blueprint').inputValue(),'Custom blueprint test');
  await page.goto(base+'/tools');await page.getByRole('heading',{name:'Seedance + CapCut',exact:true}).waitFor();assert.equal(await page.locator('#tool-list .card').count(),7);await page.screenshot({path:path.join(shots,'tools-desktop.png'),fullPage:true});
  for(const width of [390,768,1024]) {
    await page.setViewportSize({width,height:844});
    for(const route of ['','/stories','/stories/'+fixtureId+'?tab=campaign','/stories/'+fixtureId+'?tab=media','/stories/'+fixtureId+'?tab=publish','/stories/'+fixtureId+'?tab=performance','/templates','/tools']) {
      await page.goto(base+route);await page.waitForTimeout(180);const overflow=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth}));assert(overflow.scroll<=overflow.client+1,`Horizontal overflow ${width} ${route}: ${JSON.stringify(overflow)}`);
      if(width===390&&route==='')await page.screenshot({path:path.join(shots,'create-mobile.png'),fullPage:true});
      if(width===390&&route.includes('tab=campaign'))await page.screenshot({path:path.join(shots,'campaign-mobile.png'),fullPage:true});
    }
  }
  assert.deepEqual(errors,[]);console.log('PASS: desktop, 390/768/1024px, 6 project tabs, templates, tools, form guards, no JS errors or horizontal overflow.');
} finally {await browser?.close();child.kill();await new Promise(r=>child.once('close',r));await rm(root,{recursive:true,force:true});}
