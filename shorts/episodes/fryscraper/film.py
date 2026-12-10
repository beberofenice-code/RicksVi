"""The Fryscraper — shot list and renderer."""
import math, sys, os, subprocess, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(os.path.dirname(HERE)))
import numpy as np, cv2
from engine import *
import fx

P = os.path.join(HERE, 'plates') + '/'
END = 67.5
WARM = grade_mat(warm=0.6, bright=1.0, sat=1.0)
SUN = grade_mat(warm=0.9, bright=1.05, sat=1.02)
GREY = grade_mat(warm=-0.6, bright=0.78, sat=0.75)
SHADE = grade_mat(warm=0.2, bright=0.9, sat=0.95)

def shake(t, t0, amp=22, dur=0.25):
    if t < t0 or t > t0 + dur: return 0, 0
    f = int((t - t0) * 30)
    d = math.exp(-(t - t0) / dur * 3) * amp
    return d * (1 if f % 2 else -1), d * 0.6 * (-1 if f % 2 else 1)

def cam(path, t, keys, shk=(0, 0)):
    cx, cy, z = ease_keys(t, keys)
    return plate(path, cx + shk[0] / z, cy + shk[1] / z, z)

def put(M, wx, wy):
    return to_screen(M, wx, wy)

def Z(M): return math.hypot(M[0, 0], M[1, 0])

def flash(frame, t, t0, dur=0.22, strength=1.0):
    if t0 <= t < t0 + dur:
        a = (1 - (t - t0) / dur) * strength
        frame[:] = np.clip(frame.astype(np.float32) * (1 - a) + 255 * a, 0, 255).astype(np.uint8)

def blink(t, seed=0):
    return False

# --------------------------------------------------------------------------
def s1(t):   # 0 - 3.44  tower establishing
    f, M = cam(P + 'A_tower_up.jpg', t, [(0, (960, 640, 1.72)), (3.44, (985, 575, 2.05))])
    x, y = put(M, 992, 600)
    glow(f, x, y, 160 * Z(M) / 1.7, 0.55 + 0.25 * math.sin(t * 7), (210, 245, 255))
    shimmer(f, t, 1500, 1920, 3)
    return f, 0.3

def s2(t):   # 3.44 - 5.72  car under the ray
    f, M = cam(P + 'B_street_car.jpg', t, [(3.44, (1180, 600, 1.8)), (5.72, (1170, 590, 2.15))], shake(t, 4.72, 14))
    s, c = fx.surface()
    x, y = put(M, 1180, 520)
    fx.beam(c, x - 250, -50, x, y + 60, 420, 160, 0.4)
    fx.smoke(c, x - 60, y - 10, t, 3.6, n=12, spread=70, rise=420, size=60, seed=2)
    fx.smoke(c, *put(M, 1000, 560), t, 3.9, n=8, spread=40, rise=300, size=50, seed=5)
    fx.overlay(f, s)
    glow(f, x, y, 140, 0.6 + 0.2 * math.sin(t * 9), (200, 240, 255))
    return f, 0.4

def s3(t):   # 5.72 - 7.2  sunshine
    f, M = cam(P + 'G_sunny.jpg', t, [(5.72, (1080, 520, 1.7)), (7.2, (1080, 360, 2.35))])
    x, y = put(M, 1080, 260)
    glow(f, x, y, 260, 0.8 + 0.2 * math.sin(t * 5), (220, 250, 255))
    shimmer(f, t, 1300, 1920, 4)
    flash(f, t, 5.92, 0.25)
    return f, 0.5

def s4(t):   # 7.2 - 13.92  the tower, curved like a spoon
    f, M = cam(P + 'H_tower_side.jpg', t, [(7.2, (760, 600, 1.72)), (9.9, (770, 620, 1.8)),
                                           (10.4, (720, 900, 2.3)), (11.6, (720, 330, 2.3)),
                                           (12.3, (760, 600, 1.7)), (13.92, (770, 610, 1.76))])
    if t > 12.4:
        s, c = fx.surface()
        pts = [put(M, x, y) for x, y in [(690, 250), (655, 420), (650, 600), (680, 790), (760, 960)]]
        fx.glow_line(c, pts, (t - 12.45) / 0.6, (1, 0.85, 0.25), 12)
        # spoon handle
        if t > 12.9:
            hp = [put(M, 760, 960), put(M, 900, 1080), put(M, 1040, 1130)]
            fx.glow_line(c, hp, (t - 12.9) / 0.4, (1, 0.85, 0.25), 12)
        fx.overlay(f, s)
    return f, 0.2

def s5(t):   # 13.92 - 17.78  parks and leaves
    f, M = cam(P + 'B_street_car.jpg', t, [(13.92, (980, 650, 1.72)), (17.78, (1040, 650, 1.82))])
    z = Z(M)
    # Alfie walks away left from the driver door
    wx = ease_keys(t, [(14.4, 1150), (17.3, 640)])
    lg, ar, bob = walk(t)
    if t < 14.4:
        x, y = put(M, 1150, 960)
        draw_char(f, 'alfie', x, y, 640 * z, 'tq', expr='joy', grade=WARM, arms=(0, 10))
    else:
        x, y = put(M, wx, 960)
        draw_char(f, 'alfie', x, y, 640 * z, 'side', flip=True, legs=lg, arms=ar[:1], bob=bob, grade=WARM)
    # an hour passes: the beam brightens
    k = smooth((t - 16.6) / 1.1)
    s, c = fx.surface()
    cx, cy = put(M, 1180, 520)
    fx.beam(c, cx - 250, -50, cx, cy + 60, 420, 180, 0.15 + 0.35 * k)
    fx.overlay(f, s)
    if k > 0: glow(f, cx, cy, 150, 0.7 * k, (200, 240, 255))
    return f, 0.25

def s6(t):   # 17.78 - 19.7  comes back
    f, M = cam(P + 'B_street_car.jpg', t, [(17.78, (1060, 640, 1.85)), (19.7, (1110, 600, 2.15))])
    z = Z(M)
    s, c = fx.surface()
    cx, cy = put(M, 1180, 520)
    fx.beam(c, cx - 250, -50, cx, cy + 60, 420, 180, 0.5)
    fx.smoke(c, cx - 40, cy, t, 17.6, n=12, spread=60, rise=380, size=55, seed=8)
    fx.overlay(f, s)
    glow(f, cx, cy, 150, 0.7, (200, 240, 255))
    wx = ease_keys(t, [(17.78, 640), (18.9, 1020)])
    x, y = put(M, wx, 960)
    if t < 18.9:
        lg, ar, bob = walk(t)
        draw_char(f, 'alfie', x, y, 640 * z, 'side', legs=lg, arms=ar[:1], bob=bob, grade=WARM)
    else:
        e = 'neutral' if t < 19.2 else 'surprise'
        hop = 40 * math.exp(-(t - 19.2) * 10) * z if t > 19.2 else 0
        draw_char(f, 'alfie', x, y, 640 * z, 'front', expr=e, grade=WARM, hop=hop,
                  arms=(0, 0) if t < 19.2 else (30, 30))
    return f, 0.3

def s7(t):   # 19.7 - 21.28  the mirror melts
    f, M = cam(P + 'C_mirror.jpg', t, [(19.7, (1060, 600, 1.9)), (21.28, (1060, 650, 2.35))])
    # drip warp
    k = smooth((t - 19.75) / 1.4)
    x, y = put(M, 1060, 560)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dx = (xx - x) / 520.0; dy = (yy - y) / 420.0
    m = np.exp(-(dx * dx + dy * dy) * 1.2)
    drip = (np.sin(xx * 0.035) * 0.5 + 0.8) * m * 170 * k * np.clip((yy - y + 300) / 600, 0, 1)
    f = cv2.remap(f, xx, yy - drip.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    s, c = fx.surface()
    fx.smoke(c, x, y - 150, t, 19.7, n=16, spread=140, rise=600, size=70, seed=3)
    fx.overlay(f, s)
    glow(f, x - 50, y - 120, 200, 0.6 + 0.3 * k, (200, 240, 255))
    return f, 0.5

def s8(t):   # 21.28 - 24.36  panels warped, badge drooped
    f, M = cam(P + 'B_street_car.jpg', t, [(21.28, (1180, 600, 2.4)), (24.36, (1190, 610, 2.75))], shake(t, 22.64, 18))
    shimmer(f, t, 300, 1300, 7)
    s, c = fx.surface()
    cx, cy = put(M, 1180, 520)
    fx.smoke(c, cx, cy, t, 21.0, n=14, spread=90, rise=500, size=70, seed=4)
    fx.overlay(f, s)
    glow(f, cx, cy, 180, 0.75, (200, 240, 255))
    e = 'fear' if t < 22.64 else 'cry'
    draw_char(f, 'alfie', 340, 2350, 2300, 'front', expr=e, grade=WARM,
              arms=(150, 150) if t < 22.64 else (165, 165), head=-3 + 3 * math.sin(t * 8))
    return f, 0.35

def s9(t):   # 24.36 - 28.37  barber's mat
    f, M = cam(P + 'D_barber.jpg', t, [(24.36, (1020, 700, 1.75)), (28.37, (1020, 760, 2.0))], shake(t, 26.72, 16))
    z = Z(M)
    x, y = put(M, 1020, 870)
    e = 'neutral' if t < 26.4 else ('surprise' if t < 27.36 else 'angry')
    hop = 0
    if 26.72 < t < 27.4: hop = abs(math.sin((t - 26.72) * 10)) * 90 * z
    draw_char(f, 'marlowe', x - 150 * z, y, 560 * z, 'front', expr=e, grade=SHADE, hop=hop,
              arms=(0, 0) if t < 26.4 else (60, 60))
    s, c = fx.surface()
    mx, my = put(M, 1020, 900)
    if t > 26.3:
        fx.smoke(c, mx, my, t, 26.3, n=16, spread=50, rise=520, size=45, grey=0.75, seed=6)
    fx.overlay(f, s)
    if t > 26.3: glow(f, mx, my, 70, 0.6 + 0.3 * math.sin(t * 12), (120, 200, 255))
    return f, 0.3

def s10(t):  # 28.37 - 32.16  egg on the pavement
    f, M = cam(P + 'E_pavement.jpg', t, [(28.37, (980, 680, 1.72)), (32.16, (1020, 740, 1.95))])
    z = Z(M)
    shimmer(f, t, 800, 1700, 3)
    x, y = put(M, 800, 1080)
    e = 'smug' if t < 30.4 else 'joy'
    draw_char(f, 'digby', x, y, 760 * z, 'tq', expr=e, grade=SUN, arms=(0, 35 if t > 30.5 else 0))
    s, c = fx.surface()
    ex, ey = put(M, 1020, 780)
    cook = clamp((t - 30.96) / 0.9)
    fx.egg(c, ex, ey, 2.4 * z / 1.7, cook)
    if t > 31.1: fx.smoke(c, ex, ey - 10, t, 31.1, n=10, spread=60, rise=260, size=30, grey=0.95, seed=9)
    fx.overlay(f, s)
    return f, 0.4

def s11(t):  # 32.16 - 34.0  toasted baguette
    f, M = cam(P + 'E_pavement.jpg', t, [(32.16, (1040, 760, 2.3)), (34.0, (1050, 780, 2.5))])
    z = Z(M)
    shimmer(f, t, 900, 1700, 3)
    s, c = fx.surface()
    ex, ey = put(M, 1020, 780)
    fx.egg(c, ex, ey, 2.4 * z / 1.7, 1.0)
    bx, by = put(M, 1060, 860)
    if t > 32.5:
        drop = smooth((t - 32.5) / 0.25)
        fx.baguette(c, bx, by - (1 - drop) * 400, 1.2 * z / 1.7, clamp((t - 32.7) / 1.0))
        fx.smoke(c, bx, by, t, 32.9, n=10, spread=140, rise=280, size=35, grey=0.95, seed=10)
    fx.overlay(f, s)
    e = 'surprise' if t < 33.12 else 'love'
    draw_char(f, 'barnaby', 800, 2250, 1900, 'front', expr=e, grade=SUN, arms=(25, 25))
    return f, 0.4

def s12(t):  # 34.0 - 36.56  luckily cloudy
    f, M = cam(P + 'F_cloudy.jpg', t, [(34.0, (820, 560, 1.7)), (36.56, (860, 560, 1.82))])
    s, c = fx.surface(); fx.rain(c, t); fx.overlay(f, s)
    draw_char(f, 'digby', 760, 2380, 2100, 'front', expr='bored', grade=GREY, head=-4)
    return f, 0.2

def s13(t):  # 36.56 - 39.15  unluckily it wasn't
    f, M = cam(P + 'G_sunny.jpg', t, [(36.56, (1080, 450, 2.0)), (39.15, (1080, 380, 2.4))], shake(t, 38.12, 20))
    x, y = put(M, 1080, 260)
    glow(f, x, y, 300, 0.9 + 0.2 * math.sin(t * 6), (220, 250, 255))
    shimmer(f, t, 600, 1920, 5)
    flash(f, t, 36.56, 0.18, 0.8)
    e = 'surprise' if t < 38.12 else 'fear'
    draw_char(f, 'digby', 760, 2380, 2100, 'front', expr=e, grade=SUN, arms=(0, 0) if t < 38.12 else (40, 40))
    s, c = fx.surface(); fx.sweat(c, 760, 1000, t, 38.2, 1.4); fx.overlay(f, s)
    return f, 0.5

def s14(t):  # 39.15 - 47.8  how it works
    f, M = cam(P + 'H_tower_side.jpg', t, [(39.15, (800, 640, 1.7)), (47.8, (820, 660, 1.78))])
    f = cv2.addWeighted(f, 0.82, np.zeros_like(f), 0, 0)
    s, c = fx.surface()
    arc = [(700, 250), (660, 420), (652, 600), (680, 790), (760, 960)]
    pts = [put(M, *p) for p in arc]
    fx.glow_line(c, pts, (t - 40.6) / 1.6, (0.3, 0.85, 1.0), 12)
    focal = put(M, 1110, 1065)
    sun = (W + 60, -60)
    if t > 43.9:
        k = (t - 44.0) / 1.0
        for i, p in enumerate(arc):
            hp = put(M, *p)
            u = clamp(k - i * 0.12)
            fx.glow_line(c, [sun, hp], u, (1, 0.85, 0.2), 6)
            u2 = clamp((t - 45.4 - i * 0.1) / 0.9)
            fx.glow_line(c, [hp, focal], u2, (1, 0.55, 0.15), 6)
    if t > 46.4:
        g = 0.5 + 0.5 * math.sin((t - 46.4) * 10)
        c.set_source_rgba(1, 0.9, 0.5, 0.5 + 0.3 * g); c.arc(*focal, 30 + 10 * g, 0, 2 * math.pi); c.fill()
    fx.overlay(f, s)
    if t > 46.4: glow(f, *focal, 120, 0.9, (150, 230, 255))
    e = 'determined' if t < 44 else ('smug' if t < 46.4 else 'surprise')
    raise_ = ease_keys(t, [(40.4, 0), (40.9, 120), (43.6, 120), (44.0, 60)])
    draw_char(f, 'juniper', 270, 2080, 1400, 'front', expr=e, grade=WARM, arms=(raise_ * 0.2, raise_))
    return f, 0.25

def s15(t):  # 47.8 - 51.4  giant magnifying glass
    f, M = cam(P + 'E_pavement.jpg', t, [(47.8, (1000, 640, 1.72)), (51.4, (1010, 660, 1.85))], shake(t, 49.36, 20))
    shimmer(f, t, 900, 1700, 4)
    z = Z(M)
    r = ease_keys(t, [(47.9, 0), (48.3, 230), (49.3, 230), (49.7, 470)])
    lx, ly = 540, 560 if t < 49.3 else ease_keys(t, [(49.3, 560), (49.7, 520)])
    hx, hy = put(M, 1020, 780)
    s, c = fx.surface()
    if r > 5:
        fx.beam(c, lx, ly, hx, hy, r * 1.8, 30, 0.45)
        fx.magnifier(c, lx, ly, r)
        fx.smoke(c, hx, hy, t, 48.2, n=12, spread=40, rise=300, size=40, grey=0.9, seed=12)
    fx.overlay(f, s)
    if r > 5: glow(f, hx, hy, 80 + r * 0.2, 0.9, (150, 230, 255))
    draw_char(f, 'juniper', 860, 2150, 1300, 'front', expr='smug' if t < 49.36 else 'laugh', grade=SUN, arms=(10, 10))
    return f, 0.4

def s16(t):  # 51.4 - 54.5  the developers pay
    f, M = cam(P + 'B_street_car.jpg', t, [(51.4, (1070, 640, 1.8)), (54.5, (1080, 640, 1.88))])
    z = Z(M)
    ox, oy = put(M, 900, 990); ax, ay = put(M, 1230, 990)
    draw_char(f, 'oswin', ox, oy, 640 * z, 'tq', expr='embarrassed' if t < 52.3 else 'sad', grade=WARM, arms=(0, 50 if t > 52.1 else 0))
    draw_char(f, 'alfie', ax, ay, 640 * z, 'tq', flip=True, expr='sad' if t < 53.0 else 'joy', grade=WARM,
              arms=(0, 0) if t < 53.0 else (0, 70), hop=(abs(math.sin((t - 53.0) * 9)) * 50 * z if 53.0 < t < 53.7 else 0))
    s, c = fx.surface()
    if t > 52.3:
        rnd = random.Random(4)
        for i in range(9):
            st = 52.3 + i * 0.12
            if t < st: continue
            u = clamp((t - st) / 0.7)
            x = lerp(ox + 120, ax - 60, u) + rnd.uniform(-60, 60)
            y = lerp(oy - 520 * z / 1.85, ay - 560 * z / 1.85, u) - math.sin(u * math.pi) * 260 + rnd.uniform(-40, 40)
            fx.note(c, x, y, 1.0, (t - st) * 6 + i)
    fx.stamp(c, '£946', W / 2, 620, t, 53.0)
    fx.overlay(f, s)
    return f, 0.3

def s17(t):  # 54.5 - 57.1  the sunshade
    f, M = cam(P + 'I_sunshade.jpg', t, [(54.5, (760, 600, 1.75)), (57.1, (1250, 520, 1.95))])
    x, y = put(M, 1000, 300)
    glow(f, x, y, 120, 0.25 + 0.2 * math.sin(t * 4), (220, 250, 255))
    return f, 0.2

def s18(t):  # 57.1 - 59.49  the Fryscraper
    f, M = cam(P + 'A_tower_up.jpg', t, [(57.1, (960, 560, 1.75)), (59.49, (975, 540, 2.0))], shake(t, 58.36, 16))
    x, y = put(M, 992, 600)
    glow(f, x, y, 200, 0.8 + 0.2 * math.sin(t * 7), (210, 245, 255))
    shimmer(f, t, 1300, 1920, 4)
    draw_char(f, 'digby', 300, 2250, 1650, 'front', expr='laugh' if t > 58.3 else 'smug', grade=SUN, arms=(15, 15), head=4 * math.sin(t * 14) * (t > 58.3))
    draw_char(f, 'barnaby', 800, 2230, 1500, 'front', expr='laugh' if t > 58.4 else 'joy', grade=SUN, arms=(30, 30), head=-4 * math.sin(t * 13) * (t > 58.4))
    s, c = fx.surface(); fx.stamp(c, 'FRYSCRAPER', W / 2, 560, t, 58.36, size=130, color='#ff8a3d'); fx.overlay(f, s)
    return f, 0.5

def s19(t):  # 59.49 - 67.5  Las Vegas
    f, M = cam(P + 'J_vegas.jpg', t, [(59.49, (930, 520, 1.7)), (61.4, (930, 520, 1.72)), (62.6, (1170, 760, 1.95)),
                                      (65.0, (1180, 760, 2.05)), (65.9, (1000, 780, 1.9)), (67.5, (990, 770, 1.92))],
             shake(t, 64.08, 18))
    z = Z(M)
    shimmer(f, t, 900, 1920, 4)
    # Alfie by the lounger, then dives for the pool
    base = (1240, 1110)
    if t < 65.16:
        x, y = put(M, *base)
        e = 'neutral' if t < 61.2 else ('confused' if t < 63.6 else ('fear' if t < 64.08 else 'surprise'))
        draw_char(f, 'alfie', x, y, 600 * z, 'tq', flip=True, expr=e, grade=SUN,
                  arms=(0, 0) if t < 63.6 else (60, 60), hop=(abs(math.sin((t - 64.08) * 11)) * 50 * z if t > 64.08 else 0))
        hx, hy = x, y - 520 * z * 0.9 * 600 / 640
    else:
        u = clamp((t - 65.16) / 0.75)
        wx = lerp(base[0], 820, u); wy = lerp(base[1], 1010, u) - math.sin(u * math.pi) * 260
        x, y = put(M, wx, wy)
        if u < 1:
            draw_char(f, 'alfie', x, y, 600 * z, 'side', flip=True, expr='surprise', grade=SUN,
                      lean=-35 * u, legs=(25, -25), arms=(-150,), shadow=0)
        hx, hy = x, y - 400 * z
    s, c = fx.surface()
    if t > 63.5:
        fx.smoke(c, hx, hy, t, 63.6, n=12, spread=40, rise=300, size=40, grey=0.8, seed=14)
    sx, sy = put(M, 820, 1010)
    fx.splash(c, sx, sy, t, 65.9, 1.2)
    fx.overlay(f, s)
    if 63.5 < t < 65.4: glow(f, hx, hy, 140, 0.8, (180, 240, 255))
    if t > 67.0:
        f = cv2.addWeighted(f, 1 - (t - 67.0) / 0.5, np.zeros_like(f), 0, 0)
    return f, 0.45

SHOTS = [(0, 3.44, s1), (3.44, 5.72, s2), (5.72, 7.2, s3), (7.2, 13.92, s4), (13.92, 17.78, s5),
         (17.78, 19.7, s6), (19.7, 21.28, s7), (21.28, 24.36, s8), (24.36, 28.37, s9), (28.37, 32.16, s10),
         (32.16, 34.0, s11), (34.0, 36.56, s12), (36.56, 39.15, s13), (39.15, 47.8, s14), (47.8, 51.4, s15),
         (51.4, 54.5, s16), (54.5, 57.1, s17), (57.1, 59.49, s18), (59.49, END, s19)]

def frame_at(t, caps=True):
    for a, b, fn in SHOTS:
        if a <= t < b:
            f, warm = fn(t)
            f = finish(f, warmth=warm)
            if caps:
                s, c = fx.surface(); fx.captions(c, t); fx.overlay(f, s)
            return f
    return np.zeros((H, W, 3), np.uint8)

def render_shot(i, out_dir):
    a, b, fn = SHOTS[i]
    f0, f1 = round(a * FPS), round(b * FPS)
    tmp = f'{out_dir}/shot{i:02d}.tmp.mp4'
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}',
                          '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18',
                          '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
    for fi in range(f0, f1):
        p.stdin.write(frame_at(fi / FPS).tobytes())
    p.stdin.close()
    if p.wait() == 0:
        os.replace(tmp, f'{out_dir}/shot{i:02d}.mp4')

if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills':
        os.makedirs(os.path.join(HERE, 'stills'), exist_ok=True)
        for tt in sys.argv[2].split(','):
            cv2.imwrite(f'{HERE}/stills/t{float(tt):05.2f}.jpg', frame_at(float(tt)), [cv2.IMWRITE_JPEG_QUALITY, 85])
    elif mode == 'shots':
        os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
        for i in map(int, sys.argv[2].split(',')):
            render_shot(i, os.path.join(HERE, 'out'))
