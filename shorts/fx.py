"""Cairo overlays: captions, props and effects."""
import math, json, random, os, sys
import numpy as np
import cairocffi as cairo
from engine import W, H

def surface():
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    return s, cairo.Context(s)

def overlay(frame, s, alpha=1.0):
    s.flush()
    buf = np.ndarray((H, W, 4), np.uint8, s.get_data())
    a = buf[:, :, 3]
    ys, xs = np.nonzero(a)
    if len(xs) == 0: return
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    b = buf[y0:y1, x0:x1].astype(np.float32) * alpha
    roi = frame[y0:y1, x0:x1].astype(np.float32)
    k = 1.0 - b[:, :, 3:4] / 255.0
    frame[y0:y1, x0:x1] = np.clip(b[:, :, :3] + roi * k, 0, 255).astype(np.uint8)

def rgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))

# ---------------- captions ----------------
WORDS = json.load(open(os.environ.get('WORDS_JSON', os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])), 'words.json'))))
def _chunks():
    out, cur = [], []
    for i, w in enumerate(WORDS):
        cur.append(i)
        end = w['w'][-1] in '.,?!' or len(cur) >= 3 or (len(cur) >= 2 and len(w['w']) > 8)
        if end:
            out.append(cur); cur = []
    if cur: out.append(cur)
    return out
CHUNKS = _chunks()

def captions(ctx, t, y=1330):
    ch = None
    for c in CHUNKS:
        s = WORDS[c[0]]['s']; e = WORDS[c[-1]]['e']
        if s - 0.05 <= t < e + 0.02:
            ch = c
    if ch is None: return
    ctx.select_font_face('Poppins', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    size = 92
    ctx.set_font_size(size)
    words = [WORDS[i]['w'].upper().strip('.,?!') if not WORDS[i]['w'].startswith('2013') else '2013' for i in ch]
    words = [w.replace('FORTY-SIX', '46').replace('NINE', '9') if False else w for w in words]
    space = size * 0.28
    widths = [ctx.text_extents(w)[4] for w in words]
    total = sum(widths) + space * (len(words) - 1)
    scale = min(1.0, (W - 120) / total)
    # pop-in of the chunk
    age = t - WORDS[ch[0]]['s']
    pop = 1.0 + 0.12 * math.exp(-age * 18) * (age > 0)
    ctx.save()
    ctx.translate(W / 2, y)
    ctx.scale(scale * pop, scale * pop)
    x = -total / 2
    for i, w, wd in zip(ch, words, widths):
        active = WORDS[i]['s'] <= t
        ctx.move_to(x, 0)
        ctx.text_path(w)
        ctx.set_line_join(cairo.LINE_JOIN_ROUND)
        ctx.set_source_rgba(0, 0, 0, 1); ctx.set_line_width(16); ctx.stroke_preserve()
        if active and i == max(j for j in ch if WORDS[j]['s'] <= t):
            ctx.set_source_rgb(*rgb('#ffd23f'))
        else:
            ctx.set_source_rgb(1, 1, 1)
        ctx.fill()
        x += wd + space
    ctx.restore()

# ---------------- particles ----------------
def smoke(ctx, x, y, t, t0, n=14, spread=60, rise=260, size=40, grey=0.85, life=1.6, seed=1):
    if t < t0: return
    rnd = random.Random(seed)
    for i in range(n):
        birth = t0 + rnd.random() * 1.2 + i * 0.12
        age = (t - birth) % life if t >= birth else -1
        if age < 0: continue
        u = age / life
        px = x + rnd.uniform(-spread, spread) * (0.4 + u) + math.sin(age * 3 + i) * 12
        py = y - rise * u
        r = size * (0.5 + 1.6 * u)
        a = 0.35 * (1 - u) * min(1, age * 4)
        g = cairo.RadialGradient(px, py, 0, px, py, r)
        g.add_color_stop_rgba(0, grey, grey, grey, a)
        g.add_color_stop_rgba(1, grey, grey, grey, 0)
        ctx.set_source(g); ctx.arc(px, py, r, 0, 2 * math.pi); ctx.fill()

def beam(ctx, x_top, y_top, x_bot, y_bot, w_top, w_bot, a=0.35):
    g = cairo.LinearGradient(x_top, y_top, x_bot, y_bot)
    g.add_color_stop_rgba(0, 1, 0.97, 0.85, 0)
    g.add_color_stop_rgba(0.5, 1, 0.95, 0.8, a * 0.6)
    g.add_color_stop_rgba(1, 1, 0.93, 0.75, a)
    ctx.move_to(x_top - w_top / 2, y_top); ctx.line_to(x_top + w_top / 2, y_top)
    ctx.line_to(x_bot + w_bot / 2, y_bot); ctx.line_to(x_bot - w_bot / 2, y_bot); ctx.close_path()
    ctx.set_source(g); ctx.fill()

def rain(ctx, t, a=0.35):
    rnd = random.Random(7)
    ctx.set_line_width(2.2)
    for i in range(160):
        x0 = rnd.uniform(-200, W); sp = rnd.uniform(1600, 2300); ph = rnd.random()
        y = ((t * sp / H + ph) % 1.2) * H - 100
        x = x0 + y * 0.18
        ctx.set_source_rgba(0.85, 0.9, 1, a * rnd.uniform(0.4, 1))
        ctx.move_to(x, y); ctx.line_to(x + 9, y + 50); ctx.stroke()

def sweat(ctx, x, y, t, t0, s=1.0):
    if t < t0: return
    for i, (dx, dy) in enumerate([(-1, 0), (1, 0.3)]):
        age = (t - t0 - i * 0.25) % 0.9
        px, py = x + dx * 120 * s, y + dy * 40 * s + age * 160 * s
        ctx.set_source_rgba(0.6, 0.85, 1, 0.9 * (1 - age / 0.9))
        ctx.move_to(px, py - 26 * s)
        ctx.curve_to(px + 16 * s, py, px + 14 * s, py + 14 * s, px, py + 14 * s)
        ctx.curve_to(px - 14 * s, py + 14 * s, px - 16 * s, py, px, py - 26 * s)
        ctx.fill()

# ---------------- props ----------------
def egg(ctx, x, y, s, cook):
    """cook 0 = raw drop, 1 = fried. s = px scale"""
    if cook <= 0: return
    spread = min(1, cook * 1.6)
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s * 0.45)
    # white
    ctx.set_source_rgba(1, 1, 1, 0.95)
    rnd = random.Random(3)
    ctx.move_to(70 * spread, 0)
    for i in range(1, 13):
        a = i / 12 * 2 * math.pi
        r = (55 + rnd.uniform(-10, 18)) * spread
        ctx.line_to(math.cos(a) * r, math.sin(a) * r)
    ctx.close_path(); ctx.fill()
    # crispy edge
    if cook > 0.6:
        ctx.set_source_rgba(0.85, 0.6, 0.3, (cook - 0.6) * 1.5)
        ctx.set_line_width(5); ctx.arc(0, 0, 62 * spread, 0, 2 * math.pi); ctx.stroke()
    ctx.restore()
    ctx.save(); ctx.translate(x - 6 * s, y - 4 * s)
    g = cairo.RadialGradient(-6 * s, -8 * s, 2, 0, 0, 24 * s)
    g.add_color_stop_rgb(0, 1, 0.85, 0.35); g.add_color_stop_rgb(1, 0.98, 0.6, 0.05)
    ctx.set_source(g); ctx.arc(0, 0, 22 * s, 0, 2 * math.pi); ctx.fill()
    ctx.set_source_rgba(1, 1, 1, 0.7); ctx.arc(-8 * s, -8 * s, 5 * s, 0, 2 * math.pi); ctx.fill()
    ctx.restore()

def baguette(ctx, x, y, s, toast, rot=-0.15):
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot)
    c0 = np.array([0.93, 0.78, 0.5]); c1 = np.array([0.62, 0.36, 0.12])
    c = c0 + (c1 - c0) * toast
    g = cairo.LinearGradient(0, -40 * s, 0, 40 * s)
    g.add_color_stop_rgb(0, *[float(v) for v in (c * 1.1).clip(0, 1)]); g.add_color_stop_rgb(1, *[float(v) for v in c * 0.7])
    ctx.save(); ctx.scale(1, 0.22); ctx.arc(0, 0, 180 * s, 0, 2 * math.pi); ctx.restore()
    ctx.set_source(g); ctx.fill()
    ctx.set_source_rgba(*[float(v) for v in c * 0.55], 0.9); ctx.set_line_width(6 * s); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    for i in range(-2, 3):
        ctx.move_to(i * 60 * s - 22 * s, -14 * s); ctx.line_to(i * 60 * s + 22 * s, 8 * s); ctx.stroke()
    ctx.restore()

def magnifier(ctx, x, y, r, a=1.0):
    ctx.save()
    ctx.set_source_rgba(0.75, 0.9, 1.0, 0.18 * a); ctx.arc(x, y, r, 0, 2 * math.pi); ctx.fill()
    ctx.set_source_rgba(1, 1, 1, 0.35 * a); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.25, 0, 2 * math.pi); ctx.fill()
    ctx.set_line_width(r * 0.09); ctx.set_source_rgba(0.12, 0.12, 0.14, a); ctx.arc(x, y, r, 0, 2 * math.pi); ctx.stroke()
    ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.set_line_width(r * 0.16)
    ctx.set_source_rgba(0.32, 0.18, 0.1, a)
    ctx.move_to(x + r * 0.75, y + r * 0.75); ctx.line_to(x + r * 1.45, y + r * 1.45); ctx.stroke()
    ctx.restore()

def note(ctx, x, y, s, rot):
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s)
    ctx.rectangle(-70, -38, 140, 76); ctx.set_source_rgb(0.55, 0.72, 0.55); ctx.fill_preserve()
    ctx.set_source_rgb(0.25, 0.4, 0.25); ctx.set_line_width(4); ctx.stroke()
    ctx.select_font_face('Poppins', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(40); ctx.move_to(-22, 14); ctx.show_text('£'); ctx.restore()

def stamp(ctx, text, x, y, t, t0, size=170, color='#ffd23f'):
    if t < t0: return
    age = t - t0
    sc = 1 + 1.2 * math.exp(-age * 14)
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.08); ctx.scale(sc, sc)
    ctx.select_font_face('Poppins', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(size)
    e = ctx.text_extents(text)
    ctx.move_to(-e[4] / 2, e[3] / 2); ctx.text_path(text)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.set_source_rgb(0, 0, 0); ctx.set_line_width(22); ctx.stroke_preserve()
    ctx.set_source_rgb(*rgb(color)); ctx.fill()
    ctx.restore()

def glow_line(ctx, pts, prog, color=(1, 0.85, 0.2), width=10):
    """draw polyline progressively (prog 0..1) with a soft glow"""
    if prog <= 0: return
    seg = [(pts[i], pts[i + 1]) for i in range(len(pts) - 1)]
    lens = [math.dist(a, b) for a, b in seg]
    tot = sum(lens) * prog
    for lw, al in ((width * 3.5, 0.18), (width, 1.0)):
        ctx.set_line_width(lw); ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.set_line_join(cairo.LINE_JOIN_ROUND)
        ctx.set_source_rgba(*color, al)
        ctx.move_to(*pts[0]); acc = 0
        for (a, b), L in zip(seg, lens):
            if acc + L >= tot:
                u = (tot - acc) / L
                ctx.line_to(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); break
            ctx.line_to(*b); acc += L
        ctx.stroke()

def arrow_head(ctx, a, b, size=30, color=(1, 0.85, 0.2)):
    ang = math.atan2(b[1] - a[1], b[0] - a[0])
    ctx.set_source_rgb(*color)
    ctx.move_to(*b)
    ctx.line_to(b[0] - size * math.cos(ang - 0.45), b[1] - size * math.sin(ang - 0.45))
    ctx.line_to(b[0] - size * math.cos(ang + 0.45), b[1] - size * math.sin(ang + 0.45))
    ctx.close_path(); ctx.fill()

def splash(ctx, x, y, t, t0, s=1.0):
    if t < t0: return
    age = t - t0
    rnd = random.Random(11)
    for i in range(40):
        ang = rnd.uniform(-math.pi * 0.95, -math.pi * 0.05)
        v = rnd.uniform(500, 1300) * s
        px = x + math.cos(ang) * v * age
        py = y + math.sin(ang) * v * age + 1800 * age * age * s
        a = max(0, 1 - age / 1.3)
        ctx.set_source_rgba(0.85, 0.95, 1, 0.85 * a)
        ctx.arc(px, py, rnd.uniform(6, 16) * s, 0, 2 * math.pi); ctx.fill()
    ctx.set_source_rgba(1, 1, 1, max(0, 0.6 - age * 0.5)); ctx.set_line_width(8 * s)
    ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.3); ctx.arc(0, 0, 80 * s + age * 400 * s, 0, 2 * math.pi); ctx.restore(); ctx.stroke()
