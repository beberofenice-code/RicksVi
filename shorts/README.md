# Comedy shorts in the Rick's Clips style

These are true stories that went hilariously wrong, told by one deadpan narrator. The cast is the animal cast in `../characters/`, placed on top of realistic photo backgrounds. No Blender.

- `PROMPT.md`: the full brief for a coding agent covering style, story formula, rig, camera, effects, sound and QA.
- `tools/rig.py`: cuts the cast SVGs in `../characters/` into animatable parts (written to `shorts/rig/`).
- `engine.py`: the compositor (character rigs, camera over background images, glow, heat haze, grade).
- `fx.py`: word-by-word captions, smoke, light beams, props, pop-up text, splash.
- `audio.py`: synthesized sound effects and an original music loop that drops under the narration.
- `episodes/fryscraper/`: example episode "The Fryscraper" (London's Walkie-Talkie tower, 2013), with the script and sources, word timings, the 19-shot plan and the backgrounds.

## Slash command

In Claude Code, from this repo, run `/rickclip <story idea>`, or just `/rickclip` to let Claude pick a story. It researches the story, writes the script, shows it to you for approval, then makes the backgrounds, voice, captions and sound, and renders `shorts/episodes/<slug>/out/final.mp4`. The command lives in `.claude/commands/rickclip.md`.

## Run by hand (from the repo root)

```
pip install opencv-python numpy scipy cairocffi    # also needs rsvg-convert and ffmpeg
python shorts/tools/rig.py alfie digby marlowe barnaby juniper oswin
python shorts/episodes/fryscraper/film.py stills 5,20.8,31.8,46.8      # preview frames
python shorts/episodes/fryscraper/film.py shots 0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18
# put the narration at shorts/episodes/fryscraper/voice.wav, then:
python shorts/audio.py shorts/episodes/fryscraper
```

Then join `episodes/fryscraper/out/shot*.mp4` with the ffmpeg concat demuxer and add `out/mix.wav`.

The images in `episodes/fryscraper/plates/` are low-resolution previews. Replace them with the full 2048×1152 images, keeping the same file names.
