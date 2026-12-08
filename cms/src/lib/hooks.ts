// Hook settings editable in the CMS (page /hooks). Stored in the settings table; empty = defaults below.
import { getSetting, setSetting } from './db.ts';

export const HOOK_DEFAULTS = {
  audience: 'American adults on Facebook who love emotional drama stories (family, marriage, betrayal, inheritance, justice).',
  rules: `Spoken by a character on screen in the first second, max 12 words (shorter is better: AI lip sync is clean up to about 10), plain everyday American English, readable as a subtitle with the sound off.
A stranger who knows nothing about the story must understand it instantly: WHO did WHAT to WHOM, with a name, a relationship ("my husband", "my mother-in-law") or an object. No job titles, ranks, legal terms or company names that need context ("Executive Director", "power of attorney"); say it in plain words ("He owns this building").
Put the shock in the first 5 words. Prefer the most shocking real line from the story, or join its two strongest lines into one (e.g. introducing the mistress, then firing the wife).
Use present-tense, emotional, spoken words: a betrayal, a public humiliation, a confession, a threat. Never a vague teaser ("You won't believe what happened"), never office jargon that needs explaining. It must be a line from Part 1, never the answer to Part 1's cliffhanger.
The hook is the opening line of the reel's one conflict: who wants what and who stands in the way. The last shot ends on a line that promises payback or a secret and cuts before the answer, so viewers need the story to know what happens.
The character who says the hook is on screen, doing something physical while saying it, with the same look as in every other shot.
Sound human, not AI: no em dashes, no "It's not just X, it's Y", no "little did I know", no poetic metaphors, no summary or moral. Caption follows the same rules.`,
  types: `Shocking accusation | "You stole my mother's house while she was dying."
Confession | "I signed the divorce papers the night before our wedding."
Caught red-handed | "Why is my husband's phone in your purse?"
Public humiliation | "Security, remove her. She was never family."
Cold order | "Pack your things. My son doesn't need a wife anymore."
Hidden power | "Take your hands off her. Everyone in this room works for me."`,
};
export type HookKey = keyof typeof HOOK_DEFAULTS;

export const hookSetting = (k: HookKey) => getSetting(`hook_${k}`).trim() || HOOK_DEFAULTS[k];
export const saveHookSetting = (k: HookKey, v: string) => setSetting(`hook_${k}`, v.trim() === HOOK_DEFAULTS[k].trim() ? '' : v.trim());

/** Hook part of the reel instructions sent to Claude. */
export function hookInstructions(count: number) {
  const types = hookSetting('types').split('\n').map((l) => l.trim()).filter(Boolean)
    .map((l) => { const [name, ex] = l.split('|').map((x) => x.trim()); return ex ? `${name} (e.g. ${ex})` : name; });
  return `Hook (think before writing, then pick the strongest):
${hookSetting('rules')}
Hook types to choose from: ${types.join('; ')}.${count > 1 ? ' Each variant uses a different hook type.' : ''}`;
}
