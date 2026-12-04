// Starter prompt templates. Edit them in the CMS; each save creates a new version.
// Variables: {{idea}} {{genre}} {{parts}} {{title}} {{story}} {{part}} {{hook}}
export const DEFAULT_TEMPLATES = [
  {
    kind: 'story',
    name: 'Family drama writer',
    body: `You write viral, original English-language drama stories for American Facebook readers aged 35-65.

Story idea: {{idea}}
Genre: {{genre}}

Rules:
- Write exactly {{parts}} parts, each 450-700 words.
- First person, simple everyday words, short paragraphs (1-3 sentences), lots of dialogue.
- Every part except the last ends on a strong cliffhanger. The last part delivers a satisfying twist and justice.
- Realistic characters with names, ages, jobs and small concrete details (brands, places, objects).
- No graphic violence, no sexual content, no real people or brands defamed.

Output exactly in this format and nothing else:
TITLE: <story title, max 8 words>
DESCRIPTION: <1-2 sentence teaser that creates curiosity>
## Part 1: <part title>
<part text>
## Part 2: <part title>
<part text>
(continue until Part {{parts}})`,
  },
  {
    kind: 'hooks',
    name: '3 hooks + 3 captions',
    body: `You are a Facebook Reels growth editor. Read this story and write:
- 3 hooks: the first sentence spoken in the first 3 seconds of a Reel. Max 15 words. Start mid-conflict, create a question the viewer must answer. No clickbait lies.
- 3 captions for the Reel post: 2-3 short sentences, end on curiosity, last line "Part 1 is in the comments 👇".

Story title: {{title}}

{{story}}

Return ONLY valid JSON, no markdown:
{"hooks":["...","...","..."],"captions":["...","...","..."]}`,
  },
  {
    kind: 'video',
    name: 'Seedance 9:16 realistic',
    body: `Turn this story part into a vertical 9:16 short video made of AT MOST 4 shots, each exactly 15 seconds, for the Seedance text-to-video model, then edited in CapCut.

Requirements:
- Define the main characters once (age, ethnicity, hair, face, clothing) and repeat that exact description inside every shot prompt so they look the same in every shot.
- Photorealistic, cinematic, natural light, handheld camera, shallow depth of field, real-life American home/street settings. No text, logos or subtitles inside the video.
- Each seedance_prompt (English, 60-100 words): subject + action, setting, camera movement, lighting, mood, "vertical 9:16, 15 seconds, photorealistic".
- voiceover: first-person narration for that shot, about 35 words (fits 15 seconds).
- subtitles: the voiceover split into short lines of max 6 words.
- Shot 1 voiceover must start with this hook: {{hook}}
- The last shot ends on the cliffhanger.

Story: {{title}} - Part {{part}}
{{story}}

Return ONLY valid JSON, no markdown:
{"characters":"...","shots":[{"seconds":15,"seedance_prompt":"...","voiceover":"...","subtitles":["..."]}]}`,
  },
];

// ---------------------------------------------------------------------------
// Templates imported verbatim from docs/ (promt.hook.txt, "Quy trình làm video.txt",
// "Quy trình tạo promt.txt", FACEBOOK AI.csv skill). Only placeholders are turned into
// CMS variables; "OUTPUT FORMAT (CMS)" lines are added where the CMS must parse the reply.
// Extra variables: {{reference}} {{description}} {{words}} {{part1}} {{seconds}} {{aspect}}
// {{resolution}} {{seedance}} {{variants}} {{duration_rule}}
import D from './doc-prompts.json' with { type: 'json' };

const VIDEO_FMT = `OUTPUT FORMAT (CMS): start each video with a line "=== VIDEO n ===" (n = 1..{{variants}}) followed only by that video's full prompt.`;

// Workflow: idea comes from the description of a viral reel; story must be original (Meta duplicate-content rules).
export const STORY8_TAIL = `

Mô tả reel gốc (ý tưởng):
{{description}}

Nội dung truyện mẫu (nếu có):
{{reference}}

The story must be ORIGINAL: new character names, a new setting and new twists inspired by the premise above. Do not copy any sentences from the source. Every chapter must be under {{words}} words.

Format: first line = story title, then each chapter starts with a line "Part N - Title".`;

export const DOC_TEMPLATES = [
  {
    kind: 'story', name: 'Docs · Viral 8–10 parts + 3 hooks (all-in-one)', note: 'docs/promt.hook.txt',
    body: D.role.replace('[DÁN TRUYỆN MẪU HOẶC CHAPTER 1 CỦA BẠN VÀO ĐÂY]', '{{reference}}\n\nFacebook post description (context): {{description}}'),
  },
  {
    kind: 'story', name: 'Docs · B1 reference → N chapters', note: 'docs/Quy trình làm video.txt (B1)',
    body: `{{reference}}\n\nFacebook post description (context): {{description}}\n\n` +
      D.b1.replace('3-chapter', '{{parts}}-chapter').replace('3000 words', '{{words}} words'),
  },
  {
    kind: 'story', name: 'Docs · 8 chương ≤3000 từ (VN)', note: 'docs/Quy trình tạo promt.txt',
    body: D.story8.replace('8 chương', '{{parts}} chương').replace('3000 từ', '{{words}} từ') + STORY8_TAIL,
  },
  {
    kind: 'hooks', name: 'Docs · B2 3 hook + 3 tóm tắt', note: 'docs/Quy trình làm video.txt (B2)',
    body: `{{part1}}\n${D.b2}\n\nOUTPUT FORMAT (CMS): write the 3 versions one after another. Start each with a line "=== VERSION n ===", then the hook sentence on its own line, a blank line, then the paragraph.`,
  },
  {
    kind: 'video', name: 'Docs · B3 Seedance 4-shot (3 biến thể)', note: 'docs/Quy trình làm video.txt (B3) + Quy trình tạo promt.txt',
    body: `{{story}}\n\n${D.vid}\n\nSettings: {{seedance}} / {{seconds}}s / {{resolution}} / {{aspect}}. Number of videos: {{variants}}, each with different-looking characters (faces, outfits) matching reference images 1..{{variants}}. {{duration_rule}}\n\nWrite each prompt in exactly the same structure and level of detail as this example ([FORMAT] [STYLE] [CONTINUITY] [SHOT…] [AUDIO] [AVOID]):\n\n${D.b3}\n\n${VIDEO_FMT}`,
  },
  {
    kind: 'video', name: 'Docs · Cinematic 15s (6 beats)', note: 'FACEBOOK AI.csv · cinematic-video-prompt',
    body: `${D.skill}\n\n## Settings\n{{seedance}} / {{seconds}}s / {{resolution}} / {{aspect}}. Videos: {{variants}} (different-looking characters each). {{duration_rule}}\n\n## Story\n{{story}}\n\n${VIDEO_FMT}`,
  },
  {
    kind: 'images', name: 'Docs · Poster + 3 ảnh tham chiếu', note: 'docs/Quy trình tạo promt.txt',
    body: `Story (chapter 1):\n{{part1}}\n\n${D.poster}\n\n${D.ref}\n\nYou cannot draw images here: write the image-generation prompts (English, detailed, photorealistic) that I will paste into an image model. Reference sheet n must show at least 5 panels in story order with all objects the video needs. Use {{aspect}} for the poster.\n\nOUTPUT FORMAT (CMS): a line "=== POSTER ===" followed by the poster prompt, then for n = 1..{{variants}} a line "=== REFERENCE n ===" followed by that reference-sheet prompt.`,
  },
];
