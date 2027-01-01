# Cuts the drawn sheets into the pieces the game uses. python3 cut.py <folder with sheet.png, strips.png, hats.png and boxes.json> <out folder>
# Line art: the white around a figure becomes clear, the white inside it becomes paper. Splashes and hills: the darker, the more ink.
import sys, os, json
from PIL import Image, ImageDraw
import numpy as np
SRC, OUT = sys.argv[1:3]; INK = (23, 20, 18); PAPER = (253, 246, 232); os.makedirs(OUT, exist_ok=True)
def trim(im, pad=2):
    b = im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox(); return im.crop((max(0, b[0]-pad), max(0, b[1]-pad), min(im.width, b[2]+pad), min(im.height, b[3]+pad)))
def figure(im):
    im = im.convert('RGB'); L = im.convert('L'); m = L.point(lambda v: 255 if v > 120 else 0); m = np.array(m); R = np.array(im).astype(float); m[(R[..., 0] - R[..., 1]) > 60] = 0
    M = Image.fromarray(m); f = Image.new('L', (im.width+2, im.height+2), 255); f.paste(M, (1, 1)); ImageDraw.floodfill(f, (0, 0), 128); out = np.array(f)[1:-1, 1:-1] == 128
    lum = np.array(L).astype(float)/255; a = np.where(out, np.clip((1-lum)*1.05-.05, 0, 1), 1); k = ((R-20)/(250-20)).clip(0, 1); col = np.array(INK)*(1-k)+np.array(PAPER)*k; red = (R[..., 0]-R[..., 1]) > 60; col[red] = R[red]; col[out] = INK
    return trim(Image.fromarray(np.dstack([col, a*255]).round().astype('uint8'), 'RGBA'))
def wash(im, gain=1):
    lum = np.array(im.convert('L')).astype(float)/255; a = np.clip((1-lum-.012)*gain, 0, 1); h = np.zeros(a.shape+(4,)); h[..., :3] = INK; h[..., 3] = a*255; return trim(Image.fromarray(h.round().astype('uint8'), 'RGBA'))
def mist(im):   # the far land ends in nothing: below and at both ends
    a = np.array(im).astype(float); h, w = a.shape[:2]; x = np.minimum(np.arange(w), np.arange(w)[::-1])/(w*.12); y = np.arange(h)[::-1]/(h*.3); a[..., 3] = np.clip(a[..., 3]-9, 0, 255)*np.clip(x, 0, 1)[None]*np.clip(y, 0, 1)[:, None]; return Image.fromarray(a.round().astype('uint8'), 'RGBA')
def loop(im, n=90):   # the ledge runs on without a seam: its last part fades into what comes before its first
    a = np.array(im).astype(float); t = np.linspace(0, 1, n)[None, :, None]; a[:, :n] = a[:, :n]*t+a[:, -n:]*(1-t); a = a[:, :-n]; a = np.concatenate([a, a[:, :8]], 1); return Image.fromarray(a.round().astype('uint8'), 'RGBA')   # eight columns more than one turn, so the join has something to overlap
if __name__ == '__main__':
    boxes = json.load(open(f'{SRC}/boxes.json'))
    for n, (b, kind) in boxes.items():
        s, *q = b; im = Image.open(f'{SRC}/{s}.png').crop(q); im = figure(im) if kind == 'figure' else wash(im, kind if isinstance(kind, (int, float)) else 1)
        if n.startswith('land'): im = mist(im)
        if n == 'ledge': im = loop(im)
        im.save(f'{OUT}/{n}.webp', quality=88, method=6); print(n, im.size)
