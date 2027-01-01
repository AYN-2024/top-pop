// Under water, seen from just below the surface: the bright skin of the water on top, light falling in, and nothing but deep blue under it. All of it drawn here by code, all of it behind the play.
// A stand-in until there are rendered layers for it, as there are for the land. It borrows a little of the level's own mood, so the seas are not all alike.
(function (root) {
  const TAU = Math.PI * 2, hash = n => { const s = Math.sin(n * 91.7 + 4.3) * 24634.6345; return s - Math.floor(s); }, mod = (a, b) => ((a % b) + b) % b, mix = (a, b, u) => root.Art.mix(a, b, u);
  // the far bottom: soft humps, some with an arch, almost lost in the blue
  function rocks(c, W, H, base, off, step, high, col, seed) {
    c.fillStyle = col; c.beginPath(); c.moveTo(-30, H + 40); for (let x = -30; x <= W + 30; x += 10) { const u = (x + off) / step; c.lineTo(x, base - high * (.34 + .3 * Math.sin(u * 2.1 + seed) + .16 * Math.sin(u * 5.3 + seed * 2) + .07 * Math.sin(u * 11 + seed))); } c.lineTo(W + 30, H + 40); c.closePath(); c.fill();
    for (let k = Math.floor((off - 140) / step / 2.2); k * step * 2.2 < off + W + 140; k++) { const r = hash(k + seed * 31), x = k * step * 2.2 + r * step - off, w = high * (.34 + .3 * hash(k * 3 + seed)), h = high * (.9 + .5 * hash(k * 7 + seed)); if (x < -140 || x > W + 140) continue;
      c.beginPath(); c.moveTo(x - w, base + 40); c.quadraticCurveTo(x - w * .9, base - h * .9, x - w * .15, base - h); c.quadraticCurveTo(x + w * .75, base - h * .95, x + w, base + 40); c.closePath(); if (r > .55) { c.moveTo(x - w * .3, base + 40); c.quadraticCurveTo(x - w * .3, base - h * .5, x, base - h * .52); c.quadraticCurveTo(x + w * .36, base - h * .5, x + w * .4, base + 40); c.closePath(); } c.fill('evenodd'); }
  }
  // the height of the water's skin at x: never more than 2 off the line he lands on
  const skin = (x, cam, T) => Math.sin((x + cam) / 27 + T * 1.3) * 1.2 + Math.sin((x + cam) / 11 - T * .9) * .7;
  // The surface is the mirror: the level's own coast stands on it, and hangs from it upside down, rippling, until the deep swallows it. The coast is painted once a picture, upright, down to the waterline of its islands.
  //   The reflection is painted soft (SOFT pixels for each unit) and every second picture only: it ripples anyway, and a phone has better things to do.
  let flip = 0; const SOFT = 1.3, pic = document.createElement('canvas'), SKY = 190, LOW = 30, TALL = SKY + LOW, M = 14;
  function coast(paint, W, k) { const w = Math.ceil((W + 2 * M) * k), h = Math.ceil(TALL * k); if (pic.width !== w || pic.height !== h) { pic.width = w; pic.height = h; } const v = pic.getContext('2d'); v.setTransform(k, 0, 0, k, M * k, 0); paint(v, SKY); }
  // Turned over, in thin slices that sway more the deeper they hang, and fading out.
  const back = document.createElement('canvas');
  function mirror(k, T) { const w = pic.width, h = pic.height, n = 44, d = h / n; if (back.width !== w || back.height !== h) { back.width = w; back.height = h; } const v = back.getContext('2d'); v.setTransform(1, 0, 0, 1, 0, 0); v.globalCompositeOperation = 'source-over'; v.clearRect(0, 0, w, h); v.setTransform(1, 0, 0, -1, 0, h);
    for (let i = 0; i < n; i++) { const u = i / n, y0 = Math.round(h - (i + 1) * d), y1 = Math.round(h - i * d); v.drawImage(pic, 0, y0, w, y1 - y0, (Math.sin(i * .9 - T * 2.2) * (.5 + 4 * u) + Math.sin(i * .37 + T * 1.1) * 3 * u) * k, y0, w, y1 - y0); }
    v.setTransform(1, 0, 0, 1, 0, 0); v.globalCompositeOperation = 'destination-in'; const q = v.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#000'); q.addColorStop(.5, '#0009'); q.addColorStop(1, '#0000'); v.fillStyle = q; v.fillRect(0, 0, w, h); }
  // s = where the surface is on the screen, paint(context, horizon) = draws the coast
  function draw(c, W, H, s, cam, t, pal, calm, paint) {
    const T = calm ? 0 : t, bot = Math.max(H, s + 300) + 30, line = (dy, k) => { for (let x = -40; x <= W + 40; x += 6) { const y = s + dy + skin(x, cam, T) * k; x < -39 ? c.moveTo(x, y) : c.lineTo(x, y); } };
    let q = c.createLinearGradient(0, s, 0, s + 400); q.addColorStop(0, mix('#35b4c4', pal[0], .1)); q.addColorStop(.035, '#11779d'); q.addColorStop(.2, '#0d5b89'); q.addColorStop(.4, '#0b4c7e'); q.addColorStop(.68, '#0a4176'); q.addColorStop(1, '#062a52'); c.fillStyle = q; c.fillRect(-60, s - 4, W + 120, bot - s + 90);
    if (paint) { if (flip++ % 2 === 0 || !pic.width) { coast(paint, W, SOFT); mirror(SOFT, T); } c.globalAlpha = .46; c.drawImage(back, -M, s, W + 2 * M, TALL); c.globalAlpha = 1; }
    // the far bottom, deep down and slow
    const base = Math.max(H + 6, s + 330); rocks(c, W, bot, base - 6, cam * .07, 130, 74, '#0f5b8f66', 1); rocks(c, W, bot, base + 14, cam * .13, 104, 62, '#083a6888', 2);
    // light through the surface, slowly swinging
    for (let i = 0; i < 6; i++) { const span = W + 280, x = mod(i * 97 - cam * .16, span) - 100, w = 16 + i % 3 * 14, sway = Math.sin(T * .35 + i * 1.7) * 14, a = .13 + .05 * Math.sin(T * .6 + i * 2.1), y1 = s + 250 + i % 2 * 60; q = c.createLinearGradient(0, s, 0, y1); q.addColorStop(0, 'rgba(240,255,236,' + a.toFixed(3) + ')'); q.addColorStop(1, 'rgba(235,255,240,0)'); c.fillStyle = q; c.beginPath(); c.moveTo(x, s); c.lineTo(x + w, s); c.lineTo(x + w * 2.1 - 50 + sway, y1); c.lineTo(x - 72 + sway, y1); c.fill(); }
    // small life far out, no colours of the play
    for (const [k, y0, v] of [[0, 214, 9], [1, 262, 6]]) { const span = W + 460, x = mod(k * 260 - T * v - cam * (.2 - k * .06), span) - 130, y = s + y0 + Math.sin(T * .4 + k) * 8; c.fillStyle = k ? '#0a427488' : '#0c528499'; for (let i = 0; i < 11; i++) { const a = x + hash(i + k * 40) * 78, b = y + hash(i + 20) * 32 + Math.sin(T * 2 + i) * 1.5; c.beginPath(); c.ellipse(a, b, 4.2, 1.7, 0, 0, TAU); c.moveTo(a + 3.4, b); c.lineTo(a + 6.8, b - 2); c.lineTo(a + 6.8, b + 2); c.fill(); } }
    // threads of bubbles on their way up, and specks that go by
    c.strokeStyle = '#d8fbff'; c.lineWidth = .8; for (let i = 0; i < 18; i++) { const g = i % 4, x = mod(g * 131 + 40 - cam * .34, W + 200) - 60 + Math.sin(T * 1.6 + i) * 3, y = mod(T * (24 + g * 5) + i * 61, 380); c.globalAlpha = .32 * Math.min(1, (380 - y) / 40); c.beginPath(); c.arc(x, s + 380 - y, 1 + (i % 5) * .5, 0, TAU); c.stroke(); }
    c.fillStyle = '#e6fffb'; for (let i = 0; i < 26; i++) { const k = .3 + .35 * hash(i), x = mod(hash(i + 9) * (W + 60) - cam * k, W + 60) - 30, y = s + 14 + hash(i + 50) * 330 + Math.sin(T * .7 + i) * 4; c.globalAlpha = .17; c.fillRect(x, y, 1.5, 1.5); } c.globalAlpha = 1;
    // the surface from below: glimmer close under it, then the bright edge, and the daylight above
    c.lineCap = 'round'; for (let i = 0; i < 16; i++) { const span = W + 120, x = mod(i * 47 - cam, span) - 60, y = s + 5 + (i * 7 % 13) + Math.sin(T * 1.1 + i) * 1.4, l = 12 + i % 4 * 7; c.globalAlpha = .5 - (i * 7 % 13) * .028; c.strokeStyle = '#eafffb'; c.lineWidth = 1.7 - (i % 3) * .3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * .5, y + 2.4, x + l, y); c.stroke(); } c.globalAlpha = 1;
    q = c.createLinearGradient(0, s - 110, 0, s); q.addColorStop(0, mix('#8fdcec', pal[0], .45)); q.addColorStop(1, '#e9fdf4'); c.fillStyle = q; c.save(); c.beginPath(); line(0, 1); c.lineTo(W + 60, s - 400); c.lineTo(-60, s - 400); c.closePath(); c.fill(); if (paint) { c.clip(); if (s > TALL) { c.fillStyle = pal[0]; c.fillRect(-60, s - 400, W + 120, 402 - TALL); } c.translate(0, s - TALL + 1); paint(c, SKY); } c.restore();
    c.lineJoin = 'round'; c.strokeStyle = '#0d5f86'; c.lineWidth = 5.4; c.beginPath(); line(.6, 1); c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); line(-.3, 1); c.stroke();
  }
  root.Sea = { draw };
})(window);
