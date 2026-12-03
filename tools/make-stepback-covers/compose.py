# Catalogue covers for STEPBACK and the minimal surface catalogue: the apps' own renders on the
# catalogue's black ground, with the same numbered label column as the other covers.
import numpy as np
from PIL import Image, ImageDraw, ImageFont
K = 2; CW, CH = 1200 * K, 800 * K
DM = '/usr/share/fonts/truetype/google-fonts/ofl/dmsans/DMSans[opsz,wght].ttf'
CJK = '/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc'
def font(path, sz, wght):
    f = ImageFont.truetype(path, sz * K)
    try: f.set_variation_by_axes([14, wght])
    except Exception: pass
    return f
def cut(img, box, thr=14, soft=26):
    im = img.crop(box).convert('RGB'); a = np.asarray(im).astype(np.float32)
    lum = a.max(2); al = np.clip((lum - thr) / soft, 0, 1) * 255
    return Image.fromarray(np.dstack([a, al]).astype(np.uint8), 'RGBA')
def place(cv, im, cx, cy, w=None, h=None):
    r = min((w or 1e9) / im.width, (h or 1e9) / im.height); im = im.resize((int(im.width * r), int(im.height * r)), Image.LANCZOS)
    cv.alpha_composite(im, (int(cx - im.width / 2), int(cy - im.height / 2)))
def finish(cv, labels, note, dots, lang, out):
    d = ImageDraw.Draw(cv); F = DM if lang == 'en' else CJK
    def spaced(x, y, s, f, fill, track):
        for ch in s: d.text((x, y), ch, font=f, fill=fill); x += d.textlength(ch, font=f) + track
    LX = 800 * K; CY = [172 * K, 310 * K, 448 * K, 586 * K]
    for cy, (n, title, sub) in zip(CY, labels):
        d.line([(LX - 40 * K, cy), (LX - 14 * K, cy)], fill=(255, 255, 255, 110), width=K)
        d.ellipse([LX - 43 * K, cy - 3 * K, LX - 37 * K, cy + 3 * K], fill=(255, 255, 255, 200))
        spaced(LX - 4 * K, cy - 22 * K, n, font(DM, 14, 400), (160, 160, 166, 255), 1.5 * K)
        spaced(LX + 24 * K, cy - 26 * K, title, font(F, 22, 600), (245, 245, 247, 255), 3 * K)
        spaced(LX + 24 * K, cy + 6 * K, sub, font(F, 15, 400), (160, 160, 166, 255), 2.2 * K)
    x0 = 900 * K; y0 = 70 * K
    for i, c in enumerate(dots): d.ellipse([x0 + i * 19 * K, y0, x0 + i * 19 * K + 9 * K, y0 + 9 * K], fill=tuple(c) + (255,))
    spaced(x0 - 2 * K, y0 + 20 * K, note, font(DM, 15, 400), (160, 160, 166, 255), 3 * K)
    cv.convert('RGB').resize((CW // K, CH // K), Image.LANCZOS).save(out, 'WEBP', quality=90, method=6)
def ground(): return Image.new('RGBA', (CW, CH), (11, 11, 11, 255))
import os; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'catalogue') + os.sep
# STEPBACK: the tower as the app grows it (perspective, climate-driven setback, sun-hours ground)
sb = Image.open('sb.png'); tower = cut(sb, (1020, 430, 1770, 1300), thr=24, soft=20)
for lang, labels in {
  'en': [('01', 'TOWER', '20 FLOORS · 68.9 M · 58,912 M²'), ('02', 'RHINO CONTOURS', '3 OUTLINES · 3 REFERENCE CURVES'),
         ('03', 'SETBACK BY CLIMATE', 'LONDON–STANSTED EPW · 8,760 H'), ('04', 'ANNEALING', '500 STEPS · AZIMUTH AND SETBACK')],
  'zh': [('01', '塔楼', '20 层 · 68.9 m · 58,912 m²'), ('02', 'Rhino 轮廓', '3 条闭合轮廓 · 3 条参考线'),
         ('03', '按气候退台', 'London–Stansted EPW · 8,760 小时'), ('04', '退火优化', '500 步 · 朝向与退台')]}.items():
    cv = ground(); place(cv, tower, 400 * K, 410 * K, w=640 * K, h=660 * K)
    finish(cv, labels, 'STEPBACK', [(213, 241, 92), (108, 214, 226), (245, 245, 247), (198, 110, 92)], lang, OUT + f"stepback{'-zh' if lang == 'zh' else ''}.webp")
# Minimal surfaces: the six cards' renders, A / B / C in three columns
ms = Image.open('ms-full.png'); S = 4
cols = {'A': [(30, 160, 158, 328), (168, 160, 296, 328)], 'B': [(30, 437, 158, 608), (168, 437, 296, 608)], 'C': [(30, 733, 158, 905), (168, 733, 296, 905)]}
for lang, labels in {
  'en': [('01', 'A · SINGLY PERIODIC', 'REPEATS IN ONE DIRECTION · 001 002'), ('02', 'B · DOUBLY PERIODIC', 'ACROSS A PLANE · 005 006'),
         ('03', 'C · TRIPLY PERIODIC', 'IN THREE DIRECTIONS · 003 004'), ('04', 'UNIT TOWER', 'STACKED · TWISTED · WAISTED')],
  'zh': [('01', 'A · 单周期', '沿一个方向重复 · 001 002'), ('02', 'B · 双周期', '沿一个平面重复 · 005 006'),
         ('03', 'C · 三周期', '沿三个方向重复 · 003 004'), ('04', '单体塔楼', '一个曲面单元 → 扭转、收腰的塔')]}.items():
    cv = ground()
    for i, k in enumerate('ABC'):
        for j, b in enumerate(cols[k]):
            x0, y0, x1, y1 = b; im = cut(ms, ((x0 + 3) * S, (y0 + 3) * S, (x1 - 3) * S, (y1 - 3) * S), thr=12); place(cv, im, (150 + i * 215) * K, (255 + j * 290) * K, w=200 * K, h=265 * K)
    finish(cv, labels, 'MINIMAL SURFACES', [(245, 245, 247), (120, 124, 136), (213, 241, 92)], lang, OUT + f"minimal-surfaces{'-zh' if lang == 'zh' else ''}.webp")
print('ok')
