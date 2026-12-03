# Catalogue cover for the first-year annealing test (Loop City v11): the app's own loop map on the
# catalogue's black ground, the numbered label column of the other covers, and a TEST BUILD mark.
# python3 -m http.server 8777 at the repository root, then
# python3 ../make-stepback-covers/capture-stepback.py http://localhost:8777/incubator/annealing-first-year-test/ an.png 15000
# python3 compose.py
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

import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'catalogue') + os.sep
src = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'an.png')).convert('RGBA')
mp = src.crop((690, 360, 1710, 1332))
for lang, labels, tag in [
  ('en', [('01', 'LOOP', '129.2 × 123.0 KM · 70 M GRID'), ('02', 'QUADRANT', 'SLIME MOULD AND GROWTH, ONE CLOCK'),
          ('03', 'CELL', 'THE WOOL THREAD'), ('04', 'ANNEALING', 'FORM OPTIMISATION')], 'TEST BUILD'),
  ('zh', [('01', '环线', '129.2 × 123.0 km · 70 m 网格'), ('02', '象限', '黏菌与城市生长同一时钟'),
          ('03', '单元', '毛线算法'), ('04', '退火', '形态优化')], '测试版')]:
    cv = ground(); r = min(600 * K / mp.width, 600 * K / mp.height); m = mp.resize((int(mp.width * r), int(mp.height * r)), Image.LANCZOS)
    x0, y0 = int(370 * K - m.width / 2), int(410 * K - m.height / 2)
    cv.alpha_composite(m, (x0, y0)); d = ImageDraw.Draw(cv)
    d.rectangle([x0, y0, x0 + m.width, y0 + m.height], outline=(255, 255, 255, 120), width=K)
    f = font(DM if lang == 'en' else CJK, 15, 600); tw = d.textlength(tag, font=f)
    d.rounded_rectangle([x0 + 16 * K, y0 + 16 * K, x0 + 16 * K + tw + 28 * K, y0 + 50 * K], radius=17 * K, fill=(232, 163, 61, 255))
    d.text((x0 + 30 * K, y0 + 33 * K), tag, font=f, fill=(20, 16, 10, 255), anchor='lm')
    finish(cv, labels, 'LOOP CITY V11', [(232, 163, 61), (139, 94, 52), (205, 214, 196), (120, 124, 136)], lang, OUT + f"annealing-first-year-test{'-zh' if lang == 'zh' else ''}.webp")
print('ok')
