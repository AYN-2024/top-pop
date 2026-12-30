// The view for the row: camera, clouds, climbing scores, and the thumb that steers him.
(function () {
  const cv = document.getElementById('c'), c = cv.getContext('2d'), TAU = Math.PI * 2, A = window.Art, S = window.Sound, T = Engine.T;
  const q = new URLSearchParams(location.search), SLOW = +q.get('slow') || 1, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 232, H = 500, K = 1, dpr = 1, HX = 70, BY = 320, pat = null, g, leaps = 0, steers = 0, slides = 0, who = 'bolbol', meet = 0, airs = 0, runs = 0;
  let saved = {}; try { saved = JSON.parse(localStorage.getItem('toppop.v4') || '{}'); } catch (e) {}
  function size() {
    const w = innerWidth, h = innerHeight, tall = h >= w; let cw = w;
    if (tall) { K = w / 232; H = h / K; if (H < 330) { K = h / 330; H = 330; } W = w / K; } else { H = 262; K = h / H; W = Math.min(w / K, 470); cw = W * K; }
    dpr = Math.min(2, devicePixelRatio || 1); HX = Math.min(W * .33, 116); BY = tall ? H * .64 : H * .74;
    cv.style.width = cw + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(cw * dpr); cv.height = Math.round(h * dpr);
    pat = c.createPattern(A.stone(K * dpr), 'repeat');
  }
  size(); addEventListener('resize', size);

  const P = [], words = []; let shake = 0, sx = 1, sy = 1, vx = 0, vy = 0, lean = 0, sky = 0, flash = 0, punch = 0, cy = 0, zoom = 1, shown = 0, showT = 9, fly = null, nb = false, wipe = 0, dust = 0, drift = 0;
  const rnd = (a, b) => a + Math.random() * (b - a), add = o => { if (P.length < 340) P.push(Object.assign({ t: 0, vx: 0, vy: 0, g: 0, d: 0 }, o)); };
  const squash = (x, y) => { sx = x; sy = y; vx = vy = 0; }, buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

  // One pop: a white cloud stays where he was, four stars leave on the diagonals, the points climb. Nothing stops.
  function cloud(x, y, col, n) {
    const F = A.FISH[col];
    add({ k: 'burst', x, y, life: .07, r: 15, rot: rnd(0, 1), c: '#fff' });
    [[0, 0, 8.6], [-7, 2.4, 6], [7, 1.6, 6.4], [-3.6, -5.4, 5.6], [4.4, -5, 5.2], [0, 5.4, 5.4]].forEach(([dx, dy, r]) => add({ k: 'puff', x: x + dx * .5, y: y - dy * .5, vx: dx * 7, vy: -dy * 7 + 5, d: 9, life: rnd(.3, .4), r, c: '#ffffff' }));
    for (let i = 0; i < 5; i++) { const a = rnd(0, TAU); add({ k: 'dot', x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 5, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, wait: .24, life: rnd(.5, .66), r: rnd(1.3, 2.3), c: F[2] }); }
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => add({ k: 'star', x, y, vx: a * 112, vy: b * 84, d: 2.6, life: .34, r: 4.4, vr: a * 9, rot: 0, c: '#ffe95c' }));
    for (let i = 0; i < 4; i++) { const a = rnd(.3, 2.8), v = rnd(60, 150); add({ k: 'bit', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -430, d: 1, life: rnd(.35, .6), r: rnd(1.1, 2), rot: rnd(0, 6), vr: rnd(-14, 14), c: F[i % 2] }); }
  }
  function onEvent(e) {
    S.event(e);
    if (e.k === 'pop') {
      cloud(e.x, e.y, e.c, e.n); shown = e.n; showT = 0; punch = 1; squash(1.16, .84); if (!calm) shake = Math.min(1.7, .5 + e.n * .13); buzz(e.up ? 45 : 11);
      words.push({ s: e.up ? '1UP' : String(e.pts), x: e.x, y: e.y + 24, t: 0, up: e.up });
      if (e.up) { flash = .14; add({ k: 'ring', x: e.x, y: e.y, life: .55, r: 88, w: 6, c: '#fff3b0' }); add({ k: 'ring', x: e.x, y: e.y, life: .4, r: 56, w: 5, c: '#fff' }); }
      if (e.last) { const d = -1; add({ k: 'skin', x: e.x, y: e.y, a: 2.2, w: d * rnd(6, 9), v: 150, life: .9, col: e.c }); }
    } else if (e.k === 'jump') { squash(.72, 1.32); if (e.off) { leaps++; add({ k: 'ring', x: e.x, y: e.y, life: .26, r: 26, w: 4, c: '#fff' }); buzz(18); }
      if (e.air) { airs++; squash(.62, 1.42); buzz(16); add({ k: 'ring', x: e.x, y: e.y + 2, life: .32, r: 30, w: 6, c: '#ffd23e' }); add({ k: 'ring', x: e.x, y: e.y + 2, life: .22, r: 17, w: 4, c: '#fff' }); for (let i = 0; i < 6; i++) add({ k: 'star', x: e.x + rnd(-5, 5), y: e.y, vx: rnd(-90, 90), vy: rnd(-130, -50), d: 3, life: .32, r: 3, vr: 8, rot: 0, c: '#ffe95c' }); }
      puffs(e.x, e.y, 5); }
    else if (e.k === 'land') { squash(1.25, .78); puffs(e.x, e.y, 4); }
    else if (e.k === 'clang') { squash(1.2, .8); if (!calm) shake = 1.6; buzz(26); words.push({ s: 'clang', x: e.x, y: e.y + 24, t: 0, c: '#dfe4ff' }); for (let i = 0; i < 9; i++) { const a = rnd(.2, 2.9), v = rnd(60, 170); add({ k: 'spark', x: e.x, y: e.y + 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -400, life: rnd(.18, .36), c: '#ffe08a' }); } }
    else if (e.k === 'saved') { flash = .35; squash(.7, 1.35); words.push({ s: 'saved', x: e.x, y: e.y + 34, t: 0, up: true }); buzz(40); if (e.y < 5) drops(e.x, 14); }
    else if (e.k === 'go') { if (!runs) meet = 1; runs++; wipe = 1; P.length = 0; words.length = 0; fly = null; shown = 0; showT = 9; cy = 0; nb = false; zoom = 1; drift = 0; camX = g.x - HX; camV = g.v; }
    else if (e.k === 'end') { nb = e.nb && e.n > 0; if (!calm) shake = 4; buzz([25, 40, 25]); fly = { x: e.x, y: e.y, vx: -70, vy: e.why === 'sea' ? 0 : 250, r: 0, sea: e.why === 'sea' }; if (fly.sea) drops(e.x, 22); else for (let i = 0; i < 5; i++) add({ k: 'star', x: e.x + 8, y: e.y + 10, vx: rnd(-120, 60), vy: rnd(20, 150), g: -260, life: .5, r: 4, vr: 8, rot: 0, c: '#fff' }); keep(); }
  }
  const keep = () => { try { localStorage.setItem('toppop.v4', JSON.stringify({ best: g.best, chain: g.bestChain, leaps, slides, steers, airs, hero: who })); } catch (e) {} };
  const puffs = (x, y, n) => { for (let i = 0; i < n; i++) add({ k: 'puff', x: x + rnd(-4, 4), y: y + 1, vx: rnd(-55, 20), vy: rnd(4, 26), d: 5, life: rnd(.18, .32), r: rnd(1.8, 3.4), c: '#fff4dc' }); };
  const drops = (x, n) => { for (let i = 0; i < n; i++) { const a = rnd(.7, 2.4), v = rnd(80, 230); add({ k: 'drop', x: x + rnd(-6, 6), y: -56, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -520, life: rnd(.4, .9), r: rnd(1, 2.6) }); } };

  // ---- thumb: he jumps the moment it lands, the slide right after aims that jump, and from then on left and right steer him lightly
  let pid = null, ox = 0, oy = 0, trail = null;
  cv.addEventListener('pointerdown', e => { e.preventDefault(); S.unlock(); pid = e.pointerId; ox = e.clientX; oy = e.clientY; trail = { x0: ox, y0: oy, x: ox, y: oy, t: 0, on: true, w: 0 }; try { cv.setPointerCapture(pid); } catch (x) {} Engine.press(g); flush(); });
  addEventListener('pointermove', e => { if (e.pointerId !== pid) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; const p = l.length ? l[l.length - 1] : e; Engine.slide(g, p.clientX - ox, p.clientY - oy); if (trail && trail.on) { trail.x = p.clientX; trail.y = p.clientY; trail.w3 = g.shape > 0 ? g.aim.w : trail.w3 || 0; } if (trail && g.shape <= 0 && !g.ground && g.popT > .16 && Math.abs(g.s) > .5) trail.w = 1; });
  const up = e => { S.unlock(); if (e.pointerId === pid) { pid = null; if (trail) { trail.on = false; if (trail.w) steers++; if (trail.w3 > .5) slides++; } Engine.release(g); } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('touchend', () => S.unlock(), { passive: true }); addEventListener('contextmenu', e => e.preventDefault());
  // on a computer: space or up jumps, left and right steer
  const JUMP = { Space: 1, ArrowUp: 1 }, STEER = { ArrowLeft: -1, ArrowRight: 1 }, down = new Set();
  const arrows = () => Engine.key(g, (down.has('ArrowRight') ? 1 : 0) - (down.has('ArrowLeft') ? 1 : 0));
  addEventListener('keydown', e => { if (!(e.code in JUMP || e.code in STEER) || e.target.tagName === 'BUTTON') return; e.preventDefault(); if (e.repeat) return; S.unlock(); if (e.code in STEER) { down.add(e.code); arrows(); steers++; } else { Engine.press(g); if (e.code === 'ArrowUp') Engine.slide(g, 0, -60); else if (down.has('ArrowRight')) Engine.slide(g, 60, 0); arrows(); flush(); } });
  addEventListener('keyup', e => { if (e.code in STEER) { down.delete(e.code); arrows(); } else if (e.code in JUMP) Engine.release(g); });
  addEventListener('blur', () => { down.clear(); if (g) arrows(); });
  const mb = document.getElementById('mute'); let muted = false; mb.onclick = () => { muted = !muted; S.setMuted(muted); mb.setAttribute('aria-pressed', muted); document.getElementById('on').style.display = muted ? 'none' : ''; document.getElementById('off').style.display = muted ? '' : 'none'; mb.blur(); };
  // the hero, chosen on the title and between runs only
  const hb = document.getElementById('hero'), heroLabel = () => { hb.textContent = 'Hero: ' + A.HEROES[who].name; };
  if (A.HEROES[saved.hero]) who = saved.hero; heroLabel();
  hb.onclick = () => { const k = Object.keys(A.HEROES); who = k[(k.indexOf(who) + 1) % k.length]; heroLabel(); keep(); hb.blur(); };
  const flush = () => { for (const e of g.events.splice(0)) onEvent(e); };

  const X = x => x - camX, Y = y => BY - (y - cy); let camX = 0, camV = 0;
  function text(s, x, y, px, col, o = {}) { c.save(); c.translate(x, y); if (o.k) c.scale(o.k, o.k); c.globalAlpha = o.a ?? 1; c.font = px + 'px Lalezar,"Arial Black",Impact,sans-serif'; c.textAlign = o.al || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (o.edge !== 0) { c.strokeStyle = o.ec || '#2b2138'; c.lineWidth = px * .17; c.strokeText(s, 0, 0); } c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); }

  function look(dt) {
    const k = 460, d = 21; vx += (-(sx - 1) * k - vx * d) * dt; vy += (-(sy - 1) * k - vy * d) * dt; sx += vx * dt; sy += vy * dt;
    shake = Math.max(0, shake - dt * 9); flash = Math.max(0, flash - dt * 1.8); punch = Math.max(0, punch - dt * 7); wipe = Math.max(0, wipe - dt * 5); meet = Math.max(0, meet - dt * 3.6); if (hb.hidden !== (g.mode === 'run')) hb.hidden = g.mode === 'run'; showT += dt;
    const run = g.mode === 'run', want = run ? (g.ground ? .16 : Math.max(-.34, Math.min(.42, (g.hv / g.v - 1) * .62 + .06))) : 0; lean += (want - lean) * Math.min(1, dt * 16);
    if (trail) { trail.t += dt; if (!trail.on && (trail.t0 = trail.t0 || trail.t) && trail.t - trail.t0 > .28) trail = null; }
    const s = Engine.segAt(g, g.x), gy = run ? Math.max(0, (s ? s.y : cy) * .75 + Math.max(0, g.y - 62) * .5) : cy; cy += (gy - cy) * Math.min(1, dt * 3.4);
    sky += ((run ? Math.max(0, g.n - 7) / 9 : sky) - sky) * Math.min(1, dt * .8); zoom += ((run && g.chain > 1 ? 1 + Math.min(.075, g.chain * .009) : 1) - zoom) * Math.min(1, dt * (g.chain ? 7 : 2.5));
    // The screen only ever moves forward. On a short jump he drifts back in the frame, on a long one he gets ahead, then it evens out.
    if (run) { const off = g.x - camX - HX, wantV = Math.max(0, g.v * (g.wall ? 0 : 1) + off * (Math.abs(off) > 26 ? 5.5 : 3)); camV += (wantV - camV) * Math.min(1, dt * 9); camX += camV * dt; camX = Math.max(camX, g.x - W * .60); if (g.x - camX < 20) camX = Math.max(camX - camV * dt, g.x - 20); } else if (!g.runs) camX = g.x - HX;
    if (run && g.ground && !g.wall && (dust -= dt) < 0) { dust = .07; add({ k: 'puff', x: g.x - 3, y: g.y + 1, vx: -20, vy: rnd(5, 16), d: 4, life: .24, r: rnd(1.2, 2.2), c: '#fff4dc' }); }
    if (fly) { fly.vy -= 720 * dt; fly.x += fly.vx * dt; fly.y += fly.vy * dt; fly.r -= dt * 9; }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.life) { P.splice(i, 1); continue; } if (p.k === 'skin') { p.a += p.w * dt * (1 + p.t * 2); p.x += Math.cos(p.a) * p.v * dt; p.y += Math.sin(p.a) * p.v * dt + 30 * dt; continue; } if (p.t < (p.wait || 0)) continue; p.vy += p.g * dt; if (p.d) { const f = Math.exp(-p.d * dt); p.vx *= f; p.vy *= f; } p.x += p.vx * dt; p.y += p.vy * dt; if (p.vr) p.rot += p.vr * dt; }
    for (let i = words.length - 1; i >= 0; i--) { words[i].t += dt; if (words[i].t > (words[i].up ? 1.3 : .85)) words.splice(i, 1); }
  }
  function particle(p) {
    if (p.t < (p.wait || 0)) return; const u = (p.t - (p.wait || 0)) / (p.life - (p.wait || 0)), o = 1 - u, x = X(p.x), y = Y(p.y); if (x < -60 || x > W + 90) return;
    if (p.k === 'puff') { c.fillStyle = p.c; c.globalAlpha = Math.min(1, o * 2.4); const r = p.r * (u < .2 ? .75 + u * 1.6 : 1.07) * (.5 + .5 * Math.min(1, o * 1.6)); A.el(c, x, y, r, r); c.fill(); }
    else if (p.k === 'dot') { c.fillStyle = '#fff'; c.globalAlpha = Math.min(1, o * 3); A.el(c, x, y, p.r * (.4 + .6 * o), p.r * (.4 + .6 * o)); c.fill(); }
    else if (p.k === 'burst') { c.save(); c.translate(x, y); c.rotate(p.rot); c.fillStyle = p.c; c.beginPath(); for (let i = 0; i < 16; i++) { const r = (i % 2 ? .55 : 1.1) * p.r, a = i * TAU / 16; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.restore(); }
    else if (p.k === 'ring') { const e = 1 - Math.pow(o, 3); c.globalAlpha = Math.min(1, o * 1.6); c.strokeStyle = p.c; c.lineWidth = Math.max(.3, p.w * o); A.el(c, x, y, p.r * (.3 + .7 * e), p.r * (.3 + .7 * e)); c.stroke(); }
    else if (p.k === 'star') { c.save(); c.translate(x, y); c.rotate(p.rot); c.fillStyle = p.c; c.strokeStyle = '#b0670c'; c.lineWidth = .9; c.lineJoin = 'round'; c.beginPath(); const r = p.r * (.35 + .65 * Math.min(1, o * 2.2)); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - Math.PI / 2, k = i % 2 ? .46 : 1; c.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k); } c.closePath(); c.stroke(); c.fill(); c.restore(); }
    else if (p.k === 'bit') { c.save(); c.translate(x, y); c.rotate(p.rot); c.globalAlpha = Math.min(1, o * 2.5); c.fillStyle = p.c; c.fillRect(-p.r, -p.r * .5, p.r * 2, p.r); c.restore(); }
    else if (p.k === 'spark') { c.globalAlpha = o; c.strokeStyle = p.c; c.lineWidth = 1.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - p.vx * .03, y + p.vy * .03); c.stroke(); }
    else if (p.k === 'drop') { c.globalAlpha = Math.min(1, o * 2) * .9; c.fillStyle = '#e4fbff'; A.el(c, x, y, p.r * (.5 + .5 * o), p.r * (.6 + .6 * o)); c.fill(); }
    else if (p.k === 'skin') { c.save(); c.translate(x, y); c.scale(.5, .5); A.skin(c, 0, 0, -p.a + Math.PI, p.col, Math.min(1, o * 4)); c.restore(); }
    c.globalAlpha = 1;
  }

  function draw() {
    const t = g.t, k = K * dpr, rest = g.mode === 'rest'; c.setTransform(k, 0, 0, k, 0, 0); c.save();
    if (shake) c.translate(rnd(-shake, shake) * .6, rnd(-shake, shake)); const zx = X(g.x) + 20, zy = Y(g.y + 12); c.translate(zx, zy); c.scale(zoom, zoom); c.translate(-zx, -zy);
    const Pal = A.hill(sky); A.hills(c, W, H, BY - 104, camX, cy, t, Pal);
    // the count, big in the sky
    if (shown > 1 && showT < 1.1 && !rest) text(String(shown), W * .5, Math.max(118, BY - 206), 78, shown % 8 === 0 ? '#ffe95c' : '#fff', { k: 1 + punch * .28, a: Math.min(1, (1.1 - showT) * 3), ec: '#2b213866' });
    // sea at the bottom of the gaps, then the terraces
    A.wave(c, W, H, Y(-52), 1.6, 15, 1.3, t, Pal[10], '#ffffff88'); A.wave(c, W, H, Y(-64), 1.8, 21, -1, t, A.mix(Pal[10], '#0c2038', .4));
    g.segs.forEach((s, i) => { const a = X(s.a), b = X(s.b); if (b < -40 || a > W + 40) return; const l = g.segs[i - 1], r = g.segs[i + 1]; A.terrace(c, Math.max(-30, a), Math.min(W + 30, b), Y(s.y), H + 20, camX, Pal, k, pat, a > -30 && (!l || l.b < s.a - 1 || l.y < s.y), b < W + 30 && (!r || r.a > s.b + 1 || r.y < s.y)); });
    // the row, back to front so each one overlaps the one behind it
    for (const r of g.rows) { if (X(r.x0) > W + 60 || X(r.x0 + r.n * T.gap) < -60) continue; for (let i = r.w.length - 1; i >= 0; i--) { const w = r.w[i], x = X(w.x), y = Y(r.y); if (x < -30 || x > W + 30) continue; const near = !rest && !g.ground && w.x - g.x < 70 && w.x > g.x - 4 ? 1 : 0, o = { t: t + w.ph, dir: r.dir, c: r.col, lx: X(g.x), ly: Y(g.y + 12), scared: near };
      if (w.k === 'u') { c.save(); c.translate(x, y - 10.5); c.scale(.38, .38); A.urchin(c, 0, 0, 25, { t: t + w.ph, sq: w.hit || 0, flash: w.hit > .6 ? .8 : 0 }); c.restore(); } else A.walker(c, x, y, 9, o); } }
    for (const p of P) particle(p);
    // where he comes down if the thumb stays as it is
    if (!rest && !g.ground && g.held && g.popT > .16) { let ax = g.x, ay = g.y, avy = g.vy, hv = g.hv; let off = g.off, base = g.base; const wb = g.v * g.aim.far, wo = g.v * Engine.steerOf(g.s), st = T.push / 60; c.fillStyle = '#fff'; for (let i = 0; i < 80; i++) { base += (wb - base) * .4; off += Math.max(-st, Math.min(st, wo - off)); hv = Math.max(g.v * T.slow, Math.min(g.v * T.fwd, base + off)); avy = Math.min(T.fall, avy + T.g / 60); ay -= avy / 60; ax += hv / 60; if (i % 5 === 4) { c.globalAlpha = .6 * (1 - i / 90); A.el(c, X(ax), Y(ay + 10), 1.5, 1.5); c.fill(); } const q = Engine.segAt(g, ax); if (q && ay <= q.y && avy > 0) break; } c.globalAlpha = 1; }
    if (!rest && !g.ground && g.hv > g.v * 1.15) { c.strokeStyle = '#fff'; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.globalAlpha = .55 - i * .12; c.lineWidth = 1.6 - i * .3; const yy = Y(g.y + 8 + i * 7), x1 = X(g.x) - 11 - i * 2, l = 13 + 7 * Math.sin(t * 40 + i * 2); c.beginPath(); c.moveTo(x1, yy); c.lineTo(x1 - l, yy + g.vy * -.02); c.stroke(); } c.globalAlpha = 1; }
    // the spare jump: a gold ring under him while he still has it
    if (!rest && !g.ground && g.air && g.popT > .16) { c.strokeStyle = '#2b2138'; c.lineWidth = 3.4; A.el(c, X(g.x), Y(g.y) + 4, 8.5, 2.8); c.stroke(); c.strokeStyle = '#ffd23e'; c.lineWidth = 1.9; c.stroke(); }
    // him
    const big = rest && !g.runs && H > 400;
    const him = (x, y, rot, o, k = .35) => { c.save(); c.translate(x, y); if (rot) { c.translate(0, -14); c.rotate(rot); c.translate(0, 14); } c.scale(k, k); A.HEROES[who].draw(c, 0, 0, Object.assign({ phi: g.phi, spin: g.spin, sx, sy, lean, t, look: 1.5, lit: rest || !!g.air }, o)); c.restore(); };
    if (fly) { if (!fly.sea) him(X(fly.x), Y(fly.y), fly.r, { dizzy: true, spin: 1 }); }
    else if (!(g.safe > 0 && Math.floor(g.safe * 14) % 2)) { const s = Engine.segAt(g, g.x); if (s && !g.ground) { c.fillStyle = '#1b1028'; c.globalAlpha = Math.max(.08, .3 - (g.y - s.y) * .002); A.el(c, X(g.x), Y(s.y) + 1, Math.max(3, 8 - (g.y - s.y) * .04), 1.7); c.fill(); c.globalAlpha = 1; } // Before the first run he hovers large under the title. The first tap starts at once, and he drops into place while the game already runs.
      const e = big ? 1 : meet * meet * (3 - 2 * meet), bx = W / 2, by = BY - 4 + Math.sin(t * 2.6) * 4, x = X(g.x), y = Y(g.y);
      him(x + (bx - x) * e, y + (by - y) * e, 0, e ? { spin: Math.max(g.spin, 6 * e), phi: g.phi + t * 14 * (big ? 1 : 0), lean: lean + Math.sin(t * 1.7) * .07 * e, face: 3.5 * (1 - e), drop: false } : { drop: !rest && !g.ground && g.vy > 40 }, .35 + .8 * e); }
    // points climbing behind him
    for (const w of words) { const u = w.t, y = Y(w.y) - 30 * (1 - Math.exp(-u * 2.6)), a = Math.min(1, ((w.up ? 1.3 : .85) - u) * 6), k = u < .09 ? .6 + u / .09 * .6 : u < .16 ? 1.2 - (u - .09) / .07 * .2 : 1; text(w.s, X(w.x), y, w.up ? 15 : 10, w.up ? '#ff5a4d' : w.c || '#fff', { k, a, ec: w.up ? '#fff' : '#2b2138' }); }
    c.restore();
    if (flash > 0) { c.globalAlpha = Math.min(.45, flash); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (wipe > 0 && runs > 1) { c.globalAlpha = wipe; c.fillStyle = '#fff4dc'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    // the thumb while it aims the jump: an arrow
    if (trail && trail.w3 > 0 && (g.shape > 0 || trail.on === false) && !rest) { const z = cv.getBoundingClientRect(), x0 = (trail.x0 - z.left) / K, y0 = trail.y0 / K; let dx = (trail.x - trail.x0) / K, dy = Math.min(0, trail.y - trail.y0) / K; const L = Math.hypot(dx, dy) || 1, m = Math.min(L, 46) / L; dx *= m; dy *= m; const a = trail.on ? 1 : Math.max(0, 1 - (trail.t - trail.t0) / .28), an = Math.atan2(dy, dx); c.globalAlpha = a * .8 * Math.min(1, trail.w3 * 1.5); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + dx, y0 + dy); c.stroke(); c.save(); c.translate(x0 + dx, y0 + dy); c.rotate(an); c.beginPath(); c.moveTo(-5, -7); c.lineTo(5, 0); c.lineTo(-5, 7); c.stroke(); c.restore(); c.globalAlpha = 1; }
    // the thumb after that: a small track above it, with a knob for how hard he is steering
    if (trail && trail.on && !rest && !g.ground && g.popT > .16 && g.shape <= 0) { const z = cv.getBoundingClientRect(), x0 = Math.max(34, Math.min(W - 34, (trail.x0 - z.left) / K)), y0 = Math.max(60, trail.y0 / K - 46), a = Math.min(1, .3 + Math.abs(g.s)); c.lineCap = 'round'; c.globalAlpha = .4 * a; c.strokeStyle = '#2b2138'; c.lineWidth = 9; c.beginPath(); c.moveTo(x0 - 24, y0); c.lineTo(x0 + 24, y0); c.stroke(); c.globalAlpha = a; c.fillStyle = '#fff'; A.el(c, x0 + g.s * 24, y0, 6, 6); c.fill(); c.globalAlpha = 1; }
    const num = n => n.toLocaleString('en-US'), foot = H - 24;
    if (!rest) {
      text(num(g.score), W / 2, 24, 27, '#fff');
      for (let i = 0; i < g.lives; i++) { c.save(); c.translate(17 + i * 14, 30); c.scale(.42, .42); A.HEROES[who].life(c); c.restore(); }
      let s = '', s2 = '';
      if (slides < 3 && !g.chain && g.runs < 8) { s = 'Slide to jump that way'; s2 = 'forward far, up high, back short'; }
      else if (steers < 2 && !g.ground && g.popT > .16 && g.shape <= 0) s = 'Keep your thumb down to steer a little';
      else if (airs < 3 && !g.ground && g.popT > .16 && g.air) s = 'Tap again in the air to jump again';
      else if (leaps < 2 && g.chain) s = 'Tap on the last head to leap';
      if (s) text(s, W / 2, foot - (s2 ? 17 : 0), 14, '#fff'); if (s2) text(s2, W / 2, foot, 11, '#fff');
    } else if (!g.runs) { text('TOP', W / 2, H * .15, 56, '#fff'); text('POP', W / 2, H * .15 + 45, 64, '#ffd23e'); if (g.best) text('Best ' + num(g.best), W / 2, H * .15 + 86, 16, '#fff'); text(A.HEROES[who].hello, W / 2, H > 400 ? BY - 116 : H * .15 + 104, 19, '#fff'); text('Land on the first one. Run over them all.', W / 2, foot - 20, 12, '#fff'); text('Tap to start', W / 2, foot, 16, '#ffd23e', { a: .78 + .22 * Math.sin(t * 4) }); }
    else { const a = Math.min(1, Math.max(0, (g.restT - .3) * 6)); text(num(g.last), W / 2, H * .13, 50, '#fff', { a, k: .85 + .15 * a }); text(nb ? 'New best' : 'Best ' + num(g.best), W / 2, H * .13 + 34, 18, nb ? '#ffd23e' : '#fff', { a }); if (g.lastChain > 1) text(g.lastChain + ' in a row', W / 2, H * .13 + 56, 15, '#fff', { a }); text('Tap to go again', W / 2, foot, 16, '#ffd23e', { a: a * (.78 + .22 * Math.sin(t * 4)) }); }
  }
  let last = 0, acc = 0;
  function tick(dt) { acc += dt; const h = 1 / 120; while (acc >= h) { Engine.step(g, h); acc -= h; flush(); } S.frame(g); look(dt); }
  function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0) * SLOW; last = now; tick(dt); draw(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { S.sleep(); pid = null; if (g) g.held = false; } });
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ best: g ? g.best : 0, chain: g ? g.bestChain : 0, leaps, slides, steers, airs }));
  try { document.fonts.load('40px Lalezar', 'TOP 0123'); } catch (e) {}
  const go = d => { d = d || {}; g = Engine.make(); g.best = Math.max(saved.best || 0, d.best || 0); g.bestChain = Math.max(saved.chain || 0, d.chain || 0); leaps = Math.max(saved.leaps || 0, d.leaps || 0); slides = Math.max(saved.slides || 0, d.slides || 0); steers = Math.max(saved.steers || 0, d.steers || 0); airs = Math.max(saved.airs || 0, d.airs || 0); if (q.get('hold') !== '1') requestAnimationFrame(frame); };
  hot && hot.ready ? hot.ready(go) : go(hot && hot.data);
  window.__game = { get g() { return g; }, tick, draw, flush, get cam() { return camX; } };
})();
