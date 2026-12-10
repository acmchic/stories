import { discloseStory,discloseCreative,publishingControls } from './disclosure.mjs';
import { trackedUrl, reelComment, wordCount } from './domain.mjs';
import { srtFor } from './media.mjs';
export function storyMarkdown(job) {
  discloseStory(job.story);
  const front = Object.entries({ title:job.story.title,description:job.story.description,genre:job.story.genre }).map(([k,v])=>k+': '+JSON.stringify(v)).join('\n');
  return `---\n${front}\n---\n\n` + job.story.chapters.map((c,i)=>`## Part ${i+1}: ${c.title.replace(/[\r\n]+/g,' ')}\n\n${c.body}`).join('\n\n')+'\n';
}
export function campaignPack(job) {
  discloseCreative(job.creative);
  return { format:'drama-studio-campaign-v2',publishingControls,title:job.story?.title,fiction:true,templateVersion:job.templateVersion,
    duration:job.input?.duration || 15,aspect:job.input?.aspect || '9:16',published:job.published || null, publishedParts:job.publishedParts || null,
    publicationNote:job.published ? 'Đã xác minh URL khi publish. Kiểm tra link trước khi đăng Facebook.' : 'Chưa đăng: không dùng link dự kiến để quảng bá.',
    story:job.story,wordCounts:job.story?.chapters.map(c=>wordCount(c.body)),bible:job.blueprint?.bible,audit:job.audit,
    coverPrompt:job.creative?.cover,variants:(job.creative?.variants || []).map(v=>({ ...v,link:trackedUrl(job,v.id),firstComment:reelComment(job,v.id) || 'Publish truyện trước khi tạo comment có link.',subtitles:srtFor(v),media:job.media?.[v.id] || {} })),
    notes:['Use only original or licensed assets and voices.','Review the entire rendered video for character and prop consistency.','Manual posting only; do not post multiple variants of this story to the same Page.','No guaranteed reach, AdSense approval or revenue.'] };
}
