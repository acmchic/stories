---
videomd: 1
name: facebook-1247119564644725
description: 'A short romantic-drama reunion moves from pregnancy and tenderness to suspicion of a bodyguard. Plot names come from post metadata, not transcribed dialogue. Made with (inferred): AI-generated video 98%, static hold 2%'
source:
  file: facebook-1247119564644725.mp4
  sha256: 2972eaea80a7a000a855352c12485d5c649c0c6711fee75ba85b6aef387ad632
  duration: 25.042
  size: 1080x1920
  fps: 24.0
  aspect: '9:16'
shots: 12
lang: en
made_mix:
  ai_video: 0.98
  static_hold: 0.02
confidence: 0.686
readers:
- tools
- agent
open_questions: 8
generator:
  name: rea-video
  version: 0.1.0
---

# facebook-1247119564644725.mp4

**Verdict** (inferred): Mixed production: AI-generated video 98% + static hold 2% (56% of the duration rests on the visual check, with no AIGC label or frame-rate evidence behind it); overlays: static graphics (composited in code / an editor); audio: voice + music 120.2BPM (to confirm, leaning stock library music)
**What it says**: A short romantic-drama reunion moves from pregnancy and tenderness to suspicion of a bodyguard. Plot names come from post metadata, not transcribed dialogue.
**Narrative**: #01 grab attention → #02 set the mood → #03 turn → #04 show evidence → #05 turn → #06 set the scene → #07 add information → #08-09 turn → #10 set the mood → #11 grab attention → #12 set the mood
**Made with** (inferred, by duration): AI-generated video 98%, static hold 2%
**Remake**: 11 AI video shots → 3 generation units, 3 MiniMax H3 / H3 Max calls; still-image move / static frame 1 shot → rebuilt locally

## Next steps

- Remake: Capsule Cinema does the generation, assembly and checks. `rea-video remake <this dir>` hands over to it, does what can be done automatically and keeps the original elsewhere; `remake/status.md` says per shot what is left. Add incoming clips to `remake/mine.json` and run it again
- AI shots: prompts are in the generation units of `video/remake.md`; for automatic generation use Capsule Cinema: `scripts/remake_reference.py prepare <this dir>`, then `run <jobs.json> --dry-run` (paid: ask the user first)

## Open questions

- Shot #1 (0.0–2.6s): AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image read…
- Shot #2 (2.6–4.7s): AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image read…
- Shot #4 (7.4–10.0s): AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image rea…
- Shot #5 (10.0–12.0s): AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image re…
- Shot #7 (14.3–16.4s): AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image re…
- Shot #11 (21.9–24.5s): AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image r…
- No AI listened to the soundtrack (the review covered the picture only): real voice versus TTS is inferred from the waveform; the effects were found on the separ…
- music source to confirm: most likely stock library music (60%); how to check is under “Sound”

## Map

Read this page first; for detail, open only the file you need. Each line is `path | ~tokens | what is in it · when to read it`; paths are relative to this directory.

```videomd-map
video/timeline.md | 1174 | Timeline: one line per shot · what a stretch says, which shots need review, how a shot was made
video/content.md | 370 | Content and structure · what it says, the narrative line, structure, the script
video/cast.md | 344 | Cast, scenes and props · reference images for characters, first-frame prompts
video/sound.md | 521 | Sound · voice, music, sound effects, beats and sources
video/rhythm.md | 515 | Rhythm and key frames · when cuts and transitions happen, shot lengths, the change curve, key frames of each shot
video/remake.md | 5111 | Remake plan · generation units, shoots, code builds, real material to collect, acting and emotion
video/shots/*.md | 694 | Per-shot detail, tokens per file on average · checking one shot: what is seen, the inference and its basis, prompts, frames
breakdown.json | 48921 | Full raw data · for programs; a model rarely needs it
shots/ | - | contact sheet, first and last frame of each shot · checking by eye
storyboard.jpg | - | storyboard of the whole video · the whole video at a glance
stems/ | - | voice, music and effects stems · listening, remaking the sound
frames/ | - | picture scenes: full-size frames, the drawn layer cut out and sampled, measurements · remaking rendered pictures
audio.png | - | waveform and beat chart · seeing the rhythm
```

## How to read

- One shot per line: `#<n> start-end (s) | key value | …`. A key ending in `~` is the tools' inference; keys without it are visible on screen or measured directly.
- `story` job in the story and the point · `seen` what is on screen · `act` acting (emotion, strength, face) · `camera` camera move · `overlay` overlays · `made~` how it was made (inferred) · `material~` where the material came from (inferred) · `remake` remake route · `flag` needs a second look
- Full detail for a shot is in `video/shots/<n>.md` (e.g. `video/shots/07.md`).
- What is “seen” can be checked against the frames; what is “inferred” is the tools' and image readers' judgement, with the basis in each shot file. When they disagree, trust the frames.
