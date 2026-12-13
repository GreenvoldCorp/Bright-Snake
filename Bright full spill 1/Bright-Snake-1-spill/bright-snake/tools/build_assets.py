#!/usr/bin/env python3
"""Bygger spritene til Bright Snake fra originalbildene.
Kjøres bare ved utvikling – selve spillet trenger ikke Python.
Bruk: python3 build_assets.py <kildemappe> <prosjektmappe>
"""
import sys, json, os
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi

SRC = sys.argv[1]; OUT = sys.argv[2]
os.makedirs(f'{OUT}/assets/crowd', exist_ok=True); os.makedirs(f'{OUT}/assets/characters', exist_ok=True)

def grabcut(im, fg_polys=(), bg_polys=(), thr=30, bgcol=None, iters=6):
    h, w = im.shape[:2]
    bgr = cv2.cvtColor(im, cv2.COLOR_RGB2BGR)
    lab = cv2.cvtColor(im, cv2.COLOR_RGB2LAB).astype(np.float32)
    bl = cv2.cvtColor(np.uint8([[bgcol]]), cv2.COLOR_RGB2LAB).astype(np.float32)[0, 0]
    dist = np.linalg.norm(lab - bl, axis=2)
    mask = np.where(dist > thr, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype(np.uint8)
    for p in fg_polys: cv2.fillPoly(mask, [np.array(p, np.int32)], cv2.GC_FGD)
    for p in bg_polys: cv2.fillPoly(mask, [np.array(p, np.int32)], cv2.GC_BGD)
    cv2.grabCut(bgr, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), iters, cv2.GC_INIT_WITH_MASK)
    return ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8)

def refine(out, close=5, open_=3, blur=1.2, erode=1):
    k = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
    out = cv2.morphologyEx(out, cv2.MORPH_CLOSE, k(close)); out = cv2.morphologyEx(out, cv2.MORPH_OPEN, k(open_))
    n, lbl, st, _ = cv2.connectedComponentsWithStats(out)
    if n > 1: out = (lbl == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    inv = 1 - out; n, lbl, st, _ = cv2.connectedComponentsWithStats(inv)
    for i in range(1, n):
        x, y, ww, hh, a = st[i]
        if not (x == 0 or y == 0 or x + ww == out.shape[1] or y + hh == out.shape[0]): out[lbl == i] = 1
    if erode: out = cv2.erode(out, k(2 * erode + 1))
    a = cv2.GaussianBlur(out.astype(np.float32), (0, 0), blur)
    return np.clip((a - 0.25) / 0.5, 0, 1)

def load(name): return np.array(Image.open(f'{SRC}/{name}').convert('RGB'))

def decontaminate(rgba):
    """Fjerner farget kant (gammel bakgrunn) ved å hente farge fra nærmeste solide piksel."""
    a = rgba[..., 3].astype(np.float32) / 255
    solid = a > 0.97
    solid = ndi.binary_erosion(solid, iterations=1)
    idx = ndi.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    rgb = rgba[..., :3][idx[0], idx[1]]
    edge = (a < 0.97)
    out = rgba.copy(); out[..., :3] = np.where(edge[..., None], rgb, rgba[..., :3]); return out

def crop_alpha(rgba, pad=4, thr=8):
    a = rgba[..., 3]; ys, xs = np.where(a > thr)
    y0, y1, x0, x1 = max(0, ys.min() - pad), min(a.shape[0], ys.max() + pad + 1), max(0, xs.min() - pad), min(a.shape[1], xs.max() + pad + 1)
    return rgba[y0:y1, x0:x1], (x0, y0)

def to_rgba(rgb, alpha): return np.dstack([rgb, (np.clip(alpha, 0, 1) * 255).astype(np.uint8)])

people = {}

# ---------- 1) bildene som må frigjøres fra bakgrunn ----------
im = load('tuva.webp')
people['tuva'] = to_rgba(im, refine(grabcut(im, bgcol=(14, 14, 30), thr=22), erode=0))

im = load('pernille.webp')
people['pernille'] = to_rgba(im, refine(grabcut(im, bgcol=(14, 14, 30), thr=22), erode=0))

im = load('hanna.webp')[5:-5, 5:-5]
bg = grabcut(im, bgcol=(26, 23, 31), thr=16, bg_polys=[[(0, 0), (10, 0), (10, 18), (0, 18)], [(250, 0), (310, 0), (310, 66), (270, 42)]],
             fg_polys=[[(75, 155), (225, 155), (255, 325), (65, 325)]])
a = refine(bg, erode=0, blur=2.0)
people['hanna'] = to_rgba(im, a)

im = load('download.jpg')
bg = grabcut(im, bgcol=(70, 60, 55), thr=26,
  fg_polys=[[(262, 55), (352, 55), (365, 200), (335, 245), (440, 285), (480, 365), (122, 365), (150, 290), (240, 248), (252, 200)]],
  bg_polys=[[(0, 0), (90, 0), (90, 365), (0, 365)], [(525, 0), (547, 0), (547, 365), (525, 365)], [(0, 0), (215, 0), (220, 60), (210, 200), (130, 270), (0, 300)],
            [(400, 0), (547, 0), (547, 300), (480, 260), (420, 220), (395, 120)]])
people['download'] = to_rgba(im, refine(bg, erode=1))

im = load('julian.webp')
bg = grabcut(im, bgcol=(40, 40, 60), thr=40,
  fg_polys=[[(260, 100), (440, 100), (440, 430), (350, 470), (260, 430)], [(240, 500), (440, 500), (520, 610), (610, 700), (610, 1000), (40, 1000), (40, 700), (150, 610)]],
  bg_polys=[[(0, 0), (651, 0), (651, 40), (0, 40)], [(0, 0), (24, 0), (24, 1044), (0, 1044)], [(627, 0), (651, 0), (651, 1044), (627, 1044)], [(0, 1022), (651, 1022), (651, 1044), (0, 1044)],
   [(0, 0), (180, 0), (178, 300), (185, 470), (150, 520), (100, 560), (40, 600), (0, 620)], [(525, 0), (651, 0), (651, 610), (600, 600), (530, 540), (505, 470)]])
people['julian'] = to_rgba(im, refine(bg, erode=1))

# ---------- 2) bilder som allerede har gjennomsiktig bakgrunn ----------
for key, f in [('mathias', 'mathias.png'), ('selfie', 'selfie.png')]:
    people[key] = np.array(Image.open(f'{SRC}/{f}').convert('RGBA'))
bright = np.array(Image.open(f'{SRC}/bright.png').convert('RGBA'))

# ---------- 3) felles etterbehandling + lag (hode / kropp) ----------
# neck = andel av høyden der hodet slutter, fade = overgangssone (andel av høyden), maxh = maks pikselhøyde
META_IN = {
  'tuva':     dict(neck=.735, fade=.07, maxh=480),
  'pernille': dict(neck=.70,  fade=.09, maxh=480),
  'hanna':    dict(neck=.90,  fade=.08, maxh=480),
  'download': dict(neck=.62,  fade=.07, maxh=480),
  'julian':   dict(neck=.465, fade=.05, maxh=760),
  'mathias':  dict(neck=.455, fade=.05, maxh=760),
  'selfie':   dict(neck=.67,  fade=.06, maxh=760),
}
meta = {}
qa = []
for key, arr in people.items():
    arr = decontaminate(arr)
    arr, _ = crop_alpha(arr, pad=3)
    m = META_IN[key]
    img = Image.fromarray(arr, 'RGBA')
    if img.height > m['maxh']:
        s = m['maxh'] / img.height; img = img.resize((round(img.width * s), m['maxh']), Image.LANCZOS)
    arr = np.array(img); h, w = arr.shape[:2]
    ny = int(m['neck'] * h); fd = max(4, int(m['fade'] * h))
    alpha = arr[..., 3].astype(np.float32)
    # hodelag: full øverst, fades til 0 mellom ny og ny+fd
    ramp = np.clip(1 - (np.arange(h) - ny) / fd, 0, 1)[:, None]
    head = arr.copy(); head[..., 3] = (alpha * ramp).astype(np.uint8)
    head = head[:ny + fd]
    # kroppslag: alt fra ny og ned (hard topp – skjules av hodet)
    body = arr[ny:].copy()
    # hode-sentrum x = midten av alpha-bredden ved halsen
    row = alpha[min(h - 1, ny)] > 128; xs = np.where(row)[0]
    cx = float((xs.min() + xs.max()) / 2) if len(xs) else w / 2
    Image.fromarray(head, 'RGBA').save(f'{OUT}/assets/crowd/{key}_head.png', optimize=True)
    Image.fromarray(body, 'RGBA').save(f'{OUT}/assets/crowd/{key}_body.png', optimize=True)
    # for sjekk
    meta[key] = dict(w=int(w), h=int(h), neckY=int(ny), fade=int(fd), neckX=round(cx, 1), bodyH=int(h - ny), headH=int(ny + fd))
    bgc = Image.new('RGBA', (w, h), (70, 30, 120, 255)); bgc.alpha_composite(Image.fromarray(arr, 'RGBA')); qa.append(bgc.convert('RGB'))
# ---------- Bright ----------
arr = decontaminate(bright)
arr, _ = crop_alpha(arr, pad=6)
img = Image.fromarray(arr, 'RGBA'); h0 = img.height
img.save(f'{OUT}/assets/characters/bright_head_full.png', optimize=True)   # original oppløsning (876 px bred)
sm = img.resize((300, round(300 * img.height / img.width)), Image.LANCZOS)
sm.save(f'{OUT}/assets/characters/bright_head.png', optimize=True)           # spillversjon
# favicon / portrettmedaljong: ansiktet beskåret
fx0, fy0, fx1, fy1 = 70, 120, 810, 1010
face = img.crop((fx0, fy0, fx1, fy1)); S = max(face.size); sq = Image.new('RGBA', (S, S), (0, 0, 0, 0)); sq.paste(face, ((S - face.width) // 2, (S - face.height) // 2))
sq.resize((128, 128), Image.LANCZOS).save(f'{OUT}/assets/ui/favicon.png', optimize=True)
meta['bright'] = dict(w=img.width, h=img.height)
json.dump(meta, open(f'{OUT}/tools/sprite_meta.json', 'w'), indent=1)
print(json.dumps(meta, indent=0))
# kontaktark
H = 360; ims = [q.resize((int(q.width * H / q.height), H)) for q in qa]
W = sum(i.width for i in ims) + 10 * len(ims); sheet = Image.new('RGB', (W, H), (20, 10, 40)); x = 0
for i in ims: sheet.paste(i, (x, 0)); x += i.width + 10
sheet.save(sys.argv[3] if len(sys.argv) > 3 else '/tmp/qa.png')

# JS-metadata til spillet
with open(f'{OUT}/js/sprite-meta.js', 'w') as f:
    f.write('/* generert av tools/build_assets.py */\nwindow.BS = window.BS || {};\nBS.SPRITES = ' + json.dumps(meta, separators=(',', ':')) + ';\n')
