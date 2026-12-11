# 03_maria_labo — v2 (real voice + real word timing)
| | v1 | v2 |
|---|---|---|
| voice | none | ElevenLabs eleven_v4, voice "Gendesu - Story Narrator" (BeHDt5BaqoX4jcnUGeDF), take A of 2 |
| length | 65.0 s (estimate) | 64.75 s (raw 68.68 s, atempo 1.06, loudnorm -16 LUFS) |
| word match | — | 169 / 169 (align_words.py, Whisper medium, tl) |
| gates | hard=0, warn=48 | hard=0, warn=51 |
| longest pauses | — | 0.95 s after "umuwi siya." / 0.64 s after "Dalawa." (intended [pause] tags) |
Changes: placeholder timeline -> timeline.py from the voice; kids "isa" camera az 10->35 and smell pot shot from above
(were blocked by Mang / inside the right wall); Mang enters the hut from x -1.95 (was hidden by the wall).
Voice file: public/03_maria_labo/voice.wav. Check ElevenLabs' terms for the voice before publishing.
Note: PyAV 19 breaks faster-whisper's decoder; alignment was run through a wrapper that decodes with ffmpeg.
Next: real SFX (Openverse) -> sfx.wav -> preview on your computer -> final render.
