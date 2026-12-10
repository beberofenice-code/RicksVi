#!/usr/bin/env python3
"""
BS.1770-4 (-14.0 LUFS / -1.2 dBTP) 48 kHz Stereo Audio Mixer for RicksVi.
Synthesizes an original 104-BPM plucked/pizzicato comedy score + frame-synced SFX
from timeline.json, mixes optional ElevenLabs voiceover with automatic music ducking,
and masters cleanly to -14.0 LUFS integrated / -1.2 dBTP true peak via FFmpeg loudnorm.
"""
import argparse
import json
import math
import os
import subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 48000


def env(n: int, attack=0.005, release=0.2) -> np.ndarray:
    t = np.arange(n) / SR
    return np.minimum(1.0, t / max(attack, 1e-4)) * np.exp(-t / release)


def bp(x: np.ndarray, lo: float, hi: float, order=2) -> np.ndarray:
    return sosfilt(butter(order, [lo, hi], "band", fs=SR, output="sos"), x)


def lp(x: np.ndarray, f: float) -> np.ndarray:
    return sosfilt(butter(2, f, "low", fs=SR, output="sos"), x)


def hp(x: np.ndarray, f: float) -> np.ndarray:
    return sosfilt(butter(2, f, "high", fs=SR, output="sos"), x)


def add_buf(buf: np.ndarray, t_sec: float, sig: np.ndarray, gain=1.0) -> None:
    i = max(0, int(t_sec * SR))
    j = min(len(buf), i + len(sig))
    if i < len(buf) and j > i:
        buf[i:j] += sig[: j - i] * gain


def synth_sfx(rng: np.random.Generator, kind: str, dur: float = 0.4) -> np.ndarray:
    if kind == "whoosh":
        n = int(0.32 * SR)
        x = rng.standard_normal(n)
        t = np.linspace(0, 1, n)
        out = np.zeros(n)
        seg = 512
        for k in range(0, n, seg):
            f = 320 + 2400 * math.sin(math.pi * k / max(n, 1))
            chunk = x[k : k + seg]
            out[k : k + len(chunk)] = bp(chunk, max(f * 0.7, 60), min(f * 1.3, 18000))
        return out * (np.sin(np.pi * t) ** 2) * 0.48
    if kind == "sizzle":
        n = int(max(0.5, dur) * SR)
        x = hp(rng.standard_normal(n), 3200)
        crack = (rng.random(n) < 0.0025) * rng.standard_normal(n) * 5.0
        x = x * (0.3 + 0.18 * np.sin(np.arange(n) / SR * 14)) + hp(crack, 2200)
        fade = np.minimum(1, np.arange(n) / (0.08 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.2 * SR))
        return x * fade * 0.22
    if kind == "pop":
        n = int(0.14 * SR)
        t = np.arange(n) / SR
        return np.sin(2 * np.pi * (640 - 2600 * t) * t) * env(n, 0.001, 0.028) * 0.65
    if kind == "thump":
        n = int(0.28 * SR)
        t = np.arange(n) / SR
        return np.sin(2 * np.pi * (95 * np.exp(-t * 8.5)) * t) * env(n, 0.002, 0.085) * 0.92
    if kind == "boing":
        n = int(0.38 * SR)
        t = np.arange(n) / SR
        f = 230 + 165 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 5)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.003, 0.14) * 0.42
    if kind == "rain":
        n = int(max(0.5, dur) * SR)
        x = bp(rng.standard_normal(n), 1500, 9000)
        drops = (rng.random(n) < 0.004) * rng.standard_normal(n) * 2.5
        fade = np.minimum(1, np.arange(n) / (0.15 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.15 * SR))
        return (x * 0.1 + hp(drops, 3000) * 0.12) * fade
    if kind == "coins":
        out = np.zeros(int(0.95 * SR))
        for k in range(6):
            n = int(0.45 * SR)
            t = np.arange(n) / SR
            f = 2200 + 320 * (k % 3)
            d = sum(np.sin(2 * np.pi * f * m * t) / m for m in (1, 2.01, 3.02)) * env(n, 0.002, 0.18) * 0.22
            add_buf(out, k * 0.085, d, 0.75)
        return out
    return np.zeros(int(0.1 * SR))


def build_comedy_score(rng: np.random.Generator, duration_s: float) -> np.ndarray:
    """Original 104-BPM light pizzicato/plucked comedy bed."""
    n_total = int(duration_s * SR)
    mus = np.zeros(n_total)
    beat = 60.0 / 104.0
    notes = {"C": 261.63, "D": 293.66, "E": 329.63, "F": 349.23, "G": 392.0, "A": 440.0, "B": 493.88}
    prog = [("C", "E", "G"), ("A", "C", "E"), ("F", "A", "C"), ("G", "B", "D")]
    mel = ["E", "G", "C", "G", "A", "C", "E", "C", "F", "A", "C", "A", "G", "B", "D", "B"]
    cache: dict[tuple[float, float], np.ndarray] = {}

    def pluck(freq: float, dur: float) -> np.ndarray:
        k = (round(freq, 1), dur)
        if k not in cache:
            n = int(dur * SR)
            p = max(2, int(SR / freq))
            buf = rng.uniform(-1, 1, p)
            out = np.zeros(n)
            for i in range(n):
                out[i] = buf[i % p]
                buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * 0.996
            cache[k] = out * 0.28
        return cache[k]

    for b in range(int(duration_s / beat) + 1):
        t = b * beat
        ch = prog[(b // 4) % 4]
        if b % 4 == 0:
            add_buf(mus, t, pluck(notes[ch[0]] / 4, 1.5), 0.95)
        if b % 2 == 1:
            add_buf(mus, t, pluck(notes[ch[0]] / 4 * 1.5, 0.55), 0.42)
        for half in (0, 1):
            f = notes[mel[b % 16]] * (2.0 if half else 1.0)
            add_buf(mus, t + half * beat / 2, pluck(f, 0.45), 0.34 if half == 0 else 0.16)

    mus = lp(mus, 4800)
    t_arr = np.arange(n_total) / SR
    mus *= np.minimum(1.0, t_arr / 0.6) * np.clip((duration_s - t_arr) / 1.2, 0.0, 1.0)
    return mus / (np.abs(mus).max() + 1e-9) * 0.26


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--timeline", required=True)
    ap.add_argument("--voice", default="")
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    tl = json.load(open(args.timeline, "r", encoding="utf-8"))
    fps = float(tl.get("fps", 30))
    duration_s = float(tl.get("duration_s", tl.get("total_frames", 1500) / fps))
    n_total = int(duration_s * SR)
    rng = np.random.default_rng(7)

    sfx = np.zeros(n_total)
    for ev in tl.get("sfx_events", []):
        t_sec = ev["frame"] / fps
        sig = synth_sfx(rng, ev["type"], float(ev.get("dur", 0.4)))
        add_buf(sfx, t_sec, sig, float(ev.get("gain", 0.7)))
    if np.abs(sfx).max() > 1e-6:
        sfx = sfx / np.abs(sfx).max() * 0.48

    mus = build_comedy_score(rng, duration_s)

    voice = np.zeros(n_total)
    has_voice = bool(args.voice and os.path.exists(args.voice))
    if has_voice:
        sr_v, v = wavfile.read(args.voice)
        v = v.astype(np.float64)
        if v.ndim > 1:
            v = v.mean(axis=1)
        if sr_v != SR:
            x_old = np.linspace(0, 1, len(v))
            x_new = np.linspace(0, 1, int(len(v) * SR / sr_v))
            v = np.interp(x_new, x_old, v)
        v /= np.abs(v).max() + 1e-9
        voice[: min(n_total, len(v))] = v[:n_total] * 0.85
        env_v = lp(np.abs(voice), 4.0)
        duck = 1.0 - 0.58 * np.clip(env_v / (env_v.max() * 0.28 + 1e-9), 0.0, 1.0)
        mus *= duck
        sfx *= 1.0 - 0.25 * np.clip(env_v / (env_v.max() * 0.28 + 1e-9), 0.0, 1.0)

    # Subtle stereo width on music & SFX, dead-center mono voice
    left = voice + mus * 0.96 + sfx * 0.94
    right = voice + np.roll(mus, 18) * 0.96 + np.roll(sfx, 12) * 0.94
    stereo = np.stack([left, right], axis=1)
    peak = np.abs(stereo).max()
    if peak > 1e-6:
        stereo = stereo / peak * 0.88

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    raw_wav = args.out + ".raw.wav"
    wavfile.write(raw_wav, SR, (stereo * 32767).astype(np.int16))

    # Master to exact BS.1770-4 -14.0 LUFS / -1.2 dBTP via FFmpeg loudnorm
    cmd = [
        "ffmpeg", "-y", "-i", raw_wav,
        "-af", "loudnorm=I=-14.0:TP=-1.2:LRA=9:linear=true",
        "-ar", str(SR), "-ac", "2",
        args.out,
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.remove(raw_wav)
    print(f"[audio/mix.py] Mastered {duration_s:.2f}s stereo 48kHz (-14.0 LUFS / -1.2 dBTP, voice={has_voice}) -> {args.out}")


if __name__ == "__main__":
    main()
