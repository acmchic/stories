import { readChapters, storyUrl } from '../chapters.mjs';

const CAPTION_LIMIT = 20000;
const MIN_TEXT = 200;
const storyPath = /\/(?:blog|stor(?:y|ies)|chapters?|posts?|part-\d+)(?:\/|$)/i;

export function sourceCandidates(metadata, explicit = '') {
  const sources = [
    ['caption', metadata.description],
    ['comment', (metadata.comments || []).slice(0,20).map(c=>c?.text || '').join('\n')],
  ];
  const candidates = explicit ? [{ url:storyUrl(explicit).href, kind:'manual' }] : [];
  const seen = new Set(candidates.map(c=>c.url));
  const links = [];
  for (const [kind,text] of sources) {
    for (const [raw] of String(text || '').slice(0,60000).replace(/&amp;/gi,'&').matchAll(/https?:\/\/[^\s<>"']+/gi)) {
      try {
        const url = storyUrl(raw.replace(/[.,;!?\])}…]+$/u,''));
        if (seen.has(url.href)) continue;
        seen.add(url.href);
        links.push({ url:url.href,kind,likely:storyPath.test(url.pathname) || /\b(?:chapter|part|read|story)\b/i.test(url.pathname) });
      } catch { /* Facebook, malformed or non-HTTPS link. */ }
    }
  }
  links.sort((a,b)=>Number(b.likely)-Number(a.likely));
  return candidates.concat(links.map(({url,kind})=>({url,kind}))).slice(0,3);
}

export async function collectReelText(metadata, input, read = readChapters) {
  const caption = String(metadata.description || metadata.title || '').trim().slice(0,CAPTION_LIMIT);
  const commentsAvailable = Boolean(metadata.comments?.some(c=>String(c?.text || '').trim()));
  const candidates = sourceCandidates(metadata, input.sourceStoryUrl);
  const warnings = [];
  if (!commentsAvailable) warnings.push('Facebook không trả bình luận; dùng mô tả Reel và link dẫn truyện nếu có.');
  let pages = [], linked = null;
  if (!input.reference || input.sourceStoryUrl) {
    for (const candidate of candidates) {
      pages = await read(candidate.url).catch(()=>[]);
      if (pages.length) { linked = candidate; break; }
      warnings.push('Không đọc được link truyện từ '+({ caption:'mô tả',comment:'bình luận',manual:'link bạn nhập' }[candidate.kind])+'. Link có thể bị cắt ngắn hoặc trang không công khai.');
    }
  }
  return { caption, commentsAvailable, candidates, warnings, pages, linked };
}

export function hasSourceText(caption, reference, linkedText) {
  return [caption,reference,linkedText].some(text=>String(text || '').replace(/https?:\/\/\S+/gi,'').trim().length >= MIN_TEXT);
}
