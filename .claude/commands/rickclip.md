---
description: Make a Rick's Clips-style comedy short (true story, our cast, realistic backgrounds, no Blender)
argument-hint: [story idea or topic, optional]
---

Make one finished vertical comedy short (1080×1920, 30 fps, 55–70 s) in the Rick's Clips style.

Story idea from the user: $ARGUMENTS

If no idea was given, pick one yourself: a true, surprising, physical event that went hilariously wrong, with no deaths, or only very light ones. Say which idea you picked.

## Before you start

1. Read `shorts/PROMPT.md` in full. It is the style guide, story formula, rig, camera, effects, captions, sound and QA spec. Follow it exactly.
2. Read `characters/CHARACTER_BIBLE.md` and `characters/cast.json`. Cast only these characters, matched to their roles.
3. Use `shorts/episodes/fryscraper/` as the working example. Copy its structure for the new episode at `shorts/episodes/<slug>/`.

## Steps

1. **Research.** Look up the story and collect 6–10 verifiable facts with sources. Every joke must be a real fact. Write the facts and sources at the top of `shorts/episodes/<slug>/SCRIPT.md`.
2. **Script.** Use the beat formula in PROMPT.md (hook → setting → escalation → locals' gag → "Luckily… / Unluckily…" → analogy explanation → consequence → callback twist). Aim for 190–230 words and one deadpan narrator. Add a cast list.
3. **Show the user the script and the cast.** Wait for approval or changes. After approval, carry on without asking again.
4. **Rigs.** Run `python shorts/tools/rig.py <cast ids>`.
5. **Backgrounds.** Make one photorealistic background per location: no people, no text, empty foreground. Use the ElevenLabs image tools if connected, otherwise any image model or photos the user supplies. Save them to `shorts/episodes/<slug>/plates/` and note the plate coordinates of key spots (ground line, hero object, light source).
6. **Voice.** Generate the narration (calm documentary voice, one steady tone), save it as `voice.wav`, and get word timings into `words.json` (same format as the fryscraper example).
7. **Shot plan.** Write `film.py` with `SHOTS = [(start, end, fn), ...]` timed to words.json, about 12 cuts per minute. Every reaction lands 0–3 frames before its word, every hold pushes in, and impacts get flip shakes.
8. **Check stills.** Render stills at the busiest moment of every shot and make a contact sheet. Fix cut-off characters, captions over faces, floating feet and unreadable props before going further.
9. **Render.** Run `python shorts/episodes/<slug>/film.py shots <all indices>`, then `python shorts/audio.py shorts/episodes/<slug>`. Update that episode's SFX cue list to its own events first.
10. **Assemble.** Join the shot MP4s with the ffmpeg concat demuxer (`-c copy`), then add `out/mix.wav` (`-map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest`) to make `out/final.mp4`.
11. **QA.** Check for black or frozen spans of 12 frames or more, that the duration matches the voice plus about 1.5 s, and audio sync at 3 spots.
12. **Deliver.** Send the user the final MP4 and the contact sheet, plus a one-line summary and the sources.

## Rules

- Only our cast. Never copy the channel's characters, scripts or shots, and never say the channel's name in the video.
- Backgrounds are photorealistic. No Blender.
- Captions are word-by-word, bold, uppercase, white with a black outline, with the spoken word in yellow.
- English narration only, unless the user asks otherwise.
