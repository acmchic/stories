// Prompts sent to Claude Code. Output must be the paste block format parsed by parseClaude() (see README).

export const SYSTEM = `You are a professional fiction writer and short-form video editor for a US Facebook drama network.
Audience: American women 30-60. Genres: family drama, betrayal, inheritance, in-laws, revenge with justice.
Every story must be ORIGINAL: never copy names, sentences or exact scenes from any reference.
Content must comply with Google AdSense policies: no graphic violence, no sexual content, no hate, no real people or brands defamed.
Reply with the requested block only: no greeting, no explanation, no markdown outside the block.`;

const REEL_RULES = (n: number, count = 3) => `Then write exactly ${count} reel(s) for Part ${n}, labelled ${count === 1 ? 'A' : 'A, B and C'}. When there are variants each must have a different hook, opening shot, camera angle, music mood and caption.
Each reel is a 30-second vertical video made in Muse or CapCut from 4 separately generated clips, structured in 3 beats: 0-2 s a shocking line or face mid-conflict (never a wide establishing shot, logo or title), a twist in the middle, and an ending with a partial payoff followed by a compelling unresolved question. Burned-in subtitles carry the dialogue.
The reel shows the opening scene of Part ${n} with the same people, place and dialogue as the story text, so a viewer who taps the link recognises it in the first lines. Never show or hint at anything that happens after Part ${n}.
Hook (think before writing, then pick the strongest): spoken by a character, max 15 words, plain words a 50-year-old American woman uses, and it must work with the sound off as a subtitle. It states a concrete wrong or secret with a name, a relationship or an object ("My husband's mistress just walked into OUR daughter's wedding."), never a vague teaser ("You won't believe what happened"). Good hook types: a shocking accusation, a confession, being caught red-handed, a public humiliation, a cold order to the narrator.${count > 1 ? ' Each variant uses a different hook type.' : ''}
Caption: the first line repeats the conflict in other words, the last line is a question that makes people want Part ${n}'s ending.
Prompt: every [SHOT] is self-contained because each clip is generated on its own: repeat each visible character's NAME, age, hair and clothes inside the shot, keep 1-2 people per shot, one clear action, one line of dialogue at most, framing (close-up/medium), camera move and emotion. Shots are 5-9 seconds, as in the format below.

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

// ---------- 3-step pipeline: outline → write → editor review ----------

export const OUTLINE_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['titles', 'title', 'narrator', 'premise', 'characters', 'timeline', 'parts', 'setups', 'reel_scene'],
  properties: {
    titles: { type: 'array', minItems: 5, maxItems: 5, items: { type: 'string' }, description: '5 candidate titles, max 10 words, from the narrator\'s point of view' },
    title: { type: 'string', description: 'the best of the 5' },
    narrator: { type: 'string', description: 'who tells the story in first person, and their relation to the others' },
    premise: { type: 'string' },
    characters: { type: 'array', minItems: 2, maxItems: 8, items: { type: 'object', additionalProperties: false, required: ['name', 'age', 'role', 'look'], properties: {
      name: { type: 'string' }, age: { type: 'integer' }, role: { type: 'string', description: 'relation to the narrator and part in the plot' },
      look: { type: 'string', description: 'fixed on-screen look for image/video consistency: ethnicity, build, face, hair, signature clothing' } } } },
    timeline: { type: 'array', items: { type: 'string' }, description: 'dated beats (weekday + time) so days, opening hours and ages stay plausible' },
    parts: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['n', 'title', 'beats', 'cliffhanger'], properties: {
      n: { type: 'integer' }, title: { type: 'string' }, beats: { type: 'string' }, cliffhanger: { type: 'string' } } } },
    setups: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['setup', 'payoff'], properties: {
      setup: { type: 'string', description: 'a detail planted early (Part N)' }, payoff: { type: 'string', description: 'where and how it pays off (Part M)' } } } },
    reel_scene: { type: 'string', description: 'the single most visual, shocking moment of Part 1 that the reel shows and that Part 1 opens with' },
  },
};

export function outlinePrompt(v: { source: string; parts: number; words: number; genre: string; notes: string; visual?: string }) {
  return `Reference (a viral Facebook reel description or chapters of a viral story). Use only its plot structure and emotional arc as inspiration:
"""
${v.source}
"""
${v.visual ? `\nWhat the original reel looks like (for mood only, never copy faces, people or exact shots):\n${v.visual}\n` : ''}${v.notes ? `\nExtra instructions from the editor: ${v.notes}\n` : ''}
Plan a completely new, original ${v.genre || 'family drama'} story in English: exactly ${v.parts} parts of about ${v.words} words each (Part 1 shorter, 600-900 words).
New names, places, evidence, twists and ending. The narrator speaks in first person.
Every part except the last ends on a distinct cliffhanger; the last part pays off every setup with a satisfying twist and justice.
Check plausibility now: weekdays, office/court/bank opening hours, ages, travel times, legal steps.
Titles: max 10 words, dramatic and clear, and written from the narrator's point of view (e.g. "my late father-in-law", not "grandpa" if the narrator is the daughter-in-law).
Reply with the structured outline only.`;
}

export function writeFromOutlinePrompt(v: { source: string; parts: number; words: number; genre: string; notes: string; reels?: number; outline: any; visual?: string }) {
  return `Write the story planned in this outline. Follow it exactly: same title, characters (names, ages, looks), timeline, part beats, cliffhangers and setups/payoffs.
OUTLINE (JSON):
${JSON.stringify(v.outline, null, 1)}
${v.notes ? `\nExtra instructions from the editor: ${v.notes}\n` : ''}
Exactly ${v.parts} parts, about ${v.words} words each, never more than ${v.words}. Part 1 is 600-900 words and its first 150 words show the reel scene ("${v.outline.reel_scene}") so readers arriving from the reel recognise it at once.
Style: first person, simple everyday words, short paragraphs (1-3 sentences), lots of dialogue, small concrete details. Never copy sentences from the reference.

Output format, starting with the --- line:
---
title: ${v.outline.title}
slug: <title in lowercase-hyphen form>
description: <1-2 sentence teaser that creates curiosity>
genre: ${v.genre || 'Family Drama'}
---
## Part 1: <part title>
<part text>
(continue until Part ${v.parts})

${REEL_RULES(1, v.reels ?? 3)}
In [CONTINUITY] describe each character with exactly the "look" from the outline, so images and every reel match.${v.visual ? `
Match the camera, light and colour mood of the original reel (described below in words) but invent new people, places and shots:
${v.visual}` : ''}`;
}

export const REVIEW_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['score', 'verdict', 'issues', 'edits', 'adsense_ok'],
  properties: {
    score: { type: 'integer', minimum: 1, maximum: 10, description: 'how strongly it will hold a US woman 30-60 reading on a phone' },
    verdict: { type: 'string', description: '1-2 sentences in Vietnamese' },
    adsense_ok: { type: 'boolean' },
    title: { type: 'string', description: 'better title only if the current one breaks a rule (point of view, > 10 words, unclear); else empty' },
    issues: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['part', 'kind', 'problem'], properties: {
      part: { type: 'integer' }, kind: { type: 'string', enum: ['logic', 'timeline', 'continuity', 'pacing', 'hook', 'title', 'adsense', 'originality', 'style'] },
      problem: { type: 'string', description: 'in Vietnamese' } } } },
    edits: { type: 'array', maxItems: 20, description: 'small fixes: find = an exact sentence copied from the story that occurs once, replace = the corrected text',
      items: { type: 'object', additionalProperties: false, required: ['find', 'replace'], properties: { find: { type: 'string' }, replace: { type: 'string' } } } },
  },
};

export function reviewPrompt(v: { title: string; body: string; outline?: any; checks: string[]; reels?: string }) {
  return `You are the senior editor of a US Facebook drama-story site. Review this story before it is published.
Check: logic and plausibility (weekdays, opening hours, ages, legal steps), timeline, character continuity, whether every setup pays off, pacing (does each part end on a real cliffhanger, is Part 1 fast enough for a reader coming from a reel), title (max 10 words, narrator's point of view), Google AdSense safety, and that nothing reads copied.
${v.checks.length ? `Automatic checks already found:\n- ${v.checks.join('\n- ')}\n` : ''}${v.outline ? `Outline it was written from:\n${JSON.stringify({ narrator: v.outline.narrator, characters: v.outline.characters, timeline: v.outline.timeline, setups: v.outline.setups })}\n` : ''}
Fix what you can with small exact edits (copy the "find" text exactly from the story, one sentence or a short paragraph). Do not rewrite whole parts. Report the rest as issues.
TITLE: ${v.title}
"""
${v.body}
"""${v.reels ? `
Also check the reels below against Part 1: names, ages, looks and dialogue match the story, the reel opens on Part 1's opening scene, nothing after Part 1 is revealed, the hook is concrete (a named wrong or secret, max 15 words) and the 3 hooks differ. Fix reel lines with the same kind of small exact edits.
REELS:
"""
${v.reels}
"""` : ''}`;
}

export const CAST_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['narrator', 'characters', 'reel_scene'],
  properties: { narrator: OUTLINE_SCHEMA.properties.narrator, characters: OUTLINE_SCHEMA.properties.characters, reel_scene: OUTLINE_SCHEMA.properties.reel_scene },
};

export function castPrompt(v: { title: string; body: string; reelPrompt?: string }) {
  return `List the main on-screen characters of this story (max 8) with a fixed visual "look" for each, so AI images and videos keep the same faces and clothes.
Keep every detail the story or reel already states (age, hair, clothes); invent only what is missing, realistic and ordinary.
${v.reelPrompt ? `Existing reel prompt (reuse its descriptions):\n${v.reelPrompt}\n` : ''}TITLE: ${v.title}
"""
${v.body.slice(0, 60000)}
"""`;
}
