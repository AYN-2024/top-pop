# Cuts the sheets of the big heads.   python3 lab/heads/cut-heads.py <sheets folder> <pictures folder>/grown      (run cut.py first: the tops, the gull and the gate come from there)
import sys, os, numpy as np
from PIL import Image
here = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cut.py')).read().split('\nS1, S2, S3')[0]; exec(here)
S6, S7, S8 = (key(Image.open(os.path.join(SRC, 'sheet%d.png' % i))) for i in (6, 7, 8))
# ---- In a full group the next head hides whatever sticks out to the left, and at speed the dark phone was lost. So the phone comes in front of the mouth with its screen lit, and the finger goes up above the head.
PHONE, HAND = trim(S7.crop((480, 584, 700, 899))), trim(S7.crop((1215, 574, 1430, 914)))
a = np.asarray(PHONE).astype(float).copy(); d = np.clip((120 - a[..., :3].max(-1)) / 30, 0, 1)[..., None]; a[..., :3] = a[..., :3] * (1 - d) + (np.array([222, 246, 240]) + (a[..., :3] - 60) * .6) * d; PHONE = Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
def sign(cx, cy, im, w, x, y):    # the old sign goes, the new one stands in its place. x, y = its middle, from the middle of the ball
    global S6
    a = np.asarray(S6).copy(); yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]; a[(np.hypot(xx - cx, yy - cy) > 126) & (xx < cx - 60) & (xx > cx - 240) & (yy > cy - 110) & (yy < cy + 190), 3] = 0
    S6 = Image.fromarray(a); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); S6.alpha_composite(im, (cx + x - im.width // 2, cy + y - im.height // 2))
a = np.asarray(S6).copy(); yy, xx = np.mgrid[:1024, :1536]      # the boots go, the game draws walking ones
for i, cx in enumerate((196, 585, 915, 1371)):
    for cy in (255, 735): a[(yy > cy + (117 if i == 2 else 105)) & (yy < cy + 190) & (np.hypot(xx - cx, yy - cy) > 129) & (abs(xx - cx) < (103 if i == 2 else 110 if i < 2 else 104)), 3] = 0
S6 = Image.fromarray(a)
for cy in (255, 735): sign(585, cy, PHONE, 128, -84, 34); sign(1371, cy, HAND, 128, -92, -50)
# ---- the four heads, calm and frightened. One frame for all: middle of the ball = (200, 195), half the ball = 125
for i, cx in enumerate((196, 585, 915, 1371)):
    for name, cy in (('head', 255), ('panic', 735)):
        im = Image.new('RGBA', (440, 376)); im.paste(S6.crop((max(0, cx - 200), cy - 195, min(1536, cx + (200 if i == 1 else 240)), cy + 181)), (max(0, 200 - cx), 0)); save(im, name + str(i), 188)
# ---- just popped: the empty skins, and the signs that come off. The plum one is dyed for the boss
D7 = [S7.crop((40 + 372 * i, 110, 370 + 372 * i, 412)) for i in range(4)]
for i, im in enumerate(D7): save(im, 'gone%d' % i, 150)
save(dye(D7[0], 252, .62, .62), 'gone4', 260)
for i, box in enumerate(((20, 669, 390, 839), (480, 584, 700, 899), (780, 594, 1110, 899), (1215, 574, 1430, 914))): save(PHONE if i == 1 else trim(S7.crop(box)), 'sign%d' % i, 110 if i else 80)
# ---- the friend: calm, furious, frightened, in one frame. Middle of the feet = (250, 480). His name plate is left empty, the game writes on it. And his sidekick, the small boss between the waves
for n, x, y in (('boss', 419, 490), ('boss-rage', 1125, 490), ('boss-alarm', 419, 1002)): save(S8.crop((x - 250, y - 480, x + 250, y + 12)), n, 420)
save(S8.crop((910, 690, 1332, 936)), 'mini', 250); save(S8.crop((286, 325, 504, 409)), 'plate', 84); save(trim(S8.crop((200, 10, 640, 420))), 'face', 120)
