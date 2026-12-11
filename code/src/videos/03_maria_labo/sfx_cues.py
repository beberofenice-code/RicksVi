#!/usr/bin/env python3
"""SFX track of "Maria Labo" (03_maria_labo). Real CC0 / CC BY recordings (Openverse, in
public/03_maria_labo/sfx_sources/, credits in CREDITS.md there) placed on story moments taken from the REAL word timings
(words.json + timeline.ts), ducked up to 5 dB under the narrator (if voice.wav exists).
Writes public/03_maria_labo/sfx.wav (48 kHz stereo, voice length) and sfx_cues.json beside this file.
usage (from the code folder):  python src/videos/03_maria_labo/sfx_cues.py [--gaps]
--gaps lists the pauses in the narration (good spots for a sound under a voice).
For your own story: copy this file, change ID, the sound files and the "story accents" block (T(shot, word) = time of a word)."""
import json, re, subprocess, sys, random
import numpy as np
SR = 48000
import os
ID = '03_maria_labo'
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..')).replace(os.sep, '/')
A = ROOT + f'/public/{ID}/sfx_sources/'
W = json.load(open(ROOT + f'/public/{ID}/words.json', encoding='utf-8'))
ts = open(ROOT + f'/src/videos/{ID}/timeline.ts', encoding='utf-8').read()
SHOT = json.loads(re.search(r'SHOT_REAL[^=]*= (\{.*?\});', ts).group(1))
END = float(re.search(r'END_REAL = ([0-9.]+)', ts).group(1))
order = sorted(SHOT, key=SHOT.get)
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())

def T(shot, word, n=1, edge='s'):
    a = SHOT[shot]; i = order.index(shot); b = SHOT[order[i + 1]] if i + 1 < len(order) else END
    hits = [w for w in W if a - 0.05 <= w['s'] < b and norm(w['w']) == norm(word)]
    if len(hits) < n: raise SystemExit(f'no word {word!r} #{n} in {shot}')
    return hits[n - 1][edge]

if '--gaps' in sys.argv:
    for p, q in zip(W, W[1:]):
        if q['s'] - p['e'] > 0.35: print(f"{p['e']:6.2f}-{q['s']:6.2f}  gap {q['s'] - p['e']:.2f}  after {p['w']!r}")
    sys.exit()

_cache = {}
def load(name):
    if name not in _cache:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', A + name, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
        _cache[name] = np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
    return _cache[name]
db = lambda x: 10 ** (x / 20)
out = np.zeros((int(END * SR) + SR, 2), np.float32)
log = []

def place(name, t, peak=None, rms=None, sl=None, fade_in=0.005, fade_out=0.05, length=None, pan=0.0, rate=1.0, anchor='start', tag=''):
    """put a slice of a recording at t (seconds). peak/rms: target dBFS of the slice. anchor 'peak' puts its loudest 20 ms on t."""
    x = load(name)
    if sl: x = x[int(sl[0] * SR): int((sl[0] + sl[1]) * SR)]
    if rate != 1.0:   # simple resample = pitch+speed (varies repeated takes)
        idx = np.arange(0, len(x) - 1, rate); x = np.stack([np.interp(idx, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1).astype(np.float32)
    if length:   # loop with crossfade up to length
        L = int(length * SR); xf = min(int(0.4 * SR), len(x) // 3); y = x.copy()
        while len(y) < L:
            r = np.linspace(0, 1, xf)[:, None]; y[-xf:] = y[-xf:] * (1 - r) + x[:xf] * r; y = np.concatenate([y, x[xf:]])
        x = y[:L]
    x = x.copy(); n = len(x)
    trim = TRIM.get(tag, 0)
    if peak is not None: peak += (ACC if tag != 'crickets' else 6) + trim
    if rms is not None: rms += AMB + trim
    if peak is not None: x *= db(peak) / max(1e-6, np.abs(x).max())
    if rms is not None: x *= db(rms) / max(1e-6, np.sqrt((x ** 2).mean()))
    fi, fo = max(1, int(fade_in * SR)), max(1, int(fade_out * SR))
    x[:fi] *= np.linspace(0, 1, fi)[:, None]; x[-fo:] *= np.linspace(1, 0, fo)[:, None]
    if pan: x[:, 0] *= min(1, 1 - pan); x[:, 1] *= min(1, 1 + pan)
    off = 0.0
    if anchor == 'peak':
        e = np.convolve(np.abs(x).max(1), np.ones(960) / 960, 'same'); off = e.argmax() / SR
    s = int((t - off) * SR)
    if s < 0: x = x[-s:]; s = 0
    e = min(len(out), s + len(x)); out[s:e] += x[: e - s]
    log.append({'t': round(t, 2), 'sound': name, 'tag': tag, 'len': round(n / SR, 2), 'peak_db': peak, 'rms_db': rms})

ACC, AMB = 11, 6
# round 2: per-cue trims from the measured level against the voice (target: accents 7-14 dB under, beds 20-28 under)
TRIM = {'heart walang': -5, 'heart naintindihan': -5, 'heart isa': -1, 'flash hit': -4, 'swing': -4, 'grab bolo': -3, 'taga hit': -2,
        'end heart': -2, 'silhouette hit': -3, 'door creak': 6, 'steps in': 5, 'lid lifts': 5, 'arrow 1': 9, 'arrow 2': 7,
        'to day map': 3, 'dark howl': 2, 'far howl': 2, 'pot bubbling': -2}
random.seed(3)
NIGHT = [('hook', 'abroad'), ('change', 'neighbors'), ('night', 'twist'), ('end', None)]
HUT = ('change', 'smell', 'kids', 'pot', 'bolo')
QUIET = (T('kids', 'walang'), SHOT['pot'] + 0.2)   # crickets drop out: "Walang sumagot."
def span(a, b): return SHOT[a], (SHOT[b] if b else END)
# ---- ambience ----
for a, b in NIGHT:
    t0, t1 = span(a, b); t = t0 + 0.15
    while t < t1 - 0.2:
        cur = max(k for k in order if SHOT[k] <= t)
        if not (QUIET[0] <= t < QUIET[1]):
            pk = (-31 if cur in HUT else -25) + random.uniform(-3, 2)
            place('crickets.mp3', t, peak=pk, pan=random.uniform(-0.6, 0.6), rate=random.uniform(0.94, 1.06), tag='crickets')
        t += random.uniform(1.0, 1.8) if cur in HUT else random.uniform(0.55, 1.1)
t0 = T('return', 'pero'); t = t0   # dusk: a few crickets start as she turns "iba"
while t < SHOT['change'] - 0.3:
    place('crickets.mp3', t, peak=-30 + random.uniform(-3, 1), pan=random.uniform(-0.6, 0.6), rate=random.uniform(0.94, 1.06), tag='crickets'); t += random.uniform(0.9, 1.5)
place('boiling-pot.mp3', SHOT['smell'], rms=-40, length=SHOT['pot'] - SHOT['smell'], fade_in=0.6, fade_out=0.3, tag='pot bubbling')
place('boiling-pot.mp3', SHOT['pot'], rms=-35, sl=(4.0, 9.0), length=SHOT['flee'] - SHOT['pot'], fade_in=0.2, fade_out=0.25, tag='pot bubbling near')
place('cold-wind.mp3', SHOT['flee'], rms=-40, length=SHOT['twist'] - SHOT['flee'] + 0.3, fade_in=0.6, fade_out=0.6, tag='cold wind')
place('cold-wind.mp3', SHOT['end'], rms=-42, sl=(2.0, 6.0), length=END - SHOT['end'], fade_in=0.8, fade_out=0.6, tag='cold wind end')

# ---- story accents ----
place('dog-howl.mp3', T('hook', 'alam') + 0.1, peak=-24, sl=(0.8, 3.0), fade_out=0.6, pan=0.4, tag='hook howl')
place('rooster-crowing.mp3', SHOT['abroad'] - 0.05, peak=-26, fade_out=0.6, pan=-0.3, tag='abroad morning')
place('page-turn.mp3', T('abroad', 'nagabroad') - 2 / 30, peak=-21, anchor='peak', tag='ticket')
place('heartbeat.mp3', T('return', 'iba'), peak=-24, sl=(0.0, 0.7), fade_out=0.15, tag='iba thump')
place('dog-howl.mp3', SHOT['night'] + 0.1, peak=-27, sl=(1.2, 2.6), fade_out=0.8, pan=-0.5, tag='night howl')
place('door-creak.mp3', SHOT['smell'] - 0.25, peak=-21, fade_out=0.2, tag='door creak')
place('footsteps-wood.mp3', SHOT['smell'] + 0.1, peak=-24, sl=(1.3, 1.05), fade_out=0.15, tag='steps in')
place('heartbeat.mp3', T('kids', 'isa'), peak=-22, sl=(0.0, 1.6), fade_out=0.2, tag='heart isa')
place('heartbeat.mp3', T('kids', 'walang') - 0.1, peak=-19, sl=(1.7, 1.75), fade_out=0.3, tag='heart walang')
place('pot-lid.mp3', T('pot', 'kaldero') - 0.05, peak=-19, sl=(1.2, 0.9), anchor='peak', fade_out=0.25, tag='lid lifts')
place('heartbeat.mp3', T('pot', 'naintindihan'), peak=-18, sl=(0.0, 1.6), fade_out=0.3, tag='heart naintindihan')
place('whoosh.mp3', T('bolo', 'itak'), peak=-26, sl=(0.0, 0.9), fade_out=0.2, tag='grab bolo')
place('whoosh.mp3', T('bolo', 'tinaga') + 0.06, peak=-20, rate=1.25, anchor='peak', fade_out=0.25, tag='swing')
place('impact-bass-1.mp3', T('bolo', 'tinaga') + 0.08, peak=-15, tag='flash hit')
place('whoosh.mp3', SHOT['flee'] + 0.05, peak=-22, anchor='peak', fade_out=0.3, tag='jump window')
place('dog-howl.mp3', T('flee', 'dilim'), peak=-25, sl=(1.0, 3.0), fade_out=0.8, pan=0.5, tag='dark howl')
place('impact-bass-1.mp3', T('name', 'taga'), peak=-19, tag='taga hit')
place('dog-howl.mp3', T('sightings', 'peklat') - 0.2, peak=-27, sl=(1.4, 2.6), fade_out=0.8, pan=-0.6, tag='far howl')
place('whoosh.mp3', SHOT['twist'] + 0.05, peak=-25, anchor='peak', fade_out=0.3, tag='to day map')
place('page-turn.mp3', T('twist', 'tagacapiz') - 2 / 30, peak=-21, anchor='peak', tag='arrow 1')
place('page-turn.mp3', T('twist', 'tagadavao') - 2 / 30, peak=-21, rate=1.1, anchor='peak', tag='arrow 2')
place('heartbeat.mp3', T('end', 'at') - 0.2, peak=-21, sl=(0.0, 0.7), fade_out=0.15, tag='end heart')
place('impact-bass-1.mp3', T('end', 'nakakatakot') + 2 / 30, peak=-16, tag='silhouette hit')

# ---- duck under the narrator (up to 5 dB, 30 ms attack / 350 ms release) ----
VOICE = ROOT + f'/public/{ID}/voice.wav'
if not os.path.exists(VOICE): print('no voice.wav yet: SFX not ducked (make the voice first for the real mix)')
else:
  raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', VOICE, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
  v = np.frombuffer(raw, np.float32); hop = 480
  rms = np.array([np.sqrt((v[i:i + hop] ** 2).mean() + 1e-12) for i in range(0, len(v), hop)])
  active = (20 * np.log10(rms) > -40).astype(float); g = np.ones_like(active); cur = 1.0
  for i, a in enumerate(active):
      tgt = db(-5) if a else 1.0; k = 0.28 if tgt < cur else 0.028; cur += (tgt - cur) * k; g[i] = cur
  gain = np.interp(np.arange(len(out)), np.arange(len(g)) * hop, g, right=1.0).astype(np.float32)
  out *= gain[:, None]
out = out[: int(round(END * SR))]
pk = np.abs(out).max()
if pk > db(-3): out *= db(-3) / pk
pcm = (np.clip(out, -1, 1) * 32767).astype('<i2').tobytes()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ac', '2', '-ar', str(SR), '-i', '-', ROOT + f'/public/{ID}/sfx.wav'], input=pcm, check=True)
json.dump(log, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sfx_cues.json'), 'w'), indent=1)
print('cues', len(log), '(crickets', sum(1 for c in log if c['tag'] == 'crickets'), ') peak', round(20 * np.log10(np.abs(out).max()), 1), 'dBFS  len', round(len(out) / SR, 2))
