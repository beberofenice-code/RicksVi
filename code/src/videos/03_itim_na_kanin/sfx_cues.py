#!/usr/bin/env python3
"""SFX cue track for "Ang Itim na Kanin" (03_itim_na_kanin).
Real CC0 / CC BY recordings (Openverse, in public/03_itim_na_kanin/sfx_sources/, credits in CREDITS.md)
placed on exact real word timings (words.json + timeline.ts), ducked up to 5 dB under the narrator.
Writes public/03_itim_na_kanin/sfx.wav (48 kHz stereo, voice length) and prints measured levels vs voice."""
import json, os, random, re, subprocess, sys
import numpy as np

SR = 48000
ID = '03_itim_na_kanin'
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
        if q['s'] - p['e'] > 0.35:
            print(f"{p['e']:6.2f}-{q['s']:6.2f}  gap {q['s'] - p['e']:.2f}  after {p['w']!r}")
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

def place(name, t, peak=None, rms=None, sl=None, fade_in=0.005, fade_out=0.06, length=None, pan=0.0, rate=1.0, anchor='start', tag=''):
    x = load(name)
    if sl: x = x[int(sl[0] * SR): int((sl[0] + sl[1]) * SR)]
    if rate != 1.0:
        idx = np.arange(0, len(x) - 1, rate)
        x = np.stack([np.interp(idx, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1).astype(np.float32)
    if length:
        L = int(length * SR); xf = min(int(0.4 * SR), len(x) // 3); y = x.copy()
        while len(y) < L:
            r = np.linspace(0, 1, xf)[:, None]
            y[-xf:] = y[-xf:] * (1 - r) + x[:xf] * r
            y = np.concatenate([y, x[xf:]])
        x = y[:L]
    x = x.copy(); n = len(x)
    if peak is not None: x *= db(peak) / max(1e-6, np.abs(x).max())
    if rms is not None: x *= db(rms) / max(1e-6, np.sqrt((x ** 2).mean()))
    fi, fo = max(1, int(fade_in * SR)), max(1, int(fade_out * SR))
    x[:fi] *= np.linspace(0, 1, fi)[:, None]
    x[-fo:] *= np.linspace(1, 0, fo)[:, None]
    if pan: x[:, 0] *= min(1, 1 - pan); x[:, 1] *= min(1, 1 + pan)
    off = 0.0
    if anchor == 'peak':
        e = np.convolve(np.abs(x).max(1), np.ones(960) / 960, 'same')
        off = e.argmax() / SR
    s = int((t - off) * SR)
    if s < 0: x = x[-s:]; s = 0
    e = min(len(out), s + len(x)); out[s:e] += x[: e - s]
    log.append({'t': round(t, 2), 'sound': name, 'tag': tag, 'len': round(n / SR, 2), 'peak_db': peak, 'rms_db': rms})

random.seed(13)

# ---- 1. Ambience beds (20-28 dB under voice) ----
# Night forest crickets (lost -> house)
t = SHOT['lost'] + 0.2
while t < SHOT['hosts'] - 0.3:
    place('crickets.mp3', t, peak=-25 + random.uniform(-2, 1.5), pan=random.uniform(-0.6, 0.6), rate=random.uniform(0.94, 1.06), tag='crickets')
    t += random.uniform(0.65, 1.25)

# Eerie cold wind under lore & vanish
place('cold-wind.mp3', SHOT['lore'] - 0.2, rms=-37, length=SHOT['dawn'] - SHOT['lore'] + 0.4, fade_in=0.8, fade_out=0.8, tag='eerie wind')

# Morning birds under dawn & ending
place('morning-birds.mp3', SHOT['dawn'], rms=-38, length=END - SHOT['dawn'], fade_in=0.5, fade_out=0.8, tag='dawn birds')

# ---- 2. Story accents (7-14 dB under voice, anchored to exact narration words) ----
# Hook: plate hits floor
place('plate-break.mp3', T('hook', 'lupa') + 0.05, peak=-13, sl=(0.0, 1.2), anchor='peak', fade_out=0.25, tag='hook plate drop')
# Cut to dark forest
place('whoosh.mp3', SHOT['lost'], peak=-14, anchor='peak', fade_out=0.25, tag='cut to forest')
# Glowing house reveal
place('sparkle.mp3', T('house', 'maliwanag'), peak=-18, sl=(0.0, 1.5), fade_in=0.1, fade_out=0.5, tag='glowing house')
# Cut inside feast hall
place('whoosh.mp3', SHOT['hosts'], peak=-15, anchor='peak', fade_out=0.25, tag='cut inside')
# Black rice reveal ("kulay itim")
place('impact-bass-1.mp3', T('rice', 'itim'), peak=-12, anchor='peak', fade_out=0.35, tag='black rice reveal')
# Flashback transition to Lolo
place('whoosh.mp3', SHOT['warning'], peak=-15, rate=1.1, anchor='peak', fade_out=0.25, tag='flashback whoosh')
# Dalaketnon lore eerie hit
place('impact-bass-1.mp3', T('lore', 'habambuhay'), peak=-14, rate=0.9, anchor='peak', fade_out=0.4, tag='lore hit')
# Drop plate + scatter salt
place('plate-break.mp3', T('drop', 'ibinagsak') + 0.05, peak=-12, sl=(0.0, 1.2), anchor='peak', fade_out=0.25, tag='drop plate')
place('salt-scatter.mp3', T('drop', 'asin'), peak=-14, sl=(0.0, 1.4), fade_in=0.05, fade_out=0.3, tag='salt scatter')
# Vanish whoosh + cold wind swell
place('whoosh.mp3', T('vanish', 'naglaho'), peak=-11, rate=0.85, anchor='peak', fade_out=0.4, tag='house vanish')
# Dawn rooster crow
place('rooster-crowing.mp3', SHOT['dawn'] + 0.2, peak=-16, pan=-0.35, anchor='peak', fade_out=0.5, tag='dawn rooster')
# Ending reveal ("itim na lupa... uod")
place('impact-bass-1.mp3', T('ending', 'uod'), peak=-11, rate=0.85, anchor='peak', fade_out=0.5, tag='ending reveal hit')

# ---- 3. Duck under the narrator (up to 5 dB, 30 ms attack / 350 ms release) ----
VOICE = ROOT + f'/public/{ID}/voice.wav'
if os.path.exists(VOICE):
    v = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', VOICE, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32)
    env = np.abs(v)
    win = int(0.05 * SR)
    rms_v = np.sqrt(np.convolve(env ** 2, np.ones(win) / win, 'same') + 1e-12)
    speech = (rms_v > db(-32)).astype(np.float32)
    # smooth attack/release
    gain = np.ones(len(out), np.float32)
    cur = 1.0
    a_att = 1 - np.exp(-1 / (0.03 * SR))
    a_rel = 1 - np.exp(-1 / (0.35 * SR))
    for i in range(min(len(out), len(speech))):
        tgt = db(-5.0) if speech[i] > 0.5 else 1.0
        cur += (tgt - cur) * (a_att if tgt < cur else a_rel)
        gain[i] = cur
    out *= gain[:, None]
    # Report measured levels vs voice
    v_rms_db = 20 * np.log10(np.sqrt((v ** 2).mean()) + 1e-12)
    s_rms_db = 20 * np.log10(np.sqrt((out[:len(v)] ** 2).mean()) + 1e-12)
    print(f'Voice RMS: {v_rms_db:.1f} dBFS | SFX bed RMS: {s_rms_db:.1f} dBFS (diff: {v_rms_db - s_rms_db:.1f} dB)')

out = np.clip(out[:int(END * SR)], -0.95, 0.95)
sfx_path = ROOT + f'/public/{ID}/sfx.wav'
p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-acodec', 'pcm_s16le', sfx_path], stdin=subprocess.PIPE)
p.communicate(out.astype(np.float32).tobytes())
assert p.returncode == 0
open(os.path.dirname(__file__) + '/sfx_cues.json', 'w', encoding='utf-8').write(json.dumps(log, indent=2))
print(f'Wrote {sfx_path} ({len(log)} cues, {END:.2f}s)')
