import { lookup } from 'node:dns/promises';
import { get } from 'node:https';
import { BlockList, isIP } from 'node:net';

const reserved = new BlockList();
for (const [ip, bits] of [['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],['192.168.0.0',16],['198.18.0.0',15],['198.51.100.0',24],['203.0.113.0',24],['224.0.0.0',3]]) reserved.addSubnet(ip,bits);
async function page(url) {
  if (url.protocol !== 'https:' || url.port || url.username || url.password || isIP(url.hostname) || !url.hostname.includes('.')) throw new Error('Link nguồn không hợp lệ');
  const address = await lookup(url.hostname, { family: 4 });
  if (reserved.check(address.address)) throw new Error('Link nguồn không công khai');
  return new Promise((resolve, reject) => {
    const request = get(url, { family: 4, lookup: (_host, options, cb) => options.all ? cb(null,[address]) : cb(null,address.address,4), signal: AbortSignal.timeout(12_000) }, response => {
      if (response.statusCode !== 200 || !response.headers['content-type']?.includes('text/html')) {
        response.destroy(); reject(new Error('Không đọc được trang chương')); return;
      }
      let html = '';
      response.setEncoding('utf8');
      response.on('data', chunk => {
        html += chunk;
        if (html.length > 1_000_000) request.destroy(new Error('Trang nguồn quá lớn'));
      });
      response.on('end', () => resolve(html));
      response.on('error', reject);
    });
    request.on('error', reject);
  });
}
const plain = html => html.replace(/<(script|style|nav|aside)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
  .replace(/<\/(p|h[1-6]|li)>|<br\s*\/?>/gi,'\n').replace(/<[^>]+>/g,' ')
  .replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&#39;/g,"'").trim();

export async function readChapters(link) {
  const first = new URL(link);
  if (first.hostname === 'l.facebook.com') return readChaptersUnwrapped(new URL(first.searchParams.get('u')));
  return readChaptersUnwrapped(first);
}
async function readChaptersUnwrapped(first) {
  const pending = [first], seen = new Set(), chapters = [];
  while (pending.length && seen.size < 6) {
    const url = pending.shift();
    url.hash = '';
    if (url.origin !== first.origin || seen.has(url.href)) continue;
    seen.add(url.href);
    const html = await page(url).catch(() => '');
    if (!html) continue;
    const content = html.match(/<article\b[^>]*>[\s\S]*?<\/article>/i)?.[0] || html.match(/<main\b[^>]*>[\s\S]*?<\/main>/i)?.[0] || html;
    const text = plain(content);
    if (text.length > 300) chapters.push({ url: url.href, text: text.slice(0,13000) });
    for (const [,href,label] of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      if (!/^(?:read\s+)?(?:next(?:\s+(?:chapter|part))?|(?:chapter|part)\s+\d+)\b/i.test(plain(label))) continue;
      try {
        const next = new URL(href.replace(/&amp;/g,'&'),url);
        if (next.origin === first.origin && pending.length < 30) pending.push(next);
      } catch { /* Skip malformed links. */ }
    }
  }
  return chapters;
}
