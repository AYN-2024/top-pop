// Paints the coast once, ahead of time: base colour, depth, texture, light and shadow, reflections, mist, grain. bake.js saves the result; the game only moves the finished layers.
(function (root) {
  const TAU = Math.PI * 2, { P, PAD, K, rows } = SHEET;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)), mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const canvas = (w, h) => { const o = document.createElement('canvas'); o.width = Math.round(w * K); o.height = Math.round(h * K); const c = o.getContext('2d'); c.scale(K, K); c.lineJoin = c.lineCap = 'round'; return [o, c]; };
  const poly = (c, pts, col, a = 1) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); c.globalAlpha = 1; };
  const el = (c, x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); };
  // everything near an edge is drawn again on the other side, so the picture repeats without a seam
  const wrap = (c, f) => { for (const d of [-P, 0, P]) { c.save(); c.translate(d, 0); f(c); c.restore(); } };

  // ---- mountains: a jagged line, a lit face to the right of every peak, a dark one to the left
  function mountains(c, m, R, o) {
    const { base, amp, n, cols, rough } = o, pts = []; for (let i = 0; i < n; i++) { const x = i * P / n, u = x / P * TAU; const big = .5 + .28 * Math.sin(u * o.f[0] + o.ph) + .22 * Math.sin(u * o.f[1] + o.ph * 2.3); pts.push([x + (R() - .5) * P / n * .5, base - amp * Math.max(.1, big + (i % 2 ? rough : -rough) * (.5 + R()))]); }
    const line = []; for (const d of [-P, 0, P]) pts.forEach(([x, y]) => line.push([x + d, y]));
    poly(c, [[-P, base + 30], ...line, [P * 2, base + 30]], cols[0]);
    const N = pts.length, slivers = []; for (let i = 0; i < N; i++) { const p = pts[i], a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], ax = i ? a[0] : a[0] - P, bx = i < N - 1 ? b[0] : b[0] + P; if (p[1] > a[1] || p[1] > b[1]) continue;
      const h = base - p[1], foot = p[1] + h * (.62 + R() * .3), zig = (x0, y0, x1, y1, q) => { const l = []; for (let k = 1; k < 5; k++) l.push([x0 + (x1 - x0) * k / 5 + (k % 2 ? q : -q) * (.6 + R() * .7), y0 + (y1 - y0) * k / 5]); return l; };
      slivers.push([[p, [bx, b[1]], [bx + 2, Math.max(foot, b[1] + 3)], ...zig(p[0] + 1, p[1], bx - 1, foot, 3.2).reverse()], cols[1], o.light ?? .85]);
      slivers.push([[p, ...zig(p[0], p[1], p[0] - h * .12, foot, 2.6), [ax + (p[0] - ax) * .3, foot + 2], [ax, a[1]]], cols[2], .75]);
      for (let k = 0; k < 5; k++) { const x = p[0] + (R() - .35) * h * .9, y = p[1] + h * (.35 + R() * .45), l = h * (.14 + R() * .2); slivers.push([[[x, y], [x + l * .55, y + l * .7], [x + l * .3, y + l], [x + l * .1, y + l * .55]], R() < .6 ? cols[1] : cols[2], .5]); } }
    c.save(); c.beginPath(); c.moveTo(-P, base + 30); line.forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(P * 2, base + 30); c.clip(); wrap(c, c => slivers.forEach(s => poly(c, ...s))); c.restore();
  }
  // ---- rolling hills with worked steps in them
  function hills(c, m, R, o) {
    const f = x => { const u = x / P * TAU; return o.base - o.amp * (.5 + .3 * Math.sin(u * o.f[0] + o.ph) + .2 * Math.sin(u * o.f[1] + o.ph * 1.7)); };
    const shape = dy => { const l = [[-10, o.base + 20]]; for (let x = -10; x <= P + 10; x += 2) l.push([x, Math.min(o.base + 20, f(x) + dy(x))]); l.push([P + 10, o.base + 20]); return l; };
    poly(c, shape(() => 0), o.cols[0]);
    c.save(); c.beginPath(); shape(() => 0).forEach(([x, y]) => c.lineTo(x, y)); c.clip();
    for (let k = 0; k < 7; k++) { const d = 2.5 + k * 4.2, ph = R() * 6; c.strokeStyle = k % 2 ? o.cols[2] : o.cols[1]; c.globalAlpha = .55; c.lineWidth = 1.1 + R(); c.setLineDash([26 + R() * 40, 14 + R() * 30]); c.lineDashOffset = R() * 50; c.beginPath(); for (let x = -10; x <= P + 10; x += 3) c.lineTo(x, f(x) + d + Math.sin(x / P * TAU * 5 + ph) * 1.6); c.stroke(); } c.setLineDash([]); c.globalAlpha = 1;
    // the side away from the sun
    for (let x = 0; x < P; x += 3) { const s = f(x + 3) - f(x - 3); if (s < 0) { c.fillStyle = o.cols[2]; c.globalAlpha = Math.min(.5, -s * .14); c.fillRect(x, 0, 3.05, 90); } } c.globalAlpha = 1; c.restore();
    for (let i = 0; i < o.trees; i++) { const x = R() * P, y = f(x) + 1 + R() * o.amp * .4, s = 1.6 + R() * 2.2; wrap(c, c => { if (R() < 0) return; const [d, , l] = m.tree; c.fillStyle = mix(d, o.cols[0], .35); if (i % 3) { el(c, x, y - s * .8, s * 1.1, s * .8); c.fill(); c.fillStyle = mix(m.snow ? '#ffffff' : l, o.cols[0], .4); el(c, x + s * .3, y - s * 1.1, s * .6, s * .36); c.fill(); } else { c.beginPath(); c.moveTo(x - s * .5, y); c.quadraticCurveTo(x - s * .7, y - s * 1.6, x, y - s * 3.2); c.quadraticCurveTo(x + s * .7, y - s * 1.6, x + s * .5, y); c.fill(); } }); }
  }
  // ---- trees: a bent trunk, and a flat crown in three tones, lit from the right
  function crown(c, m, R, x, y, w, h, bare) {
    const [d, k, l] = m.tree, lump = (n, dy, s, col, a = 1, dx = 0) => { c.fillStyle = col; c.globalAlpha = a; for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, e = Math.sqrt(1 - u * u * .85); el(c, x + dx + u * w * .84 * (.94 + R() * .1), y + dy - e * h * .42 * (.7 + R() * .5), w * s * (.8 + R() * .5), h * s * 1.15 * (.6 + e * .5)); c.fill(); } c.globalAlpha = 1; };
    if (!bare) lump(9, h * .10, .22, mix(d, '#0a1a2a', .25)); lump(9, 0, .2, d, bare ? .55 : 1); lump(8, -h * .14, .17, k, bare ? .8 : 1); lump(6, -h * .3, .13, l, 1, w * .1); if (m.snow === 1) lump(8, -h * .38, .15, '#ffffff', 1, w * .04);
    if (m.bloomy) { const n = Math.round(w * 5 * m.bloomy); for (let i = 0; i < n; i++) { const a = R() * TAU, q = Math.sqrt(R()); c.fillStyle = m.bloom[R() < .55 ? 0 : 1]; c.globalAlpha = .9; el(c, x + Math.cos(a) * q * w * .95, y - h * .3 + Math.sin(a) * q * h * .5, .5 + R() * .75, .45 + R() * .6); c.fill(); } c.globalAlpha = 1; }
  }
  function tree(c, m, R, x, y, s, lean) {
    const h = 25 * s, tx = x + lean * h * .5, ty = y - h, bare = m.bloomy === 1, limb = (x0, y0, cx, cy, x1, y1, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke(); };
    for (const [col, o, g] of [[m.trunk, 0, 1], [mix(m.trunk, m.rock[1], .45), .5 * s, .32]]) { c.strokeStyle = col; limb(x + o, y + 1, x + lean * h * .1 + o, y - h * .5, tx - lean * 3 * s + o, ty + 6 * s, 2.9 * s * g); limb(x + lean * h * .22 + o, y - h * .5, x - 5 * s, y - h * .72, tx - 11 * s, ty + 2 * s, 1.7 * s * g); limb(tx - lean * 3 * s + o, ty + 8 * s, tx + 4 * s, ty + 5 * s, tx + 10 * s, ty + 1.5 * s, 1.6 * s * g); limb(tx - 4 * s + o, ty + 8 * s, tx - 3 * s, ty + 3 * s, tx + 1 * s, ty - 1 * s, 1.5 * s * g); }
    crown(c, m, R, tx - 8 * s, ty + 1.5 * s, 10 * s, 6.5 * s, bare); crown(c, m, R, tx + 8 * s, ty + .5 * s, 11 * s, 6.5 * s, bare); crown(c, m, R, tx, ty - 4 * s, 13 * s, 8 * s, bare);
    if (bare) { c.strokeStyle = m.trunk; for (let i = 0; i < 6; i++) limb(tx + (i - 2.5) * 1.5 * s, ty + 3 * s, tx + (i - 2.5) * 4 * s, ty, tx + (i - 2.5) * 6 * s, ty - 5 * s + Math.abs(i - 2.5) * 1.6 * s, .6 * s); }
  }
  function bush(c, m, R, x, y, w, h) { crown(c, m, R, x, y, w, h, false); }
  // ---- an island. top = its outline from left to right, holes = arches cut through it
  function island(m, seed, w, h, o) {
    const R = rng(seed), [cv, c] = canvas(w, h + 40), pts = o.top, Y = h;             // Y: the waterline
    const at = x => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, ya] = pts[i - 1], [b, yb] = pts[i], t = (x - a) / (b - a), s = t * t * (3 - 2 * t); return Y - (ya + (yb - ya) * s); } return Y; }, x0 = pts[0][0], x1 = pts[pts.length - 1][0];
    const [rk, rl, rd, rx] = m.rock;
    const outline = (d = 0) => { c.beginPath(); c.moveTo(x0, Y + 1); for (let x = x0; x <= x1; x += 1) c.lineTo(x, at(x) + d); c.lineTo(x1, Y + 1); c.closePath(); };
    (o.behind || []).forEach(q => tree(c, m, R, q[0], at(q[0]) + 2, q[1], q[2]));
    const [bv, b] = canvas(w, h + 40), main = c; { const c = b; c.beginPath(); c.moveTo(x0, Y + 1); for (let x = x0; x <= x1; x += 1) c.lineTo(x, at(x)); c.lineTo(x1, Y + 1); c.closePath(); c.fillStyle = rk; c.fill(); c.save(); c.clip();
      // standing slabs of rock: light where they face the sun, dark where they turn away
      for (let x = x0 - 4; x < x1; ) { const s = 3.5 + R() * 6.5, y = at(x + s / 2), H = Y - y, q = R(); poly(c, [[x, y - 2], [x + s * .6, y - 2], [x + s * (.5 + R() * .4), Y + 2], [x - 1, Y + 2]], q < .6 ? rl : rk, .95); poly(c, [[x + s * .62, y - 2], [x + s, y - 2], [x + s * 1.05, Y + 2], [x + s * .7, Y - H * R() * .3]], rd, .75);
        for (let k = 0; k < 3; k++) { const yy = y + H * (.3 + R() * .6), l = s * (.3 + R() * .5); poly(c, [[x + R() * s * .5, yy], [x + l, yy + 1.5], [x + l * .8, yy + 3 + R() * 3], [x + R() * 2, yy + 2]], R() < .5 ? rd : rl, .55); } x += s; }
      let g = c.createLinearGradient(0, Y - h * .55, 0, Y); g.addColorStop(0, rx + '00'); g.addColorStop(1, rx + '66'); c.fillStyle = g; c.fillRect(0, 0, w, h + 40);                    // shadow gathers at the foot
      g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, rx + '66'); g.addColorStop(.6, rx + '00'); c.fillStyle = g; c.fillRect(0, 0, w, h + 40);
      // the green on top, hanging over the edge in tongues
      const cap = (d0, d1, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x0, 0); for (let x = x0; x <= x1; x += 1) { const k = Math.min(1, (Y - at(x)) / 16); c.lineTo(x, at(x) + (d0 + d1 * (.5 + .5 * Math.sin(x * .33 + d0) * Math.sin(x * .13 + d1))) * k); } c.lineTo(x1, 0); c.fill(); };
      cap(5, 9, mix(m.grass[0], rx, .35)); cap(4, 7, m.grass[0]); cap(2.4, 4.4, m.grass[1]); cap(.9, 1.6, m.grass[2]);
      if (m.snow && m.snow < 1) for (let x = x0 + 6; x < x1 - 6; x += 9 + R() * 16) { c.fillStyle = '#ffffff'; el(c, x, at(x) + 1.2, 3 + R() * 5, 1.3 + R()); c.fill(); }
      c.restore();
      for (const [hx, hw, hh] of o.holes || []) { const arch = (dx, q) => { c.beginPath(); c.moveTo(hx - hw * q + dx, Y + 3); c.lineTo(hx - hw * q + dx, Y - hh * q * .5); c.bezierCurveTo(hx - hw * .9 * q + dx, Y - hh * 1.12 * q, hx + hw * .8 * q + dx, Y - hh * 1.2 * q, hx + hw * q + dx, Y - hh * .45 * q); c.lineTo(hx + hw * q + dx * .4, Y + 3); c.closePath(); };
        arch(0, 1.0); c.fillStyle = rx; c.fill(); c.save(); c.clip(); arch(3.2, .96); c.fillStyle = mix(rx, rd, .5); c.fill(); c.restore(); c.globalCompositeOperation = 'destination-out'; arch(-2.4, .84); c.fill(); c.globalCompositeOperation = 'source-over'; } }
    main.drawImage(bv, 0, 0, w, h + 40);
    // flowers in the grass, bushes, trees
    const inHole = x => (o.holes || []).some(([hx, hw]) => Math.abs(x - hx) < hw * 1.1);
    for (let i = 0; i < w * .5 && m.meadow.length; i++) { const x = x0 + 8 + R() * (x1 - x0 - 16); c.fillStyle = m.meadow[Math.floor(R() * m.meadow.length)]; el(c, x, at(x) + 1 + R() * 3.5, .6, .5); c.fill(); }
    (o.bush || []).forEach(q => bush(c, m, R, q[0], at(q[0]) + (q[3] || 0), q[1], q[2])); (o.trees || []).forEach(q => tree(c, m, R, q[0], at(q[0]) + 2, q[1], q[2]));
    // loose rocks at the foot, then a line of foam
    for (let i = 0; i < w * .09; i++) { const x = x0 - 4 + (i % 2 ? R() * 16 : (x1 - x0) - 10 + R() * 14), s = 2 + R() * 4; if (inHole(x)) continue; poly(c, [[x - s, Y + 1], [x - s * .5, Y - s * 1.1], [x + s * .3, Y - s * 1.35], [x + s, Y + 1]], rd); poly(c, [[x + s * .1, Y + .5], [x + s * .3, Y - s * 1.35], [x + s, Y + 1]], rl, .9); }
    c.fillStyle = m.glint; c.globalAlpha = .8; for (let x = x0 - 6; x < x1 + 6; x += 5 + R() * 8) { if (!inHole(x)) { c.fillRect(x, Y + .3 + R() * .5, 4 + R() * 9, .7); } } c.globalAlpha = 1;
    return { cv, w, Y };
  }
  // put it down with its reflection: thin slices of the same picture upside down, pushed sideways and fading
  function place(c, I, x, base, s, m, deep = 26, a0 = .5) {
    const w = I.w * s, k = I.cv.width / I.w; c.save(); c.beginPath(); c.rect(-9e3, base, 2e4, deep); c.clip();
    for (let d = 0; d < deep; d += .8) { const src = I.Y - d * 1.35 / s; if (src < 0) break; c.globalAlpha = a0 * Math.pow(1 - d / deep, 1.3); const off = Math.sin(d * 1.7) * (.3 + d * .07); c.drawImage(I.cv, 0, (src - 1.1 / s) * k, I.cv.width, 1.1 / s * k, x + off, base + d, w, .85); }
    c.restore(); c.globalAlpha = 1; c.save(); c.beginPath(); c.rect(-9e3, -9e3, 2e4, 9e3 + base + 1.4); c.clip(); c.drawImage(I.cv, x, base - I.Y * s, w, I.cv.height / k * s); c.restore();
  }
  const cloud = (c, R, x, y, s, col, a) => { c.fillStyle = col; c.globalAlpha = a; const n = 5; c.save(); c.beginPath(); c.rect(x - 90 * s, y - 40, 190 * s, 40); c.clip(); for (let i = 0; i < n; i++) { const u = i / (n - 1), r = (4.5 + Math.sin(u * 3.1) * 8 + R() * 3) * s; el(c, x + (u - .35) * 60 * s, y, r * 1.9, r); c.fill(); } c.restore(); c.beginPath(); c.moveTo(x - 62 * s, y - .2); c.quadraticCurveTo(x - 10 * s, y - 3 * s, x + 84 * s, y); c.quadraticCurveTo(x, y + 1.6 * s, x - 62 * s, y - .2); c.fill(); c.globalAlpha = a * .7; c.fillRect(x - 20 * s, y + 3 * s, 46 * s, .8); c.fillRect(x + 2 * s, y + 5.4 * s, 26 * s, .7); c.globalAlpha = 1; };

  const LAYER = {
    cloudA(c, m, R) { [[70, 1.05], [285, .8], [470, 1.2]].forEach(([x, s]) => wrap(c, c => cloud(c, rng(x), x, 19, s, m.cloud, .85))); },
    cloudB(c, m, R) { [[30, .5], [170, .7], [330, .45], [520, .62]].forEach(([x, s]) => wrap(c, c => cloud(c, rng(x), x, 14, s, m.cloud, .6))); },
    far(c, m, R) { const b = rows.far.base, h = m.far; mountains(c, m, rng(5), { base: b, amp: 66, n: 34, f: [2, 5], ph: 1.1, rough: .13, cols: h.map(q => mix(q, m.haze, .38)), light: m.snow ? 1 : .6 }); mountains(c, m, rng(9), { base: b, amp: 46, n: 44, f: [3, 7], ph: 3.4, rough: .11, cols: h.map(q => mix(q, m.haze, .1)), light: m.snow ? .95 : .7 }); return .85; },
    mid(c, m, R) { const b = rows.mid.base; hills(c, m, R, { base: b, amp: 40, f: [2, 5], ph: .6, cols: m.mid.map(q => mix(q, m.haze, .3)), trees: 26 }); hills(c, m, R, { base: b, amp: 24, f: [3, 7], ph: 2.8, cols: m.mid, trees: 40 }); return .7; },
    isles(c, m, R) { const b = rows.isles.base, f = { ...m }; for (const k of ['tree', 'grass', 'rock']) f[k] = m[k].map(q => mix(q, m.haze, .34)); f.trunk = mix(m.trunk, m.haze, .3);
      const A = island(f, 21, 96, 70, { top: [[4, 0], [10, 10], [26, 17], [46, 14], [66, 22], [84, 12], [92, 0]], trees: [[30, .62, .3], [64, .75, -.2], [76, .5, .3]], bush: [[46, 6, 4, 0], [18, 5, 3.4, 0]] }), B = island(f, 33, 60, 70, { top: [[4, 0], [8, 20], [16, 30], [30, 26], [38, 12], [50, 8], [56, 0]], trees: [[22, .55, -.2]], bush: [[44, 5, 3.4, 0]] });
      wrap(c, c => { place(c, A, 60, b, 1, m, 14, .4); place(c, B, 262, b, .9, m, 14, .4); place(c, A, 420, b, .8, m, 14, .4);
        for (const [x, s] of [[205, .8], [372, .6], [548, .9]]) { c.fillStyle = m.snow === 1 ? '#eaf3f8' : '#fff8ea'; c.beginPath(); c.moveTo(x, b - 13 * s); c.quadraticCurveTo(x + 8 * s, b - 6 * s, x + 6.6 * s, b - 1.6 * s); c.lineTo(x, b - 1.6 * s); c.fill(); c.globalAlpha = .75; c.beginPath(); c.moveTo(x - .8 * s, b - 11 * s); c.quadraticCurveTo(x - 5 * s, b - 5 * s, x - 4.6 * s, b - 1.6 * s); c.lineTo(x - .8 * s, b - 1.6 * s); c.fill(); c.globalAlpha = 1; c.fillStyle = m.trunk; c.beginPath(); c.moveTo(x - 6 * s, b - 1.2 * s); c.lineTo(x + 7.6 * s, b - 1.2 * s); c.lineTo(x + 5 * s, b + 1 * s); c.lineTo(x - 4 * s, b + 1 * s); c.fill(); c.fillStyle = '#ffffff'; c.globalAlpha = .3; c.fillRect(x - 2, b + 2, 5 * s, .6); c.fillRect(x - 1, b + 4, 3 * s, .5); c.globalAlpha = 1; } }); },
    island(c, m0, R) { const b = rows.island.base, m = { ...m0 }; for (const k of ['tree', 'grass', 'rock']) m[k] = m0[k].map(q => mix(q, m0.haze, .13));   // a breath of air in front of it, so he stays the clearest thing
     
      const A = island(m, 71, 230, 104, { top: [[6, 0], [14, 6], [34, 14], [62, 28], [92, 33], [120, 30], [150, 34], [178, 32], [198, 22], [212, 10], [224, 0]], holes: [[168, 17, 25]], behind: [[112, .72, .25]], trees: [[74, 1.3, .3], [100, .85, .35], [134, .62, .3], [196, .42, .4]], bush: [[40, 11, 7, 2], [56, 9, 6, -1], [92, 8, 5, 1], [146, 6, 4, 1], [122, 6, 3.6, 1]] });
      const B = island(m, 90, 130, 104, { top: [[5, 0], [10, 22], [18, 44], [30, 50], [44, 46], [54, 26], [70, 18], [92, 20], [110, 12], [124, 0]], holes: [], behind: [[92, .6, -.2]], trees: [[34, .85, -.35], [80, .95, .3]], bush: [[98, 8, 5, 1], [64, 6, 4, 1]] });
      wrap(c, c => { place(c, A, 30, b, 1, m, 30, .5); place(c, B, 356, b, .95, m, 30, .5); }); },
    near(c, m, R) { const b = rows.near.base; const S = island(m, 14, 44, 30, { top: [[3, 0], [8, 7], [15, 12], [22, 8], [30, 10], [38, 4], [42, 0]], bush: [[17, 4.5, 2.6, 0]] }), U = island(m, 15, 30, 30, { top: [[3, 0], [8, 8], [14, 5], [22, 9], [27, 0]] }); wrap(c, c => { place(c, S, 90, b, .9, m, 12, .45); place(c, U, 300, b, .8, m, 12, .45); place(c, U, 330, b, .5, m, 9, .4); place(c, S, 498, b, .7, m, 12, .45); }); },
  };
  function sheet(m) {
    const [cv, out] = canvas(P + PAD * 2, SHEET.H); let i = 0;
    for (const k in rows) { const r = rows[k], [v, c] = canvas(P + PAD * 2, r.h); c.translate(PAD, 0); const mist = LAYER[k](c, m, rng(100 + i++)); c.setTransform(K, 0, 0, K, 0, 0); c.globalCompositeOperation = 'source-atop';
      // mist settles at the foot of what is far away
      if (mist) { const g = c.createLinearGradient(0, 0, 0, r.base); g.addColorStop(.25, m.haze + '00'); g.addColorStop(1, m.haze + Math.round(mist * 255).toString(16)); c.fillStyle = g; c.fillRect(0, 0, P + 9, r.h); c.clearRect(0, r.base + 1, P + 9, 40); }
      // print grain
      const d = c.getImageData(0, 0, v.width, v.height), R = rng(7 + i), a = d.data, G = []; const per = Math.round(P * K); for (let y = 0; y < v.height; y++) { const row = []; for (let x = 0; x < per; x++) row.push((R() - .5) * 13); for (let x = 0; x < v.width; x++) { const q = (y * v.width + x) * 4; if (!a[q + 3]) continue; const n = row[(x + per - Math.round(PAD * K)) % per]; a[q] += n; a[q + 1] += n; a[q + 2] += n; } } c.putImageData(d, 0, 0);
      out.drawImage(v, 0, r.y0, P + PAD * 2, r.h); }
    return cv;
  }
  root.Painter = { sheet, mix, rng };
})(window);
