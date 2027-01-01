// Drawing only. Everything is painted in code; no images.
(function (root) {
  const TAU = Math.PI * 2;
  // back, dark side, belly, outline
  const FISH = [
    ['#ff6a4d', '#d63a34', '#ffe9cf', '#7d1b24'],
    ['#ffc22e', '#ef8a17', '#fff6d8', '#8a4408'],
    ['#ff7fae', '#d9447f', '#ffeaf0', '#7e1d4b'],
    ['#4fd1b0', '#149080', '#eafff2', '#0a4d4b'],
    ['#8f6bff', '#5a35c9', '#f0e6ff', '#2a1467'],   // the boss
  ];
  // sky top, sky middle, horizon, sea far, sea near, sun, land
  const SKY = [
    ['#1f7fa8', '#7cc7c6', '#ffe3b0', '#3d9fa6', '#0d5b70', '#fff4cf', '#5b98a0'],
    ['#3a4a94', '#e2788a', '#ffc27a', '#a5647f', '#2f3a6e', '#fff0b8', '#7c5a86'],
    ['#101a45', '#37387f', '#8d5f9c', '#33407c', '#0d1738', '#f7f1ff', '#262c60'],
    ['#2b5f8f', '#e6a39a', '#ffe9b5', '#6f98a6', '#17506a', '#fffbe0', '#7a8ca0'],
  ];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const palette = p => { const n = SKY.length, i = Math.floor(p) % n, j = (i + 1) % n, t = p - Math.floor(p); return SKY[i].map((c, k) => mix(c, SKY[j][k], t)); };
  const el = (c, x, y, rx, ry, r = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), r, 0, TAU); };

  function clouds(c, W, y, s, col, a, off) {
    c.fillStyle = col; c.globalAlpha = a;
    const x = ((off % (W + 260)) + W + 260) % (W + 260) - 130;
    c.beginPath();
    [[0, 0, 34], [30, -12, 30], [62, -4, 34], [92, 6, 22], [-28, 7, 20]].forEach(([dx, dy, r]) => { c.moveTo(x + (dx + r) * s, y + dy * s); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); });
    c.rect(x - 46 * s, y + 4 * s, 158 * s, 24 * s);
    c.save(); c.clip(); c.fillRect(x - 60 * s, y - 60 * s, 200 * s, 76 * s); c.restore();
    c.globalAlpha = 1;
  }

  function back(c, W, H, sea, t, pal) {
    const hz = sea - 92, P = palette(pal);
    let g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, P[0]); g.addColorStop(0.62, P[1]); g.addColorStop(1, P[2]);
    c.fillStyle = g; c.fillRect(-20, -20, W + 40, hz + 21);
    // sun
    const sx = W * 0.7, sy = hz - 118;
    g = c.createRadialGradient(sx, sy, 10, sx, sy, 190); g.addColorStop(0, P[5] + 'cc'); g.addColorStop(0.25, P[5] + '55'); g.addColorStop(1, P[5] + '00');
    c.fillStyle = g; c.fillRect(sx - 190, sy - 190, 380, 380);
    c.fillStyle = P[5]; el(c, sx, sy, 40, 40); c.fill();
    clouds(c, W, H * 0.2, 1.1, '#ffffff', 0.2, t * 5 + 60); clouds(c, W, H * 0.33, 0.75, '#ffffff', 0.26, t * 8 + 330); clouds(c, W, H * 0.47, 1.25, P[2], 0.45, t * 3 + 200);
    // the city, the wheel and the two rocks
    const L = mix(P[6], P[2], 0.3), L2 = P[6];
    c.fillStyle = L;
    [[0, 30, 22], [22, 46, 16], [38, 36, 20], [58, 62, 14], [72, 40, 22], [94, 54, 15], [109, 34, 24], [133, 44, 14], [147, 26, 26], [173, 18, 30]].forEach(([x, h, w]) => { c.fillRect(x, hz - h, w + 0.6, h + 1); c.fillRect(x + 3, hz - h - 4, 5, 4); });
    c.fillStyle = L2; c.beginPath(); c.moveTo(-5, hz + 1); c.lineTo(-5, hz - 17); c.quadraticCurveTo(60, hz - 24, 120, hz - 13); c.quadraticCurveTo(180, hz - 7, 232, hz + 1); c.fill();
    c.save(); c.translate(172, hz - 34); c.strokeStyle = L2; c.lineWidth = 2.4; el(c, 0, 0, 24, 24); c.stroke(); c.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * 0.12; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); c.stroke(); c.fillStyle = L2; el(c, Math.cos(a) * 24, Math.sin(a) * 24 + 2, 3.4, 3.4); c.fill(); }
    c.lineWidth = 2.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(-13, 36); c.moveTo(0, 0); c.lineTo(13, 36); c.stroke(); c.restore();
    // sea
    g = c.createLinearGradient(0, hz, 0, H); g.addColorStop(0, P[3]); g.addColorStop(1, P[4]);
    c.fillStyle = g; c.fillRect(-20, hz, W + 40, H - hz + 40);
    c.fillStyle = P[5]; for (let i = 0; i < 13; i++) { const y = hz + 4 + i * 6.4, w = (10 + i * 3.4) * (0.7 + 0.3 * Math.sin(t * 1.7 + i * 2.1)); c.globalAlpha = 0.42 - i * 0.026; c.fillRect(sx - w + Math.sin(t + i) * 5, y, w * 2, 2); } c.globalAlpha = 1;
    // Raouche: two rocks standing in the water
    const poly = (pts, col, al = 1) => { c.globalAlpha = al; c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); c.globalAlpha = 1; };
    const R1 = mix(P[6], '#a8643c', 0.5), R2 = mix(P[6], '#f2c287', 0.72), R3 = mix(P[6], '#4b2430', 0.5), GR = mix(P[6], '#5f9a4c', 0.55);
    const rockA = (x, k) => { c.save(); c.translate(x, hz + 15); c.scale(k, k);
      poly([[-36, 2], [-40, -30], [-34, -58], [-37, -84], [-28, -97], [-8, -101], [12, -98], [26, -101], [35, -88], [31, -62], [37, -34], [34, 2], [17, 2], [15, -20], [7, -36], [-3, -40], [-11, -30], [-15, -12], [-14, 2]], R1);
      poly([[26, -101], [35, -88], [31, -62], [37, -34], [34, 2], [25, 2], [26, -30], [19, -58], [23, -84], [14, -98]], R2, .9);
      poly([[17, 2], [15, -20], [7, -36], [-3, -40], [2, -30], [9, -17], [10, 2]], R3, .8);
      poly([[-36, 2], [-40, -30], [-34, -58], [-37, -84], [-31, -80], [-28, -56], [-33, -30], [-28, 2]], R3, .35);
      [[-74, 24], [-60, 30], [-48, 20]].forEach(([y, l]) => poly([[-28, y], [-28 + l, y - 2], [-26 + l, y + 1.4], [-27, y + 2.6]], R3, .3));
      poly([[-30, -94], [-28, -97], [-8, -101], [12, -98], [26, -101], [29, -96], [18, -93], [8, -95], [-4, -92], [-16, -95]], GR); c.restore(); };
    const rockB = (x, k) => { c.save(); c.translate(x, hz + 15); c.scale(k, k);
      poly([[-20, 2], [-17, -26], [-21, -52], [-13, -70], [4, -74], [17, -64], [15, -36], [22, 2]], R1); poly([[4, -74], [17, -64], [15, -36], [22, 2], [10, 2], [6, -34], [9, -58]], R2, .9); poly([[-14, -67], [-13, -70], [4, -74], [15, -66], [4, -68], [-6, -65]], GR); c.restore(); };
    rockA(W - 74, 1); rockB(W - 16, 0.9);
    c.fillStyle = '#ffffff'; c.globalAlpha = 0.35; el(c, W - 74, hz + 17, 46, 3); c.fill(); el(c, W - 12, hz + 17, 28, 2.4); c.fill(); c.globalAlpha = 1;
    return P;
  }
  function wave(c, W, H, y, amp, len, sp, t, col, foam) {
    c.beginPath(); c.moveTo(-20, H + 40); for (let x = -20; x <= W + 20; x += 8) c.lineTo(x, y + Math.sin(x / len + t * sp) * amp + Math.sin(x / len * 2.3 - t * sp * 0.7) * amp * 0.4); c.lineTo(W + 20, H + 40); c.closePath();
    c.fillStyle = col; c.fill();
    if (foam) { c.beginPath(); for (let x = -20; x <= W + 20; x += 8) { const yy = y + Math.sin(x / len + t * sp) * amp + Math.sin(x / len * 2.3 - t * sp * 0.7) * amp * 0.4; x < -19 ? c.moveTo(x, yy) : c.lineTo(x, yy); } c.strokeStyle = foam; c.lineWidth = 2.5; c.stroke(); }
  }

  // a light line round the whole shape, so a fish shows against any sea without a change of colour
  function rim(c, r, n, ph, L, w) { if (!root.Art.rim) return; c.strokeStyle = root.Art.rim; c.lineJoin = 'round'; c.lineWidth = w; c.beginPath(); for (let i = 0; i < n; i++) { const a = i * TAU / n + ph; c.lineTo(Math.cos(a - .11) * r * .96, Math.sin(a - .11) * r * .96); c.lineTo(Math.cos(a) * L, Math.sin(a) * L); c.lineTo(Math.cos(a + .11) * r * .96, Math.sin(a + .11) * r * .96); } c.closePath(); c.stroke(); }

  // Pufferfish. o: c colour, sq 0..1 flattened under him, scared 0..1, lx/ly where he looks, in 0..1 inflated, flash
  function fish(c, x, y, r, o) {
    const F = FISH[o.c], sq = o.sq || 0, k = 0.45 + 0.55 * (o.in ?? 1), puff = 1 + (o.scared || 0) * 0.06, br = Math.sin(o.t * 3 + x * 0.05) * 0.015;
    c.save(); c.translate(x, y + r * 0.62 * sq); c.scale((1 + 0.52 * sq + br) * k * puff, (1 - 0.62 * sq - br) * k * puff);
    if (o.scared > 0.3) c.translate(Math.sin(o.t * 62 + x) * 0.9 * o.scared, 0);
    const d = o.dir || 1; c.lineJoin = 'round'; rim(c, r, 15, .21, r * (1.15 + 0.07 * (o.scared || 0)), 7.5);
    // tail
    c.save(); c.translate(-d * r * 0.93, r * 0.05); c.rotate(Math.sin(o.t * 9 + x) * 0.22); c.fillStyle = F[1]; c.strokeStyle = F[3]; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, -3); c.quadraticCurveTo(-d * 8, -12, -d * 14, -9); c.quadraticCurveTo(-d * 10, 0, -d * 14, 9); c.quadraticCurveTo(-d * 8, 11, 0, 4); c.closePath(); c.fill(); c.stroke(); c.restore();
    // short soft spines
    c.fillStyle = F[1]; c.strokeStyle = F[3]; c.lineWidth = 2;
    const n = 15, sl = r * (1.15 + 0.07 * (o.scared || 0)); c.beginPath();
    for (let i = 0; i < n; i++) { const a = i * TAU / n + 0.21; c.moveTo(Math.cos(a - 0.11) * r * 0.96, Math.sin(a - 0.11) * r * 0.96); c.lineTo(Math.cos(a) * sl, Math.sin(a) * sl); c.lineTo(Math.cos(a + 0.11) * r * 0.96, Math.sin(a + 0.11) * r * 0.96); } c.stroke(); c.fill();
    // body
    let g = c.createRadialGradient(-r * 0.3, -r * 0.45, r * 0.1, 0, 0, r * 1.05); g.addColorStop(0, mix(F[0], '#ffffff', 0.35)); g.addColorStop(0.4, F[0]); g.addColorStop(1, F[1]);
    el(c, 0, 0, r, r); c.fillStyle = g; c.fill(); c.save(); c.clip();
    c.fillStyle = F[2]; el(c, d * r * 0.1, r * 0.78, r * 1.02, r * 0.66); c.fill();
    c.fillStyle = F[1]; c.globalAlpha = 0.55;[[-0.45, -0.55, 0.13], [-0.1, -0.76, 0.1], [0.42, -0.66, 0.12], [-0.74, -0.2, 0.1]].forEach(([a, b, s]) => { el(c, -d * a * -r, b * r, s * r, s * r * 0.8); c.fill(); });
    c.globalAlpha = 0.16; c.fillStyle = F[3]; el(c, 0, r * 0.95, r, r * 0.3); c.fill(); c.globalAlpha = 1; c.restore();
    el(c, 0, 0, r, r); c.strokeStyle = F[3]; c.lineWidth = 2.4; c.stroke();
    // eyes that follow him
    const sc = o.scared || 0, ex = d * r * 0.16, er = r * (0.29 + sc * 0.05), dl = Math.hypot(o.lx - x, o.ly - y) || 1, px = (o.lx - x) / dl * er * 0.42, py = (o.ly - y) / dl * er * 0.42;
    [-1, 1].forEach(s => { const cx = ex + s * r * 0.37, cy = -r * 0.16;
      c.fillStyle = '#fff'; el(c, cx, cy, er, er * 1.08); c.fill(); c.strokeStyle = F[3]; c.lineWidth = 1.8; c.stroke();
      if (sq > 0.5) { c.lineWidth = 2.4; c.beginPath(); c.moveTo(cx - er * .55, cy - er * .5); c.lineTo(cx + er * .35 * s * -1, cy); c.lineTo(cx - er * .55, cy + er * .5); c.stroke(); }
      else { c.fillStyle = '#20141c'; el(c, cx + px, cy + py, er * (0.52 - sc * 0.2), er * (0.56 - sc * 0.2)); c.fill(); c.fillStyle = '#fff'; el(c, cx + px - er * .16, cy + py - er * .2, er * .15, er * .15); c.fill(); } });
    // cheeks and mouth
    c.fillStyle = '#ff5f6d'; c.globalAlpha = 0.35; el(c, ex - r * 0.62, r * 0.2, r * 0.15, r * 0.1); c.fill(); el(c, ex + r * 0.62, r * 0.2, r * 0.15, r * 0.1); c.fill(); c.globalAlpha = 1;
    c.fillStyle = '#6b1022'; c.strokeStyle = F[3]; c.lineWidth = 2; el(c, ex, r * 0.36, r * (0.11 + sc * 0.08), r * (0.07 + sc * 0.13)); c.fill(); c.stroke();
    // side fin
    c.save(); c.translate(-d * r * 0.55, r * 0.22); c.rotate(-d * (0.5 + Math.sin(o.t * (10 + sc * 22)) * 0.35)); c.fillStyle = F[1]; c.strokeStyle = F[3]; c.lineWidth = 1.8; el(c, -d * 5, 0, 7, 4.4); c.fill(); c.stroke(); c.restore();
    // shine
    c.fillStyle = '#fff'; c.globalAlpha = 0.6; el(c, -r * 0.42, -r * 0.62, r * 0.2, r * 0.1, -0.6); c.fill(); c.globalAlpha = 1;
    if (o.flash) { c.fillStyle = '#fff'; c.globalAlpha = o.flash; el(c, 0, 0, r * 1.06, r * 1.06); c.fill(); c.globalAlpha = 1; }
    c.restore();
  }

  function urchin(c, x, y, r, o) {
    c.save(); c.translate(x, y); c.rotate(Math.sin(o.t * 0.9 + x) * 0.12 + (o.fall || 0) * 3); const k = 0.45 + 0.55 * (o.in ?? 1), sq = o.sq || 0; c.scale(k * (1 + sq * .08), k * (1 - sq * .1));
    const n = 14; if (root.Art.rim) { c.strokeStyle = root.Art.rim; c.lineJoin = 'round'; c.lineWidth = 7; c.beginPath(); for (let i = 0; i < n; i++) { const a = i * TAU / n, L = r * (i % 2 ? 1.32 : 1.46), q = 4.6 / r / .7; c.lineTo(Math.cos(a - q) * r * .7, Math.sin(a - q) * r * .7); c.lineTo(Math.cos(a) * L, Math.sin(a) * L); c.lineTo(Math.cos(a + q) * r * .7, Math.sin(a + q) * r * .7); } c.closePath(); c.stroke(); }   // a light line round it, so iron shows against a dark sea
    for (let i = 0; i < n; i++) { const a = i * TAU / n, L = r * (i % 2 ? 1.32 : 1.46); c.save(); c.rotate(a); const g = c.createLinearGradient(0, -4, 0, 4); g.addColorStop(0, '#b4bbe2'); g.addColorStop(0.5, '#5c6194'); g.addColorStop(1, '#23244a'); c.fillStyle = g; c.strokeStyle = '#14142e'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(r * 0.7, -4.6); c.lineTo(L, 0); c.lineTo(r * 0.7, 4.6); c.closePath(); c.fill(); c.stroke(); c.restore(); }
    let g = c.createRadialGradient(-r * .3, -r * .35, 2, 0, 0, r * .92); g.addColorStop(0, '#9ba3d6'); g.addColorStop(0.35, '#54588f'); g.addColorStop(1, '#1d1d42'); el(c, 0, 0, r * .84, r * .84); c.fillStyle = g; c.fill(); c.strokeStyle = '#14142e'; c.lineWidth = 2.4; c.stroke(); c.strokeStyle = '#c3caf5'; c.globalAlpha = .55; c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, r * .77, -2.7, -1.2); c.stroke(); c.globalAlpha = 1;
    [-1, 1].forEach(s => { c.fillStyle = '#ffe9a8'; el(c, s * r * .3, -r * .02, r * .19, r * .15); c.fill(); c.fillStyle = '#14142e'; el(c, s * r * .28, 0, r * .08, r * .1); c.fill(); c.strokeStyle = '#14142e'; c.lineWidth = 3; c.beginPath(); c.moveTo(s * r * .52, -r * .28); c.lineTo(s * r * .1, -r * .12); c.stroke(); });
    c.lineWidth = 2; c.beginPath(); c.moveTo(-r * .2, r * .36); c.quadraticCurveTo(0, r * .24, r * .2, r * .36); c.stroke();
    if (o.flash) { c.fillStyle = '#fff'; c.globalAlpha = o.flash; el(c, 0, 0, r * .9, r * .9); c.fill(); }
    c.restore();
  }

  // The hero: a wooden spinning top. Stripes and face are placed on a real round body, so the turn is a real turn.
  // Heights are measured up from the tip.
  const PROF = [[0, 0.8], [5, 1.9], [8, 5], [13, 13], [19, 20.5], [25, 24], [31, 24.4], [36, 22], [41, 17], [44, 12.5]];
  const radAt = h => { for (let i = 1; i < PROF.length; i++) if (h <= PROF[i][0]) { const [a, ra] = PROF[i - 1], [b, rb] = PROF[i], t = (h - a) / (b - a), s = t * t * (3 - 2 * t); return ra + (rb - ra) * (s * .4 + t * .6); } return 12.5; };
  const WOOD = ['#fff0d2', '#b3263f', '#fff0d2', '#1d8f8a', '#fff0d2', '#f2a11f'];
  // The other tops. Placeholders like the rest; what each can do is POWER in engine.js. wood = six stripes, face = the band behind the eyes, hat = drawn from the rim (h 43) up.
  const line = (c, w = 2.4) => { c.strokeStyle = '#33202f'; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; };
  const HEROES = [
    { id: 'bolbol', name: 'Bob', wood: WOOD, face: '#e8b878' },
    { id: 'captain', name: 'Captain', wood: ['#ffffff', '#23407c', '#ffffff', '#23407c', '#ffffff', '#23407c'], face: '#f0c08c', hat(c) { line(c); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-13, -48); c.bezierCurveTo(-27, -63, -12, -68, 0, -67); c.bezierCurveTo(12, -68, 27, -63, 13, -48); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#23407c'; rr(c, -15, -51, 30, 8.5, 3); c.fill(); c.stroke(); c.fillStyle = '#ffd23e'; el(c, 0, -55, 3.4, 3.4); c.fill(); c.stroke(); c.fillStyle = '#1a2c55'; c.beginPath(); c.moveTo(-14, -43); c.quadraticCurveTo(0, -34, 14, -43); c.quadraticCurveTo(0, -40, -14, -43); c.fill(); c.stroke(); } },
    { id: 'chef', name: 'Chef', wood: ['#fff6e8', '#e8472f', '#fff6e8', '#4c9a3f', '#fff6e8', '#e8472f'], face: '#f3c79c', hat(c) { line(c); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-12, -52); c.bezierCurveTo(-28, -58, -20, -74, -9, -70); c.bezierCurveTo(-6, -81, 7, -81, 9, -70); c.bezierCurveTo(20, -74, 28, -58, 12, -52); c.closePath(); c.fill(); c.stroke(); rr(c, -13, -54, 26, 12, 2.5); c.fill(); c.stroke(); c.lineWidth = 1.4; c.beginPath(); [-6, 0, 6].forEach(x => { c.moveTo(x, -51.5); c.lineTo(x, -45); }); c.stroke(); } },
    { id: 'bee', name: 'Bee', wood: ['#ffd028', '#3a2630', '#ffd028', '#3a2630', '#ffd028', '#3a2630'], face: '#ffe08a', hat(c, o) { line(c, 2.6); c.fillStyle = '#ffd028'; c.beginPath(); c.moveTo(-13, -42); c.quadraticCurveTo(-13, -57, 0, -57); c.quadraticCurveTo(13, -57, 13, -42); c.quadraticCurveTo(0, -38, -13, -42); c.fill(); c.stroke(); [-1, 1].forEach(s => { const w = Math.sin(o.t * 9 + s) * 2; c.beginPath(); c.moveTo(s * 5, -56); c.quadraticCurveTo(s * 6, -68, s * 13 + w, -71); c.stroke(); c.fillStyle = '#3a2630'; el(c, s * 13 + w, -71, 3.4, 3.4); c.fill(); }); } },
    { id: 'frost', name: 'Frost', wood: ['#eaf8ff', '#4aa8e0', '#eaf8ff', '#7ed0ee', '#eaf8ff', '#2f7fc4'], face: '#dff1fb', hat(c) { line(c); c.fillStyle = '#2f7fc4'; c.beginPath(); c.moveTo(-14, -48); c.quadraticCurveTo(-12, -68, 0, -68); c.quadraticCurveTo(12, -68, 14, -48); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.beginPath(); for (let i = 0; i < 5; i++) c.lineTo(-10 + i * 5, i % 2 ? -60 : -55); c.stroke(); line(c); c.fillStyle = '#fff'; rr(c, -16, -51, 32, 9, 4.5); c.fill(); c.stroke(); el(c, 0, -71, 5.6, 5.6); c.fill(); c.stroke(); } },
    { id: 'queen', name: 'Queen', wood: ['#ffe9f2', '#a92f86', '#ffe9f2', '#6a2c8f', '#ffe9f2', '#e25a9b'], face: '#f2c39a', hat(c) { line(c); c.fillStyle = '#ffcc33'; c.beginPath(); c.moveTo(-14, -43); c.lineTo(-17, -64); c.lineTo(-8, -54); c.lineTo(0, -69); c.lineTo(8, -54); c.lineTo(17, -64); c.lineTo(14, -43); c.quadraticCurveTo(0, -39, -14, -43); c.closePath(); c.fill(); c.stroke(); [[-17, -65, '#ff5a8a'], [0, -70, '#4fd1b0'], [17, -65, '#ff5a8a'], [0, -48, '#d6386f']].forEach(([x, y, q]) => { c.fillStyle = q; el(c, x, y, 3, 3); c.fill(); c.lineWidth = 1.6; c.stroke(); }); } },
    { id: 'comet', name: 'Comet', wood: ['#d9dfef', '#5a4fc0', '#d9dfef', '#ff8a3c', '#d9dfef', '#5a4fc0'], face: '#bfe9e2', hat(c, o) { line(c); c.fillStyle = '#d9dfef'; c.beginPath(); c.moveTo(-14, -43); c.quadraticCurveTo(-13, -59, 0, -60); c.quadraticCurveTo(13, -59, 14, -43); c.quadraticCurveTo(0, -39, -14, -43); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, -60); c.lineTo(0, -71); c.stroke(); c.fillStyle = Math.sin(o.t * 6) > 0 ? '#ff8a3c' : '#ffd23e'; el(c, 0, -74, 4.4, 4.4); c.fill(); c.stroke(); c.fillStyle = '#5a4fc0'; rr(c, -14.5, -48, 29, 5, 2); c.fill(); } },
  ];
  const HS = []; for (let h = 7; h <= 44; h += 2.2) HS.push(h);
  function strip(c, a0, a1, h0, h1) { // a painted patch between two angles
    const cl = a => Math.max(-Math.PI / 2, Math.min(Math.PI / 2, a)); let m = (a0 + a1) / 2; const s = Math.round(m / TAU) * TAU; a0 -= s; a1 -= s;
    if (a1 < -Math.PI / 2 || a0 > Math.PI / 2) return false; const x0 = Math.sin(cl(a0)), x1 = Math.sin(cl(a1)); if (x1 - x0 < 0.01) return false;
    c.beginPath(); let first = true; for (const h of HS) { if (h < h0 || h > h1) continue; const r = radAt(h), y = -h + Math.cos(cl(a0)) * r * 0.1; first ? c.moveTo(x0 * r, y) : c.lineTo(x0 * r, y); first = false; }
    for (let i = HS.length - 1; i >= 0; i--) { const h = HS[i]; if (h < h0 || h > h1) continue; const r = radAt(h); c.lineTo(x1 * r, -h + Math.cos(cl(a1)) * r * 0.1); } c.closePath(); return true;
  }
  function hero(c, x, y, o) { // o: phi, spin, sx, sy, lean, t, dizzy, hold, drop
    c.save(); c.translate(x, y); c.rotate(o.lean || 0); c.scale(o.sx * 1.14, o.sy * 1.14);
    const SK = o.skin || HEROES[0], WOOD = SK.wood, spin = o.spin, fast = Math.max(0, Math.min(1, (spin - 3) / 6));
    // wind lines around him when he turns fast
    if (fast > 0.05 && !o.bare) { c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const h = 14 + i * 13, r = 31 + i * 1.5 + Math.sin(o.t * 30 + i) * 2, a = -o.phi * 0.9 + i * 2.1; c.strokeStyle = '#ffffff'; c.globalAlpha = 0.75 * fast; c.lineWidth = 2.6 - i * .4; c.beginPath(); c.ellipse(0, -h, r, 7, 0, a, a + 1.9); c.stroke(); } c.globalAlpha = 1; }
    // tassel behind or in front, thrown outwards by the spin
    const ta = o.phi + 0.7, out = 7 + Math.min(1, spin / 7) * 17, tz = Math.cos(ta), tx = Math.sin(ta) * out, ty = -68 + (1 - Math.min(1, spin / 6)) * 11 + tz * 3;
    const tassel = () => { c.strokeStyle = '#2a1626'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -70); c.quadraticCurveTo(tx * .6, -73, tx, ty); c.stroke(); c.strokeStyle = '#f2a11f'; c.lineWidth = 5; c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + Math.sin(ta) * 5 * Math.min(1, spin / 5), ty + 6 - Math.min(4, spin * .6)); c.stroke(); };
    if (tz < 0 && !SK.hat) tassel();
    // steel tip
    let g = c.createLinearGradient(-6, 0, 6, 0); g.addColorStop(0, '#6d7684'); g.addColorStop(.4, '#f4f8fb'); g.addColorStop(1, '#4d5564'); c.fillStyle = g; c.strokeStyle = '#33202f'; c.lineWidth = 2.2; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(5.5, -9.5); c.lineTo(-5.5, -9.5); c.closePath(); c.stroke(); c.fill();
    // body
    const outline = () => { c.beginPath(); c.moveTo(-radAt(7), -7); HS.forEach(h => c.lineTo(-radAt(h), -h)); for (let i = HS.length - 1; i >= 0; i--) c.lineTo(radAt(HS[i]), -HS[i]); c.closePath(); };
    outline(); c.strokeStyle = '#33202f'; c.lineWidth = 5; c.stroke(); c.fillStyle = WOOD[0]; c.fill();
    const paint = (phi, a) => { c.globalAlpha = a; for (let i = 0; i < 6; i++) { c.fillStyle = WOOD[i]; if (strip(c, phi + i * TAU / 6 - .53, phi + i * TAU / 6 + .53, 0, 27)) c.fill(); } c.globalAlpha = 1; };
    paint(o.phi, 1); if (fast > .2) { paint(o.phi - .35, .45 * fast); paint(o.phi - .7, .3 * fast); }
    c.fillStyle = SK.face; if (strip(c, -1.6, 1.6, 26, 45)) c.fill();                       // face band
    c.fillStyle = '#c98f4f'; [27.5].forEach(h => { const r = radAt(h); c.beginPath(); c.ellipse(0, -h, r, r * .1, 0, 0, Math.PI); c.lineWidth = 2; c.strokeStyle = '#a8662f'; c.stroke(); });
    // face goes round with him; at speed you see it several times a turn
    const face = (phi, a) => { const f = Math.cos(phi); if (f < 0.05) return; c.globalAlpha = a;
      [-1, 1].forEach(s => { const an = phi + s * .4, cz = Math.cos(an); if (cz < .1) return; const ex = Math.sin(an) * radAt(35), ey = -35 + cz * 2.2; c.fillStyle = '#fff'; el(c, ex, ey, 5.6 * cz, 6.6); c.fill(); c.strokeStyle = '#33202f'; c.lineWidth = 1.5; c.stroke();
        if (o.dizzy) { c.lineWidth = 1.7; c.beginPath(); for (let q = 0; q < 12; q++) { const w = q * .85 + o.t * 6 * s, rr = q * .36; c.lineTo(ex + Math.cos(w) * rr * cz, ey + Math.sin(w) * rr); } c.stroke(); }
        else { const dy = o.drop ? 2.4 : o.look || 0; c.fillStyle = '#26131f'; el(c, ex + .8 * cz, ey + dy, 2.7 * cz, 3.3); c.fill(); c.fillStyle = '#fff'; el(c, ex, ey + dy - 1.3, 1 * cz, 1); c.fill(); }
        if (!o.dizzy) { c.lineWidth = 2.6; c.beginPath(); c.moveTo(ex - 5.5 * cz, ey - 8 + (o.drop ? (s < 0 ? -1.5 : 3) : 0)); c.lineTo(ex + 5.5 * cz, ey - 8 + (o.drop ? (s < 0 ? 3 : -1.5) : 0)); c.stroke(); } });
      const mx = Math.sin(phi) * radAt(28); c.strokeStyle = '#33202f'; c.lineWidth = 2.2; c.beginPath(); if (o.drop) { c.fillStyle = '#fff'; c.rect(mx - 5 * f, -28.5, 10 * f, 3.6); c.fill(); c.stroke(); } else if (o.dizzy) { c.ellipse(mx, -26.5, 2.6 * f, 2.6, 0, 0, TAU); c.fillStyle = '#6b1022'; c.fill(); } else { c.arc(mx, -30, 5 * f, .35, Math.PI - .35); c.stroke(); }
      c.globalAlpha = 1; };
    face(((o.phi + Math.PI) % TAU + TAU) % TAU - Math.PI, 1 - .35 * fast);
    // light on the wood
    outline(); c.save(); c.clip(); g = c.createLinearGradient(-25, 0, 25, 0); g.addColorStop(0, 'rgba(60,15,40,.38)'); g.addColorStop(.28, 'rgba(255,255,255,.0)'); g.addColorStop(.4, 'rgba(255,255,255,.5)'); g.addColorStop(.52, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(60,15,40,.5)'); c.fillStyle = g; c.fillRect(-30, -50, 60, 50); c.restore();
    if (SK.hat) { SK.hat(c, o); c.restore(); return; }
    // tarboosh
    g = c.createLinearGradient(-14, 0, 14, 0); g.addColorStop(0, '#6f1230'); g.addColorStop(.38, '#c9314f'); g.addColorStop(1, '#5d0e29'); c.fillStyle = g; c.strokeStyle = '#33202f'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(-15, -43); c.lineTo(-11, -64); c.quadraticCurveTo(0, -61.5, 11, -64); c.lineTo(15, -43); c.quadraticCurveTo(0, -38.5, -15, -43); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#d9506a'; el(c, 0, -64, 11, 3); c.fill(); c.stroke();
    if (tz >= 0) tassel();
    c.restore();
  }
  // the empty skin of a popped fish
  function skin(c, x, y, r, col, a) { const F = FISH[col]; c.save(); c.translate(x, y); c.rotate(r); c.globalAlpha = a; c.fillStyle = F[0]; c.strokeStyle = F[3]; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(-3, -7, 6, -3.5); c.lineTo(11, -5); c.lineTo(10, 0); c.lineTo(11, 5); c.lineTo(6, 3.5); c.quadraticCurveTo(-3, 7, -8, 0); c.fill(); c.stroke(); c.fillStyle = F[2]; el(c, -1, 1.6, 3.6, 1.8); c.fill(); c.restore(); }

  // ---- the hillside (v2) ----
  // sky top, sky low, horizon, sun, far ridge, near hill, hill shade, grass, grass dark, stone tint, sea
  const HILL = [
    ['#2b8fc4', '#a5dbe0', '#fff0cf', '#fffbe6', '#8fb6c4', '#7fae5e', '#5d9050', '#8fd04a', '#3f8a3a', '#fff4dc', '#2f8ea3'],
  ];
  const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  function cedar(c, x, y, s, col, dark) {
    c.fillStyle = mix(dark, '#4a2f22', .6); c.fillRect(x - 1.6 * s, y - 20 * s, 3.2 * s, 21 * s);
    [[19, 11, 0], [15, 19, -1], [11, 27, 1.5], [6.5, 34, 0]].forEach(([w, h, o], i) => { c.fillStyle = i % 2 ? dark : col; c.beginPath(); c.moveTo(x + (o - w) * s, y - h * s); c.quadraticCurveTo(x + (o - w * .5) * s, y - (h + 7) * s, x + o * s, y - (h + 6.5) * s); c.quadraticCurveTo(x + (o + w * .5) * s, y - (h + 7) * s, x + (o + w) * s, y - h * s); c.quadraticCurveTo(x + (o + w * .4) * s, y - (h - 2.4) * s, x + o * s, y - (h - 1) * s); c.quadraticCurveTo(x + (o - w * .4) * s, y - (h - 2.4) * s, x + (o - w) * s, y - h * s); c.fill(); });
  }
  function house(c, x, y, s, wall, roof, dark) {
    c.fillStyle = wall; c.fillRect(x - 13 * s, y - 17 * s, 26 * s, 18 * s); c.fillStyle = roof; c.beginPath(); c.moveTo(x - 15 * s, y - 17 * s); c.lineTo(x - 8 * s, y - 25 * s); c.lineTo(x + 8 * s, y - 25 * s); c.lineTo(x + 15 * s, y - 17 * s); c.fill();
    c.fillStyle = dark; [-6, 0, 6].forEach(o => { c.beginPath(); c.arc(x + o * s, y - 9.5 * s, 2 * s, Math.PI, 0); c.lineTo(x + (o + 2) * s, y - 4 * s); c.lineTo(x + (o - 2) * s, y - 4 * s); c.fill(); });
  }
  function ridge(c, W, H, base, amp, len, off, col, seed) { c.fillStyle = col; c.beginPath(); c.moveTo(-10, H); for (let x = -10; x <= W + 10; x += 5) { const u = (x + off) / len; c.lineTo(x, base - amp * (.5 + .32 * Math.sin(u + seed) + .2 * Math.sin(u * 2.3 + seed * 2) + .07 * Math.sin(u * 6.1))); } c.lineTo(W + 10, H); c.fill(); }
  const ridgeY = (x, base, amp, len, off, seed) => { const u = (x + off) / len; return base - amp * (.5 + .32 * Math.sin(u + seed) + .2 * Math.sin(u * 2.3 + seed * 2) + .07 * Math.sin(u * 6.1)); };
  function hills(c, W, H, hz, cam, cy, t, P) {
    let g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, P[0]); g.addColorStop(.7, P[1]); g.addColorStop(1, P[2]); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    const sx = W * .74, sy = hz * .5; g = c.createRadialGradient(sx, sy, 8, sx, sy, 120); g.addColorStop(0, P[3] + 'cc'); g.addColorStop(.3, P[3] + '44'); g.addColorStop(1, P[3] + '00'); c.fillStyle = g; c.fillRect(sx - 120, sy - 120, 240, 240); c.fillStyle = P[3]; el(c, sx, sy, 21, 21); c.fill();
    clouds(c, W, hz * .30, .62, '#ffffff', .3, 60 - cam * .03 + t * 2); clouds(c, W, hz * .62, .5, '#ffffff', .38, 330 - cam * .05 + t * 3); clouds(c, W, hz * .46, .85, P[2], .5, 210 - cam * .04 + t);
    const b1 = hz + 4 + cy * .1, b2 = hz + 46 + cy * .25, b3 = hz + 96 + cy * .45;
    ridge(c, W, H, b1, 66, 92, cam * .08, P[4], 1.4); // the mountain, with a little snow on top
    c.save(); c.beginPath(); c.rect(-10, 0, W + 20, b1 - 47); c.clip(); ridge(c, W, H, b1, 66, 92, cam * .08, mix(P[4], '#ffffff', .72), 1.4); c.restore();
    ridge(c, W, H, b2, 62, 74, cam * .2, mix(P[5], P[1], .42), 3.1);
    for (let i = Math.floor(cam * .2 / 46) - 1; i < (cam * .2 + W) / 46 + 1; i++) { const x = i * 46 + hash(i) * 26 - cam * .2, y = ridgeY(x, b2, 62, 74, cam * .2, 3.1) + 5; if (hash(i + 50) < .36) house(c, x, y + 4, .62, mix('#f4e2c0', P[1], .35), mix('#c9523a', P[1], .3), mix(P[6], '#23303a', .4)); else cedar(c, x, y, .5, mix(P[6], P[1], .3), mix(P[6], P[4], .35)); }
    ridge(c, W, H, b3, 58, 60, cam * .42, P[5], .6);
    for (let i = Math.floor(cam * .42 / 58) - 1; i < (cam * .42 + W) / 58 + 1; i++) { const x = i * 58 + hash(i + 9) * 34 - cam * .42, y = ridgeY(x, b3, 58, 60, cam * .42, .6) + 5; if (hash(i + 77) < .3) house(c, x, y + 4, .95, mix('#f7e6c6', P[9], .5), mix('#c9472f', P[5], .12), mix(P[6], '#23303a', .55)); else cedar(c, x, y, .72 + hash(i) * .35, P[6], mix(P[6], '#0c2a2a', .3)); }
  }
  // ---- the worlds. Each has its own colours (same order as HILL), its own view and its own ground.
  const WORLDS = [
    { name: 'Green hills', pal: HILL[0], ground: 'stone' },
    { name: 'Sunset', pal: ['#35296f', '#e2597b', '#ffb657', '#fff2b8', '#a4548c', '#8c4163', '#4f2650', '#f3bd45', '#a7601f', '#ffb98a', '#7d4384'], ground: 'stone' },
    { name: 'Beach', pal: ['#0f8fd6', '#7fdcf0', '#eafaf2', '#fffdf0', '#5fa9c4', '#ecca8c', '#2f9460', '#fffbe6', '#c98f4a', '#fff4dc', '#12a3b8'], ground: 'sand' },
  ];
  function sunset(c, W, H, hz, cam, cy, t, P, wind, mill) {
    let g = c.createLinearGradient(0, 0, 0, hz + 20); g.addColorStop(0, P[0]); g.addColorStop(.42, '#9a3f82'); g.addColorStop(.72, P[1]); g.addColorStop(1, P[2]); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    // a big low sun, cut into bands by thin cloud
    const sx = W * .64, sy = hz * .8, R = Math.min(56, hz * .27); g = c.createRadialGradient(sx, sy, R * .6, sx, sy, R * 3.2); g.addColorStop(0, '#ffe08acc'); g.addColorStop(.35, '#ff9a5a55'); g.addColorStop(1, '#ff7a5a00'); c.fillStyle = g; c.fillRect(-20, 0, W + 40, hz + 60);
    g = c.createLinearGradient(0, sy - R, 0, sy + R); g.addColorStop(0, '#fff6c4'); g.addColorStop(1, '#ff8a4c'); c.fillStyle = g; c.save(); c.beginPath(); for (let i = 0, y = sy - R; i < 7; i++) { const h = R * (i < 1 ? .92 : .22 - i * .018); c.rect(sx - R, y, R * 2, h); y += h + 1.2 + i * .7; } c.clip(); el(c, sx, sy, R, R); c.fill(); c.restore();
    for (let i = 0; i < 7; i++) { const w = 46 + hash(i) * 80, x = ((hash(i + 20) * (W + 200) - cam * (.02 + .01 * i) + t * 2) % (W + 200) + W + 200) % (W + 200) - 100, y = hz * (.16 + i * .1); c.fillStyle = i < 3 ? '#ff9db0' : '#ffd9a0'; c.globalAlpha = .5; el(c, x, y, w, 2.6 + hash(i + 3) * 2.4); c.fill(); el(c, x + w * .3, y - 3, w * .5, 2.4); c.fill(); } c.globalAlpha = 1;
    c.strokeStyle = '#4a2350'; c.lineWidth = 1.5; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const x = ((40 + i * 13 + (i % 2) * 5 - cam * .03 + t * 5) % (W + 60) + W + 60) % (W + 60) - 30, y = hz * .4 + Math.abs(i - 2.5) * 6, f = Math.sin(t * 7 + i) * 2; c.beginPath(); c.moveTo(x - 5, y - 2 - f); c.quadraticCurveTo(x - 2, y - 3, x, y); c.quadraticCurveTo(x + 2, y - 3, x + 5, y - 2 - f); c.stroke(); }
    const b1 = hz + 12 + cy * .1, b2 = hz + 50 + cy * .25, b3 = hz + 98 + cy * .45;
    ridge(c, W, H, b1, 44, 120, cam * .07, P[4], 2.2); ridge(c, W, H, b1 + 18, 40, 84, cam * .12, mix(P[4], P[5], .5), .3);
    ridge(c, W, H, b2, 46, 90, cam * .2, P[5], 4.1);
    // windmills: they turn faster when the wind gets up
    for (let i = Math.floor(cam * .2 / 118) - 1; i < (cam * .2 + W) / 118 + 1; i++) { const x = i * 118 + hash(i + 4) * 50 - cam * .2, y = ridgeY(x, b2, 46, 90, cam * .2, 4.1) + 4; windmill(c, x, y, .8 + hash(i) * .25, mill + i, '#f1c9a0', '#b9738a', P[6]); }
    ridge(c, W, H, b3, 48, 66, cam * .42, P[6], 1.7);
    for (let i = Math.floor(cam * .42 / 30) - 1; i < (cam * .42 + W) / 30 + 1; i++) { if (hash(i + 13) < .38) continue; const x = i * 30 + hash(i + 9) * 18 - cam * .42, y = ridgeY(x, b3, 48, 66, cam * .42, 1.7) + 5, h = 30 + hash(i) * 24, l = wind * 5 + Math.sin(t * 1.6 + i) * .8; c.fillStyle = hash(i + 2) < .5 ? '#3a1c46' : '#452150'; c.beginPath(); c.moveTo(x - 4.6, y); c.quadraticCurveTo(x - 6 + l * .3, y - h * .5, x + l, y - h); c.quadraticCurveTo(x + 6 + l * .3, y - h * .5, x + 4.6, y); c.fill(); }
  }
  function windmill(c, x, y, s, a, wall, sail, dark) {
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = wall; c.beginPath(); c.moveTo(-8, 1); c.lineTo(-5, -26); c.lineTo(5, -26); c.lineTo(8, 1); c.fill(); c.fillStyle = dark; c.globalAlpha = .25; c.beginPath(); c.moveTo(1, 1); c.lineTo(1, -26); c.lineTo(5, -26); c.lineTo(8, 1); c.fill(); c.globalAlpha = 1;
    c.fillStyle = dark; c.beginPath(); c.moveTo(-6.5, -25); c.lineTo(0, -35); c.lineTo(6.5, -25); c.fill(); rr(c, -2, -8, 4, 9, 2); c.fill(); c.fillStyle = '#ffd97a'; c.fillRect(-1.6, -19, 3.2, 3.6);
    c.translate(0, -26); c.rotate(a); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.strokeStyle = dark; c.lineWidth = 1.1; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -24); c.stroke(); c.fillStyle = sail; c.globalAlpha = .9; c.fillRect(.5, -23, 5, 17); c.globalAlpha = 1; } c.fillStyle = dark; el(c, 0, 0, 1.8, 1.8); c.fill(); c.restore();
  }
  function beach(c, W, H, hz, cam, cy, t, P, wind) {
    const sea = hz - 14 + cy * .08; let g = c.createLinearGradient(0, 0, 0, sea); g.addColorStop(0, P[0]); g.addColorStop(.7, P[1]); g.addColorStop(1, P[2]); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    const sx = W * .2, sy = hz * .42; g = c.createRadialGradient(sx, sy, 8, sx, sy, 110); g.addColorStop(0, '#ffffffdd'); g.addColorStop(.3, '#fffbe055'); g.addColorStop(1, '#fffbe000'); c.fillStyle = g; c.fillRect(sx - 110, sy - 110, 220, 220); c.fillStyle = P[3]; el(c, sx, sy, 17, 17); c.fill();
    clouds(c, W, hz * .34, .8, '#ffffff', .85, 90 - cam * .03 + t * 2); clouds(c, W, hz * .74, .5, '#ffffff', .8, 300 - cam * .05 + t * 3); clouds(c, W, hz * .58, .62, '#ffffff', .6, 470 - cam * .04 + t);
    // sea, glitter, a headland with a lighthouse, sails
    g = c.createLinearGradient(0, sea, 0, sea + 110); g.addColorStop(0, '#1583bd'); g.addColorStop(.5, '#1fb4c6'); g.addColorStop(1, '#8fe6d8'); c.fillStyle = g; c.fillRect(-20, sea, W + 40, H);
    c.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) { const y = sea + 4 + hash(i) * 62, x = ((hash(i + 40) * (W + 40) - cam * (.04 + (y - sea) * .002)) % (W + 40) + W + 40) % (W + 40) - 20; c.globalAlpha = .25 + .3 * Math.sin(t * 2.4 + i * 2); if (c.globalAlpha > 0 && Math.sin(t * 2.4 + i * 2) > -.7) c.fillRect(x, y, 5 + (y - sea) * .14, 1.2); } c.globalAlpha = 1;
    const hx = ((W * .8 - cam * .05) % (W + 240) + W + 240) % (W + 240) - 120; c.fillStyle = '#5f9f8a'; c.beginPath(); c.moveTo(hx - 70, sea + 2); c.quadraticCurveTo(hx - 48, sea - 14, hx - 16, sea - 17); c.quadraticCurveTo(hx + 26, sea - 26, hx + 90, sea + 2); c.fill(); c.fillStyle = '#dcd0a8'; c.fillRect(hx - 70, sea, 160, 3);
    c.save(); c.translate(hx, sea - 18); c.beginPath(); c.moveTo(-5, 2); c.lineTo(-3.4, -32); c.lineTo(3.4, -32); c.lineTo(5, 2); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.save(); c.clip(); c.fillStyle = '#e2483f'; c.fillRect(-6, -26, 12, 7); c.fillRect(-6, -12, 12, 7); c.restore(); c.fillStyle = '#2f4a63'; c.fillRect(-4.6, -34, 9.2, 2.4); c.fillStyle = '#ffe07a'; c.fillRect(-2.6, -40, 5.2, 6); c.fillStyle = '#e2483f'; c.beginPath(); c.moveTo(-4, -40); c.lineTo(0, -45); c.lineTo(4, -40); c.fill(); c.restore();
    for (let i = 0; i < 3; i++) { const s = .7 + i * .28, x = ((W * .3 + i * 130 - cam * (.07 + i * .02) + t * 2) % (W + 120) + W + 120) % (W + 120) - 60, y = sea + 12 + i * 12, l = wind * .12 + Math.sin(t * 1.3 + i) * .04; c.save(); c.translate(x, y); c.rotate(l); c.scale(s, s); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(1, -26); c.quadraticCurveTo(14 + wind * 3, -12, 13, -4); c.lineTo(1, -4); c.fill(); c.fillStyle = ['#ff6a4d', '#ffc22e', '#ff7fae'][i]; c.beginPath(); c.moveTo(-1, -22); c.quadraticCurveTo(-9, -11, -9, -4); c.lineTo(-1, -4); c.fill(); c.fillStyle = '#7a3b2c'; c.beginPath(); c.moveTo(-12, -2); c.lineTo(15, -2); c.lineTo(10, 3); c.lineTo(-8, 3); c.fill(); c.restore(); }
    // a kite, pulled the way the wind goes
    { const kx = W * .55 + wind * 34 + Math.sin(t * .8) * 8 - Math.sin(cam * .001) * W * .3, ky = hz * .5 + Math.sin(t * 1.7) * 5 - Math.abs(wind) * 10, a = wind * .5 + Math.sin(t * 2.2) * .12; c.save(); c.translate(kx, ky); c.rotate(a); c.strokeStyle = '#ffffff'; c.lineWidth = .9; c.beginPath(); c.moveTo(0, 13); for (let i = 1; i < 8; i++) c.lineTo(Math.sin(t * 6 + i) * 2.6 - wind * i * -2.4, 13 + i * 4.4); c.stroke(); [['#ff5a4d', -1, -1], ['#ffd23e', 1, -1], ['#ffd23e', -1, 1], ['#ff5a4d', 1, 1]].forEach(([q, a, b]) => { c.fillStyle = q; c.beginPath(); c.moveTo(0, 0); c.lineTo(a * 8.5, 0); c.lineTo(0, b < 0 ? -11 : 13); c.fill(); }); c.restore(); }
    // dunes with palms and sunshades
    const b2 = hz + 60 + cy * .25, b3 = hz + 104 + cy * .45; ridge(c, W, H, b2, 26, 110, cam * .22, '#ffffff', 2.6); ridge(c, W, H, b2 + 3, 26, 110, cam * .22, '#f8e6b6', 2.6);
    for (let i = Math.floor(cam * .22 / 44) - 1; i < (cam * .22 + W) / 44 + 1; i++) { const x = i * 44 + hash(i + 3) * 26 - cam * .22, y = ridgeY(x, b2, 26, 110, cam * .22, 2.6) + 7; if (hash(i + 60) < .62) shade(c, x, y, .62, ['#ff6a4d', '#ffc22e', '#ff7fae', '#2fb0a0'][Math.floor(hash(i) * 4)], wind); }
    g = c.createLinearGradient(0, b3 + 2, 0, b3 + 34); g.addColorStop(0, P[5]); g.addColorStop(.45, '#f6ecc6'); g.addColorStop(.6, '#8fe0d6'); g.addColorStop(1, '#2bb3bf'); ridge(c, W, H, b3, 34, 78, cam * .42, g, .9); // down in the gaps you see the shallows, not more sand
    for (let i = Math.floor(cam * .42 / 74) - 1; i < (cam * .42 + W) / 74 + 1; i++) { const x = i * 74 + hash(i + 9) * 40 - cam * .42, y = ridgeY(x, b3, 34, 78, cam * .42, .9) + 6; if (hash(i + 77) < .7) palm(c, x, y, .8 + hash(i) * .35, t + i, wind, hash(i + 5) < .5 ? 1 : -1); else shade(c, x, y, 1, ['#ff6a4d', '#2fb0a0', '#ffc22e'][Math.floor(hash(i + 1) * 3)], wind); }
  }
  function palm(c, x, y, s, t, wind, d) {
    const l = wind * 9 + Math.sin(t * 1.4) * 1.2, tx = d * 7 + l, ty = -54; c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round'; c.strokeStyle = '#8f6238'; c.lineWidth = 4.6; c.beginPath(); c.moveTo(0, 1); c.quadraticCurveTo(-d * 5, -30, tx, ty); c.stroke(); c.strokeStyle = '#b98a54'; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = '#6b4526';[[-3, 3], [3, 3], [0, 5]].forEach(([a, b]) => { el(c, tx + a, ty + b, 2.4, 2.4); c.fill(); });
    [-2.95, -2.45, -1.9, -1.2, -.65, -.15].forEach((a, i) => { const q = a + wind * .16 * Math.sin(a), L = 25, ex = tx + Math.cos(q) * L + wind * 8, ey = ty + Math.sin(q) * L * .62 + 9 + Math.sin(t * 2 + i) * 1.2, mx = tx + Math.cos(q) * L * .55 + wind * 2, my = ty + Math.sin(q) * L * .9 - 5; c.fillStyle = i % 2 ? '#2f9460' : '#4bb36a'; c.beginPath(); c.moveTo(tx, ty - 1); c.quadraticCurveTo(mx, my - 4, ex, ey); c.quadraticCurveTo(mx, my + 5, tx, ty + 2); c.fill(); }); c.restore();
  }
  function shade(c, x, y, s, col, wind) {
    c.save(); c.translate(x, y); c.rotate(.12 + wind * .07); c.scale(s, s); c.strokeStyle = '#fff'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(0, 2); c.lineTo(0, -26); c.stroke(); for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#fff' : col; const a = -16 + i * 8; c.beginPath(); c.moveTo(0, -35); c.quadraticCurveTo(a * .9, -32, a, -21); c.quadraticCurveTo(a + 4, -24, a + 8, -21); c.quadraticCurveTo((a + 8) * .9, -32, 0, -35); c.fill(); } c.restore();
  }
  const world = (i, c, W, H, hz, cam, cy, t, P, wind, mill) => [hills, sunset, beach][i](c, W, H, hz, cam, cy, t, P, wind, mill);

  // The gate: two striped poles with a spinning top on each, a banner across, a string of flags. The far pole is drawn before him, the near one after, so he runs through it.
  const GH = 172;
  function pole(c, x, y, t, spin) {
    c.save(); c.translate(x, y); c.fillStyle = '#2b2138'; rr(c, -6, -GH - 1, 12, GH + 3, 4); c.fill(); c.save(); rr(c, -4.2, -GH, 8.4, GH, 3); c.clip(); c.fillStyle = '#fff0d2'; c.fillRect(-5, -GH, 10, GH);
    for (let i = -1; i < 16; i++) { c.fillStyle = [WOOD[1], WOOD[3], WOOD[5]][(i + 3) % 3]; const q = -GH + i * 12 + (t * (spin ? 40 : 7)) % 36 % 12; c.beginPath(); c.moveTo(-5, q + 6); c.lineTo(5, q); c.lineTo(5, q + 6); c.lineTo(-5, q + 12); c.fill(); } c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-2.6, -GH, 1.8, GH); c.fillStyle = 'rgba(50,10,40,.28)'; c.fillRect(1.8, -GH, 3, GH); c.restore();
    c.fillStyle = '#2b2138'; rr(c, -10, -5, 20, 7, 3); c.fill(); c.fillStyle = '#e8b878'; rr(c, -8.4, -3.8, 16.8, 4.4, 2); c.fill(); c.restore();
  }
  function finial(c, x, y, t, spin) { // a little top, standing on its point
    c.save(); c.translate(x, y); c.rotate(Math.sin(t * 5) * (spin ? .16 : .05)); c.fillStyle = '#e8b878'; c.strokeStyle = '#2b2138'; c.lineWidth = 1.6; c.lineJoin = 'round'; const p = () => { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-11, -6, -9, -12); c.quadraticCurveTo(0, -16, 9, -12); c.quadraticCurveTo(11, -6, 0, 0); c.closePath(); };
    p(); c.stroke(); c.fill(); c.save(); p(); c.clip(); for (let i = 0; i < 3; i++) { const u = ((t * (spin ? 3.4 : .5) + i / 3) % 1) * 28 - 14; c.fillStyle = [WOOD[1], WOOD[3], WOOD[5]][i]; c.fillRect(u - 2.6, -16, 5.2, 16); } c.restore(); c.fillStyle = '#fff'; c.fillRect(-1.2, -19, 2.4, 5); c.strokeRect(-1.2, -19, 2.4, 5); c.restore();
  }
  const GX = 27;
  function gateBack(c, x, y, o) {
    pole(c, x + GX, y - 3, o.t, o.done); const y0 = y - GH - 4, y1 = y - GH + 26, w = o.wind;
    // flags
    c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - GX, y1 + 4); c.quadraticCurveTo(x, y1 + 20, x + GX, y1 + 4); c.stroke(); for (let i = 0; i < 6; i++) { const u = (i + .5) / 6, fx = x - GX + u * GX * 2, fy = y1 + 4 + 32 * u * (1 - u), l = w * 5 + Math.sin(o.t * 7 + i) * 1.6; c.fillStyle = [WOOD[1], WOOD[5], WOOD[3]][i % 3]; c.beginPath(); c.moveTo(fx - 3.4, fy); c.lineTo(fx + 3.4, fy); c.lineTo(fx + l, fy + 9); c.fill(); }
    // banner
    c.fillStyle = '#2b2138'; rr(c, x - GX - 9, y0 - 2, GX * 2 + 18, 31, 7); c.fill(); c.fillStyle = o.done ? '#ffd23e' : WOOD[1]; rr(c, x - GX - 7, y0, GX * 2 + 14, 27, 5.5); c.fill(); c.fillStyle = '#ffffff'; c.globalAlpha = .25; rr(c, x - GX - 4, y0 + 2, GX * 2 + 8, 5, 2.5); c.fill(); c.globalAlpha = 1;
    c.font = '19px Lalezar,"Arial Black",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = o.done ? '#2b2138' : '#fff'; c.fillText('Level ' + o.n, x, y0 + 15);
    finial(c, x + GX, y0 - 1, o.t, o.done); finial(c, x - GX, y0 - 1, o.t + 1, o.done);
  }
  function gateFront(c, x, y, o) { c.save(); c.beginPath(); c.rect(x - GX - 14, y - GH + 25, 28, GH); c.clip(); pole(c, x - GX, y + 3, o.t, o.done); c.restore(); }

  // the beach's ground: packed sand in layers, with shells and pebbles in it. Made once and tiled
  let sandC = null, sandK = 0;
  function sand(k) {
    if (sandC && sandK === k) return sandC; sandK = k; const N = 96, o = document.createElement('canvas'); o.width = o.height = Math.round(N * k); const c = o.getContext('2d'); c.scale(o.width / N, o.height / N); c.fillStyle = '#eac98c'; c.fillRect(0, 0, N, N);
    for (let r = 0; r < 8; r++) { const y = r * 12, a = 1.5 + hash(r) * 1.5, f = 1 + (r % 2), ph = hash(r + 9) * 6; c.fillStyle = ['#e2bb7a', '#f0d39c', '#d8ad6c', '#ecca90'][r % 4]; c.beginPath(); c.moveTo(0, y + 14); for (let x = 0; x <= N; x += 4) c.lineTo(x, y + 4 + Math.sin(x / N * TAU * f + ph) * a); c.lineTo(N, y + 14); c.fill(); c.strokeStyle = '#ffffff'; c.globalAlpha = .3; c.lineWidth = 1; c.beginPath(); for (let x = 0; x <= N; x += 4) c.lineTo(x, y + 4 + Math.sin(x / N * TAU * f + ph) * a); c.stroke(); c.globalAlpha = 1; }
    for (let i = 0; i < 46; i++) { c.fillStyle = i % 3 ? '#b98a50' : '#fff6dc'; c.globalAlpha = .7; el(c, 3 + hash(i) * 90, 3 + hash(i + 70) * 90, .5 + hash(i + 7), .5 + hash(i + 8) * .6); c.fill(); } c.globalAlpha = 1;
    [[20, 26, .3], [66, 50, -.6], [34, 74, 1.2], [84, 86, .1]].forEach(([x, y, a], i) => { c.save(); c.translate(x, y); c.rotate(a); if (i % 2) star5(c, 0, 0, 5, '#f08a5c'); else shell(c, 0, 0, 5, '#fff3e4', '#d99a86'); c.restore(); }); return sandC = o;
  }
  function shell(c, x, y, r, col, line) { c.fillStyle = col; c.strokeStyle = line; c.lineWidth = .8; c.beginPath(); c.moveTo(x, y + r * .6); c.quadraticCurveTo(x - r * 1.3, y - r * .2, x - r * .7, y - r * .7); c.quadraticCurveTo(x, y - r * 1.2, x + r * .7, y - r * .7); c.quadraticCurveTo(x + r * 1.3, y - r * .2, x, y + r * .6); c.fill(); c.stroke(); c.beginPath(); [-.5, 0, .5].forEach(a => { c.moveTo(x, y + r * .5); c.lineTo(x + a * r, y - r * .7); }); c.stroke(); }
  function star5(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - Math.PI / 2, k = i % 2 ? .45 : 1; c.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); } c.closePath(); c.fill(); }

  // dry stone wall, made once and tiled
  let stoneC = null, stoneK = 0;
  function stone(k) {
    if (stoneC && stoneK === k) return stoneC; stoneK = k; const N = 96, o = document.createElement('canvas'); o.width = o.height = Math.round(N * k); const c = o.getContext('2d'); c.scale(o.width / N, o.height / N);
    c.fillStyle = '#7a5f49'; c.fillRect(0, 0, N, N); let s = 3; const R = () => hash(s++), col = ['#d9bd92', '#cfae80', '#e4cda6', '#c2a077', '#d4b78d', '#bd9d7c'];
    for (let r = 0; r < 8; r++) { const y = r * 12, off = R() * 14; let x = -off; const first = x, w0 = []; while (x < N - off - 6) { let w = 10 + R() * 13; if (x + w > N - off - 8) w = N - off - x; w0.push([x, w, Math.floor(R() * 6), R() * 1.6]); x += w; }
      [0, N, -N].forEach(sh => w0.forEach(([x, w, q, j]) => { const X = x + sh; c.fillStyle = '#5d4637'; rr(c, X + .5, y + .9 + j * .3, w - .7, 11.2 - j * .4, 3); c.fill(); c.fillStyle = col[q]; rr(c, X + .5, y + .5 + j * .3, w - 1.1, 10.2 - j * .4, 3); c.fill(); c.fillStyle = '#ffffff'; c.globalAlpha = .28; rr(c, X + 2, y + 1.3 + j * .3, w - 5, 2, 1); c.fill(); c.globalAlpha = 1; })); }
    return stoneC = o;
  }
  function rr(c, x, y, w, h, r) { w = Math.max(0, w); h = Math.max(0, h); r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function terrace(c, x0, x1, y, H, cam, P, k, pat, leftOpen, rightOpen, kind, lean = 0) { // screen units. lean = the wind in the grass
    if (x1 - x0 < .5) return;
    const w = x1 - x0; c.save(); c.beginPath(); c.rect(x0, y, w, H - y + 10); c.clip();
    c.save(); c.translate(-(cam % 96) - 96, y + 3); c.scale(1 / k, 1 / k); c.fillStyle = pat; c.fillRect(0, 0, (w + 1200) * k, (H - y + 10) * k); c.restore();
    let g = c.createLinearGradient(0, y, 0, y + 170); g.addColorStop(0, 'rgba(40,20,40,0)'); g.addColorStop(1, 'rgba(34,18,44,.82)'); c.fillStyle = g; c.fillRect(x0, y, w, H - y + 10); if (P[9] !== '#fff4dc') { c.fillStyle = mix(P[9], P[6], .5); c.globalAlpha = .4; c.fillRect(x0, y, w, H - y + 10); c.globalAlpha = 1; }
    if (leftOpen) { c.fillStyle = 'rgba(255,240,200,.35)'; c.fillRect(x0, y, 2, H); } if (rightOpen) { c.fillStyle = 'rgba(30,14,34,.4)'; c.fillRect(x1 - 5, y, 5, H); }
    c.fillStyle = 'rgba(40,24,30,.35)'; c.fillRect(x0, y + 6, w, 5); c.restore();
    // grass
    const a = x0 - (leftOpen ? 2.5 : 0), b = x1 + (rightOpen ? 2.5 : 0); c.fillStyle = P[8]; c.beginPath(); c.moveTo(a, y); const st = Math.floor((a + cam) / 7); for (let i = st; i * 7 - cam < b; i++) { const X = Math.max(a, i * 7 - cam), X2 = Math.min(b, X + 7); c.lineTo(X, y + 5.4); c.quadraticCurveTo((X + X2) / 2, y + 8.5 + hash(i) * 4, X2, y + 5.4); } c.lineTo(b, y); c.closePath(); c.fill();
    c.fillStyle = P[7]; rr(c, a, y - 1.4, b - a, 6.2, 2.6); c.fill(); c.fillStyle = '#ffffff'; c.globalAlpha = .3; c.fillRect(a + 2, y - .8, b - a - 4, 1.1); c.globalAlpha = 1;
    if (kind === 'sand') { // shells, starfish and a few blades of beach grass
      for (let i = Math.floor((a + cam) / 47); i * 47 - cam < b - 7; i++) { const X = i * 47 + hash(i + 31) * 30 - cam, q = hash(i + 3); if (X < a + 7) continue; if (q < .3) shell(c, X, y - 2.4, 3.2, '#fff3ea', '#e08f86'); else if (q < .5) star5(c, X, y - 2.2, 3.6, '#ff8a5c'); else { c.strokeStyle = '#5da862'; c.lineWidth = 1.3; c.lineCap = 'round'; c.beginPath(); [-3, -1, 1, 3].forEach((d, n) => { c.moveTo(X + d * .4, y); c.quadraticCurveTo(X + d * .6, y - 5, X + d * 1.5 + lean * 5, y - 7 - n % 2 * 2.5); }); c.stroke(); } }
      return;
    }
    c.strokeStyle = P[7]; c.lineWidth = 1.2; c.lineCap = 'round'; c.beginPath(); for (let i = Math.floor((a + cam) / 23); i * 23 - cam < b - 4; i++) { const X = i * 23 + hash(i + 5) * 16 - cam; if (X < a + 3) continue; c.moveTo(X, y); c.lineTo(X - 1.6 + lean * 3, y - 4); c.moveTo(X + 1, y); c.lineTo(X + 1.4 + lean * 4, y - 5); c.moveTo(X + 2, y); c.lineTo(X + 4 + lean * 2, y - 3.6); } c.stroke();
    for (let i = Math.floor((a + cam) / 61); i * 61 - cam < b - 6; i++) { const X = i * 61 + hash(i + 31) * 40 - cam; if (X < a + 5) continue; c.fillStyle = ['#ffffff', '#ff8aa0', '#ffd84d'][Math.floor(hash(i + 3) * 3)]; for (let q = 0; q < 5; q++) { el(c, X + Math.cos(q * 1.257) * 1.5, y - 4.6 + Math.sin(q * 1.257) * 1.5, 1.1, 1.1); c.fill(); } c.fillStyle = '#f2a11f'; el(c, X, y - 4.6, .9, .9); c.fill(); }
  }
  // one deck of the high road: a slice of the same ground, hanging in the air
  function deck(c, x0, x1, y, W, cam, P, k, pat, kind, lean) {
    const w = x1 - x0, h = 21, shape = o => { rr(c, x0 - 1 - o, y - o, w + 2 + o * 2, h + o * 2, 9 + o); }; c.fillStyle = 'rgba(30,14,34,.16)'; rr(c, x0 + 5, y + h + 3, w - 10, 4, 2); c.fill();
    c.fillStyle = '#4a3040'; shape(1.6); c.fill(); c.save(); shape(0); c.clip(); terrace(c, Math.max(-40, x0 - 6), Math.min(W + 40, x1 + 6), y + 1, y + h, cam, P, k, pat, false, false, kind, lean); c.fillStyle = 'rgba(40,20,40,.3)'; c.fillRect(x0, y + h - 6, w, 6); c.restore();
    c.fillStyle = P[7]; rr(c, x0 - 3, y - 1.6, w + 6, 6, 3); c.fill(); c.fillStyle = '#ffffff'; c.globalAlpha = .35; c.fillRect(x0, y - .9, w, 1.1); c.globalAlpha = 1;
  }
  // a coin, turning: a gold disc with a small top stamped on it
  function coin(c, x, y, r, t, still) {
    const k = Math.cos(t * 4 + x * .02), w = Math.max(.16, Math.abs(k)); c.save(); c.translate(x, y + (still ? 0 : Math.sin(t * 3 + x * .05) * 1.2)); c.scale(w, 1); c.fillStyle = '#2b2138'; el(c, 0, 0, r + 1.3 / w, r + 1.3); c.fill(); c.fillStyle = '#f09a1a'; el(c, 0, 0, r, r); c.fill(); c.fillStyle = '#ffd23e'; el(c, 0, 0, r * .8, r * .8); c.fill();
    if (w > .4) { c.fillStyle = '#c97a0c'; c.beginPath(); c.moveTo(0, r * .5); c.quadraticCurveTo(-r * .5, r * .05, -r * .4, -r * .28); c.lineTo(r * .4, -r * .28); c.quadraticCurveTo(r * .5, r * .05, 0, r * .5); c.fill(); c.fillRect(-r * .09, -r * .55, r * .18, r * .3); c.fillStyle = '#fff'; c.globalAlpha = .7; el(c, -r * .4, -r * .48, r * .16, r * .1, -.7); c.fill(); }
    c.restore();
  }
  // a pufferfish out for a march
  // step = how far he has walked, as a turn of the feet, so a foot on the ground stays where it is. Without it he marches by the clock.
  function walker(c, x, y, r, o) {
    const p = o.step ?? o.t * 11, F = FISH[o.c], bob = Math.abs(Math.sin(p)) * 1.1;
    [0, Math.PI].forEach((q, i) => { const s = Math.sin(p + q), X = x + (i ? 2.7 : -2.7) - s * 2.1, Y = y - Math.max(0, Math.cos(p + q)) * 2; c.fillStyle = '#ff9d2e'; c.strokeStyle = F[3]; c.lineWidth = .8; c.beginPath(); c.moveTo(X + 1.6, Y - 4.4); c.lineTo(X + 1.4, Y - 1.6); c.quadraticCurveTo(X + 2.2, Y + .2, X - 1, Y + .1); c.quadraticCurveTo(X - 5, Y + .2, X - 4.2, Y - 1.7); c.quadraticCurveTo(X - 2, Y - 2.4, X - .8, Y - 4.4); c.closePath(); c.fill(); c.stroke(); });
    c.save(); c.translate(x, y - 3 - r - bob); c.scale(r / 25, r / 25); fish(c, 0, 0, 25, { ...o, lx: (o.lx - x) * 25 / r, ly: (o.ly - y) * 25 / r }); c.restore();
  }
  // The boss: the gate's keeper. A pufferfish as big as a house, with a brow like a wall and the key to the gate round the neck.
  // One sign: the rings on his head are for landing on, the red spikes on his front and back are not. hits = 0 to 2 landings so far: he cracks and gets smaller eyes. near = 0 to 1, BolBol is coming.
  // up = in the air between two steps, mad = he sees full speed coming, drill = 0 to 1 while the top goes through, wob = after a knock, laugh = nobody got through
  // sea = he hangs right under the surface: no feet, the rings on his belly, for somebody who comes up from below.
  function boss(c, x, y, r, o) {
    const t = o.t, F = FISH[4], u = o.drill, hits = o.hits || 0, mad = Math.max(o.mad, hits * .4), wb = o.wob * Math.sin(t * 38) * .1, rg = o.rage || 0, br = Math.sin(t * 2.4) * .012 + rg * (.035 + Math.sin(t * 13) * .02), up = o.up * 5, sq = (1 - o.up) * .05;
    if (!o.sea) [-1, 1].forEach(s => { const X = x + s * r * .42, Y = y - (s > 0 ? up * 1.2 : up * .3); c.fillStyle = '#ff9d2e'; c.strokeStyle = F[3]; c.lineWidth = 2.6; c.lineJoin = 'round'; c.beginPath(); c.moveTo(X + 8, Y - 13); c.lineTo(X + 8, Y - 4); c.quadraticCurveTo(X + 10, Y + .5, X - 4, Y + .4); c.quadraticCurveTo(X - 20, Y + .5, X - 17, Y - 6); c.quadraticCurveTo(X - 10, Y - 9, X - 6, Y - 14); c.closePath(); c.fill(); c.stroke(); });
    c.save(); c.translate(x + (u ? Math.sin(t * 90) * 2.4 * u : 0), o.sea ? y + r * 2 + 2 + up * .5 : y - up - 3); c.rotate(wb); c.scale(1 + sq + br + wb * .6 + .2 * u * u, 1 - sq - br - wb * .6 + .14 * u * u); c.translate(0, -r + 2); c.lineJoin = 'round'; rim(c, r, 19, .1, r * (1.17 + .08 * mad + .1 * u + .1 * rg), 7);
    if (rg > .02) { const h = c.createRadialGradient(0, 0, r * .9, 0, 0, r * 1.75); h.addColorStop(0, '#ff2a1f'); h.addColorStop(1, '#ff2a1f00'); c.globalAlpha = rg * (.5 + .22 * Math.sin(t * 13)); c.fillStyle = h; el(c, 0, 0, r * 1.75, r * 1.75); c.fill(); c.globalAlpha = 1; }
    // tail and spines
    c.fillStyle = F[1]; c.strokeStyle = F[3]; c.lineWidth = 3; c.save(); c.translate(r * .95, r * .1); c.rotate(Math.sin(t * 5) * .15); c.beginPath(); c.moveTo(0, -7); c.quadraticCurveTo(14, -24, 27, -18); c.quadraticCurveTo(19, 0, 27, 17); c.quadraticCurveTo(14, 21, 0, 8); c.closePath(); c.fill(); c.stroke(); c.restore();
    // spikes: red and long in front, shorter behind, none on top
    const pulse = 1 + .07 * Math.sin(t * 9) + .1 * (o.near || 0); for (const [a, l] of [[-2.62, .3], [-2.93, .42], [3.03, .48], [2.7, .44], [2.38, .32], [-.52, .24], [-.2, .3], [.46, .3], [.76, .24]]) { c.save(); c.rotate(o.sea ? -a : a); const q = c.createLinearGradient(r * .9, 0, r * (1 + l), 0); q.addColorStop(0, '#5a1420'); q.addColorStop(.55, '#f0302c'); q.addColorStop(1, '#ffb3a0'); c.fillStyle = q; c.lineWidth = 2.8; c.beginPath(); c.moveTo(r * .88, -r * .15); c.lineTo(r * (1 + l * pulse), 0); c.lineTo(r * .88, r * .15); c.closePath(); c.stroke(); c.fill(); c.restore(); }
    // body, belly with three stripes, warts
    const g = c.createRadialGradient(-r * .3, -r * .45, r * .1, 0, 0, r * 1.05); g.addColorStop(0, mix(F[0], '#ffffff', .3)); g.addColorStop(.42, F[0]); g.addColorStop(1, F[1]); el(c, 0, 0, r, r); c.fillStyle = g; c.fill(); c.save(); c.clip();
    c.fillStyle = F[2]; el(c, -r * .12, r * .82, r * 1.0, r * .6); c.fill(); c.strokeStyle = mix(F[2], F[1], .35); c.lineWidth = 2.4; for (let i = 0; i < 3; i++) { el(c, -r * .12, r * (1.02 + i * .16), r * 1.0, r * .6); c.stroke(); }
    c.fillStyle = F[1]; c.globalAlpha = .6; [[.45, -.6, .13], [.14, -.8, .09], [-.5, -.62, .1], [.76, -.2, .11], [.68, .2, .07]].forEach(([a, b, s]) => { el(c, a * r, b * r, s * r, s * r * .8); c.fill(); }); c.globalAlpha = .2; c.fillStyle = F[3]; el(c, 0, r * 1.0, r, r * .28); c.fill(); c.globalAlpha = rg * .78; c.fillStyle = '#e3182c'; el(c, 0, 0, r, r); c.fill(); c.globalAlpha = 1; c.restore(); el(c, 0, 0, r, r); c.strokeStyle = F[3]; c.lineWidth = 3.4; c.stroke();
    // eyes on him, under one heavy brow
    const ex = -r * .2, er = r * (.23 + .05 * mad), hx = o.lx - x, hy = o.ly - (o.sea ? y + r : y - r), dl = Math.hypot(hx, hy) || 1;
    [-1, 1].forEach(s => { const X = ex + s * r * .33, Y = -r * .2; c.fillStyle = '#fff'; el(c, X, Y, er, er * 1.05); c.fill(); c.strokeStyle = F[3]; c.lineWidth = 2.6; c.stroke();
      if (o.laugh && o.wob < .5) { c.fillStyle = F[0]; el(c, X, Y, er, er * 1.05); c.fill(); c.stroke(); c.lineWidth = 3.4; c.beginPath(); c.arc(X, Y + er * .35, er * .6, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
      else { const p = er * (.5 - .2 * mad - .2 * u); c.fillStyle = '#20141c'; el(c, X + hx / dl * er * .42, Y + hy / dl * er * .42, p, p * 1.08); c.fill(); c.fillStyle = '#fff'; el(c, X + hx / dl * er * .42 - p * .3, Y + hy / dl * er * .42 - p * .4, p * .3, p * .3); c.fill(); } });
    const scared = Math.max(mad, u), by = -r * (.47 + .12 * scared), tilt = .2 - .42 * scared + .24 * rg; c.fillStyle = F[3]; [-1, 1].forEach(s => { c.save(); c.translate(ex + s * r * .33, by); c.rotate(s * -tilt); rr(c, -r * .31, -r * .085, r * .62, r * .17, r * .08); c.fill(); c.restore(); });
    // the mouth: a straight, stubborn line with two teeth from below; wide open when it goes wrong for him
    const o2 = Math.max(mad * .7, u, o.laugh ? .5 : 0), my = r * .24; c.fillStyle = '#5a0d1c'; c.strokeStyle = F[3]; c.lineWidth = 3; rr(c, ex - r * .36, my - r * .05 * o2, r * .72, r * (.12 + .3 * o2), r * .06 + r * .12 * o2); c.fill(); c.stroke(); c.fillStyle = '#fff6df'; c.lineWidth = 2; [-1, 1].forEach(s => { const X = ex + s * r * .2, Y = my + r * (.12 + .25 * o2); c.beginPath(); c.moveTo(X - r * .075, Y); c.lineTo(X - r * .04, Y - r * .2); c.lineTo(X + r * .04, Y - r * .2); c.lineTo(X + r * .075, Y); c.closePath(); c.fill(); c.stroke(); });
    // the cracks: one more with every landing, down from the rings
    if (hits) { c.save(); if (o.sea) c.scale(1, -1); el(c, 0, 0, r - 1, r - 1); c.clip(); const lines = [[[.16, -1], [.3, -.72], [.2, -.5], [.46, -.26], [.38, .02], [.62, .22]], [[.2, -.5], [.02, -.36]], [[.46, -.26], [.7, -.34]], [[-.34, -1], [-.5, -.74], [-.4, -.56], [-.72, -.34], [-.62, -.06], [-.9, .16]], [[-.72, -.34], [-.92, -.42]], [[.38, .02], [.2, .3], [.34, .56], [.12, .8]]].slice(0, hits > 1 ? 6 : 3); for (const [w, q] of [[5.5, F[3]], [2, '#fff3a0']]) { c.lineWidth = w; c.strokeStyle = q; for (const l of lines) { c.beginPath(); l.forEach(([a, b]) => c.lineTo(a * r, b * r)); c.stroke(); } } c.restore(); }
    // fin, key, shine
    c.fillStyle = F[1]; c.lineWidth = 2.6; c.save(); c.translate(r * .6, r * .22); c.rotate(.5 + Math.sin(t * (5 + 20 * scared)) * .3); el(c, 9, 0, 14, 8); c.fill(); c.stroke(); c.restore();
    if (!o.sea) { c.save(); c.translate(ex, r * .78); c.rotate(Math.sin(t * 7.2) * .16 + wb * 2); c.strokeStyle = F[3]; c.fillStyle = '#ffd23e'; c.lineWidth = 2.2; const key = () => { c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.moveTo(-1.8, 6); c.lineTo(-1.8, 21); c.lineTo(8, 21); c.lineTo(8, 17); c.lineTo(4.4, 17); c.lineTo(4.4, 14); c.lineTo(1.8, 14); c.lineTo(1.8, 6); c.closePath(); }; key(); c.stroke(); c.fill(); c.fillStyle = F[3]; el(c, 0, 0, 2.4, 2.4); c.fill(); c.restore(); }
    c.fillStyle = '#fff'; c.globalAlpha = .55; el(c, -r * .5, -r * .68, r * .17, r * .08, -.6); c.fill(); c.globalAlpha = 1;
    // the rings, the same as on the mini boss, only bigger. That is where to land
    if (u < .5) { c.save(); if (o.sea) c.scale(1, -1); const w = r * .86, y0 = -r * 1.02, y1 = y0 - r * .17, lift = 1 + .06 * Math.sin(t * 8), h = w * .33 * lift; c.strokeStyle = F[3]; c.lineWidth = 3.2; c.fillStyle = '#b3263f'; c.beginPath(); c.ellipse(0, y0, w, h * .92, 0, 0, Math.PI); c.lineTo(-w, y1); c.ellipse(0, y1, w, h, 0, Math.PI, 0, true); c.closePath(); c.fill(); c.stroke();
      [[1, '#ff4a5c'], [.76, '#fff'], [.52, '#ff4a5c'], [.27, '#ffd23e']].forEach(([k, q], i) => { c.fillStyle = q; el(c, 0, y1, w * k, h * k); c.fill(); if (!i) c.stroke(); }); if (o.near) { c.globalAlpha = .5 * o.near * (.6 + .4 * Math.sin(t * 16)); c.strokeStyle = '#fff'; c.lineWidth = 3; el(c, 0, y1, w * (1.08 + .1 * o.near), h * (1.12 + .16 * o.near)); c.stroke(); c.globalAlpha = 1; } c.restore(); }
    // light breaking out of the cracks
    if (u > .1) { c.fillStyle = '#fffbd8'; for (let i = 0; i < 9; i++) { const a = i * 2.4 + 2.6, l = r * (.25 + 1.0 * u) * (.7 + .3 * Math.sin(i * 5)); if (i / 9 > u * 1.3) break; c.save(); c.rotate(a); c.globalAlpha = .85; c.beginPath(); c.moveTo(r * .1, 0); c.lineTo(l + r * .35, -4 - 6 * u); c.lineTo(l + r * .35, 4 + 6 * u); c.closePath(); c.fill(); c.restore(); } c.globalAlpha = Math.max(0, u - .55) * 1.6; el(c, 0, 0, r, r); c.fill(); c.globalAlpha = 1; }
    c.restore();
  }
  // The mini boss between two waves. Blue, round and soft, nothing sharp on him, and a big striped cushion on his head: that is where to land. near = 0 to 1, BolBol is coming.
  function mini(c, x, y, r, o) {
    const t = o.t, n = o.near, b = Math.abs(Math.sin(t * 4)) * (2.5 + 2 * n), k = r / 24, L = '#123a63'; c.save(); c.translate(x, y); c.scale(k, k); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = L;
    [-1, 1].forEach(s => { c.fillStyle = '#ff9d2e'; c.lineWidth = 1.8; el(c, s * 9 - 2, -2.6, 7, 3.4); c.fill(); c.stroke(); });
    c.translate(0, -b); const sq = (2.5 - b) * .012; c.scale(1 + sq, 1 - sq);
    // two short arms, thrown up
    [-1, 1].forEach(s => { c.save(); c.translate(s * 19, -20); c.rotate(s * (.5 + .25 * Math.sin(t * 9 + s))); c.fillStyle = '#2a8fd6'; c.lineWidth = 2; el(c, 0, -7, 4.6, 9); c.fill(); c.stroke(); c.restore(); });
    // a body like a pear
    const g = c.createRadialGradient(-7, -30, 3, 0, -20, 30); g.addColorStop(0, '#a8e2ff'); g.addColorStop(.45, '#38a9f0'); g.addColorStop(1, '#1a6fc0'); c.beginPath(); c.moveTo(-14, -37); c.bezierCurveTo(-17, -28, -26, -20, -23, -9); c.bezierCurveTo(-21, -2, 21, -2, 23, -9); c.bezierCurveTo(26, -20, 17, -28, 14, -37); c.closePath(); c.fillStyle = g; c.fill(); c.save(); c.clip(); c.fillStyle = '#eefaff'; el(c, -2, -3, 17, 10); c.fill(); c.restore(); c.lineWidth = 2.6; c.stroke();
    // eyes up at him, a cheeky grin
    const hx = o.lx - x, hy = o.ly - (y - 26 * k), d = Math.hypot(hx, hy) || 1; [-1, 1].forEach(s => { const X = -2 + s * 7, Y = -25; c.fillStyle = '#fff'; el(c, X, Y, 6, 6.6); c.fill(); c.lineWidth = 1.8; c.stroke(); c.fillStyle = '#14202e'; el(c, X + hx / d * 2.6, Y + hy / d * 2.6, 2.8, 3.1); c.fill(); c.fillStyle = '#fff'; el(c, X + hx / d * 2.6 - 1, Y + hy / d * 2.6 - 1.2, .9, .9); c.fill(); });
    c.fillStyle = '#6b1022'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-8, -15.5); c.quadraticCurveTo(-2, -13.5, 4, -15.5); c.quadraticCurveTo(3, -8.5 + n, -2, -8.5 + n); c.quadraticCurveTo(-7, -8.5 + n, -8, -15.5); c.fill(); c.stroke(); c.fillStyle = '#ff7f96'; el(c, -2, -10, 3, 1.6); c.fill();
    // the cushion: rings, red and white with a gold middle, seen from a little above
    const lift = 1 + .05 * Math.sin(t * 8); c.fillStyle = '#b3263f'; c.beginPath(); c.ellipse(0, -38, 21, 6.6 * lift, 0, 0, Math.PI); c.lineTo(-21, -43); c.ellipse(0, -43, 21, 7, 0, Math.PI, 0, true); c.closePath(); c.lineWidth = 2.6; c.fill(); c.stroke();
    [[21, 7.6, '#ff4a5c'], [14.5, 5.2, '#fff'], [8.6, 3.1, '#ff4a5c'], [4, 1.5, '#ffd23e']].forEach(([a, h, q], i) => { c.fillStyle = q; el(c, 0, -43, a, h * lift); c.fill(); if (!i) c.stroke(); });
    c.restore();
  }
  // The blocker at the end of a wave. Dark iron, tall, long red spikes on top, arms crossed, feet planted: not to be touched.
  function guard(c, x, y, r, o) {
    const t = o.t, n = o.near, k = r / 28, L = '#12081c', st = o.hop ? Math.abs(Math.sin(t * 6)) * 1.6 : 0; c.save(); c.translate(x, y); c.scale(k, k); c.lineJoin = c.lineCap = 'round';
    const h = c.createRadialGradient(0, -30, 14, 0, -30, 48); h.addColorStop(0, '#ff2a1f'); h.addColorStop(1, '#ff2a1f00'); c.globalAlpha = .28 + .3 * n + .1 * Math.sin(t * 9); c.fillStyle = h; el(c, 0, -30, 48, 48); c.fill(); c.globalAlpha = 1;
    c.strokeStyle = L; [-1, 1].forEach(s => { c.fillStyle = '#5a4a70'; c.lineWidth = 2.2; c.beginPath(); c.roundRect(s * 11 - 9, -8, 18, 8, 3); c.fill(); c.stroke(); }); c.translate(0, -st);
    // spikes: long and red on top, short at the sides
    [[-15, -40, -1.05, 20], [-8, -46, -.45, 25], [0, -48, 0, 28], [8, -46, .45, 25], [15, -40, 1.05, 20], [-19, -26, -1.45, 11], [19, -26, 1.45, 11]].forEach(([a, b, w, l], i) => { c.save(); c.translate(a, b); c.rotate(w + Math.sin(t * 5 + i) * .03); const g = c.createLinearGradient(0, 0, 0, -l); g.addColorStop(0, '#5a1420'); g.addColorStop(.6, '#f0302c'); g.addColorStop(1, '#ffb3a0'); c.fillStyle = g; c.lineWidth = 2; c.beginPath(); c.moveTo(-5.5, 5); c.lineTo(0, -l * .62); c.lineTo(5.5, 5); c.closePath(); c.fill(); c.stroke(); c.restore(); });
    const g = c.createLinearGradient(-20, 0, 20, 0); g.addColorStop(0, '#75688f'); g.addColorStop(.4, '#443659'); g.addColorStop(1, '#1f1430'); c.fillStyle = g; c.lineWidth = 2.8; c.beginPath(); c.roundRect(-20, -50, 40, 46, [16, 16, 9, 9]); c.fill(); c.stroke();
    // eyes that glow under one straight brow
    [-1, 1].forEach(s => { c.fillStyle = '#ffd23e'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-3 + s * 3, -34); c.lineTo(-3 + s * 13, -38.5); c.lineTo(-3 + s * 12, -30.5); c.lineTo(-3 + s * 4, -30); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#c4121c'; el(c, -4 + s * 7.6, -33, 1.9, 2.4); c.fill(); }); c.lineWidth = 4.4; c.beginPath(); c.moveTo(-17, -41); c.lineTo(-3, -35.5); c.lineTo(11, -41); c.stroke();
    // teeth together, arms crossed
    c.fillStyle = '#fff2e0'; c.lineWidth = 1.8; c.beginPath(); c.roundRect(-11, -26, 16, 5.4, 2); c.fill(); c.stroke(); c.lineWidth = 1.3; c.beginPath(); for (const q of [-7, -3, 1]) { c.moveTo(q, -26); c.lineTo(q, -20.6); } c.stroke();
    [[-1, .3], [1, -.3]].forEach(([s, a]) => { c.save(); c.translate(s * 4, -13); c.rotate(a); c.fillStyle = '#6a5a85'; c.lineWidth = 2.2; c.beginPath(); c.roundRect(-16, -4.2, 32, 8.4, 4.2); c.fill(); c.stroke(); c.restore(); }); c.restore();
  }
  // The gate's doors: two striped leaves, shut while the boss stands there. open = 0 to 1
  function doors(c, x, y, open, t) {
    const w = GX * Math.max(.1, 1 - open * .9), top = y - GH + 34; [-1, 1].forEach(s => { const x0 = s < 0 ? x - GX : x + GX - w; c.save(); c.fillStyle = '#2b2138'; rr(c, x0 - 1, top - 1, w + 2, y - top + 1, 2); c.fill(); c.beginPath(); c.rect(x0 + 1, top + 1, Math.max(0, w - 2), y - top - 2); c.clip();
      for (let i = -3; i < 14; i++) { c.fillStyle = i % 2 ? '#fff0d2' : WOOD[1]; const q = top + i * 14; c.beginPath(); c.moveTo(x0 - 2, q + (s < 0 ? 0 : 18)); c.lineTo(x0 + w + 2, q + (s < 0 ? 18 : 0)); c.lineTo(x0 + w + 2, q + (s < 0 ? 32 : 14)); c.lineTo(x0 - 2, q + (s < 0 ? 14 : 32)); c.closePath(); c.fill(); }
      c.fillStyle = 'rgba(43,33,56,.28)'; c.fillRect(x0, top, w, y - top); c.restore(); });
    if (open < .05) { const ly = y - 58; c.fillStyle = '#ffd23e'; c.strokeStyle = '#2b2138'; c.lineWidth = 2.4; rr(c, x - 9, ly - 7, 18, 17, 4); c.fill(); c.stroke(); c.fillStyle = '#2b2138'; el(c, x, ly - .5, 2.6, 2.6); c.fill(); c.fillRect(x - 1.2, ly, 2.4, 6); }
  }
  // A bird to land on: plump and white, with a broad flat back and wings held out like a shelf. Blue wing tips and an orange beak, so nobody takes him for a fish. x, y = the middle of where the feet of a fish would be; his back is at the height of a fish's head.
  function bird(c, x, y, o) {
    const ink = '#2b2138', f = o.load ? .5 : Math.sin(o.t * (o.fast ? 26 : 10)), a = o.load ? .34 : -.1 - .42 * f; c.save(); c.translate(x, y - 11); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = ink; c.lineWidth = 1.5;
    const wing = (s, far) => { c.save(); c.translate(s * 4, -4); c.scale(s, 1); c.rotate(a); c.beginPath(); c.moveTo(-3, -3.4); c.quadraticCurveTo(10, -8, 23, -3.4); c.quadraticCurveTo(19, 1.6, 13, 2.2); c.quadraticCurveTo(6, 5, -2, 4.4); c.closePath(); c.fillStyle = far ? '#dfe9f2' : '#ffffff'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(15, -5.9); c.quadraticCurveTo(20, -5, 23, -3.4); c.quadraticCurveTo(19, 1.6, 14.4, 2); c.closePath(); c.fillStyle = '#3a7bd0'; c.fill(); c.stroke(); c.restore(); };
    wing(1, true);
    c.beginPath(); c.moveTo(9, -3); c.lineTo(18, -7); c.lineTo(17, 0); c.closePath(); c.fillStyle = '#3a7bd0'; c.fill(); c.stroke();          // the tail; he flies to the left
    c.beginPath(); c.moveTo(-12, -6); c.quadraticCurveTo(0, -9.4, 11, -5); c.quadraticCurveTo(12, 6, 0, 8.4); c.quadraticCurveTo(-13, 8, -15, -1); c.quadraticCurveTo(-14.6, -4.6, -12, -6); c.fillStyle = '#ffffff'; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-11, 3.6); c.quadraticCurveTo(0, 9, 9, 1.6); c.quadraticCurveTo(5, 7.4, -1, 7.5); c.quadraticCurveTo(-8, 7.6, -11, 3.6); c.fillStyle = '#d3e2ee'; c.fill();
    c.beginPath(); c.moveTo(-14, -2.4); c.lineTo(-21.5, .4); c.lineTo(-13.6, 2.6); c.closePath(); c.fillStyle = '#ff9a1f'; c.fill(); c.stroke();
    c.fillStyle = ink; if (o.load) { c.lineWidth = 1.5; c.beginPath(); c.arc(-9.6, -1.4, 1.9, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } else { el(c, -9.6, -1.7, 1.7, 2.1); c.fill(); c.fillStyle = '#fff'; el(c, -10.1, -2.5, .6, .6); c.fill(); }
    wing(-.62, false); c.restore();
  }
  root.Art = { bird, boss, mini, guard, doors, HEROES, coin, WORLDS, WOOD, world, gateBack, gateFront, GX, GH, stone, sand, terrace, deck, walker, FISH, back, wave, fish, urchin, hero, skin, mix, palette, el };
})(this);
