// The Layered Coast: nine layers, each at its own speed, all of them behind the play. The pictures were painted ahead of time (paint/); here they are only moved.
// Same call as Art.world, so nothing in the game knows the difference.
(function (root) {
  const A = root.Art, { P, PAD, K, rows } = SHEET, TAU = Math.PI * 2, calm = root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const ORDER = [0, 1, 2, 3, 4, 3, 2, 1, 0], moodOf = level => ORDER[(level - 1) % 9];          // nine levels: through the year and back again
  const GOLD = '#ffc53d', GOLD2 = '#c9781a';
  const WORLDS = MOODS.map(m => ({ name: m.name, ground: 'slab' + m.id, pal: [m.sky[0], m.sky[1], m.sky[2], m.sun[0], m.far[0], m.mid[0], m.sea[2], GOLD, GOLD2, m.haze, m.foam, m] }));   // the last one marks it as a coast

  // ---- pictures: the mood on the screen and the next one stay unpacked, the others wait as small files
  const img = {}, open = {}; let asked = 0;
  function load(i) { return img[i] = img[i] || new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { img[i] = null; ok(null); }; im.src = 'coast/' + MOODS[i].id + '.webp'; }); }
  function want(i) { if (open[i]) return open[i].b; if (open[i] === undefined) { open[i] = null; load(i).then(im => { if (!im) { setTimeout(() => { if (!open[i]) delete open[i]; }, 1500); return; } const put = b => { open[i] = { b, at: 0 }; }; root.createImageBitmap ? createImageBitmap(im).then(put, () => put(im)) : put(im); }); } return null; }
  function near(level) { if (asked === level) return; asked = level; const now = moodOf(level), next = moodOf(level % 9 + 1), last = moodOf(level > 1 ? level - 1 : 9); want(now); want(next); nextUp = next; for (const k in open) if (+k !== now && +k !== next && +k !== last && open[k]) { open[k].b.close && open[k].b.close(); delete open[k]; delete skies[k]; } }

  // ---- the sky with its sun, its light and its grain: painted once for each screen size
  const skies = {}; let grainC = null;
  const canvas = (w, h) => { const o = document.createElement('canvas'); o.width = Math.max(1, Math.round(w)); o.height = Math.max(1, Math.round(h)); return o; };
  function grain() { if (grainC) return grainC; grainC = canvas(128, 128); const c = grainC.getContext('2d'), d = c.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() < .5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = Math.random() * 15; } c.putImageData(d, 0, 0); return grainC; }
  function sky(i, W, hy) {
    const S = skies[i]; if (S && S.W === W && S.H === hy) return S.o; const m = MOODS[i], k = 2, o = canvas((W + 40) * k, hy * k), c = o.getContext('2d'), sx = 20 + W * m.sunAt[0], sy = hy * m.sunAt[1], r = m.sunAt[2]; c.scale(k, k);
    let g = c.createLinearGradient(0, 0, 0, hy); g.addColorStop(0, m.sky[0]); g.addColorStop(.58, m.sky[1]); g.addColorStop(1, m.sky[2]); c.fillStyle = g; c.fillRect(0, 0, W + 40, hy + 1);
    g = c.createRadialGradient(sx, sy, r * .8, sx, sy, r * 6); g.addColorStop(0, m.sun[1] + 'a0'); g.addColorStop(.3, m.sun[1] + '45'); g.addColorStop(1, m.sun[1] + '00'); c.fillStyle = g; c.fillRect(0, 0, W + 40, hy + 1);
    if (m.air === 'snow') { c.fillStyle = '#fff'; for (let n = 0; n < 34; n++) { c.globalAlpha = .25 + hash(n) * .6; c.fillRect(hash(n + 5) * (W + 40), hash(n + 60) * hy * .42, 1, 1); } c.globalAlpha = 1; }
    g = c.createLinearGradient(0, sy - r, 0, sy + r); g.addColorStop(0, m.sun[0]); g.addColorStop(1, m.sun[1]); c.fillStyle = g; c.beginPath(); c.arc(sx, sy, r, 0, TAU); c.fill();
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = c.createPattern(grain(), 'repeat'); c.fillRect(0, 0, o.width, o.height); c.scale(k, k); g = c.createLinearGradient(0, 7, 0, 40); g.addColorStop(0, m.sky[0]); g.addColorStop(1, m.sky[0] + '00'); c.fillStyle = g; c.fillRect(0, 0, W + 40, 40);   // plain at the very top, where the view under water runs on in one colour
    skies[i] = { W, H: hy, o }; return o;
  }
  // the next mood gets its sky, its ground and its place in the graphics memory before the gate, not at it
  let nextUp = -1, scale = 0; const warm = {};
  function prepare(c, W, hy) { const b = nextUp >= 0 && open[nextUp] && open[nextUp].b, key = nextUp + ' ' + W + ' ' + hy + ' ' + scale; if (!b || !scale || warm.key === key) return; warm.key = key; const i = nextUp; c.globalAlpha = .01; c.drawImage(b, 0, 0, 1, 1, -30, -30, 1, 1); c.globalAlpha = 1; (root.requestIdleCallback || (f => setTimeout(f, 60)))(() => { sky(i, W, hy); slab(MOODS[i], scale); }, { timeout: 900 }); }
  // one layer, repeated across the screen. off = how far it has moved, y = where its waterline is
  function layer(c, b, name, off, y, W, a = 1) {
    const r = rows[name]; let x = -20, u = ((off - 20) % P + P) % P; c.globalAlpha = a; while (x < W + 20) { const w = Math.min(P - u, W + 20 - x); c.drawImage(b, (PAD + u) * K, r.y0 * K, (w + .6) * K, r.h * K, x, y - r.base, w + .6, r.h); x += w; u = 0; } c.globalAlpha = 1; }

  // speeds: 1 would be the ground he runs on
  const SPEED = { cloudA: .02, cloudB: .035, far: .06, mid: .11, isles: .19, island: .32, near: .52 };
  function world(i, c, W, H, hz, cam, cy, t, Pal, wind) {
    const m = MOODS[i], b = want(i), hy = Math.round(hz) + 2, dy = cy * .09, y0 = hy + dy, T0 = calm ? 0 : t; let g; prepare(c, W, hy + 8);
    c.fillStyle = m.sky[0]; c.fillRect(-20, -20, W + 40, 60 + Math.max(0, dy)); c.drawImage(sky(i, W, hy + 8), -20, dy - 7.5, W + 40, hy + 8);
    if (b) { layer(c, b, 'cloudA', cam * SPEED.cloudA - T0 * 1.6 + 120, hy * .34 + dy, W); layer(c, b, 'cloudB', cam * SPEED.cloudB - T0 * 2.6, hy * .60 + dy, W); }
    // birds
    c.strokeStyle = m.snow === 1 ? '#e8f2f8' : m.trunk; c.lineWidth = 1.1; c.lineCap = 'round'; c.globalAlpha = .7; c.beginPath(); for (let n = 0; n < 4; n++) { const x = ((150 + n * 11 + n % 2 * 4 - cam * .045 + T0 * 4) % (W + 160) + W + 160) % (W + 160) - 60, y = hy * .52 + dy + Math.abs(n - 1.4) * 5, f = Math.sin(T0 * 6 + n * 1.3) * 1.6; c.moveTo(x - 4, y - 1 - f); c.quadraticCurveTo(x - 1.6, y - 2.2, x, y); c.quadraticCurveTo(x + 1.6, y - 2.2, x + 4, y - 1 - f); } c.stroke(); c.globalAlpha = 1;
    if (b) { layer(c, b, 'far', cam * SPEED.far, y0 + .6, W); layer(c, b, 'mid', cam * SPEED.mid, y0 + 1, W); }
    // the sea: light far out, dark behind the play
    g = c.createLinearGradient(0, y0, 0, y0 + 108); g.addColorStop(0, m.sea[0]); g.addColorStop(.16, m.sea[1]); g.addColorStop(.46, m.sea[2]); c.fillStyle = g; c.fillRect(-20, y0, W + 40, H - y0 + 40); c.fillStyle = m.glint; c.globalAlpha = .55; c.fillRect(-20, y0 - .3, W + 40, .8);
    // short strokes on the water. The nearer the row, the faster it goes by: the sea itself lies flat and deep
    for (let n = 0; n < 40; n++) { const d = hash(n), q = d * d, y = y0 + 3 + q * 66, sp = .1 + q * .5, span = W + 60, x = ((hash(n + 40) * span - cam * sp) % span + span) % span - 30, l = 5 + q * 26; c.globalAlpha = (.42 - q * .3) * (.75 + .25 * Math.sin(T0 * 1.8 + n * 2)); c.fillRect(x, y, l, .7 + q * .6); }
    // the sun's road on the water
    const sx = W * m.sunAt[0]; c.fillStyle = m.sun[0]; for (let n = 0; n < 10; n++) { const y = y0 + 2 + n * 3.6, w = (5 + n * 2.1) * (.7 + .3 * Math.sin(T0 * 1.6 + n * 2.1)); c.globalAlpha = .55 - n * .05; c.fillRect(sx - w + Math.sin(T0 + n * 1.7) * 3, y, w * 2, 1.1); } c.globalAlpha = 1;
    if (b) { layer(c, b, 'isles', cam * SPEED.isles, y0 + 7 + cy * .03, W); g = c.createLinearGradient(0, y0 - 30, 0, y0 + 16); g.addColorStop(0, m.haze + '00'); g.addColorStop(.62, m.haze + '4d'); g.addColorStop(1, m.haze + '00'); c.fillStyle = g; c.fillRect(-20, y0 - 30, W + 40, 46);   // mist between the islands
      layer(c, b, 'island', cam * SPEED.island + 40, y0 + 21 + cy * .07, W); layer(c, b, 'near', cam * SPEED.near + 200, y0 + 40 + cy * .14, W); }
    // weather, far enough back to stay behind everything he touches. It thins out before it reaches the rows
    if (m.air && !calm) { const n1 = m.air === 'snow' ? 26 : 13; for (let n = 0; n < n1; n++) { const z = .3 + hash(n) * .7, span = W + 40, fall = hy + 40, y = (hash(n + 9) * fall + t * (9 + 13 * z)) % fall, x = ((hash(n + 70) * span - cam * .16 * z - t * 7 * z + wind * 26 * z + Math.sin(t * 1.1 + n) * 7) % span + span) % span - 20; c.globalAlpha = Math.min(1, (fall - y) / 60) * (.35 + .5 * z);
      if (m.air === 'snow') { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, .5 + z, 0, TAU); c.fill(); } else { c.fillStyle = m.bloom[n % 2]; c.beginPath(); c.ellipse(x, y, .9 + 1.5 * z, .5 + .7 * z, t * (1 + z) + n, 0, TAU); c.fill(); } } c.globalAlpha = 1; }
  }

  // ---- the ground: big dark slabs, so the gold edge he lands on is the clearest line on the screen
  const slabs = {};
  function slab(m, k) {
    const S = slabs[m.id]; if (S && S.k === k) return S.o; const N = 192, o = canvas(N * k, N * k), c = o.getContext('2d'), [a, l, d, x] = m.stone; c.scale(o.width / N, o.height / N); c.fillStyle = x; c.fillRect(0, 0, N, N);
    // cells around scattered points: cut a big square down by the line halfway to every neighbour
    const n = 4, n2 = 4; // n2 even, so the shifted rows repeat
    const pt = (i, j) => { const q = (i % n + n) % n + ((j % n2 + n2) % n2) * n; return [(i + .5 + (hash(q + 3) - .5) * .8 + (j % 2 ? .25 : -.25)) * N / n, (j + .5 + (hash(q + 41) - .5) * .8) * N / n2]; };
    for (let j = -1; j <= n2; j++) for (let i = -1; i <= n; i++) { const p = pt(i, j), q0 = (i % n + n) % n + ((j % n2 + n2) % n2) * n; let S1 = [[-90, -90], [90, -90], [90, 90], [-90, 90]].map(([u, v]) => [p[0] + u, p[1] + v]);
      for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { if (!u && !v) continue; const q = pt(i + u, j + v), nx = q[0] - p[0], ny = q[1] - p[1], L = Math.hypot(nx, ny), lim = L / 2 - 1.2, f = z => ((z[0] - p[0]) * nx + (z[1] - p[1]) * ny) / L - lim, out = []; S1.forEach((e, w) => { const h = S1[(w + 1) % S1.length], fe = f(e), fh = f(h); if (fe <= 0) out.push(e); if (fe * fh < 0) { const r = fe / (fe - fh); out.push([e[0] + (h[0] - e[0]) * r, e[1] + (h[1] - e[1]) * r]); } }); S1 = out; }
      const L1 = S1.length, trace = () => { c.beginPath(); c.moveTo((S1[0][0] + S1[L1 - 1][0]) / 2, (S1[0][1] + S1[L1 - 1][1]) / 2); S1.forEach((e, w) => { const h = S1[(w + 1) % L1]; c.arcTo(e[0], e[1], h[0], h[1], 4.5); }); c.closePath(); }; if (S1.length < 3) continue;
      trace(); c.fillStyle = hash(q0 + 7) < .5 ? a : A.mix(a, d, .6); c.fill(); c.save(); trace(); c.clip(); c.fillStyle = l; c.globalAlpha = .5; c.beginPath(); c.moveTo(p[0] - 40, p[1] - 40); c.lineTo(p[0] + 40, p[1] - 40); c.lineTo(p[0] + 40, p[1] - 6); c.lineTo(p[0] - 40, p[1] - 2 - hash(q0) * 14); c.fill(); c.restore(); c.globalAlpha = 1; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = .7; c.fillStyle = c.createPattern(grain(), 'repeat'); c.fillRect(0, 0, o.width, o.height); slabs[m.id] = { k, o }; return o;
  }
  function terrace(c, x0, x1, y, H, cam, Pal, k, pat, leftOpen, rightOpen) {
    if (!leftOpen) x0 = Math.floor(x0 * k) / k; if (x1 - x0 < .5) return; scale = k; const m = Pal[11], w = x1 - x0, N = 192; c.save(); c.beginPath(); c.rect(x0, y, w, H - y + 10); c.clip();
    c.save(); c.translate(-(cam % N) - N, y); c.scale(1 / k, 1 / k); c.fillStyle = pat; c.fillRect(0, 0, (w + 1200) * k, (H - y + 10) * k); c.restore();
    let g = c.createLinearGradient(0, y, 0, y + 34); g.addColorStop(0, GOLD2 + '66'); g.addColorStop(1, GOLD2 + '00'); c.fillStyle = g; c.fillRect(x0, y, w, 34);
    g = c.createLinearGradient(0, y + 20, 0, y + 150); g.addColorStop(0, m.stone[3] + '00'); g.addColorStop(1, m.stone[3] + 'f2'); c.fillStyle = g; c.fillRect(x0, y, w, H - y + 10); c.restore();
    c.fillStyle = '#0b1826'; const a = x0 - (leftOpen ? 1.6 : 0), e = x1 + (rightOpen ? 1.6 : 0); c.fillRect(a, y - 2.2, e - a, 7.6); if (leftOpen) c.fillRect(a, y - 2, 4, H - y); if (rightOpen) c.fillRect(e - 4, y - 2, 4, H - y);
    c.fillStyle = GOLD2; if (leftOpen) c.fillRect(x0 - .4, y, 1.7, H - y); if (rightOpen) c.fillRect(x1 - 1.3, y, 1.7, H - y); c.fillStyle = GOLD; c.fillRect(a + (leftOpen ? 1 : 0), y - 1.4, e - a - (leftOpen ? 1 : 0) - (rightOpen ? 1 : 0), 5); c.fillStyle = '#fff1b8'; c.fillRect(x0, y - 1.4, w, 1.2);
  }
  // put the new ground next to the old one, so both looks run in one game
  const old = A.terrace, oldDeck = A.deck;
  A.terrace = (...q) => q[6][11] ? terrace(...q) : old(...q);
  A.deck = (c, x0, x1, y, W, cam, Pal, k, pat, kind, lean) => { if (!Pal[11]) return oldDeck(c, x0, x1, y, W, cam, Pal, k, pat, kind, lean); const h = 18; c.fillStyle = '#0b1826'; c.beginPath(); c.roundRect(x0 - 3, y - 2, x1 - x0 + 6, h + 3.4, 5); c.fill(); c.save(); c.beginPath(); c.roundRect(x0 - 1.4, y, x1 - x0 + 2.8, h, 4); c.clip(); terrace(c, Math.max(-40, x0 - 6), Math.min(W + 40, x1 + 6), y + 1, y + h, cam, Pal, k, pat, false, false); c.restore(); c.fillStyle = GOLD; c.beginPath(); c.roundRect(x0 - 2, y - 1.4, x1 - x0 + 4, 5, 2); c.fill(); c.fillStyle = '#fff1b8'; c.fillRect(x0, y - 1.4, x1 - x0, 1.2); };
  // a light line round the hero, as on the art sheets: his shape in one colour, laid behind him eight times
  const cut = canvas(8, 8), RIM = '#fff8e8';
  function hero(c, x, y, o) {
    if (A.rim && !o.dizzy) { const T = c.getTransform(), k = Math.hypot(T.a, T.b), n = Math.ceil(150 * k); if (cut.width !== n) cut.width = cut.height = n; const v = cut.getContext('2d'); v.setTransform(1, 0, 0, 1, 0, 0); v.globalCompositeOperation = 'source-over'; v.clearRect(0, 0, n, n); v.setTransform(k, 0, 0, k, n / 2, n * .74); plain(v, 0, 0, { ...o, bare: true }); v.setTransform(1, 0, 0, 1, 0, 0); v.globalCompositeOperation = 'source-in'; v.fillStyle = A.rim; v.fillRect(0, 0, n, n);
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.drawImage(cut, x - 75 + Math.cos(a) * 2.5, y - 111 + Math.sin(a) * 2.5, 150, 150); } }
    plain(c, x, y, o);
  }
  const plain = A.hero; A.hero = hero;
  MOODS.forEach(m => A['slab' + m.id] = k => slab(m, k));
  const flat = A.world; A.world = (i, c, W, H, hz, cam, cy, t, Pal, wind, mill) => Pal[11] ? world(i, c, W, H, hz, cam, cy, t, Pal, wind) : flat(i, c, W, H, hz, cam, cy, t, Pal, wind, mill);
  root.Coast = { WORLDS, moodOf, near, ready: i => !!(open[i] && open[i].b), SPEED, dress(v) { A.rim = v ? RIM : ''; } };
})(window);
