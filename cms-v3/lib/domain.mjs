import { storyUrl } from '../chapters.mjs';

export class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
export const wordCount = text => (String(text || '').match(/[A-Za-z0-9'’-]+/g) || []).length;
export function validateInput(input) {
  if (!input || typeof input !== 'object') throw new HttpError(400, 'Dữ liệu không hợp lệ');
  const sourceType = input.sourceType || (input.url ? 'reel' : 'text');
  if (!['text', 'reel'].includes(sourceType)) throw new HttpError(400, 'Chọn nguồn truyện mẫu hoặc reel');
  let url = '';
  if (sourceType === 'reel') {
    let reel;
    try { reel = new URL(input.url); } catch { throw new HttpError(400, 'Link Facebook không hợp lệ'); }
    if (reel.protocol !== 'https:' || reel.username || reel.password || reel.port || !['facebook.com','www.facebook.com','web.facebook.com','m.facebook.com'].includes(reel.hostname) || !/^\/reel\/\d+\/?$/.test(reel.pathname)) throw new HttpError(400, 'Nhập URL Facebook công khai dạng https://www.facebook.com/reel/123');
    url = reel.origin + reel.pathname;
  }
  const reference = typeof input.reference === 'string' ? input.reference.trim() : '';
  if (reference.length > 80000 || (sourceType === 'text' && reference.length < 200)) throw new HttpError(400, 'Truyện mẫu cần 200–80.000 ký tự');
  let sourceStoryUrl = '';
  if (sourceType === 'reel' && input.sourceStoryUrl) {
    try { sourceStoryUrl = storyUrl(String(input.sourceStoryUrl).trim()).href; } catch { throw new HttpError(400, 'Link truyện bổ sung phải là link HTTPS công khai'); }
  }
  const chapters = Number(input.chapters ?? 8), words = Number(input.words ?? 1200), duration = Number(input.duration ?? 15);
  const landingPart = Number(input.landingPart ?? 1);
  if (!Number.isInteger(chapters) || chapters < 1 || chapters > 10) throw new HttpError(400, 'Số chương phải từ 1 đến 10');
  if (![1,2].includes(landingPart) || landingPart > chapters) throw new HttpError(400, 'Link Part 2 cần truyện có ít nhất 2 chương');
  if (!Number.isInteger(words) || words < 350 || words > 2800) throw new HttpError(400, 'Mục tiêu mỗi chương từ 350 đến 2.800 từ (trần 3.000)');
  if (![15,30,45,60].includes(duration) || !['9:16','16:9'].includes(input.aspect || '9:16')) throw new HttpError(400, 'Chọn thời lượng 15/30/45/60 giây và tỷ lệ 9:16 hoặc 16:9');
  if (!['codex','claude','gemini','openai','grok'].includes(input.provider)) throw new HttpError(400, 'Model viết không hợp lệ');
  const effort = input.effort || 'medium';
  if (!['low','medium','high'].includes(effort)) throw new HttpError(400, 'Mức suy luận không hợp lệ');
  const model = String(input.model || '').trim();
  if (model.length > 120 || (model && !/^[\w.\-/:]+$/.test(model))) throw new HttpError(400, 'Tên model không hợp lệ');
  if (input.rightsConfirmed !== true) throw new HttpError(400, 'Cần xác nhận quyền sử dụng tài liệu tham khảo');
  const templateOverrides = {};
  for (const [key, value] of Object.entries(input.templateOverrides || {})) {
    if (!['blueprint','chapter','editor','campaign','audit'].includes(key) || typeof value !== 'string' || value.length > 16000) throw new HttpError(400, 'Template không hợp lệ hoặc quá dài');
    templateOverrides[key] = value;
  }
  return { sourceType, url, sourceStoryUrl, reference, chapters, words, duration, landingPart, aspect: input.aspect || '9:16', provider: input.provider, model, effort,
    brief: String(input.brief || '').slice(0, 6000), videoTool: ['seedance','kling','runway','gemini','capcut'].includes(input.videoTool) ? input.videoTool : 'seedance', rightsConfirmed: true,
    translate: input.translate === true, templateOverrides };
}
export function timingGrid(duration) {
  // Two-second visual hook; remaining time split over escalation, clue, unresolved choice.
  const ends = [0, 2, Math.round(duration * .48), Math.round(duration * .75), duration];
  return ends.slice(0, -1).map((start, i) => ({ start, end: ends[i + 1] }));
}
export function clipGrid(duration) {
  return Array.from({ length: Math.ceil(duration / 15) }, (_, i) => ({ start: i * 15, end: Math.min(duration, (i + 1) * 15) }));
}
export function validateChapter(chapter, minWords = 200) {
  if (!chapter || typeof chapter.title !== 'string' || !chapter.title.trim() || typeof chapter.body !== 'string') throw new Error('Chương thiếu tiêu đề hoặc nội dung');
  const words = wordCount(chapter.body);
  if (words < minWords || words > 3000) throw new Error(`Chương có ${words} từ; yêu cầu ${minWords}–3.000 từ`);
  if (/<\/?[a-z][^>]*>|^---\s*$|^## Part \d+:|\[[^\]]*\]\s*\(/im.test(chapter.body)) throw new Error('Nội dung chương chứa HTML hoặc tiêu đề phân tách không hợp lệ');
  return chapter;
}
export function validateStory(story, count) {
  if (!story || !['title','description','genre'].every(k => typeof story[k] === 'string' && story[k].trim()) || !Array.isArray(story.chapters) || story.chapters.length !== count) throw new Error('Bản thảo thiếu metadata hoặc số chương không khớp');
  story.chapters.forEach(c => validateChapter(c));
  return story;
}
export function validateCampaign(creative, story, duration, ids = ['A','B','C']) {
  if (typeof creative?.cover !== 'string' || !creative.cover.trim() || !Array.isArray(creative.variants) || creative.variants.length !== ids.length) throw new Error('Campaign cần cover dạng string và đúng '+ids.length+' variants '+ids.join(',')+'; nhận keys '+Object.keys(creative || {}).join(',')+' / variants '+(creative?.variants?.length ?? 'missing'));
  const part1 = story.chapters[0].body;
  const grid = timingGrid(duration), clips = clipGrid(duration);
  for (const [i, v] of creative.variants.entries()) {
    if (v.id !== ids[i] || !['angle','hook','caption','summary','narration','cta','promise','landingQuote','characterSheet','video'].every(k => typeof v[k] === 'string' && v[k].trim())) throw new Error('Biến thể thiếu hook, CTA hoặc prompt');
    if (v.hook.length > 280) throw new Error('Hook vượt 280 ký tự; cần một câu ngắn, cụ thể');
    if (wordCount(v.summary) < 400 || wordCount(v.summary) > 1000) throw new Error('Summary cần 400–1.000 từ, mục tiêu 500–700');
    if (!part1.includes(v.landingQuote) || v.landingQuote.trim().length < 12) throw new Error('Lời hứa hook chưa có bằng chứng nguyên văn trong chương 1');
    if (wordCount(v.narration) > Math.ceil(duration * 2.4)) throw new Error('Lời đọc quá dài so với thời lượng');
    if (!Array.isArray(v.shots) || v.shots.length !== 4) throw new Error('Storyboard cần đúng 4 shot');
    v.shots.forEach((s, n) => {
      if (s.start !== grid[n].start || s.end !== grid[n].end || !['action','camera','reaction','caption','sourceQuote','imagePrompt'].every(k => typeof s[k] === 'string' && s[k].trim())) throw new Error('Mốc thời gian hoặc nội dung shot không hợp lệ');
      if (!part1.includes(s.sourceQuote) || s.sourceQuote.trim().length < 12) throw new Error('Cảnh video không có bằng chứng trong chương 1');
      if (wordCount(s.caption) > 9 || s.caption.length > 80) throw new Error('Caption trên cảnh vượt 9 từ');
    });
    if (!Array.isArray(v.segments) || v.segments.length !== clips.length || v.segments.some((s, n) => s.start !== clips[n].start || s.end !== clips[n].end || typeof s.prompt !== 'string' || !s.prompt.trim())) throw new Error('Thiếu prompt từng clip tối đa 15 giây');
  }
  return creative;
}
export const reviewKeys = ['originality','continuity','promise','rights','fiction','policy'];
export function checklist(job) {
  const checks = reviewKeys.map(key => ({ key, passed: job.review?.[key] === true }));
  const blockers = [];
  if (!job.story || job.story.chapters?.length !== job.chapters) blockers.push('Chưa đủ chương');
  if (!job.creative?.variants?.length || job.campaignVersion !== 2) blockers.push('Cần tạo bộ hook/video mới bám theo truyện');
  if (!job.audit || job.audit.passed !== true) blockers.push('Chưa có kết quả kiểm duyệt đạt cho campaign hiện tại');
  if (job.audit?.issues?.some(i => i.severity === 'blocker')) blockers.push('Còn lỗi chặn trong kiểm duyệt AI');
  if (!job.cover || !['uploaded','generated'].includes(job.coverSource)) blockers.push('Cần bìa gốc: tải ảnh có quyền sử dụng hoặc tạo ảnh mới');
  if (checks.some(c => !c.passed)) blockers.push('Chưa hoàn tất 6 mục duyệt thủ công');
  return { checks, blockers, canPublish: blockers.length === 0 };
}
export function slugFor(job) {
  if (job.published) return new URL(job.published).pathname.split('/')[2];
  return job.story?.title ? job.id.slice(0,8) + '-' + (job.story.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60) || 'story') : null;
}
export function trackedUrl(job, variant = 'A', page = '') {
  if (!job.published) return '';
  const url = new URL(job.published);
  url.searchParams.set('utm_source', 'facebook'); url.searchParams.set('utm_medium','organic_reel');
  url.searchParams.set('utm_campaign', slugFor(job)); url.searchParams.set('utm_content', variant + (page ? '-' + page : ''));
  return url.href;
}
export function reelComment(job, variant = 'A', page = '') {
  const url = trackedUrl(job,variant,page);
  if (!url) return '';
  const part2 = new URL(url).pathname.endsWith('/part-2/');
  return part2 ? `View full story here (continue with Part 2): ${url}` : `View full story here (start with Part 1): ${url}`;
}
export function metricSummary(metrics = {}) {
  const n = key => Number(metrics[key]) || 0;
  const rate = (a,b) => b > 0 ? Math.round(a/b*10000)/100 : null;
  return { holdRate: rate(n('threeSecondViews'),n('views')), completionRate: rate(n('completedViews'),n('views')), clickRate: rate(n('linkClicks'),n('views')), readThroughRate: rate(n(metrics.nextPartReaders == null ? 'part2Readers' : 'nextPartReaders'),n('landingSessions')), rpm: n('pageviews') ? Math.round(n('revenue')/n('pageviews')*100000)/100 : null, profit: Math.round((n('revenue')-n('cost'))*100)/100 };
}
