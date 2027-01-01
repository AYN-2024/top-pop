// The Layered Coast: the rendered layers, each at its own speed, all of them behind the play. pack.py lays them on one sheet for each mood; here they are only moved.
// Order, places and speeds come from the layers' own list (moods.js). Same call as Art.world, so nothing in the game knows the difference.
(function (root) {
  const A = root.Art, D = root.COAST, MOODS = D.moods, L = D.layers, P = D.period, TAU = Math.PI * 2, calm = root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const ORDER = [0, 1, 2, 3, 4, 3, 2, 1, 0], moodOf = level => ORDER[(level - 1) % 9];          // nine levels: through the year and back again
  const GOLD = '#ffc53d', GOLD2 = '#c9781a';
  const WORLDS = MOODS.map(m => ({ name: m.name, ground: 'slab', pal: [m.sky[0], m.sky[10], m.sky[21], '#fff4cf', m.sky[10], m.sky[21], m.sea[8], GOLD, GOLD2, '#fff4dc', A.mix(m.sea[7], '#ffffff', .16), m] }));   // the last one marks it as a coast

  // ---- pictures: only the mood on the screen and the next one are loaded. The last one stays for two seconds, while the new one opens over it at the gate
  const img = {}, open = {}; let asked = 0, rock = null;
  const load = src => img[src] = img[src] || new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { img[src] = null; ok(null); }; im.src = src; });
  const unpack = im => root.createImageBitmap ? createImageBitmap(im).catch(() => im) : Promise.resolve(im);
  const getRock = () => load('coast/stone.webp').then(im => im ? unpack(im).then(b => { rock = b; }) : setTimeout(getRock, 1500)); getRock();
  function want(i) { if (open[i]) return open[i].b; if (open[i] === undefined) { open[i] = null; load('coast/' + MOODS[i].id + '.webp').then(im => { if (!im) { setTimeout(() => { if (!open[i]) delete open[i]; }, 1500); return; } unpack(im).then(b => { open[i] = { b }; }); }); } return null; }
  let nextUp = -1; const warm = {};
  function near(level) { if (asked === level) return; asked = level; const now = moodOf(level), next = moodOf(level % 9 + 1), last = moodOf(level > 1 ? level - 1 : 9); want(now); nextUp = next; if (level === 1) want(next); else setTimeout(() => { if (asked === level) want(next); }, 4000);   /* never at the gate itself: unpacking a picture takes time */ const drop = keep => { for (const k in open) if (!keep.includes(+k) && open[k]) { open[k].b.close && open[k].b.close(); delete open[k]; delete warm[k]; delete img['coast/' + MOODS[k].id + '.webp']; } }; drop([now, next, last]); setTimeout(() => { if (asked === level) drop([now, next]); }, 2000); }
  // the next mood goes to the graphics memory before the gate, not at it
  function prepare(c) { const o = open[nextUp]; if (!o || warm[nextUp]) return; warm[nextUp] = true; c.globalAlpha = .01; c.drawImage(o.b, 0, 0, 1, 1, -30, -30, 1, 1); c.globalAlpha = 1; }

  const grads = (c, y0, y1, cols) => { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); return g; };
  // one that repeats, and one that stands alone and comes back once it is well out of sight
  function strip(c, b, name, off, hy, W) { const l = L[name], h = l.h / D.px; let x = -20, u = ((-20 - l.x + off) % P + P) % P; while (x < W + 20) { const w = Math.min(P - u, W + 20 - x); c.drawImage(b, l.sx + D.pad + u * D.px, l.sy, (w + .5) * D.px, l.h, x, hy + l.y, w + .5, h); x += w; u = 0; } }
  function alone(c, b, name, x, hy, W) { const l = L[name], w = l.w / D.px; if (x < W + 20 && x + w > -20) c.drawImage(b, l.sx, l.sy, l.w, l.h, x, hy + l.y, w, l.h / D.px); }
  // an island moves as one whole, and comes back after a gap that is never the same twice. [step, how much the gap changes], in game units
  const BACK = { islet: [330, 150], arch: [390, 150], near: [420, 170] };
  const spots = (name, off, W) => { const l = L[name], w = l.w / D.px, [step, play] = BACK[name], out = []; for (let k = Math.max(0, Math.floor((off - l.x - w - play) / step)); ; k++) { const x = l.x + k * step + (k ? (hash(k * 3.7 + l.sx) - .5) * play : 0) - off; if (x > W + 20 + play) break; if (x < W + 20 && x + w > -20) out.push(x); } return out; };
  const isle = (c, b, name, off, hy, W) => { for (const x of spots(name, off, W)) alone(c, b, name, x, hy, W); };

  function world(i, c, W, H, hz, cam, cy, t, Pal) {
    const m = MOODS[i], b = want(i), u = c.getTransform().d || 1, hy = Math.round((hz + 104 - D.shore + cy * .09) * u) / u   /* whole pixels of the screen, so the horizon does not step while the lens moves */, T0 = calm ? 0 : t, near = cam + root.Coast.rush, S = n => (n === 'islet' || n === 'arch' || n === 'near' ? near : cam) * L[n].speed;   /* rush = how much further the nearer islands and the marks on the water have gone by at speed */  prepare(c);
    c.fillStyle = grads(c, 0, hy, m.sky); c.fillRect(-20, -20, W + 40, hy + 21);
    const sun = 70 * Math.sin(cam * L.disc.speed / 70);                       // the listed speed at the start, but the sun never leaves the sky
    if (b) { alone(c, b, 'glow', L.glow.x - sun, hy, W); alone(c, b, 'disc', L.disc.x - sun, hy, W); strip(c, b, 'clouds', S('clouds') - T0 * 1.2, hy, W); strip(c, b, 'far', S('far'), hy, W); strip(c, b, 'hills', S('hills'), hy, W); strip(c, b, 'mist', S('mist'), hy, W); }
    c.fillStyle = grads(c, hy, Math.max(hy + D.deep, H + 20), m.sea); c.fillRect(-20, hy, W + 40, H - hy + 40); c.fillStyle = m.line; c.fillRect(-20, hy, W + 40, .5);
    if (b) strip(c, b, 'glints', sun, hy, W);
    // the small marks on the water that go by at the study's own speeds, .09 far out to .35 close by
    c.fillStyle = '#ffffff'; for (let n = 0; n < 22; n++) { const q = hash(n) ** 1.6, y = hy + 7 + q * 104, span = W + 60, x = ((hash(n + 40) * span - near * (.09 + .26 * q)) % span + span) % span - 30; c.globalAlpha = .17 + .07 * Math.sin(T0 * 1.8 + n * 2); c.fillRect(x, y, 6 + q * 9, .55 + q * .25); } c.globalAlpha = 1;
    if (b) { isle(c, b, 'islet', S('islet'), hy, W); isle(c, b, 'arch', S('arch'), hy, W); isle(c, b, 'near', S('near'), hy, W); }
  }

  // ---- the ground: the shared stone, with a gold edge to land on
  function terrace(c, x0, x1, y, H, cam, Pal, k, pat, leftOpen, rightOpen) {
    if (!leftOpen) x0 = Math.floor(x0 * k) / k; if (x1 - x0 < .5) return; const w = x1 - x0, h = D.stone.h / D.px; c.save(); c.beginPath(); c.rect(x0, y, w, H - y + 10); c.clip(); c.fillStyle = D.stone.deep; c.fillRect(x0, y, w, H - y + 10);
    if (rock) { let x = x0, u = ((x0 + cam) % P + P) % P; while (x < x1) { const q = Math.min(P - u, x1 - x); c.drawImage(rock, D.pad + u * D.px, 0, (q + .5) * D.px, D.stone.h, x, y, q + .5, h); x += q; u = 0; } } c.restore();
    c.fillStyle = '#0b1826'; const a = x0 - (leftOpen ? 1.6 : 0), e = x1 + (rightOpen ? 1.6 : 0); c.fillRect(a, y - 2.2, e - a, 7.6); if (leftOpen) c.fillRect(a, y - 2, 4, H - y); if (rightOpen) c.fillRect(e - 4, y - 2, 4, H - y);
    c.fillStyle = GOLD2; if (leftOpen) c.fillRect(x0 - .4, y, 1.7, H - y); if (rightOpen) c.fillRect(x1 - 1.3, y, 1.7, H - y); c.fillStyle = GOLD; c.fillRect(a + (leftOpen ? 1 : 0), y - 1.4, e - a - (leftOpen ? 1 : 0) - (rightOpen ? 1 : 0), 5); c.fillStyle = '#fff1b8'; c.fillRect(x0, y - 1.4, w, 1.2);
  }
  // put the new ground next to the old one, so both looks run in one game
  const old = A.terrace, oldDeck = A.deck;
  A.terrace = (...q) => q[6][11] ? terrace(...q) : old(...q);
  A.deck = (c, x0, x1, y, W, cam, Pal, k, pat, kind, lean) => { if (!Pal[11]) return oldDeck(c, x0, x1, y, W, cam, Pal, k, pat, kind, lean); const h = 18; c.fillStyle = '#0b1826'; c.beginPath(); c.roundRect(x0 - 3, y - 2, x1 - x0 + 6, h + 3.4, 5); c.fill(); c.save(); c.beginPath(); c.roundRect(x0 - 1.4, y, x1 - x0 + 2.8, h, 4); c.clip(); terrace(c, Math.max(-40, x0 - 6), Math.min(W + 40, x1 + 6), y + 1, y + h, cam, Pal, k, pat, false, false); c.restore(); c.fillStyle = GOLD; c.beginPath(); c.roundRect(x0 - 2, y - 1.4, x1 - x0 + 4, 5, 2); c.fill(); c.fillStyle = '#fff1b8'; c.fillRect(x0, y - 1.4, x1 - x0, 1.2); };
  // a light line round the hero, as on the art sheets: his shape in one colour, laid behind him eight times
  const cut = document.createElement('canvas'), RIM = '#fff8e8';
  function hero(c, x, y, o) {
    if (A.rim && !o.dizzy) { const T = c.getTransform(), k = Math.hypot(T.a, T.b), n = Math.ceil(150 * k); if (cut.width !== n) cut.width = cut.height = n; const v = cut.getContext('2d'); v.setTransform(1, 0, 0, 1, 0, 0); v.globalCompositeOperation = 'source-over'; v.clearRect(0, 0, n, n); v.setTransform(k, 0, 0, k, n / 2, n * .74); plain(v, 0, 0, { ...o, bare: true }); v.setTransform(1, 0, 0, 1, 0, 0); v.globalCompositeOperation = 'source-in'; v.fillStyle = A.rim; v.fillRect(0, 0, n, n);
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.drawImage(cut, x - 75 + Math.cos(a) * 2.5, y - 111 + Math.sin(a) * 2.5, 150, 150); } }
    plain(c, x, y, o);
  }
  const plain = A.hero; A.hero = hero;
  A.slab = () => A.stone(1);                                                 // the game asks for a pattern; this ground draws itself
  const flat = A.world; A.world = (i, c, W, H, hz, cam, cy, t, Pal, wind, mill) => Pal[11] ? world(i, c, W, H, hz, cam, cy, t, Pal, wind) : flat(i, c, W, H, hz, cam, cy, t, Pal, wind, mill);
  const again = () => { for (const k in open) delete open[k]; for (const k in warm) delete warm[k]; for (const k in img) delete img[k]; rock = null; getRock(); };   // the pictures are fetched and unpacked anew
  root.Coast = { rush: 0, again, WORLDS, moodOf, near, ready: i => !!(open[i] && open[i].b), spots, loaded: () => Object.keys(open).filter(k => open[k]).length, outline(v) { A.rim = v ? RIM : ''; } };
})(window);
