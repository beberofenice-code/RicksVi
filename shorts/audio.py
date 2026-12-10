"""Synthesized SFX + original music bed, then mix with the voice (if present)."""
import numpy as np, subprocess, os, sys, math
EP = sys.argv[1] if len(sys.argv) > 1 else 'episodes/fryscraper'
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 48000
END = 67.5
N = int(END * SR)
rng = np.random.default_rng(3)

def env(n, a=0.005, r=0.2):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
    return e

def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)

sfx = np.zeros(N)
def add(buf, t, x, g=1.0):
    i = int(t * SR); j = min(N, i + len(x))
    if i < N: buf[i:j] += x[:j - i] * g

def whoosh(d=0.35):
    n = int(d * SR); x = rng.standard_normal(n)
    t = np.linspace(0, 1, n)
    out = np.zeros(n); seg = 512
    for k in range(0, n, seg):
        f = 300 + 2500 * math.sin(math.pi * k / n)
        out[k:k + seg] = bp(x[k:k + seg + 0], max(f * 0.7, 50), f * 1.3)[:len(out[k:k + seg])]
    return out * np.sin(np.pi * t) ** 2 * 0.5

def sizzle(d):
    n = int(d * SR); x = hp(rng.standard_normal(n), 3000)
    crack = (rng.random(n) < 0.002) * rng.standard_normal(n) * 6
    x = x * (0.3 + 0.2 * np.sin(np.arange(n) / SR * 13)) + hp(crack, 2000)
    fade = np.minimum(1, np.arange(n) / (0.1 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.3 * SR))
    return x * fade * 0.18

def pop():
    n = int(0.15 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (600 - 2500 * t) * t) * env(n, 0.001, 0.03) * 0.6

def ding(f=1320):
    n = int(1.2 * SR); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * k * t) / k for k in (1, 2.01, 3.02))
    return x * env(n, 0.002, 0.35) * 0.18

def thump():
    n = int(0.3 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (90 * np.exp(-t * 8)) * t) * env(n, 0.002, 0.09) * 0.9

def boing():
    n = int(0.4 * SR); t = np.arange(n) / SR
    f = 220 + 160 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 5)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.003, 0.15) * 0.35

def splash():
    n = int(1.3 * SR); x = rng.standard_normal(n)
    return (bp(x, 400, 5000) * env(n, 0.005, 0.25) + lp(x, 700) * env(n, 0.01, 0.4) * 0.6) * 0.6

def rainn(d):
    n = int(d * SR); x = bp(rng.standard_normal(n), 1500, 9000)
    drops = (rng.random(n) < 0.004) * rng.standard_normal(n) * 3
    fade = np.minimum(1, np.arange(n) / (0.2 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.2 * SR))
    return (x * 0.08 + hp(drops, 3000) * 0.1) * fade

def coins():
    out = np.zeros(int(1.0 * SR))
    for k in range(6):
        d = ding(2200 + 300 * (k % 3)); i = int(k * 0.09 * SR)
        out[i:i + len(d)] += d[:len(out) - i] * 0.6
    return out

CUTS = [3.44, 5.72, 7.2, 13.92, 17.78, 19.7, 21.28, 24.36, 28.37, 32.16, 34.0, 36.56, 39.15, 47.8, 51.4, 54.5, 57.1, 59.49]
for c in CUTS: add(sfx, c - 0.18, whoosh(), 0.55)
add(sfx, 3.5, sizzle(2.2), 0.6)
add(sfx, 5.92, ding(1568), 1.0)
add(sfx, 10.4, whoosh(0.6), 0.4); add(sfx, 12.3, whoosh(0.5), 0.35)
add(sfx, 12.45, ding(990), 0.7)
add(sfx, 17.7, sizzle(1.9), 0.5)
add(sfx, 19.2, boing(), 1.0)
add(sfx, 19.7, sizzle(1.6), 0.9)
add(sfx, 22.64, thump(), 1.0)
add(sfx, 26.35, sizzle(2.0), 0.8)
add(sfx, 26.72, boing(), 1.0)
add(sfx, 30.96, pop(), 1.0); add(sfx, 30.98, sizzle(3.0), 1.1)
add(sfx, 32.75, thump(), 0.5); add(sfx, 32.8, sizzle(1.2), 0.7)
add(sfx, 34.0, rainn(2.56), 1.0)
add(sfx, 36.56, ding(1568), 0.8)
add(sfx, 38.12, thump(), 1.0)
for k in range(5): add(sfx, 44.0 + k * 0.12, ding(880 + 110 * k), 0.25)
add(sfx, 46.4, ding(1760), 0.5)
add(sfx, 48.0, whoosh(0.4), 0.5); add(sfx, 49.36, thump(), 1.0); add(sfx, 48.2, sizzle(3.0), 0.6)
add(sfx, 52.3, coins(), 0.9); add(sfx, 53.0, pop(), 1.0); add(sfx, 53.0, ding(2093), 0.6)
add(sfx, 58.36, pop(), 1.0); add(sfx, 58.36, thump(), 0.6)
add(sfx, 63.6, sizzle(1.8), 0.8); add(sfx, 64.08, boing(), 1.0)
add(sfx, 65.16, whoosh(0.7), 0.6); add(sfx, 65.9, splash(), 1.2)

# ---------------- music: light plucked loop, 104 bpm ----------------
def pluck(f, d=0.6, bright=0.5):
    n = int(d * SR); p = int(SR / f)
    buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * (0.994 + 0.005 * bright)
    return out * 0.3

mus = np.zeros(N)
beat = 60 / 104
notes = {'C': 261.63, 'D': 293.66, 'E': 329.63, 'F': 349.23, 'G': 392.0, 'A': 440.0, 'B': 493.88}
prog = [('C', 'E', 'G'), ('A', 'C', 'E'), ('F', 'A', 'C'), ('G', 'B', 'D')]
cache = {}
def pl(f, d):
    k = (round(f, 1), d)
    if k not in cache: cache[k] = pluck(f, d)
    return cache[k]
mel = ['E', 'G', 'C', 'G', 'A', 'C', 'E', 'C', 'F', 'A', 'C', 'A', 'G', 'B', 'D', 'B']
nb = int(END / beat) + 1
for b in range(nb):
    t = b * beat
    ch = prog[(b // 4) % 4]
    if b % 4 == 0:
        add(mus, t, pl(notes[ch[0]] / 4, 1.8), 0.9)        # bass
    if b % 2 == 1:
        add(mus, t, pl(notes[ch[0]] / 4 * 1.5, 0.6), 0.4)
    for half in (0, 1):
        f = notes[mel[(b * 2 + half) % 16 // 1 % 16]] if False else notes[mel[(b % 16)]]
        add(mus, t + half * beat / 2, pl(f * (2 if half else 1), 0.5), 0.35 if half == 0 else 0.18)
mus = lp(mus, 5000)

def norm(x, peak): return x / (np.abs(x).max() + 1e-9) * peak

sfx = norm(sfx, 0.5)
mus = norm(mus, 0.22)
# fade music in/out
k = np.arange(N) / SR
mus *= np.minimum(1, k / 0.8) * np.clip((END - k) / 1.5, 0, 1)

voice = None
if os.path.exists(os.path.join(EP, 'voice.wav')):
    sr, v = wavfile.read(os.path.join(EP, 'voice.wav'))
    v = v.astype(np.float64); v = v.mean(axis=1) if v.ndim > 1 else v
    v /= np.abs(v).max() + 1e-9
    voice = np.zeros(N); voice[:min(N, len(v))] = v[:N] * 0.8
    # duck music under voice
    e = np.abs(voice)
    e = lp(e, 4)
    duck = 1 - 0.55 * np.clip(e / (e.max() * 0.3 + 1e-9), 0, 1)
    mus *= duck
    sfx *= 1 - 0.25 * np.clip(e / (e.max() * 0.3 + 1e-9), 0, 1)

mix = mus + sfx + (voice if voice is not None else 0)
mix = norm(mix, 0.95)
wavfile.write(os.path.join(EP, 'out', 'mix.wav'), SR, (mix * 32767).astype(np.int16))
print('voice' if voice is not None else 'no voice', 'written')
