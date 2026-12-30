// The view: camera, particles, words, thumb. Reads the engine, never changes its rules.
(function () {
  const cv = document.getElementById('c'), c = cv.getContext('2d'), W = 360, TAU = Math.PI * 2, A = window.Art, S = window.Sound;
  const q = new URLSearchParams(location.search), SLOW = +q.get('slow') || 1;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let H = 740, scale = 1, dpr = 1, g, saved = 0, played = false;
  try { saved = +localStorage.getItem('toppop.best') || 0; played = !!localStorage.getItem('toppop.played'); } catch (e) {}

  function size() {
    const w = innerWidth, h = innerHeight; let vw = w, vh = h;
    if (w / h > 0.62) vw = Math.round(h * 0.56);                // on a computer: a phone-shaped column
    scale = vw / W; H = Math.max(540, vh / scale); if (vh / scale < 540) { scale = vh / 540; vw = W * scale; }
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.style.width = vw + 'px'; cv.style.height = vh + 'px'; cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
  }
  size();
  function boot(d) { const b = Math.max(saved, (d && d.best) || 0); g = Engine.make(H); g.best = b; if (d && d.played) played = true; }
  addEventListener('resize', () => { const old = H; size(); if (Math.abs(old - H) > 2 && g) { const b = g.best, l = g.last; if (g.mode === 'rest') { g = Engine.make(H); g.best = b; g.last = l; } } });

  // ---- look state
  const P = []; let press = 0, shake = 0, punch = 0, punchV = 0, sx = 1, sy = 1, vsx = 0, vsy = 0, lean = 0, sky = 0, flash = 0, big = 0, words = [], dizzy = 0, hintA = 1, thumb = null, newBest = false;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const add = o => { if (P.length < 260) P.push(Object.assign({ t: 0, vx: 0, vy: 0, g: 0, d: 0 }, o)); };
  function squash(x, y) { sx = x; sy = y; vsx = vsy = 0; }

  function onEvent(e) {
    S.event(e);
    if (e.k === 'hit') {
      const s = e.soft ? .4 : 1; punchV = Math.min(340, punchV + 300 * s); squash(1 + .3 * s, 1 - .3 * s);
      for (let i = 0; i < (e.soft ? 4 : 9); i++) { const a = rnd(-Math.PI, 0); add({ k: 'chip', x: e.x, y: e.y, vx: Math.cos(a) * rnd(90, 260), vy: Math.sin(a) * rnd(60, 220), g: 900, life: rnd(.18, .32), r: rnd(1.5, 3), c: '#fff' }); }
    } else if (e.k === 'pop') {
      const s = e.soft ? .6 : 1, F = A.FISH[e.c]; if (!calm) shake = Math.max(shake, e.soft ? 1.5 : e.last ? 5 + Math.min(4, e.tower * 1.5) : 3);
      flash = e.last && !e.soft ? .16 : 0; big = 1;
      add({ k: 'burst', x: e.x, y: e.y, life: .13, r: 40 * s, rot: rnd(0, 1), c: '#fff' });
      add({ k: 'ring', x: e.x, y: e.y, life: .3, r: 64 * s, w: 11, c: '#fff' }); add({ k: 'ring', x: e.x, y: e.y, life: .42, r: 86 * s, w: 5, c: F[0] });
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + rnd(-.2, .2); add({ k: 'puff', x: e.x + Math.cos(a) * 12, y: e.y + Math.sin(a) * 10, vx: Math.cos(a) * rnd(90, 150) * s, vy: Math.sin(a) * rnd(70, 120) * s, d: 6, life: rnd(.32, .5), r: rnd(13, 20) * s, c: i % 2 ? F[2] : '#ffffff' }); }
      for (let i = 0; i < (e.soft ? 5 : 11); i++) { const a = rnd(0, TAU), v = rnd(170, 430) * s; add({ k: 'bit', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, g: 1100, d: 1.2, life: rnd(.45, .8), r: rnd(2.5, 5), rot: rnd(0, 6), vr: rnd(-14, 14), c: F[i % 3 ? 0 : 1] }); }
      [-1, 1].forEach(d => [-.5, -2.4].forEach(a => add({ k: 'star', x: e.x, y: e.y, vx: d * Math.abs(Math.cos(a)) * 330 * s, vy: (a < -1 ? -1 : 1) * 190 * s, d: 3.4, life: .42, r: 10 * s, rot: 0, vr: d * 9, c: '#fff3b0' })));
      const dir = Math.random() < .5 ? -1 : 1; add({ k: 'skin', x: e.x, y: e.y, a: -Math.PI / 2 + dir * .7, w: dir * rnd(7, 11), v: 420, life: .95, col: e.c });
      words.push({ s: '+' + e.add, x: e.x, y: e.y - 26, t: 0, big: e.last ? 1.25 : 1, c: e.bull ? '#ffe45c' : '#fff' });
      if (e.bull) add({ k: 'ring', x: e.x, y: e.y, life: .5, r: 118, w: 4, c: '#ffe45c' });
      if (e.last || e.soft) squash(.74, 1.3); // thrown up: long and thin
      buzz(e.soft ? 8 : e.last ? 22 : 12); if (!played) { played = true; try { localStorage.setItem('toppop.played', '1'); } catch (x) {} }
    } else if (e.k === 'clang') {
      punchV += 90; squash(1.2, .8); if (!calm) shake = 3; buzz(30); words.push({ s: 'clang', x: Math.max(44, Math.min(W - 44, e.x)), y: e.y - 14, t: 0, big: .8, c: '#dfe4ff' });
      for (let i = 0; i < 12; i++) { const a = rnd(-Math.PI, 0); add({ k: 'spark', x: e.x, y: e.y, vx: Math.cos(a) * rnd(150, 420), vy: Math.sin(a) * rnd(120, 360), g: 900, life: rnd(.2, .4), c: '#ffe08a' }); }
    } else if (e.k === 'drop') squash(1.22, .8);
    else if (e.k === 'launch') { squash(.7, 1.35); drops(e.x, 12, 300); dizzy = 0; newBest = false; }
    else if (e.k === 'plop') drops(e.x, 7, 200);
    else if (e.k === 'splash') {
      drops(e.x, 34, 520); if (!calm) shake = 6; dizzy = 1; buzz([18, 40, 18]); newBest = e.nb;
      for (let i = 0; i < 3; i++) add({ k: 'ripple', x: e.x, y: g.sea + 6, life: .7 + i * .2, r: 60 + i * 34 });
      if (e.nb) try { localStorage.setItem('toppop.best', g.best); } catch (x) {}
    } else if (e.k === 'mile') { flash = .3; add({ k: 'ring', x: g.x, y: g.y, life: .7, r: 260, w: 9, c: '#fff3b0' }); }
  }
  function drops(x, n, v) { for (let i = 0; i < n; i++) { const a = rnd(-2.5, -.64); add({ k: 'drop', x: x + rnd(-14, 14), y: g.sea, vx: Math.cos(a) * rnd(.3, .8) * v, vy: Math.sin(a) * rnd(.4, 1) * v, g: 1300, life: rnd(.4, .9), r: rnd(2, 5.5) }); } }
  function buzz(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }

  // ---- thumb
  let pid = null, lx = 0;
  cv.addEventListener('pointerdown', e => { e.preventDefault(); S.unlock(); if (pid !== null) return; pid = e.pointerId; lx = e.clientX; try { cv.setPointerCapture(pid); } catch (x) {} thumb = { x: e.clientX, y: e.clientY }; Engine.press(g); });
  addEventListener('pointermove', e => { if (e.pointerId !== pid) return; Engine.move(g, (e.clientX - lx) / scale * 1.35); lx = e.clientX; thumb = { x: e.clientX, y: e.clientY }; });
  const up = e => { S.unlock(); if (e.pointerId !== pid) return; pid = null; thumb = null; Engine.release(g); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('touchend', () => S.unlock(), { passive: true }); addEventListener('contextmenu', e => e.preventDefault());
  // keys, for a computer: hold space, arrows to steer
  const keys = {}; addEventListener('keydown', e => { if (e.target.id === 'mute') return; if (e.code === 'Space' && !e.repeat) { e.preventDefault(); S.unlock(); Engine.press(g); } keys[e.code] = 1; }); addEventListener('keyup', e => { if (e.code === 'Space') Engine.release(g); keys[e.code] = 0; });
  const mb = document.getElementById('mute'); let muted = false; mb.onclick = () => { muted = !muted; S.setMuted(muted); mb.setAttribute('aria-pressed', muted); document.getElementById('on').style.display = muted ? 'none' : ''; document.getElementById('off').style.display = muted ? '' : 'none'; mb.blur(); };

  // ---- words
  function text(s, x, y, px, col, o = {}) {
    c.save(); c.translate(x, y); if (o.k) c.scale(o.k, o.k); c.globalAlpha = o.a ?? 1; c.font = px + 'px Lalezar,"Arial Black",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (o.edge !== 0) { c.strokeStyle = o.ec || '#12303fcc'; c.lineWidth = o.edge || px * .16; c.strokeText(s, 0, 0); } c.fillStyle = col; c.fillText(s, 0, 0); c.restore();
  }

  function look(dt) {
    // springs: he snaps back to shape with one small wobble
    const k = 420, d = 20; vsx += (-(sx - 1) * k - vsx * d) * dt; vsy += (-(sy - 1) * k - vsy * d) * dt; sx += vsx * dt; sy += vsy * dt;
    if (g.drop && !g.freeze && !(g.windTo > 0)) { sx += (.8 - sx) * Math.min(1, dt * 20); sy += (1.22 - sy) * Math.min(1, dt * 20); }
    { const pc = g.pend && g.pend.m.k === 'f' ? g.pend.c.sq * 27 : 0; press += (pc - press) * Math.min(1, dt * (pc ? 90 : 34)); }
    punchV += (-punch * 520 - punchV * 26) * dt; punch += punchV * dt;
    shake = Math.max(0, shake - dt * 26); flash = Math.max(0, flash - dt * 2.4); big = Math.max(0, big - dt * 5);
    const wl = g.mode === 'air' ? Math.max(-.4, Math.min(.4, g.vx / 900)) : Math.sin(g.t * 2) * .12; lean += (wl - lean) * Math.min(1, dt * 14);
    const target = g.mode === 'air' || g.restT < .6 ? Math.floor((g.mode === 'air' ? g.score : g.last) / 10) : 0; sky += (target - sky) * Math.min(1, dt * 1.4);
    if (g.mode === 'rest' && g.restT > 1.6) dizzy = 0; hintA += ((played ? 0 : 1) - hintA) * Math.min(1, dt * 5);
    if (g.freeze > 0) dt *= .15; // the world holds its breath with him
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.life) { P.splice(i, 1); continue; } if (p.k === 'skin') { p.a += p.w * dt * (1 + p.t * 2); p.x += Math.cos(p.a) * p.v * dt; p.y += Math.sin(p.a) * p.v * dt - 40 * dt; continue; } p.vy += p.g * dt; if (p.d) { const f = Math.exp(-p.d * dt); p.vx *= f; p.vy *= f; } p.x += p.vx * dt; p.y += p.vy * dt; if (p.vr) p.rot += p.vr * dt; }
    for (let i = words.length - 1; i >= 0; i--) { words[i].t += dt; if (words[i].t > .7) words.splice(i, 1); }
  }

  function particle(p) {
    const u = p.t / p.life, o = 1 - u; c.globalAlpha = 1;
    if (p.k === 'ring') { const e = 1 - Math.pow(o, 3); c.globalAlpha = Math.min(1, o * 1.6); c.strokeStyle = p.c; c.lineWidth = Math.max(.5, p.w * o); A.el(c, p.x, p.y, p.r * (.35 + .65 * e), p.r * (.35 + .65 * e)); c.stroke(); }
    else if (p.k === 'burst') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.c; c.beginPath(); for (let i = 0; i < 20; i++) { const r = (i % 2 ? .55 : 1.15) * p.r * (.8 + u * .5), a = i * TAU / 20; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.globalAlpha = o * 1.4 > 1 ? 1 : o * 1.4; c.fill(); c.restore(); }
    else if (p.k === 'puff') { c.globalAlpha = Math.min(1, o * 1.3) * .92; c.fillStyle = p.c; const r = p.r * (u < .25 ? .6 + u * 1.6 : 1) * (.35 + .65 * o); A.el(c, p.x, p.y, r, r); c.fill(); }
    else if (p.k === 'star') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.c; c.strokeStyle = '#a35a10'; c.lineWidth = 1.6; c.lineJoin = 'round'; c.beginPath(); const r = p.r * (.3 + .7 * Math.min(1, o * 1.8)); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - Math.PI / 2, k = i % 2 ? .46 : 1; c.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k); } c.closePath(); c.stroke(); c.fill(); c.restore(); }
    else if (p.k === 'bit') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.min(1, o * 2.5); c.fillStyle = p.c; c.beginPath(); c.moveTo(-p.r, -p.r * .5); c.quadraticCurveTo(0, -p.r * 1.1, p.r, -p.r * .3); c.quadraticCurveTo(.2 * p.r, p.r * .9, -p.r, -p.r * .5); c.fill(); c.restore(); }
    else if (p.k === 'chip') { c.globalAlpha = o; c.fillStyle = p.c; A.el(c, p.x, p.y, p.r, p.r); c.fill(); }
    else if (p.k === 'spark') { c.globalAlpha = o; c.strokeStyle = p.c; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .03, p.y - p.vy * .03); c.stroke(); }
    else if (p.k === 'drop') { c.globalAlpha = Math.min(1, o * 2) * .9; c.fillStyle = '#e4fbff'; A.el(c, p.x, p.y, p.r * (.5 + .5 * o), p.r * (.6 + .6 * o)); c.fill(); }
    else if (p.k === 'ripple') { c.globalAlpha = o * .7; c.strokeStyle = '#eafcff'; c.lineWidth = 3 * o + .5; A.el(c, p.x, p.y, p.r * u, p.r * u * .22); c.stroke(); }
    else if (p.k === 'skin') { A.skin(c, p.x, p.y, p.a + Math.PI, p.col, Math.min(1, o * 4)); }
    c.globalAlpha = 1;
  }

  function draw() {
    const t = g.t, k = cv.width / W; c.setTransform(k, 0, 0, k, 0, 0);
    const z = 1 + Math.max(0, punch) * .0028, sh = shake; c.save();
    c.translate(W / 2 + (sh ? rnd(-sh, sh) * .6 : 0), H / 2 + punch + (sh ? rnd(-sh, sh) : 0)); c.scale(z, z); c.translate(-W / 2, -H / 2);
    const Pal = A.back(c, W, H, g.sea, t, sky);
    A.wave(c, W, H, g.sea - 14, 3, 26, 1.1, t, A.mix(Pal[3], Pal[4], .55), '#ffffff44');
    // score lives in the sky, behind the play
    const air = g.mode === 'air';
    if (air) text(String(g.score), W / 2, 74, 84, '#fff', { k: 1 + big * .22, ec: '#12303f55', a: .96 });
    // where he will land
    if (air && g.hold && g.freeze === 0) { const ty = g.aim ? g.aimY : g.sea - 8; c.strokeStyle = g.aim ? '#ffffff' : '#ffffff66'; c.globalAlpha = .75; c.lineWidth = 3; c.lineCap = 'round'; c.setLineDash([1, 10]); c.lineDashOffset = -t * 40; c.beginPath(); c.moveTo(g.x, g.y + 9); if (ty - 4 > g.y + 12) c.lineTo(g.x, ty - 4); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    // speed streaks on the drop
    if (g.drop && g.freeze === 0 && !(g.windTo > 0)) { const L = Math.min(150, g.vy * .11), gr = c.createLinearGradient(0, g.y - 30 - L, 0, g.y - 20); gr.addColorStop(0, '#ffffff00'); gr.addColorStop(1, '#ffffffb0'); c.fillStyle = gr; c.beginPath(); c.moveTo(g.x - 7, g.y - 30 - L); c.lineTo(g.x + 7, g.y - 30 - L); c.lineTo(g.x + 21, g.y - 24); c.lineTo(g.x - 21, g.y - 24); c.fill(); }
    for (const q of g.cols) { // draw towers from the bottom up
      for (let i = q.members.length - 1; i >= 0; i--) {
        const m = q.members[i], top = q.sq > 0 && i === q.hitI, o = { t: t + q.ph, dir: q.dir, c: m.c, lx: g.x, ly: g.y - 20, scared: q.scared, in: q.rise, sq: top ? q.sq : 0, flash: top && q.sq > 0 && q.sq < 1 ? .85 : 0, fall: q.fall ? q.fall - 1 : 0 };
        const y = q.y + i * Engine.T.gap * (.45 + .55 * q.rise) + m.off + (q.sq > 0 && i > q.hitI ? q.sq * 3 : 0), x = q.x + (i % 2 ? 1.5 : -1.5) * (q.members.length > 1 ? 1 : 0);
        m.k === 'u' ? A.urchin(c, x, y, Engine.T.fishR * .92, o) : A.fish(c, x, y, Engine.T.fishR, o);
      }
    }
    const rest = g.mode === 'rest', bob = rest ? Math.sin(t * 2.4) * 3 : 0, up = rest ? 1 - Math.exp(-g.restT * 5) : 1, hy = rest ? g.sea + 20 + (1 - up) * 50 + bob : g.y + press;
    A.hero(c, g.x, hy, { phi: g.phi, spin: g.spin, sx, sy, lean, t, dizzy: dizzy && rest, drop: g.drop, look: g.hold ? 1.6 : 0 });
    for (const p of P) if (p.k !== 'ripple') particle(p);
    A.wave(c, W, H, g.sea + 4, 4, 34, -1.3, t, Pal[4], '#ffffff66'); A.wave(c, W, H, g.sea + 26, 4, 44, .9, t, A.mix(Pal[4], '#04202e', .35));
    for (const p of P) if (p.k === 'ripple') particle(p);
    for (const w of words) { const u = w.t / .7, pop = u < .14 ? .5 + u / .14 * .75 : u < .26 ? 1.25 - (u - .14) / .12 * .25 : 1; text(w.s, w.x, w.y - 34 * (1 - Math.pow(1 - u, 3)), 34 * w.big, w.c, { k: pop, a: u > .65 ? (1 - u) / .35 : 1, ec: '#12303f' }); }
    c.restore();
    if (flash > 0) { c.globalAlpha = Math.min(.5, flash); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (rest) { // no menu: this is the menu
      const a = g.runs ? Math.min(1, Math.max(0, (g.restT - .25) * 5)) : 1;
      if (!g.runs) { text('TOP', W / 2, 108, 92, '#fff', { ec: '#12303f' }); text('POP', W / 2, 184, 104, '#ffd23e', { ec: '#12303f' }); if (g.best) text('Best ' + g.best, W / 2, 252, 26, '#fff', { ec: '#12303f' }); }
      else { text(String(g.last), W / 2, 122, 132, '#fff', { a, ec: '#12303f', k: .8 + .2 * a }); text(newBest && g.last ? 'New best' : 'Best ' + g.best, W / 2, 206, 30, newBest && g.last ? '#ffd23e' : '#fff', { a, ec: '#12303f' }); }
      text(g.runs ? 'Hold to go again' : 'Hold to jump', W / 2, H - 20 - 6, 24, '#fff', { a: a * (.75 + .25 * Math.sin(t * 4)), ec: '#04202e' });
    } else if (hintA > .02 || g.score < 1 && g.runs < 3) { if (g.hold || g.score) text(g.hold ? 'Slide to steer. Let go to drop' : 'Hold to steer again', W / 2, H - 26, 24, '#fff', { ec: '#04202e' }); }
  }

  let last = 0, acc = 0;
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(.05, (now - last) / 1000 || 0) * SLOW; last = now; tick(dt); draw();
  }
  function tick(dt) {
    if (keys.ArrowLeft || keys.ArrowRight) Engine.move(g, ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * 420 * dt);
    acc += dt; const h = 1 / 120; while (acc >= h) { Engine.step(g, h); acc -= h; for (const e of g.events.splice(0)) onEvent(e); }
    look(dt); S.spin(g.spin, g.mode === 'air' && g.freeze === 0 ? (g.drop ? .17 : g.hold ? .1 : .055) : 0);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { S.sleep(); pid = null; thumb = null; if (g) g.hold = false; } });
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ best: g ? g.best : saved, played }));
  try { document.fonts.load('40px Lalezar', 'TOP 0123'); } catch (e) {}
  const go = d => { boot(d); if (q.get('hold') !== '1') requestAnimationFrame(frame); };
  hot && hot.ready ? hot.ready(go) : go(hot && hot.data);
  window.__game = { get g() { return g; }, tick, draw };
})();
