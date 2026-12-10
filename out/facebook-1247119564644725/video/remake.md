---
videomd: 1
part: remake
tokens: 5099
---

## Remake plan

### Step by step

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

**11 AI video shots → 3 generation units, 3 MiniMax H3 / H3 Max calls; still-image move / static frame 1 shot → rebuilt locally**

### Generation units

- **How it is generated**: multi-shot from key frames

| Part | Shots | Time | Length | Prepare |
|---|---|---|---|---|
| G1 | #1–#3 | 0.0–7.4s | generate 8s, trim to 7.4s | reference images |
| G2 | #4–#7 | 7.4–16.4s | 9.0s | reference images |
| G3 | #8–#11 | 16.4–24.5s | generate 9s, trim to 8.2s | reference images |

**Why it is split this way**

- Grouping: consecutive shots share a call where they fit, ≤10s per call, ≤4 shots; a long stretch is cut at a scene change first
- Inputs: the model also takes reference video, but key frames are used here: one key frame per shot fixes composition and look, swapped-in things get their own images
- Audio: the model can generate action sound effects and ambience along with the picture; voice-over is better done as separate TTS and mixed in, so copy and timing stay editable

**Frames to make first (11)**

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

**G1 · shots #1–#3 · 7.4s**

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

**G2 · shots #4–#7 · 9.0s**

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

**G3 · shots #8–#11 · 8.2s**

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

**Prompt guides for MiniMax H3 / H3 Max**

- https://huggingface.co/MiniMaxAI/MiniMax-H3/raw/main/docs/VIDEO_PROMPT_WRITING_GUIDE_base_en.md
- https://huggingface.co/MiniMaxAI/MiniMax-H3/raw/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md
- https://platform.minimax.io/docs/api-reference/video-generation-v2-create
- https://docs.comfy.org/tutorials/video/minimax/minimax-h3-prompt-guide.md
- https://github.com/MiniMax-AI/MiniMax-H3/blob/main/skills/h3-prompt-writing/SKILL.md
- https://fuser.studio/articles/minimax-h3-prompt-guide
- https://fal.ai/learn/devs/minimax-h3-prompting-guide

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
