"""Cut the cast SVGs into animatable parts (PNG + pivots) at scale S."""
import re, json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import xml.etree.ElementTree as ET
import numpy as np, cv2

SRC = os.path.join(os.path.dirname(ROOT), 'characters')   # the repo's cast
OUT = os.path.join(ROOT, 'rig')
S = 2.5
NS = 'http://www.w3.org/2000/svg'
ET.register_namespace('', NS)
EXPR = ['neutral','joy','laugh','sad','angry','rage','fear','surprise','disgust',
        'embarrassed','confused','smug','bored','determined','love','cry']

def q(t): return '{%s}%s' % (NS, t)

def layers(root):
    return {int(g.get('data-depth')): g for g in root.iter(q('g')) if g.get('class') == 'layer'}

def render(svg_root, path, vb=(380, 780)):
    """render an ElementTree root to a cropped RGBA png; return (x0,y0) offset in px"""
    tmp = path + '.svg'
    ET.ElementTree(svg_root).write(tmp)
    subprocess.run(['rsvg-convert', '-w', str(int(vb[0]*S)), '-h', str(int(vb[1]*S)), tmp, '-o', path], check=True)
    os.remove(tmp)
    im = cv2.imread(path, cv2.IMREAD_UNCHANGED)
    a = im[:, :, 3]
    ys, xs = np.where(a > 2)
    if len(xs) == 0:
        os.remove(path); return None
    x0, x1, y0, y1 = max(xs.min()-4, 0), xs.max()+5, max(ys.min()-4, 0), ys.max()+5
    cv2.imwrite(path, im[y0:y1, x0:x1])
    return [int(x0), int(y0)]

def isolate(file, keep):
    """keep: function(depth, layer_elem) -> None to drop / layer elem (possibly trimmed)"""
    root = ET.parse(file).getroot()
    top = root[0]
    for d, L in layers(root).items():
        if keep(d, L) is None:
            top.remove(L)
    return root

def tr_xy(t):
    m = re.search(r'translate\(([-\d.]+),([-\d.]+)\)', t)
    return float(m.group(1)), float(m.group(2))

def build(cid):
    od = f'{OUT}/{cid}'; os.makedirs(od, exist_ok=True)
    meta = {}
    for view, fn in [('front', 'body-front'), ('tq', 'body-three-quarter'), ('side', 'body-side')]:
        f = f'{SRC}/{cid}/{fn}.svg'
        root = ET.parse(f).getroot()
        L = layers(root)
        V = {'parts': []}
        head = L[6][0]
        hx, hy = tr_xy(head.get('transform'))
        V['head_transform'] = head.get('transform')
        V['neck'] = [hx*S, hy*S]
        # arm layer: front=5 (2 arms), tq: 2 far arm, 5 near arm, side: 4
        arm_layers = {'front': [5], 'tq': [2, 5], 'side': [4]}[view]
        leg_layer = {'front': 2, 'tq': 3, 'side': 2}[view]
        order = sorted(L)
        for d in order:
            if d == 6:
                continue
            Ld = L[d]
            kids = list(Ld)
            if d in arm_layers or d == leg_layer:
                # groups of children: arms one per child; legs = path(s) + shoe group
                groups = []
                if d in arm_layers:
                    groups = [[i] for i in range(len(kids))]
                else:
                    curx = None
                    for i, k in enumerate(kids):
                        m = re.match(r'M([-\d.]+),', k.get('d') or '')
                        if k.tag == q('path') and m:
                            x = round(float(m.group(1)), 2)
                            if x != curx or not groups:
                                groups.append([]); curx = x
                        if not groups: groups.append([])
                        groups[-1].append(i)
                for gi, idxs in enumerate(groups):
                    def keep(dd, LL, d=d, idxs=idxs):
                        if dd != d: return None
                        for j, kk in enumerate(list(LL)):
                            if j not in idxs: LL.remove(kk)
                        return LL
                    r = isolate(f, keep)
                    kind = 'arm' if d in arm_layers else 'leg'
                    name = f'{view}_{kind}{d}_{gi}'
                    off = render(r, f'{od}/{name}.png')
                    if off is None: continue
                    k = kids[idxs[0]]
                    t = k.get('transform') or ''
                    if kind == 'arm' and 'translate' in t:
                        px, py = tr_xy(t)
                    else:
                        m = re.match(r'M([-\d.]+),([-\d.]+)\s*h([-\d.]+)', k.get('d') or '')
                        px, py = (float(m.group(1)) + float(m.group(3))/2, float(m.group(2))) if m else (190, 540)
                    V['parts'].append({'name': name, 'depth': d, 'kind': kind, 'off': off, 'pivot': [px*S, py*S]})
            else:
                r = isolate(f, lambda dd, LL, d=d: LL if dd == d else None)
                name = f'{view}_L{d}'
                off = render(r, f'{od}/{name}.png')
                if off is None: continue
                V['parts'].append({'name': name, 'depth': d, 'kind': 'body', 'off': off})
        # default head (from body file)
        r = isolate(f, lambda dd, LL: LL if dd == 6 else None)
        off = render(r, f'{od}/{view}_head_default.png')
        V['heads'] = {'default': off}
        # expression heads (front & tq only)
        if view != 'side':
            for e in EXPR:
                ef = f'{SRC}/{cid}/{e}.svg'
                if not os.path.exists(ef): continue
                er = ET.parse(ef).getroot()
                eL = layers(er)
                # drop background (0), shoulders (1) and the hands layer (7)
                for dd in (0, 1, 7):
                    if dd in eL:
                        for par in er.iter():
                            if eL[dd] in list(par): par.remove(eL[dd]); break
                svg = ET.Element(q('svg'), {'viewBox': '0 0 380 780', 'width': '380', 'height': '780'})
                g = ET.SubElement(svg, q('g'), {'transform': head.get('transform')})
                for el in list(er): g.append(el)
                off = render(svg, f'{od}/{view}_head_{e}.png')
                V['heads'][e] = off
        meta[view] = V
    json.dump(meta, open(f'{od}/rig.json', 'w'), indent=1)
    print(cid, {v: len(meta[v]['parts']) for v in meta}, len(meta['front']['heads']))

if __name__ == '__main__':
    for c in sys.argv[1:]:
        build(c)
