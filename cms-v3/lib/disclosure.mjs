export const FICTION_LABEL = 'Fictional drama. Characters and events are invented.';
export function discloseStory(story) {
  if (story && typeof story.description === 'string' && !/fiction/i.test(story.description)) story.description = 'Fictional drama. ' + story.description;
  return story;
}
export function discloseCreative(creative) {
  for (const v of creative?.variants || []) {
    if (typeof v.caption === 'string' && !v.caption.includes(FICTION_LABEL)) v.caption += '\n\n' + FICTION_LABEL;
    v.disclosure = FICTION_LABEL;
    v.summaryType = 'teaser';
  }
  return creative;
}
export const publishingControls = {
  landing:'The blog chapter and story overview templates show a visible “Fictional drama · Characters and events are invented.” notice above the story. The story description also identifies fiction.',
  captions:'Studio deterministically appends an explicit fiction disclosure to each exported campaign caption.',
  videos:'Every local animatic shot has a visible Fictional drama badge. AI clips and uploaded completed videos are stamped by Studio with the same label after generation/transcoding. Raw external generations must be edited or uploaded through Studio before use.',
  summary:'The 500–700-word summary fields are labeled teaser summaries, not complete Part 1 synopses; the ending may be withheld without promising an absent payoff.'
};
