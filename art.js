// Drawing only. Everything is painted in code; no images.
(function (root) {
  const TAU = Math.PI * 2;
  // back, dark side, belly, outline
  const FISH = [
    ['#ff6a4d', '#d63a34', '#ffe9cf', '#7d1b24'],
    ['#ffc22e', '#ef8a17', '#fff6d8', '#8a4408'],
    ['#ff7fae', '#d9447f', '#ffeaf0', '#7e1d4b'],
    ['#4fd1b0', '#149080', '#eafff2', '#0a4d4b'],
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

  // Pufferfish. o: c colour, sq 0..1 flattened under him, scared 0..1, lx/ly where he looks, in 0..1 inflated, flash
  function fish(c, x, y, r, o) {
    const F = FISH[o.c], sq = o.sq || 0, k = 0.45 + 0.55 * (o.in ?? 1), puff = 1 + (o.scared || 0) * 0.06, br = Math.sin(o.t * 3 + x * 0.05) * 0.015;
    c.save(); c.translate(x, y + r * 0.62 * sq); c.scale((1 + 0.52 * sq + br) * k * puff, (1 - 0.62 * sq - br) * k * puff);
    if (o.scared > 0.3) c.translate(Math.sin(o.t * 62 + x) * 0.9 * o.scared, 0);
    const d = o.dir || 1; c.lineJoin = 'round';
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
    const n = 14;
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
  const HS = []; for (let h = 7; h <= 44; h += 2.2) HS.push(h);
  function strip(c, a0, a1, h0, h1) { // a painted patch between two angles
    const cl = a => Math.max(-Math.PI / 2, Math.min(Math.PI / 2, a)); let m = (a0 + a1) / 2; const s = Math.round(m / TAU) * TAU; a0 -= s; a1 -= s;
    if (a1 < -Math.PI / 2 || a0 > Math.PI / 2) return false; const x0 = Math.sin(cl(a0)), x1 = Math.sin(cl(a1)); if (x1 - x0 < 0.01) return false;
    c.beginPath(); let first = true; for (const h of HS) { if (h < h0 || h > h1) continue; const r = radAt(h), y = -h + Math.cos(cl(a0)) * r * 0.1; first ? c.moveTo(x0 * r, y) : c.lineTo(x0 * r, y); first = false; }
    for (let i = HS.length - 1; i >= 0; i--) { const h = HS[i]; if (h < h0 || h > h1) continue; const r = radAt(h); c.lineTo(x1 * r, -h + Math.cos(cl(a1)) * r * 0.1); } c.closePath(); return true;
  }
  function hero(c, x, y, o) { // o: phi, spin, sx, sy, lean, t, dizzy, hold, drop
    c.save(); c.translate(x, y); c.rotate(o.lean || 0); c.scale(o.sx * 1.14, o.sy * 1.14);
    const spin = o.spin, fast = Math.max(0, Math.min(1, (spin - 3) / 6));
    // wind lines around him when he turns fast
    if (fast > 0.05) { c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const h = 14 + i * 13, r = 31 + i * 1.5 + Math.sin(o.t * 30 + i) * 2, a = -o.phi * 0.9 + i * 2.1; c.strokeStyle = '#ffffff'; c.globalAlpha = 0.75 * fast; c.lineWidth = 2.6 - i * .4; c.beginPath(); c.ellipse(0, -h, r, 7, 0, a, a + 1.9); c.stroke(); } c.globalAlpha = 1; }
    // tassel behind or in front, thrown outwards by the spin
    const ta = o.phi + 0.7, out = 7 + Math.min(1, spin / 7) * 17, tz = Math.cos(ta), tx = Math.sin(ta) * out, ty = -68 + (1 - Math.min(1, spin / 6)) * 11 + tz * 3;
    const tassel = () => { c.strokeStyle = '#2a1626'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -70); c.quadraticCurveTo(tx * .6, -73, tx, ty); c.stroke(); c.strokeStyle = '#f2a11f'; c.lineWidth = 5; c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + Math.sin(ta) * 5 * Math.min(1, spin / 5), ty + 6 - Math.min(4, spin * .6)); c.stroke(); };
    if (tz < 0) tassel();
    // steel tip
    let g = c.createLinearGradient(-6, 0, 6, 0); g.addColorStop(0, '#6d7684'); g.addColorStop(.4, '#f4f8fb'); g.addColorStop(1, '#4d5564'); c.fillStyle = g; c.strokeStyle = '#33202f'; c.lineWidth = 2.2; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(5.5, -9.5); c.lineTo(-5.5, -9.5); c.closePath(); c.stroke(); c.fill();
    // body
    const outline = () => { c.beginPath(); c.moveTo(-radAt(7), -7); HS.forEach(h => c.lineTo(-radAt(h), -h)); for (let i = HS.length - 1; i >= 0; i--) c.lineTo(radAt(HS[i]), -HS[i]); c.closePath(); };
    outline(); c.strokeStyle = '#33202f'; c.lineWidth = 5; c.stroke(); c.fillStyle = WOOD[0]; c.fill();
    const paint = (phi, a) => { c.globalAlpha = a; for (let i = 0; i < 6; i++) { c.fillStyle = WOOD[i]; if (strip(c, phi + i * TAU / 6 - .53, phi + i * TAU / 6 + .53, 0, 27)) c.fill(); } c.globalAlpha = 1; };
    paint(o.phi, 1); if (fast > .2) { paint(o.phi - .35, .45 * fast); paint(o.phi - .7, .3 * fast); }
    c.fillStyle = '#e8b878'; if (strip(c, -1.6, 1.6, 26, 45)) c.fill();                       // face band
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
    // tarboosh
    g = c.createLinearGradient(-14, 0, 14, 0); g.addColorStop(0, '#6f1230'); g.addColorStop(.38, '#c9314f'); g.addColorStop(1, '#5d0e29'); c.fillStyle = g; c.strokeStyle = '#33202f'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(-15, -43); c.lineTo(-11, -64); c.quadraticCurveTo(0, -61.5, 11, -64); c.lineTo(15, -43); c.quadraticCurveTo(0, -38.5, -15, -43); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#d9506a'; el(c, 0, -64, 11, 3); c.fill(); c.stroke();
    if (tz >= 0) tassel();
    c.restore();
  }
  // BolBol: a small modern drone in the shape of a spinning top. The drill and the propeller turn; his face stays steady, so you can read it.
  // Same height and same tip as the wooden top above, so nothing about the game changes with him.
  const BOL = { shell: '#7a4bff', dark: '#4a22c4', light: '#b79bff', plate: '#fff6e6', prop: '#ff8a1c', prop2: '#ffc04d', line: '#24123f' };
  function bolbol(c, x, y, o) { // o: as for hero, and lit = he still has his second jump
    const spin = o.spin, fast = Math.max(0, Math.min(1, (spin - 3) / 6)), L = BOL.line; let g;
    c.save(); c.translate(x, y); c.rotate(o.lean || 0); c.scale(o.sx * 1.14, o.sy * 1.14); c.lineJoin = 'round'; c.lineCap = 'round';
    if (fast > .05) { for (let i = 0; i < 2; i++) { const a = -o.phi * .9 + i * 2.6; c.strokeStyle = '#fff'; c.globalAlpha = .7 * fast; c.lineWidth = 2.4 - i * .5; c.beginPath(); c.ellipse(0, -7 - i * 7, 15 + i * 7, 4.5, 0, a, a + 1.9); c.stroke(); } c.globalAlpha = 1; }
    // the drill: a steel cone with a groove winding up it
    const cone = () => { c.beginPath(); c.moveTo(0, 0); c.lineTo(11, -19); c.lineTo(-11, -19); c.closePath(); };
    cone(); c.strokeStyle = L; c.lineWidth = 5; c.stroke(); g = c.createLinearGradient(-10, 0, 10, 0); g.addColorStop(0, '#8b95a8'); g.addColorStop(.4, '#ffffff'); g.addColorStop(1, '#5d667c'); c.fillStyle = g; c.fill();
    c.save(); cone(); c.clip(); c.strokeStyle = '#3c3558'; c.lineWidth = 2.6; const tw = ((o.phi / TAU) % 1 + 1) % 1; for (let i = -1; i < 4; i++) { const h = (i + tw) * 6.4; c.beginPath(); c.moveTo(-13, -h - 4.6); c.quadraticCurveTo(0, -h + 1.5, 13, -h); c.stroke(); } c.restore();
    // side motors, with a light that goes out once the second jump is spent
    [-1, 1].forEach(q => { c.strokeStyle = L; c.lineWidth = 6.5; c.beginPath(); c.moveTo(q * 18, -33); c.lineTo(q * 28, -36); c.stroke(); c.fillStyle = BOL.dark; c.lineWidth = 2.4; c.beginPath(); c.roundRect(q * 29 - 4.5, -44, 9, 14, 4); c.fill(); c.stroke(); c.fillStyle = o.lit === false ? '#6d6192' : '#ffe14d'; el(c, q * 29, -39.5, 2.6, 2.6); c.fill(); });
    // shell: round on top, narrowing down to the drill
    const shell = () => { c.beginPath(); c.moveTo(-10.5, -17); c.bezierCurveTo(-17, -21, -25, -26, -25, -36); c.bezierCurveTo(-25, -50, -14, -57, 0, -57); c.bezierCurveTo(14, -57, 25, -50, 25, -36); c.bezierCurveTo(25, -26, 17, -21, 10.5, -17); c.closePath(); };
    shell(); c.strokeStyle = L; c.lineWidth = 5; c.stroke(); g = c.createLinearGradient(-20, -57, 16, -17); g.addColorStop(0, BOL.light); g.addColorStop(.3, BOL.shell); g.addColorStop(1, BOL.dark); c.fillStyle = g; c.fill();
    c.save(); shell(); c.clip();
    // the collar goes round with the drill
    c.fillStyle = BOL.prop; c.fillRect(-26, -24.5, 52, 9); c.fillStyle = BOL.plate; for (let i = 0; i < 5; i++) { const a = o.phi + i * TAU / 5, z = Math.cos(a); if (z > 0) { c.globalAlpha = 1 - .45 * fast; c.fillRect(Math.sin(a) * 18 - 2.6 * z, -24.5, 5.2 * z, 9); } } c.globalAlpha = 1; c.strokeStyle = L; c.lineWidth = 2; c.beginPath(); c.moveTo(-26, -24.5); c.quadraticCurveTo(0, -22.5, 26, -24.5); c.stroke();
    c.restore();
    // face plate, turned a little the way he flies
    const fx = o.face ?? 3.5; c.fillStyle = BOL.plate; c.strokeStyle = L; c.lineWidth = 2; c.beginPath(); c.roundRect(fx - 18, -51, 36, 25, 11.5); c.fill(); c.stroke();
    const blink = !o.dizzy && !o.drop && (o.t % 3.4) < .11;
    [-1, 1].forEach(q => { const ex = fx + q * 7.9, ey = -39.5; c.strokeStyle = c.fillStyle = L;
      if (o.dizzy) { c.lineWidth = 1.8; c.beginPath(); for (let i = 0; i < 14; i++) { const w = i * .85 + o.t * 6 * q, r = i * .46; c.lineTo(ex + Math.cos(w) * r, ey + Math.sin(w) * r); } c.stroke(); return; }
      if (blink) { c.lineWidth = 2.6; c.beginPath(); c.moveTo(ex - 5, ey); c.quadraticCurveTo(ex, ey + 2.6, ex + 5, ey); c.stroke(); return; }
      const dy = o.drop ? 1.8 : 0; el(c, ex + 1.2, ey + dy, 5.3, 7.2); c.fill(); c.fillStyle = '#fff'; el(c, ex + 2.7, ey + dy - 2.9, 2, 2.4); c.fill(); el(c, ex - .6, ey + dy + 2.9, 1, 1.2); c.fill();
      if (o.drop) { c.lineWidth = 2.8; c.beginPath(); c.moveTo(ex - q * 5.5, ey - 6); c.lineTo(ex + q * 6, ey - 10); c.stroke(); } });
    c.strokeStyle = L; c.lineWidth = 2; c.fillStyle = '#c2255c'; c.beginPath(); if (o.dizzy) c.ellipse(fx, -30, 2.6, 2.2, 0, 0, TAU); else c.arc(fx + .6, -32, o.drop ? 3.6 : 2.7, 0, Math.PI); if (!o.dizzy) c.closePath(); c.fill(); c.stroke();
    // shine
    c.strokeStyle = '#fff'; c.globalAlpha = .75; c.lineWidth = 3; c.beginPath(); c.arc(0, -36, 20.5, -2.75, -2.15); c.stroke(); c.globalAlpha = 1;
    // mast and propeller: two blades when slow, a disc when fast
    c.strokeStyle = L; c.lineWidth = 7; c.beginPath(); c.moveTo(0, -56); c.lineTo(0, -63); c.stroke(); c.strokeStyle = '#c9cfdd'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -56); c.lineTo(0, -63); c.stroke();
    const pw = o.phi * 1.6, blade = (a, al) => { const k = Math.cos(a), z = Math.sin(a); c.globalAlpha = al; [-1, 1].forEach(q => { const r = q * k * 29, w = 3 + 2.2 * Math.abs(z); if (Math.abs(r) < 4) return; c.beginPath(); c.moveTo(0, -65); c.quadraticCurveTo(r * .6, -65 - w - q * z * 2, r, -65 - q * z * 3.4); c.quadraticCurveTo(r * .6, -65 + w * .7 - q * z * 2, 0, -65); c.closePath(); if (al > .9) { c.strokeStyle = L; c.lineWidth = 4; c.stroke(); } c.fillStyle = q > 0 ? BOL.prop : BOL.prop2; c.fill(); }); c.globalAlpha = 1; };
    if (fast > .1) { c.globalAlpha = .55 * fast; c.fillStyle = BOL.prop2; el(c, 0, -65, 30, 6); c.fill(); c.globalAlpha = .9 * fast; c.strokeStyle = L; c.lineWidth = 4.4; c.stroke(); c.strokeStyle = BOL.prop; c.lineWidth = 2; c.stroke(); c.globalAlpha = 1; }
    blade(pw, fast > .1 ? .85 : 1); if (fast > .3) blade(pw + 1.1, .4 * fast);
    c.fillStyle = BOL.prop; c.strokeStyle = L; c.lineWidth = 2.2; el(c, 0, -66, 4.4, 3.8); c.fill(); c.stroke();
    c.restore();
  }
  // one spare life, as a small picture of him
  const lifeOld = c => { c.fillStyle = '#c9314f'; c.strokeStyle = '#2b2138'; c.lineWidth = 3.4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-14, 8); c.lineTo(-10, -13); c.lineTo(10, -13); c.lineTo(14, 8); c.closePath(); c.stroke(); c.fill(); c.strokeStyle = '#f2a11f'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -13); c.quadraticCurveTo(14, -18, 15, -4); c.stroke(); };
  const lifeBol = c => { c.strokeStyle = BOL.line; c.lineWidth = 3.4; c.lineJoin = c.lineCap = 'round'; c.beginPath(); c.moveTo(-14, -16); c.lineTo(14, -16); c.lineWidth = 8; c.stroke(); c.strokeStyle = BOL.prop; c.lineWidth = 4; c.stroke(); c.strokeStyle = BOL.line; c.lineWidth = 4; el(c, 0, 0, 13, 12); c.stroke(); c.fillStyle = BOL.shell; c.fill(); c.fillStyle = BOL.plate; el(c, 1, 0, 9, 6.5); c.fill(); c.fillStyle = BOL.line; el(c, -2, 0, 2, 3.2); c.fill(); el(c, 5, 0, 2, 3.2); c.fill(); };
  // Who can play. Change the names here and they change everywhere in the game.
  const HEROES = { bolbol: { name: 'BolBol', hello: 'Meet BolBol', draw: bolbol, life: lifeBol }, top: { name: 'Wooden top', hello: 'The wooden top', draw: hero, life: lifeOld } };

  // the empty skin of a popped fish
  function skin(c, x, y, r, col, a) { const F = FISH[col]; c.save(); c.translate(x, y); c.rotate(r); c.globalAlpha = a; c.fillStyle = F[0]; c.strokeStyle = F[3]; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(-3, -7, 6, -3.5); c.lineTo(11, -5); c.lineTo(10, 0); c.lineTo(11, 5); c.lineTo(6, 3.5); c.quadraticCurveTo(-3, 7, -8, 0); c.fill(); c.stroke(); c.fillStyle = F[2]; el(c, -1, 1.6, 3.6, 1.8); c.fill(); c.restore(); }

  // ---- the hillside (v2) ----
  // sky top, sky low, horizon, sun, far ridge, near hill, hill shade, grass, grass dark, stone tint, sea
  const HILL = [
    ['#2b8fc4', '#a5dbe0', '#fff0cf', '#fffbe6', '#8fb6c4', '#7fae5e', '#5d9050', '#8fd04a', '#3f8a3a', '#fff4dc', '#2f8ea3'],
    ['#4a6fb5', '#f2a58c', '#ffd58f', '#fff3c4', '#b58aa0', '#a39a55', '#7d7a4c', '#c0c94a', '#6f8234', '#ffdcae', '#a0688a'],
    ['#141c4e', '#4d428e', '#b06a9c', '#fdf6ff', '#4a4584', '#35537a', '#294268', '#4fa088', '#235d66', '#a9a4e0', '#2b3b80'],
    ['#4f86b8', '#f4c1ae', '#fff0c8', '#fffbe4', '#a9a9c0', '#8aa86a', '#668a58', '#9fd65a', '#4d8c42', '#ffeeda', '#5d93a8'],
  ];
  const hill = p => { const n = HILL.length, i = Math.floor(p) % n, j = (i + 1) % n, t = p - Math.floor(p); return HILL[i].map((c, k) => mix(c, HILL[j][k], t)); };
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
  function terrace(c, x0, x1, y, H, cam, P, k, pat, leftOpen, rightOpen) { // screen units
    if (x1 - x0 < .5) return;
    const w = x1 - x0; c.save(); c.beginPath(); c.rect(x0, y, w, H - y + 10); c.clip();
    c.save(); c.translate(-(cam % 96) - 96, y + 3); c.scale(1 / k, 1 / k); c.fillStyle = pat; c.fillRect(0, 0, (w + 1200) * k, (H - y + 10) * k); c.restore();
    let g = c.createLinearGradient(0, y, 0, y + 170); g.addColorStop(0, 'rgba(40,20,40,0)'); g.addColorStop(1, 'rgba(34,18,44,.82)'); c.fillStyle = g; c.fillRect(x0, y, w, H - y + 10); if (P[9] !== '#fff4dc') { c.fillStyle = mix(P[9], P[6], .5); c.globalAlpha = .24; c.fillRect(x0, y, w, H - y + 10); c.globalAlpha = 1; }
    if (leftOpen) { c.fillStyle = 'rgba(255,240,200,.35)'; c.fillRect(x0, y, 2, H); } if (rightOpen) { c.fillStyle = 'rgba(30,14,34,.4)'; c.fillRect(x1 - 5, y, 5, H); }
    c.fillStyle = 'rgba(40,24,30,.35)'; c.fillRect(x0, y + 6, w, 5); c.restore();
    // grass
    const a = x0 - (leftOpen ? 2.5 : 0), b = x1 + (rightOpen ? 2.5 : 0); c.fillStyle = P[8]; c.beginPath(); c.moveTo(a, y); const st = Math.floor((a + cam) / 7); for (let i = st; i * 7 - cam < b; i++) { const X = Math.max(a, i * 7 - cam), X2 = Math.min(b, X + 7); c.lineTo(X, y + 5.4); c.quadraticCurveTo((X + X2) / 2, y + 8.5 + hash(i) * 4, X2, y + 5.4); } c.lineTo(b, y); c.closePath(); c.fill();
    c.fillStyle = P[7]; rr(c, a, y - 1.4, b - a, 6.2, 2.6); c.fill(); c.fillStyle = '#ffffff'; c.globalAlpha = .3; c.fillRect(a + 2, y - .8, b - a - 4, 1.1); c.globalAlpha = 1;
    c.strokeStyle = P[7]; c.lineWidth = 1.2; c.lineCap = 'round'; c.beginPath(); for (let i = Math.floor((a + cam) / 23); i * 23 - cam < b - 4; i++) { const X = i * 23 + hash(i + 5) * 16 - cam; if (X < a + 3) continue; c.moveTo(X, y); c.lineTo(X - 1.6, y - 4); c.moveTo(X + 1, y); c.lineTo(X + 1.4, y - 5); c.moveTo(X + 2, y); c.lineTo(X + 4, y - 3.6); } c.stroke();
    for (let i = Math.floor((a + cam) / 61); i * 61 - cam < b - 6; i++) { const X = i * 61 + hash(i + 31) * 40 - cam; if (X < a + 5) continue; c.fillStyle = ['#ffffff', '#ff8aa0', '#ffd84d'][Math.floor(hash(i + 3) * 3)]; for (let q = 0; q < 5; q++) { el(c, X + Math.cos(q * 1.257) * 1.5, y - 4.6 + Math.sin(q * 1.257) * 1.5, 1.1, 1.1); c.fill(); } c.fillStyle = '#f2a11f'; el(c, X, y - 4.6, .9, .9); c.fill(); }
  }
  // a pufferfish out for a march
  function walker(c, x, y, r, o) {
    const p = o.t * 11, F = FISH[o.c], bob = Math.abs(Math.sin(p)) * 1.1;
    [0, Math.PI].forEach((q, i) => { const s = Math.sin(p + q), X = x + (i ? 2.7 : -2.7) - s * 2.1, Y = y - Math.max(0, Math.cos(p + q)) * 2; c.fillStyle = '#ff9d2e'; c.strokeStyle = F[3]; c.lineWidth = .8; c.beginPath(); c.moveTo(X + 1.6, Y - 4.4); c.lineTo(X + 1.4, Y - 1.6); c.quadraticCurveTo(X + 2.2, Y + .2, X - 1, Y + .1); c.quadraticCurveTo(X - 5, Y + .2, X - 4.2, Y - 1.7); c.quadraticCurveTo(X - 2, Y - 2.4, X - .8, Y - 4.4); c.closePath(); c.fill(); c.stroke(); });
    c.save(); c.translate(x, y - 3 - r - bob); c.scale(r / 25, r / 25); fish(c, 0, 0, 25, { ...o, lx: (o.lx - x) * 25 / r, ly: (o.ly - y) * 25 / r }); c.restore();
  }
  root.Art = { hill, hills, stone, terrace, walker, FISH, back, wave, fish, urchin, hero, bolbol, HEROES, skin, mix, palette, el };
})(this);
