// Pure builders for image prompts (no DB, no network). Covered by images.test.ts.
// Characters come from the story outline ("look" = fixed appearance), shots from the reel prompt.

export type Character = { name: string; age: number; role?: string; look: string };
export type Shot = { n: number; meta: string; text: string };
export type ImageSpec = { kind: 'character' | 'shot' | 'cover_reel' | 'cover_blog'; ref: string; aspect: string; prompt: string; refs: string[] };

const NO_TEXT = 'No text, no subtitles, no captions, no logos, no watermark.';
const firstName = (c: Character) => c.name.split(/\s+/)[0];

/**
 * Reel prompt parts. Current format: "Characters:" / "Location:" blocks and "[0-3s] ..." beats (dialogue lines included).
 * Older formats still parse: "Style:" / "Shot 1 (...):" and "[STYLE]" / "[CONTINUITY]" / "[SHOT 1 · ...]".
 */
export function parseReelPrompt(prompt: string) {
  const STOP = '(?=\\n(?:\\[|[A-Z][A-Za-z ]{1,20}(?: \\d+)?(?: \\([^)\\n]*\\))?:)|(?![\\s\\S]))';
  const tag = (t: string, label: string) => prompt.match(new RegExp(`(?:\\[${t}\\]|^${label}:)\\s*([\\s\\S]*?)${label === 'Characters' ? `(?=\\n\\s*\\n|${STOP.slice(3)}` : STOP}`, 'm'))?.[1].trim() ?? '';
  const timed = [...prompt.matchAll(/^\[(\d+)\s*-\s*(\d+)\s*s\]\s*([\s\S]*?)(?=\n\s*\n|\n\[|\nRun 2|(?![\s\S]))/gm)];
  const shots: Shot[] = timed.length
    ? timed.map((m, i) => ({ n: i + 1, meta: `${m[1]}-${m[2]}s`, text: m[3].trim() }))
    : [...prompt.matchAll(new RegExp(`^(?:\\[SHOT\\s+(\\d+)([^\\]]*)\\]|Shot\\s+(\\d+)\\s*(?:\\(([^)\\n]*)\\))?:)\\s*([\\s\\S]*?)${STOP}`, 'gm'))]
      .map((m) => ({ n: Number(m[1] ?? m[3]), meta: (m[2] ?? m[4] ?? '').replace(/^[\s·]+/, '').trim(), text: m[5].trim() }));
  return { style: tag('STYLE', 'Style') || tag('LOCATION', 'Location'), continuity: tag('CONTINUITY', 'Characters'), shots };
}

/** Characters named in a piece of text (first name match), max 4 (Gemini Flash takes up to 4 character references). */
export const castIn = (text: string, cast: Character[]) =>
  cast.filter((c) => new RegExp(`\\b${firstName(c).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text)).slice(0, 4);

const who = (cs: Character[]) => cs.map((c) => `${c.name} (${c.age}): ${c.look}`).join('; ');

export function characterSpec(c: Character, style = ''): ImageSpec {
  return { kind: 'character', ref: c.name, aspect: '3:2', refs: [], prompt:
    `Photorealistic character reference sheet for an American TV family drama. ${c.name}, ${c.age} years old: ${c.look}. ` +
    `Left half: front-facing head-and-shoulders portrait, neutral expression. Right half: full-body standing pose, same person, same outfit. ` +
    `Plain light-gray studio background, soft even daylight, 50mm photo, natural skin texture, ordinary real-looking person (not a celebrity, not a model). ${style ? `Overall look: ${style}. ` : ''}${NO_TEXT}` };
}

export function shotSpecs(prompt: string, cast: Character[], coverText = ''): ImageSpec[] {
  const { style, shots } = parseReelPrompt(prompt);
  const out: ImageSpec[] = shots.map((s) => {
    const cs = castIn(s.text, cast);
    return { kind: 'shot', ref: String(s.n), aspect: '9:16', refs: cs.map((c) => c.name), prompt:
      `First frame of a vertical 9:16 shot from an American family drama. ${style ? `${style}. ` : ''}Shot ${s.n} (${s.meta}): ${s.text} ` +
      `${cs.length ? `People in frame: ${who(cs)}. They must look exactly like the attached reference images (face, hair, clothes). ` : ''}` +
      `Photorealistic still frame, mid-action, natural expressions. ${NO_TEXT}` };
  });
  if (shots[0]) {
    const cs = castIn(shots[0].text, cast);
    out.push({ kind: 'cover_reel', ref: '', aspect: '9:16', refs: cs.map((c) => c.name), prompt:
      `Vertical 9:16 cover image for a Facebook drama reel: the single most dramatic moment, faces close and emotional. ${style ? `${style}. ` : ''}${shots[0].text} ` +
      `${cs.length ? `People: ${who(cs)}; match the attached reference images exactly. ` : ''}Keep the top third calm and uncluttered so the title${coverText ? ` "${coverText}"` : ''} can be added later in CapCut. ${NO_TEXT}` });
  }
  return out;
}

export function blogCoverSpec(o: { title: string; reel_scene?: string; premise?: string }, cast: Character[]): ImageSpec {
  const scene = o.reel_scene || o.premise || o.title;
  const cs = castIn(scene, cast).slice(0, 3);
  return { kind: 'cover_blog', ref: '', aspect: '16:9', refs: cs.map((c) => c.name), prompt:
    `Wide 16:9 cinematic still for a family drama story titled "${o.title}". Scene: ${scene} ` +
    `${cs.length ? `People: ${who(cs)}; match the attached reference images exactly. ` : ''}Photorealistic, warm dramatic light, shallow depth of field, emotional faces, the main subject centered so it still works when cropped square. ${NO_TEXT}` };
}

/** One self-contained line per shot, for tools that take "one prompt per line" (iMuse, batch video queues). */
export function shotLines(prompt: string) {
  const { style, continuity, shots } = parseReelPrompt(prompt);
  const one = (s: string) => s.replace(/\s+/g, ' ').trim();
  return shots.map((s) => one(`Vertical 9:16 photorealistic drama clip. ${style ? `${style}. ` : ''}${s.text}${continuity && !/\b(hair|wearing|years? old|\d{2}\))/i.test(s.text) ? ` Characters: ${continuity.replace(/\.?$/, ".")}` : ''} No on-screen text, no logos.`)).join('\n');
}
