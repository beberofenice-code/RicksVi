#!/usr/bin/env python3
"""
ElevenLabs eleven_v4 voiceover generator with character-to-word timestamp alignment (words.json).
Reads API key from ELEVEN_API_KEY or ELEVENLABS_API_KEY environment variables (never prints keys).
"""
import argparse
import base64
import json
import os
import subprocess
import urllib.request


def align_words(chars: list[str], starts: list[float], ends: list[float]) -> list[dict]:
    words = []
    buf = []
    s0 = None
    e0 = 0.0
    for ch, st, en in zip(chars, starts, ends):
        if ch.isspace():
            if buf:
                words.append({"w": "".join(buf), "s": round(s0, 3), "e": round(e0, 3), "speaker": "narrator"})
                buf = []
                s0 = None
        else:
            if s0 is None:
                s0 = st
            buf.append(ch)
            e0 = en
    if buf and s0 is not None:
        words.append({"w": "".join(buf), "s": round(s0, 3), "e": round(e0, 3), "speaker": "narrator"})
    return words


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--text", required=True, help="Narration text or path to text/markdown file")
    ap.add_argument("--out-dir", required=True)
    ap.add_argument("--voice-id", default="", help="ElevenLabs voice ID (defaults to ELEVENLABS_VOICE_ID or Adam)")
    ap.add_argument("--model", default="eleven_v4")
    ap.add_argument("--speed", type=float, default=1.12)
    args = ap.parse_args()

    raw_key = os.environ.get("ELEVENLABS_API_KEY") or os.environ.get("ELEVEN_API_KEY") or ""
    api_key = ""
    env_voice_id = os.environ.get("ELEVENLABS_VOICE_ID", "").strip()
    if "\n" in raw_key or "=" in raw_key:
        for line in raw_key.splitlines():
            line = line.strip()
            if line.startswith("ELEVENLABS_API_KEY="):
                api_key = line.split("=", 1)[1].strip()
            elif line.startswith("ELEVENLABS_VOICE_ID=") and not env_voice_id:
                env_voice_id = line.split("=", 1)[1].strip()
    if not api_key:
        api_key = raw_key.strip()
    if not api_key:
        raise SystemExit("Missing ELEVEN_API_KEY or ELEVENLABS_API_KEY in environment.")
    voice_id = args.voice_id or env_voice_id or "pNInz6obpgDQGcFmaJgB"

    text = open(args.text, "r", encoding="utf-8").read().strip() if os.path.exists(args.text) else args.text
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps"
    payload = json.dumps({
        "text": text,
        "model_id": args.model,
        "voice_settings": {"stability": 0.55, "similarity_boost": 0.78, "speed": args.speed},
    }).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=payload,
        headers={"xi-api-key": api_key, "Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=90) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    os.makedirs(args.out_dir, exist_ok=True)
    mp3_path = os.path.join(args.out_dir, "voice.mp3")
    wav_path = os.path.join(args.out_dir, "voice.wav")
    with open(mp3_path, "wb") as f:
        f.write(base64.b64decode(data["audio_base64"]))

    subprocess.run(["ffmpeg", "-y", "-i", mp3_path, "-ar", "48000", "-ac", "1", wav_path],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    align = data.get("alignment") or {}
    words = align_words(
        align.get("characters", []),
        align.get("character_start_times_seconds", []),
        align.get("character_end_times_seconds", []),
    )
    words_path = os.path.join(args.out_dir, "words.json")
    with open(words_path, "w", encoding="utf-8") as f:
        json.dump(words, f, indent=2)
    print(f"[gen_voice_v4] Generated {wav_path} + {len(words)} aligned words -> {words_path}")


if __name__ == "__main__":
    main()
