# RicksVi: the animal cast

Ten animal characters who are the people of the animation, built in one shared 2.5D cartoon-realistic style, each with sixteen human reactions.

- `index.html`: interactive gallery. Pick a character, pick a reaction, move the pointer over the portrait to see the layer depth.
- `characters/CHARACTER_BIBLE.md`: who everyone is (role, personality, human habits, flaw, want, need, voice, palette) and how they relate.
- `characters/<id>/<reaction>.svg`: one layered portrait per character per reaction (160 files).
- `characters/<id>/sheet.svg`: the sixteen-reaction expression sheet for that character.
- `characters/<id>/turnaround.svg`: full-body turnaround (front, three-quarter, side, back), plus `body-<view>.svg` for each single view.
- `characters/lineup.svg`: all ten front views to scale, for height comparison.
- `characters/cast.json`: every rig parameter and emotion parameter, for tooling.
- `tools/build-characters.mjs`: the portrait generator. Edit a character or an emotion there and run `node tools/build-characters.mjs` to rebuild portraits, sheets, the bible and the gallery.
- `tools/build-turnarounds.mjs`: the full-body generator. Builds, outfits, tails and feet live here. Run it first, then the portrait generator, so the gallery picks up the new bodies:

```
node tools/build-turnarounds.mjs && node tools/build-characters.mjs
```

## The rig

Every portrait is eight stacked groups, each tagged `data-depth` from 0 (background) to 7 (hands):

| Depth | Layer |
|---|---|
| 0 | Background |
| 1 | Body, collar, outfit |
| 2 | Ears and antlers |
| 3 | Head, fur markings, rim light |
| 4 | Muzzle, nose, blush, tears, sweat, effects |
| 5 | Eyes, brows, mouth, glasses |
| 6 | Headwear |
| 7 | Hands |

Keeping the same order for every character means rigs cut together and the same animation setup works on all of them.

## Nowhere Tales: the narrated shorts

Vertical (1080x1920, 30 fps) animated shorts in the spirit of Courage the Cowardly Dog: a quiet town at the end of the road, one character per episode, something strange at the door, and a dry narrator telling the whole thing. Ten episodes, one per character.

- `episodes/ep01-alfie.mp4` and so on: the finished videos.
- `tools/animate/episodes.mjs`: the scripts. Each scene names a background, the character and their reaction, a prop or monster, a camera move, an effect, and the narration line.
- `tools/animate/scenery.mjs`: backgrounds and props (SVG, layered for parallax).
- `tools/animate/stage.mjs`: the deterministic player. The page draws any moment of the episode on demand, with camera, idle motion, blinks, shake and punch reactions, and word-by-word captions.
- `tools/animate/audio.mjs`: the synthesised music bed, wind and stingers.
- `tools/animate/build.mjs`: the pipeline. It narrates each scene with ElevenLabs (with word timestamps, cached under `build/`), builds the timeline from the real audio lengths, renders frames with headless Chromium, mixes the sound and encodes the MP4.

```
node tools/animate/build.mjs                 # every episode
node tools/animate/build.mjs ep03-poppy      # one episode
node tools/animate/build.mjs ep03-poppy --preview   # one frame per scene, no video
```

Narration needs the ElevenLabs API reachable (this environment injects the key through its proxy). Change the narrator by setting `narratorVoice` in `episodes.mjs`.

## Comedy shorts (Rick's Clips style)

This is a pipeline for true-story comedy shorts in the Rick's Clips style, using this cast on realistic photo backgrounds, with no Blender. In Claude Code, run `/rickclip <story idea>` to make an episode. See [`shorts/README.md`](shorts/README.md) for how to run it and [`shorts/PROMPT.md`](shorts/PROMPT.md) for the full brief for a coding agent.
