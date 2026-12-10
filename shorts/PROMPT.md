# Prompt: Comedy Animated Shorts in the "Rick's Clips" Style — Own Cast, Realistic Worlds, No Blender

Paste this into your coding agent (Claude Code or similar) at the root of your repo.

---

## Role & goal

You are the director, writer, animator and sound designer for a YouTube Shorts series. Build a repeatable pipeline in this repo that turns **one comedy story idea** into a **finished vertical MP4 (1080×1920, 30 fps, 55–70 s)**. The style follows the RicksClips YouTube channel (@RicksClips3000), with three changes:

1. **Our own cast.** Use only the characters in `characters/`. Never invent new main characters, and never copy the channel's characters, scripts or shots. We study the style only.
2. **Realistic environments.** Every background is a photorealistic plate (AI-generated or a real photo). The cartoon cast acts on top of it.
3. **No Blender.** Use Python (OpenCV, cairo, numpy) and/or Remotion/three.js, rendered with ffmpeg.

## The look to match (Rick's Clips style)

- 2D cartoon characters acting inside a detailed, lit world, with lots of camera movement.
- About 12 cuts per minute; shots average about 4 seconds.
- Every hold slowly pushes in (0.15–0.35 % per frame). There are no dead static frames.
- Impacts use "flip shakes": an offset that changes sign every frame and decays over about 7 frames.
- A white flash right after the hook line.
- **Word-by-word captions:** bold sans (Poppins Bold or Montserrat ExtraBold), uppercase, white with a thick black outline, 1–3 words per chunk. The word being spoken turns yellow (#FFD23F) and each chunk pops in slightly. Captions sit a little below the vertical centre.
- Props and effects are drawn on top as overlays: heat glow, smoke, beams, sweat drops, money, big pop-up stamp text ("£946!", "FRYSCRAPER").
- A light grade and vignette tie the cartoon layer to the photo.

## Story formula (comedy, true and absurd)

Each episode is **one real, surprising, physical event that went hilariously wrong**, told by **one calm, deadpan narrator**. Every joke must be a researched real fact. Write the sources at the top of `episodes/<slug>/SCRIPT.md`.

Beat sheet (~3.5 words per second, 190–230 words):

1. **Hook:** the absurd fact in one line. ("In 2013, a skyscraper in London melted a car. Not with fire. With sunshine.")
2. **Setting:** year, place, a touch of pride.
3. **Escalation:** three or four beats, each a little bigger.
4. **Locals' reaction gag:** the most human, silly response (frying an egg on the pavement).
5. **Deadpan double:** "Luckily… / Unluckily…"
6. **Explanation:** one science idea through an everyday analogy (a magnifying glass, a kid on a swing).
7. **Consequence:** the fix or the rule it created, with a real number.
8. **Callback twist:** a final fact that recontextualizes everything ("…and the architect had already done it before").

Rules:
- Never narrate what the viewer can already see.
- Our cast *play* the real people. Don't claim a cast member *is* a real named person.
- Keep it kind: punch at the situation, not at victims. Avoid stories with deaths unless they are handled very lightly.

## The cast (read `characters/` first)

- `characters/CHARACTER_BIBLE.md` and `characters/cast.json` hold each character's name, species, role, personality, palette and voice.
- Every SVG uses stacked layers `<g class="layer" data-depth="N">`:
  - **Body views** (`body-front.svg`, `body-three-quarter.svg`, `body-side.svg`, viewBox 380×780; feet at y≈716):
    - depth 1: shadow + tail
    - legs: depth 2 (depth 3 on the three-quarter view), each leg is a path plus its shoe group
    - torso: depth 3 (depth 4 on the three-quarter view)
    - arms: depth 5 (front), 2 + 5 (three-quarter), 4 (side). Each arm is a `<g transform="translate(shoulder) rotate(a)">`
    - head: depth 6, as `translate(neck) scale(s) translate(-200,-317)`
  - **Expressions** (16 per character, viewBox 400×480):
    - depth 0: background
    - depth 1: shoulders
    - depths 2–6: ears, head, muzzle, face, headwear
    - depth 7: hands
- **Build a rig cutter** (`tools/rig.py`) that uses `rsvg-convert` at 2.5× to export:
  - each body layer, each arm and each leg (path + shoe grouped) as cropped PNGs, with pivots (shoulder translate, top-centre of the leg path, neck translate) in `rig.json`
  - one head per expression: the expression SVG without depths 0, 1 and 7, wrapped in the body's head transform so it drops onto the neck
- **Compositor** (`engine.py`): place a character by feet position plus height. Supported controls:
  - view (front / three-quarter / side), flip, expression
  - arm and leg angles, head tilt, lean, hop, bob, squash
  - a soft contact shadow
  - a per-scene colour matrix (warm sun, grey overcast, shade) so the cutouts sit in the photo's light
- **Walk cycle:** legs ±22° and arms ±15° in opposition, bob about 5 % at ~1.6 Hz. Use the side view to walk and the front or three-quarter view to react.
- **Casting:** match roles to the bible. For example, Alfie the fox courier is the everyman victim, Digby the bear baker cooks things, Prof. Juniper the owl explains the science, Oswin the pig mayor pays up, Barnaby the frog food critic loves it, Marlowe the cat is the shopkeeper.
- **Reactions:** every expression change lands 0–3 frames *before* its word.

## Realistic environments (no Blender)

- Generate one plate per location with an image model, through the ElevenLabs creative tools if connected, or any provider. Prompt pattern: *"photorealistic, [place, year], [light], empty foreground with room for figures, no people, no text, no logos, cinematic 28–35 mm"*.
- Ask for **9:16** if the model supports it. If plates come back 16:9, frame a vertical window inside them (zoom ≥ 1920/plate height) and use the extra width for pans.
- **Camera:** each shot has keyframes `(cx, cy, zoom)` in plate pixels, eased with smootherstep. Map character feet and effects from plate coordinates to the screen through the same camera matrix, so they stick to the ground.
- **Effects that sell realism:**
  - additive glow on light sources
  - heat-haze ripple (`cv2.remap` on a band)
  - smoke puffs (radial gradients)
  - light beams (gradient wedges)
  - a drip/melt warp for "melting" close-ups
  - rain streaks for overcast shots
  - a vignette and a slight contrast lift on every frame

## Voice, timing, sound

1. Generate the narration with one calm, documentary-style voice (for example ElevenLabs `eleven_v4` with a `[calm, deadpan]` tag). Keep one steady tone.
2. Transcribe it to get word timings (`words.json`). **Every shot boundary, reaction and caption is timed to words.json.**
3. Sound: a synthesized SFX layer plus an original light pluck/pizzicato music loop (~104 bpm), with the music ducked under the voice.
   - Whooshes on cuts, sizzles for heat, a pop with each stamp text, a boing on hops, thumps on shakes, a splash, coins.
   - Mix: voice on top, music −15 to −18 LUFS under it, and a final peak of about −1 dBFS.

## Rendering & QA

- Render **one MP4 per shot**: pipe raw frames to ffmpeg with libx264, `-preset veryfast -crf 18`, yuv420p. Write each to `*.tmp.mp4` and rename it only when ffmpeg exits 0.
- Join the shots with the concat demuxer (`-c copy`), then add the mix with `-map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest`.
- **Before the full render**, render stills at the busiest moment of every shot and put them on a contact sheet. Check:
  - characters aren't cut off at frame edges
  - captions don't cover faces
  - feet sit on the ground
  - props are readable
- **After the render**, check that there are no black or frozen spans of 12 frames or more, that the duration matches the voice plus about 1.5 s, and that the audio is in sync on 3 spot checks.

## Repo layout to create

```
characters/                   # existing reference cast (read-only)
shorts/                       # this pipeline
tools/rig.py                  # SVG -> parts + rig.json
engine.py                     # compositor, camera, easing, glow, shimmer, grade
fx.py                         # cairo overlays: captions, smoke, beams, props, stamps, splash
audio.py                      # SFX + music + ducking + mix
episodes/<slug>/
  SCRIPT.md                   # facts + sources + voice-over
  words.json                  # word timings
  plates/                     # realistic backgrounds
  film.py                     # SHOTS = [(start, end, shot_fn), ...]
  out/                        # shot MP4s, mix.wav, final.mp4
```

## First episode to build (example)

**"The Fryscraper"**: London's Walkie-Talkie tower (20 Fenchurch Street), 2013.

- Its concave glass facade focused sunlight onto Eastcheap.
- The reflected light melted the wing mirror, panels and badge of a parked Jaguar.
- A barber's doormat got a hole burned in it.
- Locals fried an egg and toasted a baguette in the hot spot.
- The developers paid £946 for the car damage and added a permanent sunshade.
- Twist: the same architect's Vdara hotel in Las Vegas had a "death ray" over its pool in 2010.

Cast: Alfie (car owner), Marlowe (shopkeeper), Digby (egg), Barnaby (baguette), Juniper (explains the "satellite dish" focusing with an animated ray diagram), Oswin (pays up).

## Definition of done

- `python episodes/<slug>/film.py render` produces `final.mp4` (1080×1920, 30 fps, about 60–70 s) with narration, captions, music and SFX.
- Only our cast appears.
- Every background is photorealistic.
- No Blender anywhere.
- Every fact in the script has a source listed.
