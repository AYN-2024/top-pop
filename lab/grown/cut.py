# Cuts the drawn sheets into the pieces the game uses.   python3 lab/grown/cut.py <sheets folder> <pictures folder>/grown
# The sheets are on pure green. Green is taken out of the edges, not just cut off, so no piece has a green line round it.
import sys, os, numpy as np
from PIL import Image, ImageFilter
SRC, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True)
def key(im):
    a = np.asarray(im.convert('RGB')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    k = np.clip((g - np.maximum(r, b)) / 255, 0, 1); al = 1 - k; al[al < .12] = 0; al[al > .93] = 1
    out = np.zeros(a.shape[:2] + (4,)); safe = np.maximum(al, .05)[..., None]
    col = (a - (1 - al)[..., None] * np.array([0, 255, 0])) / safe; col[..., 1] = np.minimum(col[..., 1], np.maximum(col[..., 0], col[..., 2]))
    out[..., :3] = np.clip(col, 0, 255); out[..., 3] = al * 255; im = Image.fromarray(out.astype('uint8')); A = im.getchannel('A'); im.putalpha(A.filter(ImageFilter.MinFilter(3)))
    edge = np.asarray(A.filter(ImageFilter.MinFilter(9))) < 250; q = np.asarray(im).copy(); lim = (q[..., 0] * .68).astype('uint8'); warm = edge & (q[..., 0] > q[..., 2] + 60) & (q[..., 1] > lim); q[..., 1] = np.where(warm, lim, q[..., 1]); return Image.fromarray(q)
def hsv(a):
    a = a / 255; mx, mn = a.max(-1), a.min(-1); d = mx - mn + 1e-9; r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60; return h, d / (mx + 1e-9), mx
def rgb(h, s, v):
    h = (h % 360) / 60; i = np.floor(h).astype(int) % 6; f = h - np.floor(h); p, q, t = v * (1 - s), v * (1 - f * s), v * (1 - (1 - f) * s)
    return np.stack([np.choose(i, c) for c in ([v, q, p, p, t, v], [t, v, v, q, p, p], [p, p, t, v, v, q])], -1) * 255
def dye(im, hue, sat=1, val=1, lo=26, smin=.42):     # only what is red changes colour; horn, bone and iron stay
    a = np.asarray(im).astype(float); h, s, v = hsv(a[..., :3]); h2 = (h + 180) % 360 - 180
    w = np.clip((lo - h2) / 7, 0, 1) * np.clip((h2 + 40) / 10, 0, 1) * np.clip((s - smin) / .12, 0, 1); new = rgb(hue + (h2 - 4) * .5, np.clip(s * sat, 0, 1), np.clip(v * val, 0, 1))
    a[..., :3] = a[..., :3] * (1 - w[..., None]) + new * w[..., None]; return Image.fromarray(a.astype('uint8'))
def trim(im): return im.crop(im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
def save(im, n, h):
    im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS) if h and h < im.height else im; im.save(os.path.join(OUT, n + '.webp'), quality=88, method=6, alpha_quality=92); print(n, im.size, os.path.getsize(os.path.join(OUT, n + '.webp')) // 1024, 'KB')

S1, S2, S3 = (key(Image.open(os.path.join(SRC, 'sheet%d.png' % i))) for i in (1, 2, 3))

# ---- the fish: one drawing, the four colours of the game, darker than before. Both moods share one frame, so a fish does not jump when he is startled. Middle of the body = (190, 212), half his body = 142
DYES = [('0', None), ('1', (36, .98, 1.16)), ('2', (326, .55, 1.0)), ('3', (168, .82, .84))]
for name, im in (('fish', S1.crop((632, 26, 1072, 416))), ('alarm', S1.crop((1085, 28, 1525, 418)))):
    for n, d in DYES: save(dye(im, *d) if d else im, name + n, 195)

# ---- the tops. The painted band loses its leaves (the game paints them, going round), the shoulder takes the hero's colour. Tip = (150, 303), 440 high
def body(top, belt):
    im = S1.crop((26, 90, 326, 396)); a = np.asarray(im).astype(float); H, W = a.shape[:2]; X = (np.arange(W) - 150) / 132.
    def band(y0, y1, col):     # clean wood in twelve facets, lit from the left
        for y in range(y0, y1):
            al = a[y, :, 3] > 200; xs = np.where(al)[0]
            if not len(xs): continue
            m, r = (xs[0] + xs[-1]) / 2, (xs[-1] - xs[0]) / 2; an = np.arcsin(np.clip((np.arange(W) - m) / r, -1, 1)); f = (np.floor(an / (np.pi / 12)) + .5) * np.pi / 12
            sh = .62 + .5 * np.clip(np.cos(f + .55), 0, 1); k = al.copy(); k[max(0, xs[0] - 1):xs[0] + 5] = False; k[xs[-1] - 5:] = False; a[y, k, :3] = (np.array(col) * sh[:, None] * (1 - .1 * (y - y0) / (y1 - y0)))[k]
    band(116, 172, (226, 184, 124)); im = Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
    up, low = im.crop((0, 0, W, 90)), im.crop((0, 90, W, H)); im = im.copy(); im.paste(dye(up, *top, lo=34, smin=.3), (0, 0)); im.paste(dye(low, *belt, smin=.5) if belt else low, (0, 90)); return im
for n, top, belt in (('bolbol', (30, .72, 1.42), (354, 1.05, 1.25)), ('captain', (216, .72, .78), (216, .72, .78)), ('chef', (34, .3, 1.55), (8, 1.05, 1.3)), ('bee', (37, .95, 1.12), (20, .7, .6)), ('frost', (205, .5, 1.2), (207, .62, .95)), ('queen', (312, .62, .9), (37, .95, 1.35)), ('comet', (225, .12, 1.25), (22, 1.05, 1.45))): save(body(top, belt), 'body-' + n, 306)
for n, sh, box in (('cap', S1, (350, 120, 626, 370)), ('captain', S2, (10, 172, 284, 380)), ('chef', S2, (282, 110, 524, 380)), ('bee', S2, (532, 118, 752, 390)), ('frost', S2, (764, 128, 1000, 382)), ('queen', S2, (1008, 178, 1262, 382)), ('comet', S2, (1268, 124, 1530, 382))): save(trim(sh.crop(box)), 'hat-' + n, 190)

# ---- the bosses. Feet on y = 540 (first sheet) and 470 (third sheet), see look numbers in grown.js
save(S1.crop((80, 452, 912, 1000)), 'boss', 420)
save(S3.crop((130, 12, 762, 470)), 'boss-alarm', 420); save(S3.crop((832, 12, 1464, 470)), 'boss-rage', 420)
m = S1.crop((1036, 656, 1450, 992)); save(m, 'mini', 250)

# ---- the gull, the gate
save(S2.crop((16, 512, 388, 816)), 'gull-up', 200); save(S2.crop((402, 686, 774, 934)), 'gull-down', 163)
save(S2.crop((1148, 558, 1298, 907)), 'leaf-l', 349); save(S2.crop((1300, 558, 1450, 907)), 'leaf-r', 349)
save(S3.crop((98, 652, 910, 920)), 'sign', 150); save(S3.crop((1082, 524, 1292, 996)), 'post', 420)
