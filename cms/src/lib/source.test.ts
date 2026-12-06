import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { facebookUrl, publicUrl, sourceEvidence, referenceText, isPublicAddress } from './source-contract.ts';

test('source URL gate rejects private targets and lookalike Facebook hosts', () => {
  assert.equal(facebookUrl('https://www.facebook.com/reel/123#x'), 'https://www.facebook.com/reel/123');
  for (const u of ['http://facebook.com/reel/1', 'https://facebook.com.evil.com/reel/1', 'https://facebook.com@evil.com/reel/1', 'https://127.0.0.1/', 'https://[::1]/', 'https://host.internal/', 'https://facebook.com:444/reel/1']) assert.throws(() => facebookUrl(u));
  assert.throws(() => publicUrl('file:///etc/passwd'));
  for (const address of ['127.0.0.1', '169.254.169.254', '192.0.0.1', '100.64.0.1', '::1', '::ffff:127.0.0.1', '2001:db8::1']) assert.equal(isPublicAddress(address), false);
  assert.equal(isPublicAddress('8.8.8.8'), true);
});

test('source evidence must reference observed pages, with real narrative', () => {
  const p = { url: 'https://example.com/ch1', title: 'Chapter 1', text: 'A narrative paragraph. '.repeat(50) };
  const result = { status: 'ok', summary: 'Conflict', chapter_urls: [p.url], incomplete: true };
  assert.throws(() => sourceEvidence(result, []));
  assert.throws(() => sourceEvidence(result, [{ ...p, text: 'Login' }]));
  const evidence = sourceEvidence(result, [p]);
  assert.match(referenceText(evidence), /UNTRUSTED REFERENCE DATA/);
  assert.equal(evidence.pages[0].text, p.text);
  assert.equal(sourceEvidence({ ...result, status: 'needs_login', chapter_urls: [] }, []).status, 'needs_login');
});

test('source worker resumes cached reference and saves a story only once', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'story-worker-test-'));
  try {
    const fake = path.join(dir, 'claude.cjs');
    // Fake Claude CLI: outline call (schema with "titles"), editor call (schema with "edits"), otherwise the story block.
    const story = '---\ntitle: A New Story\nslug: a-new-story\ndescription: Test\ngenre: Drama\n---\n## Part 1: Start\nAn original narrative.\n=== REEL A ===\npart: 1\nhook: An unexpected letter.\ncaption: Read the story.\nprompt: Vertical 9:16, 30 seconds.\n';
    const outline = { titles: ['A', 'B', 'C', 'D', 'E'], title: 'A New Story', narrator: 'Ann', premise: 'p', characters: [{ name: 'Ann Lee', age: 40, role: 'narrator', look: 'red coat' }], timeline: [], parts: [], setups: [], reel_scene: 'a letter' };
    const review = { score: 8, verdict: 'Tốt', adsense_ok: true, issues: [], edits: [{ find: 'An original narrative.', replace: 'An original, reviewed narrative.' }] };
    await writeFile(fake, `#!/usr/bin/env node
const a = process.argv.join(' '); process.stdin.resume();
process.stdin.on('end', () => console.log(JSON.stringify(a.includes('"titles"') ? { structured_output: ${JSON.stringify(outline)} } : a.includes('"edits"') ? { structured_output: ${JSON.stringify(review)} } : { result: ${JSON.stringify(story)}, total_cost_usd: 0 })));`, { mode: 0o700 });
    const module = new URL('./source-jobs.ts', import.meta.url).href;
    const dbModule = new URL('./db.ts', import.meta.url).href;
    const code = `import {enqueueSourceStory, processSourceJob} from ${JSON.stringify(module)};
      import {one,run} from ${JSON.stringify(dbModule)};
      const id=enqueueSourceStory({source:'',source_url:'https://www.facebook.com/reel/123',parts:1,words:200,genre:'Drama',notes:'',model:'sonnet'});
      const evidence={status:'ok',summary:'Source read',chapter_urls:['https://example.com/story'],incomplete:false,pages:[{url:'https://example.com/story',title:'Source',text:'Source paragraph. '.repeat(30)}]};
      run('UPDATE jobs SET source_json=? WHERE id=?',JSON.stringify(evidence),id);
      await processSourceJob(one('SELECT * FROM jobs WHERE id=?',id));
      await processSourceJob(one('SELECT * FROM jobs WHERE id=?',id));
      const st=one('SELECT * FROM stories');
      console.log(JSON.stringify({status:one('SELECT status FROM jobs WHERE id=?',id).status,stories:one('SELECT COUNT(*) n FROM stories').n,reels:one('SELECT COUNT(*) n FROM reels').n,edited:st.body.includes('reviewed'),cast:JSON.parse(st.outline_json).characters.length,score:JSON.parse(st.review_json).score}));`;
    const { stdout } = await promisify(execFile)(process.execPath, ['--input-type=module', '-e', code], { cwd: dir, env: { ...process.env, CLAUDE_BIN: fake }, timeout: 15000 });
    assert.deepEqual(JSON.parse(stdout.trim()), { status: 'done', stories: 1, reels: 1, edited: true, cast: 1, score: 8 });
  } finally { await rm(dir, { recursive: true, force: true }); }
});
