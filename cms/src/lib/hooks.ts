// Hook settings editable in the CMS (page /hooks). Stored in the settings table; empty = defaults below.
import { getSetting, setSetting } from './db.ts';

export const HOOK_DEFAULTS = {
  audience: 'American adults on Facebook who love emotional drama stories (family, marriage, betrayal, inheritance, justice).',
  rules: `Spoken by a character, max 15 words, plain everyday American English, and it must work with the sound off as a subtitle.
It states a concrete wrong or secret with a name, a relationship or an object ("My husband's mistress just walked into OUR daughter's wedding."), never a vague teaser ("You won't believe what happened").`,
  types: `Shocking accusation | "You stole my mother's house while she was dying."
Confession | "I signed the divorce papers the night before our wedding."
Caught red-handed | "Why is my husband's phone in your purse?"
Public humiliation | "Security, remove her. She was never family."
Cold order | "Pack your things. My son doesn't need a wife anymore."`,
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
