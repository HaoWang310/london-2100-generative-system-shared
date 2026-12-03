# Catalogue cover for Special-Parcel-Test (FORM / ASSEMBLY): four layers of its own model data,
# drawn with the same stacked-plate layout as the other catalogue covers.
# Run from anywhere: python3 tools/make-special-parcel-cover.py  (numpy, Pillow, OpenCV)
import os, sys, json, gzip, math
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
HELP = open(os.path.join(ROOT, 'incubator/structure-studio/tools/build-cover.py')).read()
HELP = HELP[HELP.index("FONT = "):HELP.index("# ---------------------------------------------------------------- the layers")]
APP = os.path.join(ROOT, 'incubator/special-parcel-test'); OUTDIR = os.path.join(ROOT, 'assets/catalogue')
F = json.load(gzip.open(APP + '/data/final-model-parsed.json.gz'))
E = json.load(gzip.open(APP + '/data/app-extras.json.gz'))
S = json.load(gzip.open(APP + '/data/structure-solids.json.gz'))
def tris(m):
    v = np.array(m['v'], np.float64).reshape(-1, 3); t = np.array(m['t'], np.int64).reshape(-1, 3); return v[t]
site = tris(F['site']); BX0, BY0 = site[..., 0].min(), site[..., 1].min(); BX1, BY1 = site[..., 0].max(), site[..., 1].max()
SW, SH = BX1 - BX0, BY1 - BY0
LW = 1400; pad = 0.04; K2 = 2; s = (1 - 2 * pad) * LW / SW; LH = round(SH * s + 2 * pad * LW)
def P(x, y): return ((pad * LW + (x - BX0) * s) * K2, (LH - pad * LW - (y - BY0) * s) * K2)
def canvas(): return Image.new('RGBA', (LW * K2, LH * K2), (0, 0, 0, 0))
def over(dst, src):
    sa = src[..., 3:4] / 255; da = dst[..., 3:4] / 255; oa = sa + da * (1 - sa)
    rgb = (src[..., :3] * sa + dst[..., :3] * da * (1 - sa)) / np.maximum(oa, 1e-6)
    return np.concatenate([rgb, oa * 255], -1)
def plate(op=0.9, rgb=(10, 10, 12)):
    p = np.zeros((LH, LW, 4), np.float32); p[..., :3] = rgb; p[..., 3] = 255 * op; return p
def done(im): return np.asarray(im.resize((LW, LH), Image.LANCZOS)).astype(np.float32)
def fill(dr, T, col):
    for tr in T: dr.polygon([P(p[0], p[1]) for p in tr], fill=col)
def border(dr, a=110):
    dr.line([P(BX0, BY0), P(BX1, BY0), P(BX1, BY1), P(BX0, BY1), P(BX0, BY0)], fill=(255, 255, 255, a), width=2)

# 04 site and roads: the ground, the sunken water, the road deck
im = canvas(); dr = ImageDraw.Draw(im)
ns = np.cross(site[:, 1] - site[:, 0], site[:, 2] - site[:, 0]); up = ns[:, 2] > 1e-9
top = site[up]; top = top[np.argsort(top[..., 2].mean(1))]; zc = top[..., 2].mean(1)
for tr, z in zip(top, zc): dr.polygon([P(p[0], p[1]) for p in tr], fill=(30, 33, 44, 255) if z >= -0.6 else (52, 92, 160, 255))
fill(dr, tris(F['roads']), (118, 122, 134, 255)); border(dr)
L4 = over(plate(.92), done(im))
# 03 plots and farmland
im = canvas(); dr = ImageDraw.Draw(im)
for p in E['plots']:
    for tr in tris(p['mesh']): dr.polygon([P(q[0], q[1]) for q in tr], fill=(64, 62, 76, 235))
for a in E['agri']: fill(dr, tris(a['mesh']), (176, 214, 58, 225))
border(dr)
L3 = over(plate(.55), done(im))
# 02 buildings and towers, by height
im = canvas(); dr = ImageDraw.Draw(im)
H = max(b['maxZ'] for b in E['buildings'])
def warm(t):
    a, b = np.array((232, 163, 61)), np.array((255, 236, 200)); return tuple(int(x) for x in a + (b - a) * t) + (255,)
for b in sorted(E['buildings'], key=lambda b: b['maxZ']):
    T = tris(b['mesh']); fill(dr, T, warm(b['maxZ'] / H))
border(dr)
L2 = over(plate(.55), done(im))
# 01 the structure: one body, lit from above
im = canvas(); dr = ImageDraw.Draw(im)
T = tris(S['whole']['mesh']); n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
L = np.array([-.35, .45, .82]); L /= np.linalg.norm(L); lit = np.clip(n @ L, 0, 1)
order = np.argsort(T[..., 2].mean(1))
for i in order:
    if n[i, 2] < -0.05: continue
    g = int(70 + 180 * lit[i]); dr.polygon([P(p[0], p[1]) for p in T[i]], fill=(g, g, min(255, g + 4), 255))
border(dr, 120)
L1 = over(plate(.5), done(im))
units = len(S['units']); bl = len(E['buildings']); tw = len(E['towers']); pl = len(E['plots']); ag = len(E['agri'])
ha = E['meta']['siteArea'] / 1e4
dots = [(245, 245, 247), (232, 163, 61), (198, 244, 50), (52, 92, 160), (118, 122, 134)]
LAB = {
 'en': ([('01', 'STRUCTURE', f'{units} UNITS · ONE BODY'), ('02', 'BUILDINGS', f'{bl} BLOCKS · {tw} TOWERS'),
         ('03', 'PLOTS · FARMLAND', f'{pl} PLOTS · {ag} FARMLAND'), ('04', 'SITE · WATER · ROADS', f'{SW:.0f} × {SH:.0f} M · {ha:.1f} HA')], 'FORM / ASSEMBLY'),
 'zh': ([('01', '结构', f'{units} 个单元 · 一体'), ('02', '建筑', f'{bl} 栋 · {tw} 座塔楼'),
         ('03', '地块 · 农田', f'{pl} 块地块 · {ag} 块农田'), ('04', '场地 · 水 · 道路', f'{SW:.0f} × {SH:.0f} m · {ha:.1f} ha')], 'FORM / ASSEMBLY')}
for lang, (labels, note) in LAB.items():
    src = HELP if lang == 'en' else HELP.replace("FONT = '/usr/share/fonts/truetype/google-fonts/ofl/dmsans/DMSans[opsz,wght].ttf'", "FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc'")
    g = {'np': np, 'cv2': cv2, 'Image': Image, 'ImageDraw': ImageDraw, 'ImageFont': ImageFont}; exec(src, g)
    out = os.path.join(OUTDIR, 'special-parcel-test' + ('-zh' if lang == 'zh' else '') + '.webp')
    g['stack']([L1, L2, L3, L4], labels, out, note, dots); print('wrote', out)
