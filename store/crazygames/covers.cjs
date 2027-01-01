// The three covers, drawn with the game's own pictures. node store/crazygames/covers.cjs <folder to put them in>. First node store/crazygames/pack.mjs.
const fs = require('fs'), path = require('path'), serve = require('./serve.cjs'), { chromium } = require('playwright'), TO = path.resolve(process.argv[2] || path.join(__dirname, 'out-covers')); fs.mkdirSync(TO, { recursive: true });
const C = [   // w, h, picture height in game units, ground, hero [x, y, size, tilt], title [x, y, size, lines apart], fish [[x, size, colour]], where in the coast
  { name: 'landscape-1920x1080', w: 1920, h: 1080, H: 232, y: 196, hero: [304, 173, 1.92, .14], title: [121, 84, 62], fish: [[186, 22, 1], [236, 22, 0], [378, 22, 0]], pop: [309, 184], cam: 0, far: 1.07 },
  { name: 'portrait-800x1200', w: 800, h: 1200, H: 348, y: 300, hero: [116, 276, 1.92, .14], title: [116, 62, 56], fish: [[30, 24, 0], [204, 24, 1]], pop: [121, 288], cam: 150 },
  { name: 'square-800x800', w: 800, h: 800, H: 232, y: 206, hero: [116, 190, 1.26, .14], title: [116, 44, 44], fish: [[36, 21, 0], [197, 21, 1]], pop: [119, 198], cam: 150 },
];
(async () => { const s = await serve(), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); await p.goto(s.url); await p.waitForSelector('#splash', { state: 'detached' });
  for (const q of C) { const d = await p.evaluate(async q => {
    const A = Art, v = document.createElement('canvas'); v.width = q.w; v.height = q.h; const c = v.getContext('2d'), k = q.h / q.H, W = q.w / k, H = q.H, P = Coast.WORLDS[0].pal, [hx, hy, hz, tilt] = q.hero, [px, py] = q.pop; c.scale(k, k); await document.fonts.load('60px Lalezar');
    c.save(); c.scale(q.far || 1, q.far || 1); A.world(0, c, W, H, (q.y - 104) / (q.far || 1), q.cam, 0, 1, P, 0, 0); c.restore(); A.terrace(c, -30, W + 30, q.y, H + 20, 0, P, k, null, false, false, 'slab', 0);
    // light behind him
    const g = c.createRadialGradient(hx, hy - 34 * hz, 4, hx, hy - 34 * hz, 62 * hz); g.addColorStop(0, '#fff8d8cc'); g.addColorStop(.5, '#fff1b84d'); g.addColorStop(1, '#fff1b800'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // the one he has just popped
    c.save(); c.translate(px, py); c.strokeStyle = '#fff4dc'; c.lineCap = 'round'; for (let i = 0; i < 13; i++) { const a = Math.PI + i / 12 * Math.PI, r0 = 15 * hz, r1 = r0 + (i % 2 ? 6 : 10) * hz * .7; c.lineWidth = 1.9 * hz; c.beginPath(); c.moveTo(Math.cos(a) * r0 * 1.25, Math.sin(a) * r0 * .62); c.lineTo(Math.cos(a) * r1 * 1.25, Math.sin(a) * r1 * .62); c.stroke(); }
    c.globalAlpha = .95; c.fillStyle = '#fff4dc'; for (const [x, y, r] of [[-17, 2, 8], [-8, -3, 9], [4, -2, 10], [15, 2, 8], [-27, 5, 5], [25, 5, 5]]) { A.el(c, x * hz * .62, y * hz * .62, r * hz * .62, r * hz * .62); c.fill(); } c.globalAlpha = 1; c.restore();
    for (const [x, r, col] of q.fish) A.fish(c, x, q.y - r * .98, r, { t: x * .1, dir: -1, c: col, lx: hx - x, ly: -60, scared: 1, sq: 0 });
    c.save(); c.translate(hx, hy); c.rotate(tilt); c.scale(hz, hz); A.hero(c, 0, 0, { phi: 0, spin: 0, sx: 1, sy: 1, lean: 0, t: 1, look: 0 }); c.restore();
    const [tx, ty, ts] = q.title; c.textAlign = 'center'; c.lineJoin = 'round'; GAME.title.forEach((t, i) => { const z = i ? ts * 1.13 : ts; c.font = z + 'px Lalezar'; const y = ty + i * ts * .84; c.strokeStyle = '#2b2138'; c.lineWidth = ts * .2; c.strokeText(t, tx, y + ts * .05); c.strokeText(t, tx, y); c.fillStyle = i ? '#ffc53d' : '#fff4dc'; c.fillText(t, tx, y); });
    return v.toDataURL('image/png'); }, q); fs.writeFileSync(path.join(TO, 'cover-' + q.name + '.png'), Buffer.from(d.split(',')[1], 'base64')); }
  await b.close(); s.close(); })();
