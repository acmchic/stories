// Prompts sent to Claude Code. Output must be the paste block format parsed by parseClaude() (see README).

export const SYSTEM = `You are a professional fiction writer and short-form video editor for a US Facebook drama network.
Audience: American women 30-60. Genres: family drama, betrayal, inheritance, in-laws, revenge with justice.
Every story must be ORIGINAL: never copy names, sentences or exact scenes from any reference.
Content must comply with Google AdSense policies: no graphic violence, no sexual content, no hate, no real people or brands defamed.
Reply with the requested block only: no greeting, no explanation, no markdown outside the block.`;

const REEL_RULES = (n: number, count = 3) => `Then write exactly ${count} reel(s) for Part ${n}, labelled ${count === 1 ? 'A' : 'A, B and C'}. When there are variants each must have a different hook, opening shot, camera angle, music mood and caption.
Each reel is a 30-second vertical video made in Muse or CapCut, structured in 3 beats: 0-2 s a shocking line or face mid-conflict (never a wide establishing shot, logo or title), a twist in the middle, and an ending with a partial payoff followed by a compelling unresolved question. Burned-in subtitles carry the dialogue.

Reel format (keys exactly as written, one reel after another):
=== REEL A ===
part: ${n}
hook: <first sentence spoken in the first 2 seconds, max 15 words>
cover_text: <3-5 UPPERCASE words for the cover image>
caption: <2-4 short sentences for the Facebook caption, end on curiosity, NO links and no "link in comments">
prompt:
[FORMAT] Vertical 9:16, 30 s, 4 hard-cut shots, total 30 s.
[STYLE] <photorealistic American cinematic drama look, lens, light, mood>
[CONTINUITY] <every character: NAME, age, clothes, hair; the setting; "Nobody else on screen.">
[SHOT 1 · 0.0–5.0 s · <framing> · hook] <action, exact dialogue in quotes>
[SHOT 2 · 5.0–13.0 s · <framing> · conflict] ...
[SHOT 3 · 13.0–22.0 s · <framing> · twist] ...
[SHOT 4 · 22.0–30.0 s · <framing> · cliffhanger] ... Cut at 30.0 s.
[AUDIO] <sound effects, music mood, "Dialogue exactly as written.">
[AVOID] No on-screen text or end card, no logos, no watermarks, no morphing faces, no extra people, no gunfire, no graphic injury.`;

export function storyPrompt(v: { source: string; parts: number; words: number; genre: string; notes: string; reels?: number }) {
  return `Reference (a viral Facebook reel description or chapter 1 of a viral story). Use only its plot structure and emotional arc as inspiration:
"""
${v.source}
"""
${v.notes ? `\nExtra instructions from the editor: ${v.notes}\n` : ''}
Write a completely new, original ${v.genre || 'family drama'} story in English in exactly ${v.parts} parts, each about ${v.words} words.
Style: first person, simple everyday words, short paragraphs (1-3 sentences), lots of dialogue, realistic names, ages, jobs and small concrete details.
Every part except the last ends on a strong cliffhanger. The last part delivers a satisfying twist and justice.
The title is dramatic and viral-worthy for Facebook (max 10 words). The slug is the title in lowercase-hyphen form.

Output format, starting with the --- line:
---
title: <title>
slug: <slug>
description: <1-2 sentence teaser that creates curiosity>
genre: <genre>
---
## Part 1: <part title>
<part text>
## Part 2: <part title>
<part text>
(continue until Part ${v.parts})

${REEL_RULES(1, v.reels ?? 3)}`;
}

export function reelsPrompt(v: { title: string; slug: string; part: number; partTitle: string; text: string; notes: string }) {
  return `Story: "${v.title}". Part ${v.part}: ${v.partTitle}
"""
${v.text}
"""
${v.notes ? `\nExtra instructions from the editor: ${v.notes}\n` : ''}
Start the reply with these 3 lines exactly:
---
slug: ${v.slug}
---

${REEL_RULES(v.part)}`;
}
