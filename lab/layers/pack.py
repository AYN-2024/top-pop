#!/usr/bin/env python3
"""Packs the rendered coast layers for the phone. Run: pack.py <folder with layers.json> [out folder, default ./coast]
Nothing is repainted: the layers are cut to what is in them, scaled to 0.75 and laid on one sheet for each mood. Sky and sea are the same all along a row, so they become colour stops in moods.js.
Two things differ from the source: the three arch layers, which always move together, are put on top of each other once, and the sun's glow fades out at its upper edge, because a phone shows more sky than the source has."""
import json, os, sys
import numpy as np
from PIL import Image
SRC = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'coast'); os.makedirs(OUT, exist_ok=True)
D = json.load(open(os.path.join(SRC, 'layers.json'))); N, HZ, S = D['width'], D['horizonY'], .75; PAD = 4; W = int(N * S)
load = lambda m, f: np.asarray(Image.open(os.path.join(SRC, m, f + '.png')).convert('RGBA'), np.float64) / 255
pre = lambda a: np.concatenate([a[..., :3] * a[..., 3:], a[..., 3:]], 2)
def straight(p): al = p[..., 3:]; return np.concatenate([np.where(al > 0, p[..., :3] / np.maximum(al, 1e-6), 0), al], 2)
def scale(p, w, h):  # premultiplied, so no edge picks up a wrong colour
    return np.stack([np.asarray(Image.fromarray(p[..., i].astype(np.float32), 'F').resize((w, h), Image.LANCZOS)) for i in range(4)], 2).clip(0, 1)
box = lambda ms, f: tuple(f_(v) for f_, v in zip((min, min, max, max), zip(*[Image.open(os.path.join(SRC, m, x + '.png')).getchannel('A').getbbox() for m in ms for x in f])))
ids = [m['folder'] for m in D['moods']]
WIDE = {'clouds': ['03-clouds'], 'far': ['04-far-mountains'], 'hills': ['05-near-hills'], 'mist': ['06-mist'], 'glints': ['08-glints-and-sun-reflection']}
LONE = {'glow': ['02a-sun-glow'], 'arch': ['11-arch-reflection', '09-rock-arch', '10-arch-vegetation'], 'islet': ['12a-distant-islet'], 'near': ['12b-near-islet'], 'disc': ['02b-sun-disc']}
q = lambda v, up: int(np.ceil(v / 4) * 4) if up else int(v // 4 * 4)      # whole pixels after the scaling
cut = {}
for k, f in {**WIDE, **LONE}.items(): x0, y0, x1, y1 = box(ids, f); cut[k] = (0 if k in WIDE else max(0, q(x0 - 4, 0)), q(y0, 0), N if k in WIDE else min(N, q(x1 + 4, 1)), min(N, q(y1, 1)))
place, y = {}, 0
for k in WIDE: h = int((cut[k][3] - cut[k][1]) * S); place[k] = (0, y); y += h + 4
size = lambda k: (int((cut[k][2] - cut[k][0]) * S), int((cut[k][3] - cut[k][1]) * S)); gw, gh = size('glow'); aw, ah = size('arch'); iw, ih = size('islet')
place['glow'] = (4, y); place['arch'] = (gw + 12, y); place['near'] = (gw + 12, y + ah + 8); place['islet'] = (gw + aw + 24, y); place['disc'] = (gw + aw + 24, y + ih + 8)
H = max(place[k][1] + size(k)[1] for k in LONE) + 4; SW = W + PAD * 2; assert all(place[k][0] + size(k)[0] <= SW for k in LONE)
moods = []
for m, info in zip(ids, D['moods']):
    sheet = np.zeros((H, SW, 4))
    for k, fs in {**WIDE, **LONE}.items():
        p = pre(load(m, fs[0]))
        for f in fs[1:]: t = pre(load(m, f)); p = t + p * (1 - t[..., 3:])
        if k == 'glow': r = np.linspace(0, 1, 240); p[:240] *= (r * r * (3 - 2 * r))[:, None, None]
        x0, y0, x1, y1 = cut[k]; w, h = size(k); px, py = place[k]
        if k in WIDE: P2 = 16; a = np.concatenate([p[y0:y1, -P2:], p[y0:y1], p[y0:y1, :P2]], 1); a = scale(a, w + 24, h)[:, 12 - PAD:12 + W + PAD]
        else: a = scale(p[y0:y1, x0:x1], w, h)
        sheet[py:py + h, px:px + a.shape[1]] = a
    Image.fromarray((straight(sheet) * 255).round().astype(np.uint8), 'RGBA').save(os.path.join(OUT, m + '.webp'), quality=90, alpha_quality=100, method=6)
    hx = lambda c: '#%02x%02x%02x' % tuple(int(v) for v in (c[:3] * 255).round())
    sky, sea = load(m, '01-sky')[:, 0], load(m, '07-sea')[:, 0]
    moods.append({'id': m, 'name': info['name'], 'sky': [hx(sky[int(v)]) for v in np.linspace(0, HZ - 1, 22)], 'sea': [hx(sea[int(v)]) for v in np.linspace(HZ + 3, N - 1, 22)], 'line': hx(sea[HZ])})
    print(m, sheet.shape[1], H, os.path.getsize(os.path.join(OUT, m + '.webp')) // 1024, 'KB')
g = pre(load('shared', '13-ground-stone'))[D['groundTopY']:]; a = scale(np.concatenate([g[:, -16:], g, g[:, :16]], 1), W + 24, int(len(g) * S))[:, 12 - PAD:12 + W + PAD]; Image.fromarray((a[..., :3] * 255).round().astype(np.uint8)).save(os.path.join(OUT, 'stone.webp'), quality=88, method=6)
hexs = '#%02x%02x%02x' % tuple(int(v) for v in (a[-1, 0, :3] * 255).round())
U = D['worldUnits']['width'] / N; layer = lambda f: next(l for l in D['layers'] if l['file'] == f + '.png')
out = {k: {'sx': place[k][0], 'sy': place[k][1], 'w': size(k)[0], 'h': size(k)[1], 'x': round(cut[k][0] * U + D['worldUnits']['left'], 3), 'y': round((cut[k][1] - HZ) * U, 3), 'speed': layer(f[0])['scrollSpeed'], 'wide': k in WIDE} for k, f in {**WIDE, **LONE}.items()}
json.dump and open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'moods.js'), 'w').write('// Made by pack.py from layers.json. Positions in game units, y counted from the horizon.\nwindow.COAST = ' + json.dumps({'period': D['worldUnits']['width'], 'px': S / U, 'pad': PAD, 'high': HZ * U, 'deep': (N - HZ) * U, 'shore': (D['groundTopY'] - HZ) * U, 'stone': {'w': W, 'h': a.shape[0], 'deep': hexs}, 'layers': out, 'moods': moods}, indent=1) + ';\n')
