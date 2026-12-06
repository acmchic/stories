// Read-only diagnostic, no Claude usage. Run: npm run browser:check -- <Facebook URL>
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import path from 'node:path';
import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import { facebookUrl } from '../src/lib/source-contract.ts';
const url = facebookUrl(process.argv[2] || 'https://www.facebook.com/reel/2507560443087053');
const dir = await mkdtemp(path.join(os.tmpdir(), 'source-browser-check-'));
const transport = new StdioClientTransport({ command: process.execPath, args: [path.resolve('scripts/source-browser.mjs')], env: {
  ...process.env, SOURCE_JOB_DIR: dir, SOURCE_REEL_URL: url, SOURCE_BROWSER_SESSION: `check-${process.pid}`,
  ...(process.argv[3] ? { SOURCE_BROWSER_EXECUTABLE: process.argv[3] } : {}),
} });
const client = new Client({ name: 'source-check', version: '1.0.0' });
try {
  await client.connect(transport);
  async function browse(action, ref) {
    const result = await client.callTool({ name: 'browse', arguments: { action, ...(ref ? { ref } : {}) } });
    if (result.isError) throw new Error(result.content?.[0]?.text || 'Browser failed');
    return JSON.parse(result.content[0].text);
  }
  let page = await browse('open');
  const pick = re => page.untrusted_page.split('\n').find(line => re.test(line))?.match(/\[ref=(e\d+)\]/)?.[1];
  const close = pick(/button "Close"/i);
  if (close) page = await browse('click', close);
  const more = pick(/button "See more"/i);
  if (more) page = await browse('click', more);
  const story = pick(/link \[ref=/i) || pick(/link .*story-online24\.cfx\.bz/i);
  if (story) page = await browse('follow', story);
  console.log(JSON.stringify({ url: page.url, title: page.title, snapshot: page.untrusted_page, diagnosticDirectory: dir }, null, 2));
} finally { await client.close(); }
