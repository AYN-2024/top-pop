// The view for the row: camera, clouds, climbing scores, the worlds and the gates between them, and the thumb that steers him.
(function () {
  const cv = document.getElementById('c'), c = cv.getContext('2d'), TAU = Math.PI * 2, A = window.Art, S = window.Sound, T = Engine.T;
  const q = new URLSearchParams(location.search), SLOW = +q.get('slow') || 1, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HERO = 'BolBol'; // his name, wherever the game says it
  const WORLDS = A.WORLDS, worldOf = l => (l - 1) % WORLDS.length; // three worlds so far; levels 4 to 9 go round them again
  let W = 232, H = 500, K = 1, dpr = 1, HX = 70, BY = 320, pats = {}, g, gusts = 0, from = 1, leaps = 0, steers = 0, slides = 0, meet = 0, airs = 0, runs = 0;
  let saved = {}; try { saved = JSON.parse(localStorage.getItem('toppop.v5') || '{}'); } catch (e) {}
  function size() {
    const w = innerWidth, h = innerHeight, tall = h >= w; let cw = w;
    if (tall) { K = w / 232; H = h / K; if (H < 330) { K = h / 330; H = 330; } W = w / K; } else { H = 262; K = h / H; W = Math.min(w / K, 470); cw = W * K; }
    dpr = Math.min(2, devicePixelRatio || 1); HX = Math.min(W * .33, 116); BY = tall ? H * .64 : H * .74;
    cv.style.width = cw + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(cw * dpr); cv.height = Math.round(h * dpr);
    pats = {}; if (g) g.view = W; }
  const pattern = kind => pats[kind] = pats[kind] || c.createPattern(A[kind](K * dpr), 'repeat');
  size(); addEventListener('resize', size);

  const P = [], words = []; let shake = 0, sx = 1, sy = 1, vx = 0, vy = 0, lean = 0, mill = 0, air = 0, bloom = null, sign = null, party = [], flash = 0, punch = 0, cy = 0, zoom = 1, shown = 0, showT = 9, leafT = 0, fly = null, nb = false, wipe = 0, dust = 0, drift = 0;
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
  // Through the gate: the new world opens out from it, paper and stars fly, and the run never waits.
  const PAPER = ['#b3263f', '#1d8f8a', '#f2a11f', '#fff0d2', '#ff7fae'];
  function paper(x, y, n, up) { for (let i = 0; i < n; i++) { const a = rnd(.5, 2.64), v = rnd(60, 230); add({ k: 'paper', x, y, vx: Math.cos(a) * v + 90, vy: Math.sin(a) * v * up, g: -190, d: 1.3, life: rnd(1, 1.9), r: rnd(1.6, 2.9), rot: rnd(0, 6), vr: rnd(-9, 9), c: PAPER[i % 5] }); } }
  function rocket(x, y, col) { add({ k: 'ring', x, y, life: .4, r: 34, w: 4, c: col }); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; add({ k: 'star', x, y, vx: Math.cos(a) * 105 + 60, vy: Math.sin(a) * 105, g: -60, d: 2.2, life: .75, r: 4, vr: 6, rot: a, c: i % 2 ? col : '#fff' }); } }
  function onEvent(e) {
    S.event(e);
    if (e.k === 'gate') {
      bloom = { t: 0, from: e.level - 1, x: e.x, y: e.y + 60 }; sign = { t: 0, n: e.level }; flash = .16; punch = 1; buzz([18, 40, 18, 40, 45]);
      paper(e.x + A.GX, e.y + A.GH, calm ? 8 : 24, .7); paper(e.x - A.GX, e.y + A.GH, calm ? 8 : 24, .7);
      if (!calm) party = [.05, .32, .59].map((at, i) => ({ at, dx: [70, 10, 120][i], dy: [150, 205, 190][i], c: ['#ffd23e', '#ff7fae', '#4fd1b0'][i] }));
    } else if (e.k === 'gust') gusts++;
    else if (e.k === 'pop') {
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
    else if (e.k === 'go') { if (!runs) meet = 1; runs++; wipe = 1; P.length = 0; words.length = 0; fly = null; bloom = null; party = []; sign = { t: .25, n: g.level, small: true }; shown = 0; showT = 9; cy = 0; nb = false; zoom = 1; drift = 0; camX = g.x - HX; camV = g.v; }
    else if (e.k === 'end') { nb = e.nb && e.n > 0; if (!calm) shake = 4; buzz([25, 40, 25]); fly = { x: e.x, y: e.y, vx: -70, vy: e.why === 'sea' ? 0 : 250, r: 0, sea: e.why === 'sea' }; if (fly.sea) drops(e.x, 22); else for (let i = 0; i < 5; i++) add({ k: 'star', x: e.x + 8, y: e.y + 10, vx: rnd(-120, 60), vy: rnd(20, 150), g: -260, life: .5, r: 4, vr: 8, rot: 0, c: '#fff' }); keep(); }
  }
  const keep = () => { try { localStorage.setItem('toppop.v5', JSON.stringify({ best: g.best, chain: g.bestChain, leaps, slides, steers, airs, gusts })); } catch (e) {} };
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
  // where a run starts: level 1, or straight at a later one to try it. Only between runs.
  const picks = document.getElementById('levels'), nums = [...picks.querySelectorAll('button')]; let picksOn = null;
  function pick(n) { from = n; const b = g.best, k = g.bestChain; g = Engine.make(); g.best = b; g.bestChain = k; g.from = n; g.view = W; Engine.reset(g); P.length = words.length = 0; fly = bloom = sign = null; cy = 0; meet = 0; nums.forEach((q, i) => q.setAttribute('aria-pressed', i + 1 === n)); }
  nums.forEach((q, i) => q.onclick = () => { pick(i + 1); q.blur(); });
  const flush = () => { for (const e of g.events.splice(0)) onEvent(e); };

  const X = x => x - camX, Y = y => BY - (y - cy); let camX = 0, camV = 0;
  function text(s, x, y, px, col, o = {}) { c.save(); c.translate(x, y); if (o.k) c.scale(o.k, o.k); c.globalAlpha = o.a ?? 1; c.font = px + 'px Lalezar,"Arial Black",Impact,sans-serif'; c.textAlign = o.al || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (o.edge !== 0) { c.strokeStyle = o.ec || '#2b2138'; c.lineWidth = px * .17; c.strokeText(s, 0, 0); } c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); }

  function look(dt) {
    const k = 460, d = 21; vx += (-(sx - 1) * k - vx * d) * dt; vy += (-(sy - 1) * k - vy * d) * dt; sx += vx * dt; sy += vy * dt;
    shake = Math.max(0, shake - dt * 9); flash = Math.max(0, flash - dt * 1.8); punch = Math.max(0, punch - dt * 7); wipe = Math.max(0, wipe - dt * 5); meet = Math.max(0, meet - dt * 3.6); showT += dt;
    const run = g.mode === 'run', want = run ? (g.ground ? .16 : Math.max(-.34, Math.min(.42, (g.hv / g.v - 1) * .62 + .06))) : 0; lean += (want - lean) * Math.min(1, dt * 16);
    // the air: the trees and the grass follow the gust from its first warning, streaks and leaves cross the screen
    const gw = g.mode === 'run' ? g.gust * Math.min(1, g.gustT / .7) * (.55 + .45 * Math.abs(g.wind)) : 0; air += (gw - air) * Math.min(1, dt * 4); mill += dt * (.7 + 3.6 * Math.abs(air));
    if (g.gust && run && !calm && (leafT -= dt) < 0) { leafT = .085; const d = g.gust, w = worldOf(g.level); add({ k: 'leaf', x: camX + (d > 0 ? -12 : W + 12), y: rnd(20, 230) + cy, vx: (d > 0 ? g.v : 0) + d * rnd(110, 190), vy: rnd(-14, 14), life: 2.6, r: rnd(2, 3.4), rot: rnd(0, 6), vr: rnd(-6, 6), ph: rnd(0, 6), c: [['#8fd04a', '#ff8aa0'], ['#ffd15a', '#ff8f4a'], ['#fff', '#4bb36a']][w][Math.random() * 2 | 0] }); }
    if (bloom && (bloom.t += dt) > .7) bloom = null; if (sign && (sign.t += dt) > 2) sign = null;
    for (let i = party.length - 1; i >= 0; i--) if ((party[i].at -= dt) <= 0) { const q = party.splice(i, 1)[0]; rocket(g.x + q.dx, cy + q.dy, q.c); }
    if (trail) { trail.t += dt; if (!trail.on && (trail.t0 = trail.t0 || trail.t) && trail.t - trail.t0 > .28) trail = null; }
    const s = Engine.segAt(g, g.x), gy = run ? Math.max(0, (s ? s.y : cy) * .75 + Math.max(0, g.y - 62) * .5) : cy; cy += (gy - cy) * Math.min(1, dt * 3.4);
    zoom += ((run && g.chain > 1 ? 1 + Math.min(.075, g.chain * .009) : 1) - zoom) * Math.min(1, dt * (g.chain ? 7 : 2.5));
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
    else if (p.k === 'paper') { c.save(); c.translate(x, y); c.rotate(p.rot); c.scale(1, Math.cos(p.t * 9 + p.rot)); c.globalAlpha = Math.min(1, o * 3); c.fillStyle = p.c; c.fillRect(-p.r, -p.r * .7, p.r * 2, p.r * 1.4); c.restore(); }
    else if (p.k === 'leaf') { c.save(); c.translate(x, y + Math.sin(p.t * 5 + p.ph) * 6); c.rotate(p.rot); c.fillStyle = p.c; c.beginPath(); c.moveTo(-p.r * 1.5, 0); c.quadraticCurveTo(0, -p.r * 1.1, p.r * 1.5, 0); c.quadraticCurveTo(0, p.r * 1.1, -p.r * 1.5, 0); c.fill(); c.restore(); }
    else if (p.k === 'spark') { c.globalAlpha = o; c.strokeStyle = p.c; c.lineWidth = 1.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - p.vx * .03, y + p.vy * .03); c.stroke(); }
    else if (p.k === 'drop') { c.globalAlpha = Math.min(1, o * 2) * .9; c.fillStyle = '#e4fbff'; A.el(c, x, y, p.r * (.5 + .5 * o), p.r * (.6 + .6 * o)); c.fill(); }
    else if (p.k === 'skin') { c.save(); c.translate(x, y); c.scale(.5, .5); A.skin(c, 0, 0, -p.a + Math.PI, p.col, Math.min(1, o * 4)); c.restore(); }
    c.globalAlpha = 1;
  }

  function scene(level, t, k, rest) {
    const w = WORLDS[worldOf(level)], Pal = w.pal; A.world(worldOf(level), c, W, H, BY - 104, camX, cy, t, Pal, air, mill);
    // the count, big in the sky. It moves down a little while the level's name is up
    if (shown > 1 && showT < 1.1 && !rest) text(String(shown), W * .5, Math.max(118, BY - 206) + (sign && !sign.small && sign.t < 1.8 ? 62 : g.wait ? 12 : 0), 78, shown % 8 === 0 ? '#ffe95c' : '#fff', { k: 1 + punch * .28, a: Math.min(1, (1.1 - showT) * 3), ec: '#2b213866' });
    // sea at the bottom of the gaps, then the terraces
    A.wave(c, W, H, Y(-52), 1.6, 15, 1.3, t, Pal[10], '#ffffff88'); A.wave(c, W, H, Y(-64), 1.8, 21, -1, t, A.mix(Pal[10], '#0c2038', .4));
    g.segs.forEach((s, i) => { const a = X(s.a), b = X(s.b); if (b < -40 || a > W + 40) return; const l = g.segs[i - 1], r = g.segs[i + 1]; A.terrace(c, Math.max(-30, a), Math.min(W + 30, r && r.a <= s.b + 1 && r.y === s.y ? b + 1 : b), Y(s.y), H + 20, camX, Pal, k, pattern(w.ground), a > -30 && (!l || l.b < s.a - 1 || l.y < s.y), b < W + 30 && (!r || r.a > s.b + 1 || r.y < s.y), w.ground, air); });
  }
  // the wind itself: long white strokes with a curl at the front, there from the first warning
  function streaks(t) {
    const e = Math.min(1, Math.abs(air) * 1.7); if (e < .04) return; const d = air > 0 ? 1 : -1; c.save(); c.strokeStyle = '#fff'; c.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const span = W + 190, u = ((d * t * (250 + i * 23) + i * 97) % span + span) % span - 95, y = BY - 212 + i * 33 + Math.sin(t * 2 + i) * 4, l = 52 + i % 3 * 16; c.globalAlpha = e * (.75 - i % 2 * .2); c.lineWidth = 2.1 - i % 3 * .4; c.beginPath(); c.moveTo(u - d * l, y + 3); c.quadraticCurveTo(u - d * l * .4, y - 4, u, y); if (i % 2) c.bezierCurveTo(u + d * 13, y + 2, u + d * 13, y - 11, u + d * 4, y - 9); c.stroke(); }
    c.restore();
  }

  function draw() {
    const t = g.t, k = K * dpr, rest = g.mode === 'rest'; c.setTransform(k, 0, 0, k, 0, 0); c.save();
    if (shake) c.translate(rnd(-shake, shake) * .6, rnd(-shake, shake)); const zx = X(g.x) + 20, zy = Y(g.y + 12); c.translate(zx, zy); c.scale(zoom, zoom); c.translate(-zx, -zy);
    if (bloom) { // two worlds at once: the old one, and the new one opening out from the gate
      const u = bloom.t / .7, r = 8 + 620 * u * u * (2 - u), bx = X(bloom.x), by = Y(bloom.y); if (r < Math.hypot(Math.max(bx, W - bx), Math.max(by, H - by)) + 20) scene(bloom.from, t, k, rest); c.save(); A.el(c, bx, by, r, r); c.clip(); scene(g.level, t, k, rest); c.restore();
      c.globalAlpha = 1 - u; c.strokeStyle = '#fff'; c.lineWidth = 7; A.el(c, bx, by, r, r); c.stroke(); c.globalAlpha = 1;
    } else scene(g.level, t, k, rest);
    const gates = g.gates.map(G => [X(G.x), Y(G.y), { n: G.to, t, done: !!G.at, wind: air + Math.sin(t * 2) * .15 }]).filter(q => q[0] > -90 && q[0] < W + 90);
    for (const q of gates) A.gateBack(c, ...q);
    // the row, back to front so each one overlaps the one behind it
    for (const r of g.rows) { if (X(r.x0) > W + 60 || X(r.x0 + r.n * T.gap) < -60) continue; for (let i = r.w.length - 1; i >= 0; i--) { const w = r.w[i], x = X(w.x), y = Y(r.y); if (x < -30 || x > W + 30) continue; const near = !rest && !g.ground && w.x - g.x < 70 && w.x > g.x - 4 ? 1 : 0, o = { t: t + w.ph, dir: r.dir, c: r.col, lx: X(g.x), ly: Y(g.y + 12), scared: near };
      if (w.k === 'u') { c.save(); c.translate(x, y - 10.5); c.scale(.38, .38); A.urchin(c, 0, 0, 25, { t: t + w.ph, sq: w.hit || 0, flash: w.hit > .6 ? .8 : 0 }); c.restore(); } else A.walker(c, x, y, 9, o); } }
    for (const p of P) particle(p);
    if (!rest) streaks(t);
    // where he comes down if the thumb stays as it is
    if (!rest && !g.ground && g.held && g.popT > .16) { let ax = g.x, ay = g.y, avy = g.vy, hv = g.hv; let off = g.off, base = g.base; const wb = g.v * g.aim.far, wo = g.v * Engine.steerOf(g.s), st = T.push / 60; c.fillStyle = '#fff'; for (let i = 0; i < 80; i++) { base += (wb - base) * .4; off += Math.max(-st, Math.min(st, wo - off)); hv = Math.max(g.v * T.slow, Math.min(g.v * T.fwd, base + off)) + g.v * T.wind.push * g.wind; avy = Math.min(T.fall, avy + T.g / 60); ay -= avy / 60; ax += hv / 60; if (i % 5 === 4) { c.globalAlpha = .6 * (1 - i / 90); A.el(c, X(ax), Y(ay + 10), 1.5, 1.5); c.fill(); } const q = Engine.segAt(g, ax); if (q && ay <= q.y && avy > 0) break; } c.globalAlpha = 1; }
    if (!rest && !g.ground && g.hv > g.v * 1.15) { c.strokeStyle = '#fff'; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.globalAlpha = .55 - i * .12; c.lineWidth = 1.6 - i * .3; const yy = Y(g.y + 8 + i * 7), x1 = X(g.x) - 11 - i * 2, l = 13 + 7 * Math.sin(t * 40 + i * 2); c.beginPath(); c.moveTo(x1, yy); c.lineTo(x1 - l, yy + g.vy * -.02); c.stroke(); } c.globalAlpha = 1; }
    // the spare jump: a gold ring under him while he still has it
    if (!rest && !g.ground && g.air && g.popT > .16) { c.strokeStyle = '#2b2138'; c.lineWidth = 3.4; A.el(c, X(g.x), Y(g.y) + 4, 8.5, 2.8); c.stroke(); c.strokeStyle = '#ffd23e'; c.lineWidth = 1.9; c.stroke(); }
    // him
    const big = rest && !g.runs && H > 400, him = (x, y, rot, o, k = .35) => { c.save(); c.translate(x, y); if (rot) { c.translate(0, -14); c.rotate(rot); c.translate(0, 14); } c.scale(k, k); A.hero(c, 0, 0, Object.assign({ phi: g.phi, spin: g.spin, sx, sy, lean, t, look: 1.5 }, o)); c.restore(); };
    if (fly) { if (!fly.sea) him(X(fly.x), Y(fly.y), fly.r, { dizzy: true, spin: 1 }); }
    else if (!(g.safe > 0 && Math.floor(g.safe * 14) % 2)) { const s = Engine.segAt(g, g.x); if (s && !g.ground) { c.fillStyle = '#1b1028'; c.globalAlpha = Math.max(.08, .3 - (g.y - s.y) * .002); A.el(c, X(g.x), Y(s.y) + 1, Math.max(3, 8 - (g.y - s.y) * .04), 1.7); c.fill(); c.globalAlpha = 1; } // Before the first run he stands large under the title and looks around. The first tap starts at once, and he drops into place while the game already runs.
      const e = big ? 1 : meet * meet * (3 - 2 * meet), x = X(g.x), y = Y(g.y);
      him(x + (W / 2 - x) * e, y + (BY - 4 + Math.sin(t * 2.6) * 3 - y) * e, 0, big ? { phi: Math.sin(t * 1.3) * .55, spin: 1.5, lean: Math.sin(t * 1.7) * .08 } : { drop: !rest && !g.ground && g.vy > 40 && !e }, .35 + .8 * e); }
    for (const q of gates) A.gateFront(c, ...q);
    // points climbing behind him
    for (const w of words) { const u = w.t, y = Y(w.y) - 30 * (1 - Math.exp(-u * 2.6)), a = Math.min(1, ((w.up ? 1.3 : .85) - u) * 6), k = u < .09 ? .6 + u / .09 * .6 : u < .16 ? 1.2 - (u - .09) / .07 * .2 : 1; text(w.s, X(w.x), y, w.up ? 15 : 10, w.up ? '#ff5a4d' : w.c || '#fff', { k, a, ec: w.up ? '#fff' : '#2b2138' }); }
    c.restore();
    if (flash > 0) { c.globalAlpha = Math.min(.45, flash); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (wipe > 0 && runs > 1) { c.globalAlpha = wipe; c.fillStyle = '#fff4dc'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    // the thumb while he steers: a small track above it, with a knob for how hard he is steering
    if (trail && trail.on && !rest && !g.ground && g.popT > .16 && g.shape <= 0) { const z = cv.getBoundingClientRect(), x0 = Math.max(34, Math.min(W - 34, (trail.x0 - z.left) / K)), y0 = Math.max(60, trail.y0 / K - 46), a = Math.min(1, .3 + Math.abs(g.s)); c.lineCap = 'round'; c.globalAlpha = .4 * a; c.strokeStyle = '#2b2138'; c.lineWidth = 9; c.beginPath(); c.moveTo(x0 - 24, y0); c.lineTo(x0 + 24, y0); c.stroke(); c.globalAlpha = a; c.fillStyle = '#fff'; A.el(c, x0 + g.s * 24, y0, 6, 6); c.fill(); c.globalAlpha = 1; }
    const num = n => n.toLocaleString('en-US'), foot = H - 24, under = H > W ? 76 / K : 0, ty = Math.max(H * .15, under + 30), ey = Math.max(H * .13, under + 27); // under = below the level buttons
    if (!rest) {
      text(num(g.score), W / 2, 24, 27, '#fff');
      // how far to the next gate
      const lv = g.level, G0 = lv > 1 ? Engine.GATES[lv - 2] : 0, G1 = Engine.GATES[lv - 1], near = !!g.wait, bw = 92, bx = W / 2 - bw / 2, u = G1 ? Math.max(0, Math.min(1, (g.score - G0) / (G1 - G0))) : 1;
      const bar = (w, h, col) => { c.strokeStyle = col; c.lineWidth = h; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, 44); c.lineTo(bx + w, 44); c.stroke(); };
      bar(bw, 8, '#2b2138'); bar(bw, 4.6, '#ffffff55'); if (u > .01) bar(bw * u, 4.6, near && Math.sin(t * 12) > 0 ? '#fff' : '#ffd23e'); text(String(lv), bx - 11, 45, 13, '#fff'); if (G1) text(String(lv + 1), bx + bw + 11, 45, 13, near ? '#ffd23e' : '#ffffffcc');
      if (near) text('Gate ahead', W / 2, 60, 12, '#ffd23e');
      if (sign) { const q = sign.t, a = Math.min(1, q * 8, (2 - q) * 4), z = sign.small ? .62 : q < .12 ? .5 + q / .12 * .7 : q < .22 ? 1.2 - (q - .12) * 2 : 1, y = sign.small ? 78 : 86; text('Level ' + sign.n, W / 2, y, 40, '#ffd23e', { a, k: z }); text(WORLDS[worldOf(sign.n)].name, W / 2, y + (sign.small ? 19 : 28), sign.small ? 13 : 19, '#fff', { a }); }
      for (let i = 0; i < g.lives; i++) { c.save(); c.translate(14 + i * 12, 68); c.scale(.38, .38); c.fillStyle = '#c9314f'; c.strokeStyle = '#2b2138'; c.lineWidth = 3.4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-14, 8); c.lineTo(-10, -13); c.lineTo(10, -13); c.lineTo(14, 8); c.closePath(); c.stroke(); c.fill(); c.strokeStyle = '#f2a11f'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -13); c.quadraticCurveTo(14, -18, 15, -4); c.stroke(); c.restore(); }
      let s = '', s2 = '';
      if (slides < 3 && !g.chain && g.runs < 8) { s = 'Slide to jump that way'; s2 = 'forward far, up high, back short'; }
      else if (steers < 2 && !g.ground && g.popT > .16 && g.shape <= 0) s = 'Keep your thumb down to steer a little';
      else if (airs < 3 && !g.ground && g.popT > .16 && g.air) s = 'Tap again in the air to jump again';
      else if (gusts < 3 && g.gust) { s = g.gust > 0 ? 'Wind from behind: you fly a little further' : 'Wind in your face: you fall a little short'; }
      else if (leaps < 2 && g.chain) s = 'Tap on the last head to leap';
      if (s) text(s, W / 2, foot - (s2 ? 17 : 0), 14, '#fff'); if (s2) text(s2, W / 2, foot, 11, '#fff');
    } else if (!g.runs) { text('TOP', W / 2, ty, 56, '#fff'); text('POP', W / 2, ty + 45, 64, '#ffd23e'); if (g.best) text('Best ' + num(g.best), W / 2, ty + 86, 16, '#fff'); text('Meet ' + HERO, W / 2, H > 400 ? BY - 116 : ty + 104, 19, '#fff'); text('Land on the first one. Run over them all.', W / 2, foot - 20, 12, '#fff'); text('Tap to start', W / 2, foot, 16, '#ffd23e', { a: .78 + .22 * Math.sin(t * 4) }); }
    else { const a = Math.min(1, Math.max(0, (g.restT - .3) * 6)); text(num(g.last), W / 2, ey, 50, '#fff', { a, k: .85 + .15 * a }); text(g.from > 1 ? 'Practice, not counted' : nb ? 'New best' : 'Best ' + num(g.best), W / 2, ey + 34, 18, nb ? '#ffd23e' : '#fff', { a }); const G1 = Engine.GATES[g.level - 1]; text((g.lastChain > 1 ? g.lastChain + ' in a row, level ' : 'Level ') + g.level, W / 2, ey + 56, 15, '#fff', { a });
      text(g.wait ? 'The gate was right there' : G1 ? num(G1 - g.last) + ' short of the next gate' : 'The last level', W / 2, ey + 76, 13, '#ffd23e', { a }); text('Tap to go again', W / 2, foot, 16, '#ffd23e', { a: a * (.78 + .22 * Math.sin(t * 4)) }); }
  }
  let last = 0, acc = 0;
  function tick(dt) { acc += dt; const h = 1 / 120; while (acc >= h) { Engine.step(g, h); acc -= h; flush(); } S.frame(g); look(dt); }
  function between() { const on = g.mode === 'rest' && g.restT > (g.runs ? .5 : 0); if (on !== picksOn) picks.hidden = !(picksOn = on); }
  function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0) * SLOW; last = now; tick(dt); draw(); between(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { S.sleep(); pid = null; if (g) g.held = false; } });
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ best: g ? g.best : 0, chain: g ? g.bestChain : 0, leaps, slides, steers, airs, gusts, from }));
  try { document.fonts.load('40px Lalezar', 'TOP 0123'); } catch (e) {}
  const go = d => { d = d || {}; g = Engine.make(); g.best = Math.max(saved.best || 0, d.best || 0); g.bestChain = Math.max(saved.chain || 0, d.chain || 0); leaps = Math.max(saved.leaps || 0, d.leaps || 0); slides = Math.max(saved.slides || 0, d.slides || 0); steers = Math.max(saved.steers || 0, d.steers || 0); airs = Math.max(saved.airs || 0, d.airs || 0); gusts = Math.max(saved.gusts || 0, d.gusts || 0); pick(+q.get('level') || d.from || 1); if (q.get('hold') !== '1') requestAnimationFrame(frame); };
  hot && hot.ready ? hot.ready(go) : go(hot && hot.data);
  window.__game = { get g() { return g; }, tick, draw, flush, get cam() { return camX; } };
})();
