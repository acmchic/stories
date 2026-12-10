import { clipGrid, timingGrid, wordCount } from './domain.mjs';

export const dialogueContract = `REQUIRED AUDIO CONTRACT (overrides any earlier silent-scene or narration-only directions): Write this as an acted short drama with clear, audible on-camera dialogue in natural American English. Every variant needs a visual object {style,continuity,ambience} (visual look, a concise description of fictional cast/wardrobe/setting/important prop states, and diegetic background sound). Also return dialogue:[{start,end,speaker,line,delivery}]. Use absolute reel seconds. Write 2–4 short dialogue cues for 15s (up to 4 per 15s for longer reels), each entirely inside ONE provided shot and ONE generation segment and at least 1 second long. No overlap. The opening shot (0–2s) MUST contain an audible spoken hook, max 5 words: start in conflict, no greetings. On later shots, use a response, refusal, clue, or choice with subtext; avoid narration of what is visible, exposition, or an invented fact. Every speaking cue must have the speaker's face and mouth clearly visible in that shot: frame or reframe the shot accordingly. Keep the final beat unresolved; silence after the last cue can be powerful. Exact words for the actor go in line, no directions or speaker tags in that field. Budget at most ~2.5 words/second, max 12 words per cue. No off-screen narration in the generated video; narration in your JSON is only an alternate voiceover for editing. Do not ask the generator to mute dialogue or substitute subtitles for it. Studio builds video and segment prompts from the structured fields: omit free-text video/segments. Visual fields and shot descriptions are production directions, not dialogue transcripts.`;

const oneLine = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max && !/[\r\n]/.test(value);
const range = (a,b) => `${Number(a.toFixed(2))}–${Number(b.toFixed(2))}s`;

export function buildDialoguePrompts(variant, { duration, aspect = '9:16', videoTool = 'seedance' }) {
  const grid = timingGrid(duration), clips = clipGrid(duration), { visual, dialogue } = variant;
  if (!['style','continuity','ambience'].every(key=>oneLine(visual?.[key],1200))) throw new Error('Thiếu mô tả style, continuity hoặc ambience dạng một dòng');
  if (!Array.isArray(dialogue) || dialogue.length < 2 || dialogue.length > clips.length*4) throw new Error('Mỗi biến thể cần 2–4 câu thoại cho Reel 15s (tối đa 4 câu mỗi clip)');
  let last = 0;
  for (const [i,cue] of dialogue.entries()) {
    const { start,end,speaker,line,delivery } = cue || {};
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < last || end-start+1e-6 < 1 ||
      !grid.some(s=>start>=s.start && end<=s.end) || !clips.some(s=>start>=s.start && end<=s.end)) {
      throw new Error('Mỗi câu thoại phải có mốc ≥1 giây, không chồng nhau, nằm trong đúng một shot và một clip');
    }
    if (i === 0 && end > grid[0].end) throw new Error('Thiếu câu thoại mở đầu trong shot 0–2s');
    const count = wordCount(line);
    if (!oneLine(speaker,80) || !oneLine(line,110) || !oneLine(delivery,130) || !count || count>12 || count>Math.floor((end-start)*2.5+1e-6)) {
      throw new Error('Thoại thiếu người nói, sắc thái hoặc quá dài cho mốc đã chọn');
    }
    last = end;
  }
  if (!dialogue.some(cue=>cue.start>=grid[0].end) || clips.some(clip=>dialogue.filter(cue=>cue.start>=clip.start && cue.end<=clip.end).length>4)) {
    throw new Error('Cần thoại sau hook và tối đa 4 câu thoại trong mỗi clip');
  }
  function promptFor({start,end}, full = false) {
    const shots = variant.shots.filter(shot=>shot.start<end && shot.end>start);
    const cues = dialogue.filter(cue=>cue.start>=start && cue.end<=end);
    const tool = {seedance:'Seedance',capcut:'CapCut',gemini:'Gemini',kling:'Kling',runway:'Runway'}[videoTool] || 'Seedance';
    const format = full && duration > 15 ? `production overview, ${duration} seconds assembled from separate clips` : `single ${end-start}-second ${aspect} clip, exactly ${shots.length} timed shots`;
    return [
      `[FORMAT] ${tool}, ${format}.`,
      `[STYLE] ${visual.style}`,
      `[CONTINUITY] Original fictional faces and voices. ${visual.continuity}`,
      ...shots.map(shot=>{
        const span = range(Math.max(start,shot.start)-start,Math.min(end,shot.end)-start);
        const lines = cues.filter(cue=>cue.start>=shot.start && cue.end<=shot.end);
        return `[SHOT ${span}] ${shot.camera} — ${shot.action} Reaction: ${shot.reaction}${lines.length ? ' Keep the current speaker’s mouth clearly visible during their line.' : ''}`;
      }),
      `[AUDIO] ${visual.ambience} Keep ambience below the voices. Use natural American English and sync lips to the exact on-camera dialogue below. Speak only these lines in their time windows. No narrator, music, or extra voices.`,
      ...cues.map(cue=>`[DIALOGUE ${range(cue.start-start,cue.end-start)}] ${cue.speaker} (${cue.delivery}): ${JSON.stringify(cue.line.trim())}`),
      '[AVOID] Extra cuts, text, generated subtitles, logos, and exaggerated acting. Add the provided SRT in editing.',
    ].join('\n');
  }
  variant.video = promptFor({start:0,end:duration},true);
  variant.segments = clips.map(clip=>({...clip,prompt:promptFor(clip)}));
  return variant;
}
