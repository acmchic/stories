import { lookup } from 'node:dns/promises';
import { get } from 'node:https';
import { BlockList, isIP } from 'node:net';

const reserved = new BlockList();
for (const [ip, bits] of [['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],['192.168.0.0',16],['198.18.0.0',15],['198.51.100.0',24],['203.0.113.0',24],['224.0.0.0',3]]) reserved.addSubnet(ip,bits);
const social = /(?:^|\.)(?:facebook\.com|fb\.watch|fbcdn\.net|instagram\.com|youtube\.com|youtu\.be|tiktok\.com)$/i;
export function storyUrl(value) {
  if (!value || String(value).length > 4096) throw new Error('Link truyện mẫu không hợp lệ');
  let url = new URL(value);
  if (['l.facebook.com','lm.facebook.com'].includes(url.hostname) && url.pathname === '/l.php') url = new URL(url.searchParams.get('u'));
  if (url.protocol !== 'https:' || url.port || url.username || url.password || isIP(url.hostname) || !url.hostname.includes('.') || social.test(url.hostname.replace(/\.$/,''))) throw new Error('Cần link HTTPS dẫn tới bài truyện công khai');
  url.hash = '';
  for (const key of [...url.searchParams.keys()]) if (/^(?:utm_|fbclid$)/i.test(key)) url.searchParams.delete(key);
  return url;
}

async function page(url, redirects = 3) {
  url = storyUrl(url);
  const address = await lookup(url.hostname, { family:4 });
  if (reserved.check(address.address)) throw new Error('Link nguồn không công khai');
  const result = await new Promise((resolve, reject) => {
    const request = get(url, { family:4, agent:false, lookup: (_host, options, cb) => options.all ? cb(null,[address]) : cb(null,address.address,4), signal: AbortSignal.timeout(8_000) }, response => {
      if ([301,302,303,307,308].includes(response.statusCode) && response.headers.location && redirects) {
        response.destroy(); resolve({ redirect:response.headers.location }); return;
      }
      if (response.statusCode !== 200 || !response.headers['content-type']?.includes('text/html')) {
        response.destroy(); reject(new Error('Không đọc được trang chương')); return;
      }
      let html = '', size = 0;
      response.setEncoding('utf8');
      response.on('data', chunk => {
        size += Buffer.byteLength(chunk);
        if (size > 1_000_000) request.destroy(new Error('Trang nguồn quá lớn'));
        else html += chunk;
      });
      response.on('end', () => resolve({ url,html }));
      response.on('error', reject);
    });
    request.on('error', reject);
  });
  // Validate and pin each redirect separately; never let Node follow it automatically.
  return result.redirect ? page(new URL(result.redirect,url), redirects-1) : result;
}
const plain = html => html.replace(/<(script|style|nav|aside)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
  .replace(/<\/(p|h[1-6]|li)>|<br\s*\/?>/gi,'\n').replace(/<[^>]+>/g,' ')
  .replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&#39;/g,"'").trim();

export async function readChapters(link) {
  const first = await page(storyUrl(link));
  const pending = [first.url], seen = new Set(), chapters = [];
  while (pending.length && seen.size < 3) {
    const url = pending.shift();
    if (seen.has(url.href)) continue;
    seen.add(url.href);
    const result = url.href === first.url.href ? first : await page(url).catch(() => null);
    if (!result || result.url.origin !== first.url.origin) continue;
    const { html } = result;
    const content = html.match(/<article\b[^>]*>[\s\S]*?<\/article>/i)?.[0] || html.match(/<main\b[^>]*>[\s\S]*?<\/main>/i)?.[0] || [...html.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/gi)].map(p=>p[0]).join('\n');
    const text = plain(content);
    if (text.length > 300) chapters.push({ url:result.url.href, text:text.slice(0,13000) });
    for (const [,href,label] of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      // Follow actual next-part links, not arbitrary recommendations or numbered menu entries.
      if (!/^(?:read\s+)?next(?:\s+(?:chapter|part))?\b/i.test(plain(label))) continue;
      try {
        const next = storyUrl(new URL(href.replace(/&amp;/g,'&'),result.url));
        if (next.origin === first.url.origin && pending.length < 10) pending.push(next);
      } catch { /* Skip malformed links. */ }
    }
  }
  return chapters;
}
