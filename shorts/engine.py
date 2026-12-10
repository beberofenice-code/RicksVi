"""2.5D compositor: realistic background plates + rigged cast cut-outs."""
import json, math, os
ROOT = os.path.dirname(os.path.abspath(__file__))
import numpy as np, cv2

W, H, FPS = 1080, 1920, 30
RIG = os.path.join(ROOT, 'rig')
_cache = {}

def img(path):
    if path not in _cache:
        _cache[path] = cv2.imread(path, cv2.IMREAD_UNCHANGED)
    return _cache[path]

def rig(cid):
    k = 'rig:' + cid
    if k not in _cache:
        _cache[k] = json.load(open(f'{RIG}/{cid}/rig.json'))
    return _cache[k]

# ---------- affine helpers (3x3) ----------
def T(x, y): return np.array([[1, 0, x], [0, 1, y], [0, 0, 1]], np.float64)
def Sc(sx, sy=None): return np.array([[sx, 0, 0], [0, sx if sy is None else sy, 0], [0, 0, 1]], np.float64)
def R(deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], np.float64)
def about(px, py, M): return T(px, py) @ M @ T(-px, -py)

def blit(frame, src, M, tint=None, alpha_mul=1.0):
    """warp BGRA src by 3x3 M (src px -> frame px) and alpha-blend onto BGR frame in place"""
    h, w = src.shape[:2]
    pts = M @ np.array([[0, w, 0, w], [0, 0, h, h], [1, 1, 1, 1]], np.float64)
    x0, y0 = max(int(math.floor(pts[0].min())) - 1, 0), max(int(math.floor(pts[1].min())) - 1, 0)
    x1, y1 = min(int(math.ceil(pts[0].max())) + 1, frame.shape[1]), min(int(math.ceil(pts[1].max())) + 1, frame.shape[0])
    if x1 <= x0 or y1 <= y0: return
    Mr = (T(-x0, -y0) @ M)[:2]
    warped = cv2.warpAffine(src, Mr, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    a = warped[:, :, 3].astype(np.float32) * (alpha_mul / 255.0)
    col = warped[:, :, :3]
    if tint is not None:
        col = cv2.transform(col, tint[0]) if tint[0] is not None else col
    roi = frame[y0:y1, x0:x1]
    frame[y0:y1, x0:x1] = cv2.blendLinear(col, roi, a, 1.0 - a)

# ---------- character ----------
FEET = (475.0, 1790.0)    # rig px (viewBox 190,716 * 2.5)

def draw_char(frame, cid, x, y, height, view='front', flip=False, expr='neutral',
              arms=(0, 0), legs=(0, 0), head=0.0, lean=0.0, bob=0.0, squash=1.0,
              grade=None, alpha=1.0, shadow=0.35, hop=0.0):
    """x,y = screen position of the feet; height = screen px for full rig canvas height (1950 rig px).
    arms: degree deltas (positive = forward/up for front view? rotates clockwise)."""
    m = rig(cid)[view]
    k = height / 1950.0
    G = T(x, y - hop) @ Sc(-k if flip else k, k * squash) @ R(lean) @ T(-FEET[0], -FEET[1] + bob)
    if shadow > 0:
        sh = np.zeros((40, 200, 4), np.uint8)
        cv2.ellipse(sh, (100, 20), (90, 14), 0, 0, 360, (20, 20, 25, 255), -1, cv2.LINE_AA)
        sh[:, :, 3] = cv2.GaussianBlur(sh[:, :, 3], (0, 0), 6)
        ws = 330 * k * (1.0 - min(hop, 300) / 600)
        blit(frame, sh, T(x - ws / 2 * 1.4, y - 20 * k * 1.4 * 0.5) @ Sc(ws * 1.4 / 200, k * 1.4 * 0.8), alpha_mul=shadow * alpha)
    arm_i = leg_i = 0
    d = f'{RIG}/{cid}'
    headdrawn = False
    for p in m['parts']:
        if p['kind'] == 'body' and p['depth'] > 4 and not headdrawn:
            pass
        src = img(f"{d}/{p['name']}.png")
        L = T(*p['off'])
        if p['kind'] == 'arm':
            ang = arms[arm_i] if arm_i < len(arms) else 0
            if view != 'side' and arm_i == 1: ang = -ang
            arm_i += 1
            L = about(*p['pivot'], R(ang)) @ L
        elif p['kind'] == 'leg':
            ang = legs[leg_i] if leg_i < len(legs) else 0
            leg_i += 1
            L = about(*p['pivot'], R(ang)) @ L
        blit(frame, src, G @ L, tint=grade, alpha_mul=alpha)
    # head last (layer 6 is on top)
    hk = expr if (view != 'side' and expr in m['heads']) else 'default'
    off = m['heads'][hk]
    src = img(f'{d}/{view}_head_{hk}.png')
    L = about(*m['neck'], R(head)) @ T(*off)
    blit(frame, src, G @ L, tint=grade, alpha_mul=alpha)

def walk(t, speed=1.0, amp=22):
    """returns legs, arms, bob for a walk cycle at time t seconds"""
    ph = t * 2 * math.pi * 1.6 * speed
    s = math.sin(ph)
    return (s * amp, -s * amp), (-s * amp * 0.7, s * amp * 0.7), -abs(math.cos(ph)) * 18

def grade_mat(warm=0.0, bright=1.0, sat=1.0):
    """3x3 colour matrix on BGR for matching characters to the plate light"""
    lum = np.array([0.114, 0.587, 0.299])
    M = np.eye(3) * sat + (1 - sat) * np.tile(lum, (3, 1))
    gain = np.diag([bright * (1 - 0.12 * warm), bright, bright * (1 + 0.10 * warm)])
    return (gain @ M, None)

# ---------- camera over a background plate ----------
def plate(path, cx, cy, zoom, rot=0.0):
    """cut a W x H view from background image. (cx,cy) = centre in image px; zoom = screen px per image px"""
    bg = img(path)
    M = T(W / 2, H / 2) @ R(rot) @ Sc(zoom) @ T(-cx, -cy)
    out = cv2.warpAffine(bg[:, :, :3], M[:2], (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    return out, M

def to_screen(M, x, y):
    p = M @ np.array([x, y, 1.0])
    return p[0], p[1]

# ---------- easing ----------
def clamp(x, a=0, b=1): return max(a, min(b, x))
def smooth(x): x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10)
def lerp(a, b, t): return a + (b - a) * t
def ease_keys(t, keys):
    """keys: list of (time, value); smootherstep between"""
    if t <= keys[0][0]: return keys[0][1]
    for (t0, v0), (t1, v1) in zip(keys, keys[1:]):
        if t <= t1:
            u = smooth((t - t0) / max(t1 - t0, 1e-6))
            if isinstance(v0, (tuple, list)):
                return tuple(lerp(a, b, u) for a, b in zip(v0, v1))
            return lerp(v0, v1, u)
    return keys[-1][1]

# ---------- effects ----------
def glow(frame, x, y, r, strength=1.0, color=(200, 240, 255)):
    """additive soft light blob (BGR colour)"""
    s = int(r * 2.5)
    x0, y0 = int(x - s), int(y - s)
    g = np.zeros((2 * s, 2 * s), np.float32)
    cv2.circle(g, (s, s), int(r * 0.6), 1.0, -1, cv2.LINE_AA)
    g = cv2.GaussianBlur(g, (0, 0), r * 0.5)
    g = g / max(g.max(), 1e-6) * strength
    add = (np.dstack([g * c for c in color])).astype(np.float32)
    xa, ya, xb, yb = max(x0, 0), max(y0, 0), min(x0 + 2 * s, W), min(y0 + 2 * s, H)
    if xb <= xa or yb <= ya: return
    sub = add[ya - y0:yb - y0, xa - x0:xb - x0]
    roi = frame[ya:yb, xa:xb].astype(np.float32)
    frame[ya:yb, xa:xb] = np.clip(roi + sub, 0, 255).astype(np.uint8)

def shimmer(frame, t, y0, y1, amp=3.0):
    """heat-haze ripple in a horizontal band"""
    y0, y1 = int(max(y0, 0)), int(min(y1, H))
    if y1 - y0 < 4: return
    band = frame[y0:y1]
    h, w = band.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    fall = np.sin(np.linspace(0, math.pi, h)).astype(np.float32)[:, None]
    mx = xx + amp * fall * np.sin(yy * 0.09 + t * 9.0)
    my = yy + amp * 0.6 * fall * np.sin(xx * 0.05 + t * 6.0)
    frame[y0:y1] = cv2.remap(band, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)

def vignette_mask():
    k = 'vig'
    if k not in _cache:
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        d = np.sqrt(((xx - W / 2) / (W * 0.75)) ** 2 + ((yy - H / 2) / (H * 0.7)) ** 2)
        _cache[k] = np.clip(1.0 - 0.35 * d ** 2.2, 0.55, 1.0).astype(np.float32)
    return _cache[k]

def finish(frame, warmth=0.0, contrast=1.05):
    f = frame.astype(np.float32)
    f = (f - 128) * contrast + 128
    if warmth:
        f[:, :, 2] *= 1 + 0.06 * warmth; f[:, :, 0] *= 1 - 0.06 * warmth
    f *= vignette_mask()[:, :, None]
    return np.clip(f, 0, 255).astype(np.uint8)
