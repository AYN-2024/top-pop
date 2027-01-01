// Under water, the right way up: light from above, far rocks, kelp, bubbles, and a garden along the seabed. All of it drawn here by code, all of it behind the play.
// A stand-in until there are rendered layers for it, as there are for the land. It borrows a little of the level's own mood, so the seas are not all alike.
(function (root) {
  const TAU = Math.PI * 2, hash = n => { const s = Math.sin(n * 91.7 + 4.3) * 24634.6345; return s - Math.floor(s); }, mod = (a, b) => ((a % b) + b) % b, mix = (a, b, u) => root.Art.mix(a, b, u);
  // one far line of rocks: soft humps, some with an arch through them. step = how often one stands, all in game units
  function rocks(c, W, H, base, off, step, high, col, seed) {
    c.fillStyle = col; c.beginPath(); c.moveTo(-30, H + 40); for (let x = -30; x <= W + 30; x += 10) { const u = (x + off) / step; c.lineTo(x, base - high * (.34 + .3 * Math.sin(u * 2.1 + seed) + .16 * Math.sin(u * 5.3 + seed * 2) + .07 * Math.sin(u * 11 + seed))); } c.lineTo(W + 30, H + 40); c.closePath(); c.fill();
    for (let k = Math.floor((off - 140) / step / 2.2); k * step * 2.2 < off + W + 140; k++) { const r = hash(k + seed * 31), x = k * step * 2.2 + r * step - off, w = high * (.34 + .3 * hash(k * 3 + seed)), h = high * (.9 + .5 * hash(k * 7 + seed)); if (x < -140 || x > W + 140) continue;
      c.beginPath(); c.moveTo(x - w, base + 40); c.quadraticCurveTo(x - w * .9, base - h * .9, x - w * .15, base - h); c.quadraticCurveTo(x + w * .75, base - h * .95, x + w, base + 40); c.closePath(); if (r > .55) { c.moveTo(x - w * .3, base + 40); c.quadraticCurveTo(x - w * .3, base - h * .5, x, base - h * .52); c.quadraticCurveTo(x + w * .36, base - h * .5, x + w * .4, base + 40); c.closePath(); } c.fill('evenodd'); }
  }
  function world(c, W, H, BY, cy, cam, t, pal, calm) {
    const T = calm ? 0 : t, top = -20, lift = cy * .25, sky = pal[0]; let q = c.createLinearGradient(0, top, 0, H);
    q.addColorStop(0, mix('#8be9e6', sky, .22)); q.addColorStop(.2, mix('#38b4cb', sky, .14)); q.addColorStop(.48, '#1580ae'); q.addColorStop(.72, '#0c5286'); q.addColorStop(1, '#07304f'); c.fillStyle = q; c.fillRect(-40, top, W + 80, H + 60);
    // the surface, seen from below: bright, uneven, always moving
    for (let i = 0; i < 9; i++) { const span = W + 160, x = mod(i * 71 - cam * .06 + Math.sin(T * .5 + i) * 9, span) - 80, y = 3 + (i % 3) * 9 + Math.sin(T * .8 + i * 2) * 2 + lift * .3; c.globalAlpha = .34 - (i % 3) * .08; c.fillStyle = '#f4fffb'; c.beginPath(); c.ellipse(x, y, 34 + (i % 4) * 11, 2.4 + (i % 2), 0, 0, TAU); c.fill(); } c.globalAlpha = 1;
    // light falling in, slowly swinging
    for (let i = 0; i < 5; i++) { const span = W + 260, x = mod(i * 113 - cam * .05, span) - 100, w = 20 + i % 3 * 13, sway = Math.sin(T * .35 + i * 1.7) * 14, a = .15 + .06 * Math.sin(T * .6 + i * 2.1), y1 = H * .74; q = c.createLinearGradient(0, top, 0, y1); q.addColorStop(0, 'rgba(235,255,240,' + a.toFixed(3) + ')'); q.addColorStop(1, 'rgba(235,255,240,0)'); c.fillStyle = q; c.beginPath(); c.moveTo(x, top); c.lineTo(x + w, top); c.lineTo(x + w * 2.1 - 60 + sway, y1); c.lineTo(x - 78 + sway, y1); c.fill(); }
    const base = BY + lift; rocks(c, W, H, base + 6, cam * .1, 120, 150, '#2b8fb655', 1); rocks(c, W, H, base + 14, cam * .2, 96, 104, '#0f5f8c99', 2);
    // small life far out: a school that crosses the light, no colours of the play
    { const span = W + 420, x = mod(-T * 9 - cam * .14, span) - 120, y = BY - 178 + lift + Math.sin(T * .4) * 8; c.fillStyle = '#0d5a8566'; for (let i = 0; i < 11; i++) { const a = x + hash(i) * 74, b = y + hash(i + 20) * 34 + Math.sin(T * 2 + i) * 1.5; c.beginPath(); c.ellipse(a, b, 4.2, 1.7, 0, 0, TAU); c.moveTo(a + 3.4, b); c.lineTo(a + 6.8, b - 2); c.lineTo(a + 6.8, b + 2); c.fill(); } }
    // threads of bubbles, and specks that go by
    c.strokeStyle = '#d8fbff'; c.lineWidth = .8; for (let i = 0; i < 16; i++) { const g = i % 4, x = mod(g * 131 + 40 - cam * .28, W + 200) - 60 + Math.sin(T * 1.6 + i) * 3, y = BY - mod(T * (24 + g * 5) + i * 61, BY + 40), r = 1 + (i % 5) * .5; c.globalAlpha = .34; c.beginPath(); c.arc(x, y + lift, r, 0, TAU); c.stroke(); }
    c.fillStyle = '#e6fffb'; for (let i = 0; i < 24; i++) { const k = .3 + .35 * hash(i), x = mod(hash(i + 9) * (W + 60) - cam * k, W + 60) - 30, y = hash(i + 50) * BY * .95 + Math.sin(T * .7 + i) * 4; c.globalAlpha = .16; c.fillRect(x, y, 1.5, 1.5); } c.globalAlpha = 1;
  }
  // What grows on the seabed, behind the fish: sea grass that sways, corals, stones. Darker than anything that is played with. at(x) = the height of the ground there on the screen
  function garden(c, W, H, at, cam, t, calm) {
    const T = calm ? 0 : t, step = 27; c.lineCap = 'round'; for (let k = Math.floor((cam - 40) / step); k * step < cam + W + 40; k++) {
      const r = hash(k), x = k * step + hash(k + 7) * 16 - cam, y = at(x); if (y == null || r < .3) continue;
      if (r < .74) { const n = 3 + (k & 1), h = 20 + hash(k + 3) * 34; c.strokeStyle = r < .5 ? '#0b4a63' : '#0d5b62'; for (let i = 0; i < n; i++) { const hi = h * (1 - Math.abs(i - (n - 1) / 2) * .2), s = Math.sin(T * 1.1 + k + i * .6) * 5; c.lineWidth = 3.4 - i % 2; c.beginPath(); c.moveTo(x + i * 4.4, y + 3); c.quadraticCurveTo(x + i * 4.4 - s * .5, y - hi * .55, x + i * 4.4 + s, y - hi); c.stroke(); } }
      else if (r < .9) { const h = 13 + hash(k + 3) * 13; c.strokeStyle = r < .82 ? '#5a4672' : '#7a4a63'; c.lineWidth = 4; for (const [a, l] of [[-.62, .8], [-.1, 1.1], [.5, .85]]) { const ex = x + Math.sin(a) * h * l, ey = y - Math.cos(a) * h * l; c.beginPath(); c.moveTo(x, y + 3); c.quadraticCurveTo(x + (ex - x) * .3, y - h * .5, ex, ey); c.stroke(); } }
      else { c.fillStyle = '#0a3a55'; c.beginPath(); c.ellipse(x, y + 2, 15, 9, 0, Math.PI, TAU); c.ellipse(x + 13, y + 2, 9, 6, 0, Math.PI, TAU); c.fill(); }
    }
  }
  // The seabed: sand with a pale edge to land on, ripples, shells and half-buried stones, darker and bluer the deeper it goes. open = there is a step on that side
  function bed(c, x0, x1, y, H, cam, leftOpen, rightOpen) {
    if (x1 - x0 < .5) return; if (!leftOpen) x0 -= .8; const w = x1 - x0; c.save(); c.beginPath(); c.roundRect(x0, y - 1, w, H - y + 30, [leftOpen ? 7 : 0, rightOpen ? 7 : 0, 0, 0]); c.clip();
    const q = c.createLinearGradient(0, y, 0, y + 170); q.addColorStop(0, '#cdb27a'); q.addColorStop(.14, '#a8956c'); q.addColorStop(.45, '#4f7078'); q.addColorStop(1, '#0c3450'); c.fillStyle = q; c.fillRect(x0, y - 1, w, H - y + 30);
    c.lineWidth = 1.6; c.lineCap = 'round'; for (let n = 0; n < 6; n++) { const step = 46 + n * 9, yy = y + 13 + n * n * 3.4 + n * 6; c.strokeStyle = n < 3 ? '#7d6a48' : '#1d4a60'; c.globalAlpha = .5 - n * .05; c.beginPath(); for (let k = Math.floor((x0 + cam) / step) - 1; k * step < x1 + cam; k++) { const x = k * step + hash(k + n * 40) * 20 - cam, l = 14 + hash(k * 3 + n) * 16; c.moveTo(x, yy); c.quadraticCurveTo(x + l * .5, yy - 4, x + l, yy); } c.stroke(); } c.globalAlpha = 1;
    for (let k = Math.floor((x0 + cam) / 64) - 1; k * 64 < x1 + cam; k++) { const r = hash(k + 300), x = k * 64 + r * 40 - cam, yy = y + 18 + hash(k + 90) * 64; c.fillStyle = r < .5 ? '#5d6f70' : '#e9d9b0'; c.globalAlpha = r < .5 ? .55 : .5; c.beginPath(); if (r < .5) c.ellipse(x, yy, 7 + r * 10, 4 + r * 5, 0, 0, TAU); else { c.moveTo(x, yy); c.arc(x, yy, 4.2, Math.PI * 1.12, Math.PI * 1.88); c.closePath(); } c.fill(); } c.globalAlpha = 1; c.restore();
    c.fillStyle = '#0b2a3d'; c.fillRect(x0 - (leftOpen ? 1 : 0), y - 2.4, w + (leftOpen ? 1 : 0) + (rightOpen ? 1 : 0), 6.6); if (leftOpen) c.fillRect(x0 - 1.6, y, 2.6, H - y); if (rightOpen) c.fillRect(x1 - 1, y, 2.6, H - y); c.fillStyle = '#ffe9ad'; c.fillRect(x0, y - 1.2, w, 4); c.fillStyle = '#fffbe6'; c.fillRect(x0, y - 1.2, w, 1.2);
  }
  root.Water = { world, garden, bed };
})(window);
