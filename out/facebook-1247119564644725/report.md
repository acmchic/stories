# How this video was made: facebook-1247119564644725.mp4

**In one line**: A short romantic-drama reunion moves from pregnancy and tenderness to suspicion of a bodyguard. Plot names come from post metadata, not transcribed dialogue.
**How it was made**: Mixed production: AI-generated video 98% + static hold 2% (56% of the duration rests on the visual check, with no AIGC label or frame-rate evidence behind it)

- 0:25 · vertical 9:16 · 12 shots, 2.1s each on average
- Confidence 69%, based on: tool measurements + AI assistant reviewed 12 shots
- ⚠️ 8 points are uncertain, see “Open questions”

![storyboard](storyboard.jpg)

# Part one · Breakdown: how this video is built

## What makes it work

- **The hook**: 0–2.6s: the man looks toward the pregnant woman, creating an immediate relationship question.
- 4.7–10s: kneeling followed by a hand-on-belly insert turns status into vulnerability.
- 10–16.4s: alternating close-ups move from relief toward tension.
- 17.9–24.5s: a turn toward the guard and reaction close-up delay the answer until after the clip.

## Production pipeline at a glance

| Stage | What this video uses | Remake approach |
|---|---|---|
| **Base picture** | AI-generated video 11 shots (98%), static hold 1 shot (2%) | AI in 3 generations; a single image held or moved |
| **Packaging** | graphic | export `packaging/timeline.json` for timeline alignment |
| **Sound** | voice（TTS voice-over）, music (120 BPM, to confirm) | voice: TTS voice-over; music: find a track with the same tempo and mood |

## Content and structure

- The narrative line below comes from reading each shot; the lines were not transcribed separately, subtitle text is under “Packaging layer”

**Narrative line**

Keep this line in a remake: same order, same job at each step, with the point refilled from your own cases, numbers and material, so it is more than a change of subject.

| Time | Shots | Job | What it says |
|---|---|---|---|
| 0.0–2.6s | #1 | grab attention | An unexpected reunion starts with the man noticing the pregnancy. |
| 2.6–4.7s | #2 | set the mood | A reaction close-up establishes emotional stakes. |
| 4.7–7.4s | #3 | turn | The powerful character becomes physically vulnerable. |
| 7.4–10.0s | #4 | show evidence | A tactile insert makes the connection to the child concrete. |
| 10.0–12.0s | #5 | turn | Relief gives way to an unresolved grievance. |
| 12.0–14.3s | #6 | set the scene | The reverse angle registers surprise and confusion. |
| 14.3–16.4s | #7 | add information | Her reaction intensifies the misunderstanding. |
| 16.4–19.6s | #8, #9 | turn | The intimate exchange becomes a confrontation. → Attention shifts toward a possible third-party cause. |
| 19.6–21.9s | #10 | set the mood | The guard’s reaction sustains suspicion. |
| 21.9–24.5s | #11 | grab attention | The unresolved confrontation creates a cliffhanger. |
| 24.5–25.0s | #12 | set the mood | The clip ends on black. |

## Shot list

| # | Frame | Time | What it says | Picture | Camera | Made with |
|---|---|---|---|---|---|---|
| 1 | ![#1](shots/shot_001_first.jpg) | 0:00.0 · 2.6s | grab attention: An unexpected reunion starts with the man no… | A dark-haired man in a black suit and open white shirt looks… | smooth move | AI-generated video |
| 2 | ![#2](shots/shot_002_first.jpg) | 0:02.6 · 2.1s | set the mood: A reaction close-up establishes emotional stak… | Close-up of the woman looking up with wet eyes and a tear on… | smooth move | AI-generated video |
| 3 | ![#3](shots/shot_003_first.jpg) | 0:04.7 · 2.7s | turn: The powerful character becomes physically vulnerable. | Full-body side view: the man steps forward and lowers onto o… | smooth move | AI-generated video |
| 4 | ![#4](shots/shot_004_first.jpg) | 0:07.4 · 2.7s | show evidence: A tactile insert makes the connection to the … | Detail of a tattooed male hand approaching and resting on th… | smooth move | AI-generated video |
| 5 | ![#5](shots/shot_005_first.jpg) | 0:10.0 · 1.9s | turn: Relief gives way to an unresolved grievance. | Close-up: the woman gives a small tearful smile, then furrow… | smooth move | AI-generated video |
| 6 | ![#6](shots/shot_006_first.jpg) | 0:12.0 · 2.4s | set the scene: The reverse angle registers surprise and conf… | Low-angle close-up of the man looking up, furrowing his brow… | smooth move | AI-generated video |
| 7 | ![#7](shots/shot_007_first.jpg) | 0:14.3 · 2.0s | add information: Her reaction intensifies the misunderstandi… | Close-up of the woman with widened eyes, tense brows and mov… | smooth move | AI-generated video |
| 8 | ![#8](shots/shot_008_first.jpg) | 0:16.4 · 1.5s | turn: The intimate exchange becomes a confrontation. | Over the woman’s shoulder, the man rises from kneeling; a su… | smooth move | AI-generated video |
| 9 | ![#9](shots/shot_009_first.jpg) | 0:17.9 · 1.8s | turn: Attention shifts toward a possible third-party cause. | The standing man turns his head and upper body toward the bo… | smooth move | AI-generated video |
| 10 | ![#10](shots/shot_010_first.jpg) | 0:19.6 · 2.2s | set the mood: The guard’s reaction sustains suspicion. | Close-up of the short-haired bodyguard in a black tie and cl… | whole-frame zoom / pan | AI-generated video |
| 11 | ![#11](shots/shot_011_first.jpg) | 0:21.9 · 2.7s | grab attention: The unresolved confrontation creates a cliff… | Reverse medium shot: the dark-haired man faces the guard, br… | smooth move | AI-generated video |
| 12 | ![#12](shots/shot_012_first.jpg) | 0:24.5 · 0.5s | set the mood: The clip ends on black. | Black end frame. | — | static hold |

## Cast, scenes and props

- **Visual style**: Photorealistic cinematic appearance, smooth skin and textured cream fabric, soft window highlights against darker suits, shallow background bokeh. AI generation is probable but unverified.

| Id | Name | Kind | Look | Role | Voice | Shots |
|---|---|---|---|---|---|---|
| A | Man (Alexander in post description) | person | Dark slicked-back hair, short beard, black suit, open white shirt, tattooed hand | Returning partner | Unverified | #1, #3, #4, #6, #8, #9, #11 |
| B | Woman (Isabella in post description) | person | Long wavy brown hair, pregnant belly, cream dress and cardigan | Pregnant partner | Unverified | #1–#5, #7–#9, #11 |
| C | Bodyguard (Marcus in post description) | person | Short brown hair, black suit and tie, coiled clear earpiece | Object of suspicion | Unverified | #8–#11 |

- Character consistency: Man (Alexander in post description), Woman (Isabella in post description), Bodyguard (Marcus in post description) appear across multiple shots; lock an anchor image first and feed it as reference in later shots

**Scenes**

| Scene | Where | When | Set / light | Shots |
|---|---|---|---|---|
| S1 | Bright institutional corridor, described as a hospital by the post | Daytime | Large windows, cream walls, reflective patterned floor | #1–#11 |

## Sound

**Voice**

- male-leaning
- Source: TTS voice-over
- Remake: TTS voice-over: CapCut text-to-speech or another TTS tool, with a similar voice and pace

**Music**

- Tempo: 120 BPM; F major; ending: ends before the video
- Source: to confirm
- Remake: The original track leans stock library music: search a library by BPM / mood / key for a similar track, or generate a royalty-free track in a similar style with AI

**Listen to the tracks**

- voice: [stems/vocals.wav](stems/vocals.wav)
- music: [stems/music.wav](stems/music.wav)

<details class="ref"><summary>Sound measurements and evidence</summary>

![audio](audio.png)

- Loudness -20.5 dBFS, peak -0.6 dBFS
- sound runs across cuts, laid in post as one bed (background changes 4.4dB at cuts vs 5.4dB within shots)
- Voice on 26% of the duration, pitch about 98.9Hz
- Voice source: TTS voice-over (TTS voice-over 64%, human recording 27%, native dialogue from the AI video model 9%)
  - Voice and background sound run across cuts: the voice-over was laid on separately in post (TTS or a human voice-over)
- tempo may also be 60.1/240.4 BPM; music on 86% of the duration (0.0–23.46s); section changes at 10.5s, 20.0s; 27% of cuts land on a beat (chance: about 24%)
- Music source: to confirm (stock library music 60%, AI-generated music 20%, well-known song 20%)
  - The music is a bed under the picture: in a regular video the bed usually comes from a stock library (prior)
  - The voice is speech / narration, not singing (sustained-pitch ratio 0.00): a regular "voice-over + music bed" video
  - Nothing about this track beyond the format prior and weak cues like the ending (no source heard, no platform music tag): source to confirm; an AI-generated bed cannot be told from a library bed here
  - How to confirm: Check the music tag on the original Douyin / Xiaohongshu / TikTok post: a song title → existing track; "original sound - @creator" → uploaded by the creator (for music videos, usually an AI song)
  - How to confirm: Run it through Shazam / ACRCloud or another song-ID service: a hit means an existing song

</details>

## Open questions

- Shot #1 (0.0–2.6s): AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image reader
- Shot #2 (2.6–4.7s): AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image reader
- Shot #4 (7.4–10.0s): AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image reader
- Shot #5 (10.0–12.0s): AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image reader
- Shot #7 (14.3–16.4s): AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image reader
- Shot #11 (21.9–24.5s): AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image reader
- No AI listened to the soundtrack (the review covered the picture only): real voice versus TTS is inferred from the waveform; the effects were found on the separated effects track and their types are estimated from the sound. Play the stems and each effect under “Sound” to check
- music source to confirm: most likely stock library music (60%); how to check is under “Sound”

# Part two · Remake plan

Planned for **MiniMax H3 / H3 Max**: ≤15 s per call, several shots per call, takes reference video (3 clips, ≤15 s in all), ≤9 reference images, first / last frame, native sound. Name another model and the split, lengths and prompts are redone for it.

## Remake it yourself: do it in this order

Copy the method and the rhythm, not the pictures: keep what each part does and fill it with your own content and material.

This is a AI story short. Do the steps in this order; the detail for each is in the matching subsection below.

1. **Write the content**: write yours in the same 11 steps as the original (narrative line under “Content and structure”)
2. **Collect material**: one reference image per recurring character to lock appearance across shots: Man (Alexander in post description), Woman (Isabella in post description), Bodyguard (Marcus in post description)
3. **Generate**: 3 calls (25 s), several shots each. Each shot gets one source frame for composition (subtitles erased, in `remake/refs/`), the swapped-in people, animals and products get reference images, and the prompt lists the shots in order
4. **Adapt the prompts to your model**: each unit's draft is already laid out in MiniMax H3 / H3 Max's shot, tag and audio format; refine it against the model's prompt guide before generating, or have the agent rewrite it against the guide
5. **Stills with moves**: swap in your images; the agent moves them the way the original does
6. **Voice**: the original is TTS voice-over; record it yourself or use TTS; delivery per “Acting and emotion”
7. **Edit**: follow the order and lengths in the shot list; the original has 12 shots at 2.1s each
8. **Music**: find a track at the same tempo and mood (source: to confirm, about 120 BPM, F major)
9. **Put it together and compare**: hand the shots you made to the agent; it places them on the original timeline, keeps the original where yours are missing, and renders a side-by-side comparison with the original

### AI generation

**3 generations, 25 s in total**

> ⚠️ G1, G2, G3: the prompts are the tool's drafts, already in MiniMax H3 / H3 Max's layout. Check them against the model's conventions and good prompts for similar shots, then put the finals into `remake/prompts.json` and have the agent check the format.

- **How it is generated**: multi-shot from key frames

| Part | Shots | Time | Length | Prepare |
|---|---|---|---|---|
| G1 | #1–#3 | 0.0–7.4s | generate 8s, trim to 7.4s | reference images |
| G2 | #4–#7 | 7.4–16.4s | 9.0s | reference images |
| G3 | #8–#11 | 16.4–24.5s | generate 9s, trim to 8.2s | reference images |

<details class="ref"><summary>Why it is split this way</summary>

- Grouping: consecutive shots share a call where they fit, ≤10s per call, ≤4 shots; a long stretch is cut at a scene change first
- Inputs: the model also takes reference video, but key frames are used here: one key frame per shot fixes composition and look, swapped-in things get their own images
- Audio: the model can generate action sound effects and ambience along with the picture; voice-over is better done as separate TTS and mixed in, so copy and timing stay editable

</details>

<details><summary>Frames to make first (11)</summary>

When swapping people or products, or switching to shot-by-shot image-to-video, prepare each shot's first frame as below:

| Shot | Role | How | Reference images | Save as |
|---|---|---|---|---|
| #1 | first frame | text-to-image (also serves as character anchor image) | `shots/shot_001_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot001.png` |
| #2 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Woman (Isabella in post description) look and outfit); `shots/shot_002_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot002.png` |
| #3 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Man (Alexander in post description) look and outfit); `shots/shot_003_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot003.png` |
| #4 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Man (Alexander in post description) look and outfit); `shots/shot_004_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot004.png` |
| #5 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Woman (Isabella in post description) look and outfit); `shots/shot_005_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot005.png` |
| #6 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Man (Alexander in post description) look and outfit); `shots/shot_006_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot006.png` |
| #7 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Woman (Isabella in post description) look and outfit); `shots/shot_007_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot007.png` |
| #8 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Man (Alexander in post description) look and outfit); `shots/shot_008_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot008.png` |
| #9 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Man (Alexander in post description) look and outfit); `shots/shot_009_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot009.png` |
| #10 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #8 (locks Bodyguard (Marcus in post description) look and outfit); `shots/shot_010_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot010.png` |
| #11 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Man (Alexander in post description) look and outfit); `shots/shot_011_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot011.png` |

- **#1 first frame (text-to-image (also serves as character anchor image))**
  - Image prompt: Vertical 9:16. medium close-up, subject in the upper middle of the frame. A dark-haired man in a black suit and open white shirt looks down toward a pregnant woman in a cream cardigan in a sunlit corridor. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion
- **#2 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. extreme close-up, subject centred in frame, camera pan / track. Close-up of the woman looking up with wet eyes and a tear on her cheek. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion
- **#3 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium shot, subject in the upper middle of the frame. Full-body side view: the man steps forward and lowers onto one knee in front of the pregnant woman beside large windows. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion
- **#4 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium close-up, subject in the upper middle of the frame, camera pan / track. Detail of a tattooed male hand approaching and resting on the cream fabric over the pregnant belly; her hand rests above it. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion
- **#5 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. extreme close-up, subject centred in frame. Close-up: the woman gives a small tearful smile, then furrows her brow and moves her lips. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion
- **#6 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. extreme close-up, subject in the upper middle of the frame, camera pan / track. Low-angle close-up of the man looking up, furrowing his brow and moving his lips. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion
- **#7 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. extreme close-up, subject centred in frame. Close-up of the woman with widened eyes, tense brows and moving lips. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion
- **#8 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. close-up, subject in the upper right of the frame, camera pan / track. Over the woman’s shoulder, the man rises from kneeling; a suited bodyguard stands behind him. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion
- **#9 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. close-up, subject in the upper middle of the frame, camera pull-out. The standing man turns his head and upper body toward the bodyguard behind him. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion
- **#10 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #8's anchor image: Vertical 9:16. extreme close-up, subject in the upper middle of the frame. Close-up of the short-haired bodyguard in a black tie and clear earpiece; he closes his eyes and lowers his gaze. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion
- **#11 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. close-up, subject in the upper middle of the frame, camera push-in. Reverse medium shot: the dark-haired man faces the guard, brows furrowed and mouth moving; the woman is partly visible behind him. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion

</details>

<details><summary>G1 · shots #1–#3 · 7.4s</summary>

- reference images: source frames of shots #1, #2, #3 (subtitles erased)
- Acting #1 (key): Concern (medium) · Brows draw together and gaze shifts down. (expression in the first frame, see “Acting and emotion”)
- Acting #2 (key): Sadness (medium) · Wet eyes, raised inner brows and pressed lips. (expression in the first frame, see “Acting and emotion”)
- Acting #3 (key): Tenderness (medium) · He bends his knees and looks up at her. (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; night / low-light ambient, no dedicated fill, soft light, warm tones, background slightly soft.
[Shot 1] A dark-haired man in a black suit and open white shirt looks down toward a pregnant woman in a cream cardigan in a sunlit corridor. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.Acting (moderate, not exaggerated): Brows draw together and gaze shifts down. (composition: <Picture 1>)
[Shot 2] At 00:02.583, the camera cuts to: Close-up of the woman looking up with wet eyes and a tear on her cheek. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.Acting (moderate, not exaggerated): Wet eyes, raised inner brows and pressed lips. (composition: <Picture 2>)
[Shot 3] At 00:04.708, the camera cuts to: Full-body side view: the man steps forward and lowers onto one knee in front of the pregnant woman beside large windows. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.Acting (moderate, not exaggerated): He bends his knees and looks up at her. (composition: <Picture 3>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>G2 · shots #4–#7 · 9.0s</summary>

- reference images: source frames of shots #4, #5, #6, #7 (subtitles erased)
- Acting #5 (key): Distress (medium) · Smile recedes, brows crease and lips part. (expression in the first frame, see “Acting and emotion”)
- Acting #6 (key): Confusion (medium) · Brows tighten; lips open while gaze stays upward. (expression in the first frame, see “Acting and emotion”)
- Acting #7 (key): Anxiety (medium) · Eyes widen, brows rise and lips part. (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; night / low-light ambient, no dedicated fill, soft light, warm tones, background slightly soft.
[Shot 1] Detail of a tattooed male hand approaching and resting on the cream fabric over the pregnant belly; her hand rests above it. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion. (composition: <Picture 1>)
[Shot 2] At 00:02.667, the camera cuts to: Close-up: the woman gives a small tearful smile, then furrows her brow and moves her lips. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.Acting (moderate, not exaggerated): Smile recedes, brows crease and lips part. (composition: <Picture 2>)
[Shot 3] At 00:04.584, the camera cuts to: Low-angle close-up of the man looking up, furrowing his brow and moving his lips. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.Acting (moderate, not exaggerated): Brows tighten; lips open while gaze stays upward. (composition: <Picture 3>)
[Shot 4] At 00:06.959, the camera cuts to: Close-up of the woman with widened eyes, tense brows and moving lips. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.Acting (moderate, not exaggerated): Eyes widen, brows rise and lips part. (composition: <Picture 4>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>G3 · shots #8–#11 · 8.2s</summary>

- reference images: source frames of shots #8, #9, #10, #11 (subtitles erased)
- Acting #8 (key): Suspicion (medium) · He rises with a tightened jaw and fixed gaze. (expression in the first frame, see “Acting and emotion”)
- Acting #9 (key): Suspicion (medium) · He turns sideways toward the guard. (expression in the first frame, see “Acting and emotion”)
- Acting #10 (key): Tension (medium) · Eyes close and gaze drops; jaw stays set. (expression in the first frame, see “Acting and emotion”)
- Acting #11 (key): Anger (medium) · Brows knit and mouth opens before settling into a hard stare. (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; night / low-light ambient, no dedicated fill, soft light, warm tones, background slightly soft.
[Shot 1] Over the woman’s shoulder, the man rises from kneeling; a suited bodyguard stands behind him. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.Acting (moderate, not exaggerated): He rises with a tightened jaw and fixed gaze. (composition: <Picture 1>)
[Shot 2] At 00:01.500, the camera cuts to: The standing man turns his head and upper body toward the bodyguard behind him. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.Acting (moderate, not exaggerated): He turns sideways toward the guard. (composition: <Picture 2>)
[Shot 3] At 00:03.250, the camera cuts to: Close-up of the short-haired bodyguard in a black tie and clear earpiece; he closes his eyes and lowers his gaze. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.Acting (moderate, not exaggerated): Eyes close and gaze drops; jaw stays set. (composition: <Picture 3>)
[Shot 4] At 00:05.500, the camera cuts to: Reverse medium shot: the dark-haired man faces the guard, brows furrowed and mouth moving; the woman is partly visible behind him. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.Acting (moderate, not exaggerated): Brows knit and mouth opens before settling into a hard stare. (composition: <Picture 4>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>Prompt guides for MiniMax H3 / H3 Max</summary>

- https://huggingface.co/MiniMaxAI/MiniMax-H3/raw/main/docs/VIDEO_PROMPT_WRITING_GUIDE_base_en.md
- https://huggingface.co/MiniMaxAI/MiniMax-H3/raw/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md
- https://platform.minimax.io/docs/api-reference/video-generation-v2-create
- https://docs.comfy.org/tutorials/video/minimax/minimax-h3-prompt-guide.md
- https://github.com/MiniMax-AI/MiniMax-H3/blob/main/skills/h3-prompt-writing/SKILL.md
- https://fuser.studio/articles/minimax-h3-prompt-guide
- https://fal.ai/learn/devs/minimax-h3-prompting-guide

</details>

### Local rebuild

- #12 static hold 0.5s: one image + the measured zoom / pan parameters, rendered straight from ffmpeg

### Acting and emotion

In a prompt, describe the visible expression and movement rather than words like “happy” or “sad”, and keep it smaller rather than bigger (strong emotion words tend to give mask faces and forced smiles); get the expression right in the first frame; for shots with lines, make the voice with its delivery first and let the picture act to it. For generated shots the Face and Movement below are already in the generation-unit prompts.

| Shot | Who | Emotion (strength) | Face | Movement / change | Delivery | How to get it |
|---|---|---|---|---|---|---|
| #1 | Man | Concern (medium) ★key | Brows draw together and gaze shifts down. | — | — | expression in the first frame |
| #2 | Woman | Sadness (medium) ★key | Wet eyes, raised inner brows and pressed lips. | — | — | expression in the first frame |
| #3 | Man | Tenderness (medium) ★key | He bends his knees and looks up at her. | — | — | expression in the first frame |
| #5 | Woman | Distress (medium) ★key | Smile recedes, brows crease and lips part. | — | — | expression in the first frame |
| #6 | Man | Confusion (medium) ★key | Brows tighten; lips open while gaze stays upward. | — | — | expression in the first frame |
| #7 | Woman | Anxiety (medium) ★key | Eyes widen, brows rise and lips part. | — | — | expression in the first frame |
| #8 | Man | Suspicion (medium) ★key | He rises with a tightened jaw and fixed gaze. | — | — | expression in the first frame |
| #9 | Man | Suspicion (medium) ★key | He turns sideways toward the guard. | — | — | expression in the first frame |
| #10 | Bodyguard | Tension (medium) ★key | Eyes close and gaze drops; jaw stays set. | — | — | expression in the first frame |
| #11 | Man | Anger (medium) ★key | Brows knit and mouth opens before settling into a hard stare. | — | — | expression in the first frame |

- **expression in the first frame**: Get the expression right in the first frame; the prompt only describes the motion and the change

### Edit

- Cut in the order and lengths of the shot list
- Approach: Hard cuts, alternating reaction close-ups, a wide kneeling action, a hand insert, and a final black frame. A possible continuous action is split at about 17.9s.
- Rhythm: 2.1s per shot; transitions cut×11

## Appendix

### Shot by shot

Each shot has two parts: what is visible on screen, and how the tools infer it was made (with the basis); remake prompts last. Folded by default.

<details class="ref"><summary>#1 00:00.000–00:02.583 · AI-generated video + code / editor overlays (static graphics)</summary>

![shot_001](shots/shot_001.jpg)

**Visible on screen** (check against the frames)
- Picture: A dark-haired man in a black suit and open white shirt looks down toward a pregnant woman in a cream cardigan in a sunlit corridor.
- Acting: Concern (medium) · Brows draw together and gaze shifts down.
- Framing / light: medium close-up; centred; key light frame right (side light); hard light (sharp shadow edge); neutral tone
- [AI assistant review] Very polished skin and controlled movement suggest generation, but facial identity and suit geometry remain plausible; no decisive artifact in this sheet.
- [AI assistant review] Reviewed sampled keyframes only; no AIGC provenance or original project supplied.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: AI-generated video 77%, film / TV footage 9%, AI avatar (talking head) 4% (fused_agent)
- ⚠️ To confirm: AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image reader
- Material: AI-generated
- Basis (tool measurements, not necessarily visible to the eye):
  - Low-light shot: 34% of the frame is near-black but grainy (not a solid fill), flat blocks cover only 4% of the lit part, and there is a face: the flat blocks / small palette come from crushed shadows, not counted as rendered texture
  - Photographic texture: noise σ=0.25, 74 colours, 17% flat blocks
  - Per-frame sharpness oscillates periodically (period 4 frames, correlation 0.57) with no duplicate frames: frame interpolation / rate conversion, or just the rhythm of a re-encode (transcodes whose platform tags were stripped show it too); not enough on its own to call AI

- Remake: Source is AI-generated: remake it with a video model; which shots share a call and what it is fed (the source clip, keyframes or first / last frames) depend on the chosen model, see the generation units in the remake plan
  - First-frame image prompt: Photorealistic vertical cinematic drama still. A dark-haired man in a black suit and open white shirt looks down toward a pregnant woman in a cream cardigan in a sunlit corridor. Natural skin and fabric texture, soft window daylight, neutral warm cream palette, shallow depth of field. Consistent character reference images.
  - Full video prompt: A dark-haired man in a black suit and open white shirt looks down toward a pregnant woman in a cream cardigan in a sunlit corridor. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.

</details>

<details class="ref"><summary>#2 00:02.583–00:04.708 · AI-generated video</summary>

![shot_002](shots/shot_002.jpg)

**Visible on screen** (check against the frames)
- Picture: Close-up of the woman looking up with wet eyes and a tear on her cheek.
- Acting: Sadness (medium) · Wet eyes, raised inner brows and pressed lips.
- Framing / light: extreme close-up; centred; camera pan / track; key light frame left (side light); soft light (wide lit-to-shadow ramp); warm tone
- [AI assistant review] Tear and skin have a highly polished appearance; hair and face remain coherent. Live footage remains a plausible alternative.
- [AI assistant review] Reviewed sampled keyframes only; no AIGC provenance or original project supplied.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: AI-generated video 66%, film / TV footage 18%, live action 5% (fused_agent)
- ⚠️ To confirm: AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image reader
- Material: AI-generated
- Basis (tool measurements, not necessarily visible to the eye):
  - Low-light shot: 17% of the frame is near-black but grainy (not a solid fill), flat blocks cover only 5% of the lit part, and there is a face: the flat blocks / small palette come from crushed shadows, not counted as rendered texture
  - Photographic texture: noise σ=0.33, 44 colours, 4% flat blocks
  - Per-frame sharpness oscillates periodically (period 2 frames, correlation 0.22) with no duplicate frames: frame interpolation / rate conversion, or just the rhythm of a re-encode (transcodes whose platform tags were stripped show it too); not enough on its own to call AI

- Remake: Source is AI-generated: remake it with a video model; which shots share a call and what it is fed (the source clip, keyframes or first / last frames) depend on the chosen model, see the generation units in the remake plan
  - First-frame image prompt: Photorealistic vertical cinematic drama still. Close-up of the woman looking up with wet eyes and a tear on her cheek. Natural skin and fabric texture, soft window daylight, neutral warm cream palette, shallow depth of field. Consistent character reference images.
  - Full video prompt: Close-up of the woman looking up with wet eyes and a tear on her cheek. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.

</details>

<details class="ref"><summary>#3 00:04.708–00:07.375 · AI-generated video</summary>

![shot_003](shots/shot_003.jpg)

**Visible on screen** (check against the frames)
- Picture: Full-body side view: the man steps forward and lowers onto one knee in front of the pregnant woman beside large windows.
- Acting: Tenderness (medium) · He bends his knees and looks up at her.
- Framing / light: medium shot; centred; neutral tone
- [AI assistant review] The foot placement and elongated trailing leg during the kneeling transition look unusually smooth and awkward; not conclusive from sampled frames.
- [AI assistant review] Reviewed sampled keyframes only; no AIGC provenance or original project supplied.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: AI-generated video 67%, film / TV footage 15%, 3D render 5% (fused_agent)
- Material: AI-generated
- Basis (tool measurements, not necessarily visible to the eye):
  - Photographic texture: noise σ=0.24, 83 colours, 16% flat blocks

- Remake: Source is AI-generated: remake it with a video model; which shots share a call and what it is fed (the source clip, keyframes or first / last frames) depend on the chosen model, see the generation units in the remake plan
  - First-frame image prompt: Photorealistic vertical cinematic drama still. Full-body side view: the man steps forward and lowers onto one knee in front of the pregnant woman beside large windows. Natural skin and fabric texture, soft window daylight, neutral warm cream palette, shallow depth of field. Consistent character reference images.
  - Full video prompt: Full-body side view: the man steps forward and lowers onto one knee in front of the pregnant woman beside large windows. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.

</details>

<details class="ref"><summary>#4 00:07.375–00:10.042 · AI-generated video</summary>

![shot_004](shots/shot_004.jpg)

**Visible on screen** (check against the frames)
- Picture: Detail of a tattooed male hand approaching and resting on the cream fabric over the pregnant belly; her hand rests above it.
- Framing / light: medium close-up; centred; camera pan / track; key light frame left, three-quarter front; medium-soft; neutral tone
- [AI assistant review] Finger lettering and tattoo shapes appear to change with the movement; perspective and compression can also affect them. Photorealistic texture argues against conventional clean 3D.
- [AI assistant review] Reviewed sampled keyframes only; no AIGC provenance or original project supplied.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: AI-generated video 62%, film / TV footage 17%, 3D render 6% (fused_agent)
- ⚠️ To confirm: AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image reader
- Material: AI-generated
- Basis (tool measurements, not necessarily visible to the eye):
  - Per-frame sharpness oscillates periodically (period 2 frames, correlation 0.45) with no duplicate frames: frame interpolation / rate conversion, or just the rhythm of a re-encode (transcodes whose platform tags were stripped show it too); not enough on its own to call AI

- Remake: Source is AI-generated: remake it with a video model; which shots share a call and what it is fed (the source clip, keyframes or first / last frames) depend on the chosen model, see the generation units in the remake plan
  - First-frame image prompt: Photorealistic vertical cinematic drama still. Detail of a tattooed male hand approaching and resting on the cream fabric over the pregnant belly; her hand rests above it. Natural skin and fabric texture, soft window daylight, neutral warm cream palette, shallow depth of field. Consistent character reference images.
  - Full video prompt: Detail of a tattooed male hand approaching and resting on the cream fabric over the pregnant belly; her hand rests above it. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.

</details>

<details class="ref"><summary>#5 00:10.042–00:11.958 · AI-generated video</summary>

![shot_005](shots/shot_005.jpg)

**Visible on screen** (check against the frames)
- Picture: Close-up: the woman gives a small tearful smile, then furrows her brow and moves her lips.
- Acting: Distress (medium) · Smile recedes, brows crease and lips part.
- Framing / light: extreme close-up; centred; key light frame left (side light); soft light (wide lit-to-shadow ramp); warm tone
- [AI assistant review] Facial expression changes independently, ruling out a simple still-image pan; skin stays unusually uniform. No reliable source identification.
- [AI assistant review] Reviewed sampled keyframes only; no AIGC provenance or original project supplied.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: AI-generated video 65%, film / TV footage 18%, live action 5% (fused_agent)
- ⚠️ To confirm: AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image reader
- Material: AI-generated
- Basis (tool measurements, not necessarily visible to the eye):
  - Low-light shot: 22% of the frame is near-black but grainy (not a solid fill), flat blocks cover only 6% of the lit part, and there is a face: the flat blocks / small palette come from crushed shadows, not counted as rendered texture
  - Photographic texture: noise σ=0.34, 45 colours, 4% flat blocks
  - Per-frame sharpness oscillates periodically (period 2 frames, correlation 0.09) with no duplicate frames: frame interpolation / rate conversion, or just the rhythm of a re-encode (transcodes whose platform tags were stripped show it too); not enough on its own to call AI

- Remake: Source is AI-generated: remake it with a video model; which shots share a call and what it is fed (the source clip, keyframes or first / last frames) depend on the chosen model, see the generation units in the remake plan
  - First-frame image prompt: Photorealistic vertical cinematic drama still. Close-up: the woman gives a small tearful smile, then furrows her brow and moves her lips. Natural skin and fabric texture, soft window daylight, neutral warm cream palette, shallow depth of field. Consistent character reference images.
  - Full video prompt: Close-up: the woman gives a small tearful smile, then furrows her brow and moves her lips. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.

</details>

<details class="ref"><summary>#6 00:11.958–00:14.333 · AI-generated video</summary>

![shot_006](shots/shot_006.jpg)

**Visible on screen** (check against the frames)
- Picture: Low-angle close-up of the man looking up, furrowing his brow and moving his lips.
- Acting: Confusion (medium) · Brows tighten; lips open while gaze stays upward.
- Framing / light: extreme close-up; centred; camera pan / track; key light frame right (side light); soft light (wide lit-to-shadow ramp); neutral tone
- Motion beats within the shot: 12.75s
- [AI assistant review] Independent mouth and eye motion; identity and collar remain coherent. AI is a stylistic inference rather than proof.
- [AI assistant review] Reviewed sampled keyframes only; no AIGC provenance or original project supplied.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: AI-generated video 67%, film / TV footage 15%, 3D render 4% (fused_agent)
- Material: AI-generated
- Basis (tool measurements, not necessarily visible to the eye):
  - Low-light shot: 19% of the frame is near-black but grainy (not a solid fill), flat blocks cover only 15% of the lit part, and there is a face: the flat blocks / small palette come from crushed shadows, not counted as rendered texture
  - Photographic texture: noise σ=0.24, 80 colours, 16% flat blocks

- Remake: Source is AI-generated: remake it with a video model; which shots share a call and what it is fed (the source clip, keyframes or first / last frames) depend on the chosen model, see the generation units in the remake plan
  - First-frame image prompt: Photorealistic vertical cinematic drama still. Low-angle close-up of the man looking up, furrowing his brow and moving his lips. Natural skin and fabric texture, soft window daylight, neutral warm cream palette, shallow depth of field. Consistent character reference images.
  - Full video prompt: Low-angle close-up of the man looking up, furrowing his brow and moving his lips. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.

</details>

<details class="ref"><summary>#7 00:14.333–00:16.375 · AI-generated video</summary>

![shot_007](shots/shot_007.jpg)

**Visible on screen** (check against the frames)
- Picture: Close-up of the woman with widened eyes, tense brows and moving lips.
- Acting: Anxiety (medium) · Eyes widen, brows rise and lips part.
- Framing / light: extreme close-up; centred; key light frame left (side light); soft light (wide lit-to-shadow ramp); warm tone
- Motion beats within the shot: 15.21s
- [AI assistant review] Hair and facial texture remain smooth across expression changes; no unmistakable anatomical failure in these samples.
- [AI assistant review] Reviewed sampled keyframes only; no AIGC provenance or original project supplied.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: AI-generated video 70%, film / TV footage 14%, live action 4% (fused_agent)
- ⚠️ To confirm: AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image reader
- Material: AI-generated
- Basis (tool measurements, not necessarily visible to the eye):
  - Low-light shot: 21% of the frame is near-black but grainy (not a solid fill), flat blocks cover only 7% of the lit part, and there is a face: the flat blocks / small palette come from crushed shadows, not counted as rendered texture
  - Photographic texture: noise σ=0.33, 45 colours, 6% flat blocks
  - Per-frame sharpness oscillates periodically (period 4 frames, correlation 0.28) with no duplicate frames: frame interpolation / rate conversion, or just the rhythm of a re-encode (transcodes whose platform tags were stripped show it too); not enough on its own to call AI

- Remake: Source is AI-generated: remake it with a video model; which shots share a call and what it is fed (the source clip, keyframes or first / last frames) depend on the chosen model, see the generation units in the remake plan
  - First-frame image prompt: Photorealistic vertical cinematic drama still. Close-up of the woman with widened eyes, tense brows and moving lips. Natural skin and fabric texture, soft window daylight, neutral warm cream palette, shallow depth of field. Consistent character reference images.
  - Full video prompt: Close-up of the woman with widened eyes, tense brows and moving lips. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.

</details>

<details class="ref"><summary>#8 00:16.375–00:17.875 · AI-generated video</summary>

![shot_008](shots/shot_008.jpg)

**Visible on screen** (check against the frames)
- Picture: Over the woman’s shoulder, the man rises from kneeling; a suited bodyguard stands behind him.
- Acting: Suspicion (medium) · He rises with a tightened jaw and fixed gaze.
- Framing / light: close-up; right of centre; camera pan / track; key light frame right (side light); hard light (sharp shadow edge); neutral tone
- [AI assistant review] Background face is simplified and the standing motion is unusually smooth; depth-of-field and compression remain alternative explanations.
- [AI assistant review] Reviewed sampled keyframes only; no AIGC provenance or original project supplied.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: AI-generated video 61%, film / TV footage 21%, live action 7% (fused_agent)
- Material: AI-generated
- Basis (tool measurements, not necessarily visible to the eye):
  - Low-light shot: 38% of the frame is near-black but grainy (not a solid fill), flat blocks cover only 3% of the lit part, and there is a face: the flat blocks / small palette come from crushed shadows, not counted as rendered texture
  - Photographic texture: noise σ=0.20, 76 colours, 19% flat blocks

- Remake: Source is AI-generated: remake it with a video model; which shots share a call and what it is fed (the source clip, keyframes or first / last frames) depend on the chosen model, see the generation units in the remake plan
  - First-frame image prompt: Photorealistic vertical cinematic drama still. Over the woman’s shoulder, the man rises from kneeling; a suited bodyguard stands behind him. Natural skin and fabric texture, soft window daylight, neutral warm cream palette, shallow depth of field. Consistent character reference images.
  - Full video prompt: Over the woman’s shoulder, the man rises from kneeling; a suited bodyguard stands behind him. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.

</details>

<details class="ref"><summary>#9 00:17.875–00:19.625 · AI-generated video</summary>

![shot_009](shots/shot_009.jpg)

**Visible on screen** (check against the frames)
- Picture: The standing man turns his head and upper body toward the bodyguard behind him.
- Acting: Suspicion (medium) · He turns sideways toward the guard.
- Framing / light: close-up; centred; camera pull-out; key light frame right (side light); soft light (wide lit-to-shadow ramp); neutral tone
- [AI assistant review] Bodyguard facial details shift as the foreground turns; plausible focus and occlusion effects prevent certainty.
- [AI assistant review] Reviewed sampled keyframes only; no AIGC provenance or original project supplied.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: AI-generated video 61%, film / TV footage 21%, live action 7% (fused_agent)
- Material: AI-generated
- Basis (tool measurements, not necessarily visible to the eye):
  - Low-light shot: 38% of the frame is near-black but grainy (not a solid fill), flat blocks cover only 5% of the lit part, and there is a face: the flat blocks / small palette come from crushed shadows, not counted as rendered texture
  - Photographic texture: noise σ=0.21, 80 colours, 16% flat blocks

- Remake: Source is AI-generated: remake it with a video model; which shots share a call and what it is fed (the source clip, keyframes or first / last frames) depend on the chosen model, see the generation units in the remake plan
  - First-frame image prompt: Photorealistic vertical cinematic drama still. The standing man turns his head and upper body toward the bodyguard behind him. Natural skin and fabric texture, soft window daylight, neutral warm cream palette, shallow depth of field. Consistent character reference images.
  - Full video prompt: The standing man turns his head and upper body toward the bodyguard behind him. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.

</details>

<details class="ref"><summary>#10 00:19.625–00:21.875 · AI-generated video</summary>

![shot_010](shots/shot_010.jpg)

**Visible on screen** (check against the frames)
- Picture: Close-up of the short-haired bodyguard in a black tie and clear earpiece; he closes his eyes and lowers his gaze.
- Acting: Tension (medium) · Eyes close and gaze drops; jaw stays set.
- Framing / light: extreme close-up; centred; key light frame right (side light); hard light (sharp shadow edge); neutral tone
- [AI assistant review] Eyelids and gaze visibly move independently: this is not merely a static image with camera motion. AI versus filmed performance remains uncertain.
- [AI assistant review] Reviewed sampled keyframes only; no AIGC provenance or original project supplied.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: AI-generated video 74%, still image + pan/zoom 10%, 2D animation 5% (fused_agent)
- Material: AI-generated
- Basis (tool measurements, not necessarily visible to the eye):
  - Whole frame moves as one rigid transform (98% inliers, 0.12px residual, no local motion) → pan/zoom on a still image: zoom +0.6%/s, pan 4px/s
  - Low-light shot: 25% of the frame is near-black but grainy (not a solid fill), flat blocks cover only 6% of the lit part, and there is a face: the flat blocks / small palette come from crushed shadows, not counted as rendered texture
  - Photographic texture: noise σ=0.26, 84 colours, 13% flat blocks

- Remake: Source is AI-generated: remake it with a video model; which shots share a call and what it is fed (the source clip, keyframes or first / last frames) depend on the chosen model, see the generation units in the remake plan
  - First-frame image prompt: Photorealistic vertical cinematic drama still. Close-up of the short-haired bodyguard in a black tie and clear earpiece; he closes his eyes and lowers his gaze. Natural skin and fabric texture, soft window daylight, neutral warm cream palette, shallow depth of field. Consistent character reference images.
  - Full video prompt: Close-up of the short-haired bodyguard in a black tie and clear earpiece; he closes his eyes and lowers his gaze. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.

</details>

<details class="ref"><summary>#11 00:21.875–00:24.542 · AI-generated video</summary>

![shot_011](shots/shot_011.jpg)

**Visible on screen** (check against the frames)
- Picture: Reverse medium shot: the dark-haired man faces the guard, brows furrowed and mouth moving; the woman is partly visible behind him.
- Acting: Anger (medium) · Brows knit and mouth opens before settling into a hard stare.
- Framing / light: close-up; centred; camera push-in; key light frame left (side light); hard light (sharp shadow edge); neutral tone
- [AI assistant review] The partially occluded woman’s face shifts between samples; occlusion and focus offer alternatives. Stylized skin alone cannot establish AI.
- [AI assistant review] Reviewed sampled keyframes only; no AIGC provenance or original project supplied.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: AI-generated video 68%, film / TV footage 16%, live action 5% (fused_agent)
- ⚠️ To confirm: AI or live action, to confirm: only a sharpness rhythm, no duplicate frames (re-encodes leave it too) and no AIGC label, needs an image reader
- Material: AI-generated
- Basis (tool measurements, not necessarily visible to the eye):
  - Low-light shot: 52% of the frame is near-black but grainy (not a solid fill), flat blocks cover only 5% of the lit part, and there is a face: the flat blocks / small palette come from crushed shadows, not counted as rendered texture
  - Photographic texture: noise σ=0.11, 77 colours, 37% flat blocks
  - Per-frame sharpness oscillates periodically (period 2 frames, correlation 0.52) with no duplicate frames: frame interpolation / rate conversion, or just the rhythm of a re-encode (transcodes whose platform tags were stripped show it too); not enough on its own to call AI

- Remake: Source is AI-generated: remake it with a video model; which shots share a call and what it is fed (the source clip, keyframes or first / last frames) depend on the chosen model, see the generation units in the remake plan
  - First-frame image prompt: Photorealistic vertical cinematic drama still. Reverse medium shot: the dark-haired man faces the guard, brows furrowed and mouth moving; the woman is partly visible behind him. Natural skin and fabric texture, soft window daylight, neutral warm cream palette, shallow depth of field. Consistent character reference images.
  - Full video prompt: Reverse medium shot: the dark-haired man faces the guard, brows furrowed and mouth moving; the woman is partly visible behind him. Restrained facial acting, coherent hands and clothing, stable camera and natural secondary motion.

</details>

<details class="ref"><summary>#12 00:24.542–00:25.042 · static hold (designed / rendered graphic)</summary>

![shot_012](shots/shot_012.jpg)

**Visible on screen** (check against the frames)
- Picture: Black end frame.
- [AI assistant review] A uniform black field is a static end card, not evidence of generated footage.
- [AI assistant review] Reviewed sampled keyframes only; no AIGC provenance or original project supplied.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: static hold 70%, code / template render 20%, screen recording / screenshot 8% (fused_agent)
- Still source: graphic
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Picture is almost entirely still: 100% of adjacent frames are pixel-identical, first-to-last frame difference 0.00
  - Rendered texture: 100% flat colour blocks, 95% of pixels use only 1 colours, 0% axis-aligned edges

- Remake: Static frame: one held image is enough

</details>

### Metadata clues

- Encoder: `Lavf62.12.101`

### Notes

- Deterministic forensics is reliable on motion, whole-frame pan/zoom, rendered texture and 24→30 fps conversion; telling live action from AI from 3D needs image reading (a VLM or an AI assistant's review), and a look at the frames yourself.
- Platform transcoding usually strips metadata; missing metadata proves nothing.
- The full data is in `breakdown.json`; the package for models starts at `VIDEO.md`.

---

Made with [REA-VIDEO](https://github.com/JuneYaooo/rea-video) · https://github.com/JuneYaooo/rea-video
