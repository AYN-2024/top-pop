// The view for the row: camera, clouds, climbing scores, the worlds and the gates between them, the boss, the sea, and the thumb that steers him.
(function () {
  const cv = document.getElementById('c'), c = cv.getContext('2d'), TAU = Math.PI * 2, A = window.Art, S = window.Sound, T = Engine.T;
  const q = new URLSearchParams(location.search), SLOW = +q.get('slow') || 1, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WORLDS = A.WORLDS, worldOf = l => (l - 1) % WORLDS.length; // three worlds so far; levels 4 to 9 go round them again
  let W = 232, H = 500, K = 1, dpr = 1, HX = 70, BY = 320, pats = {}, g, runs = 0;
  let saved = {}; try { saved = JSON.parse(localStorage.getItem('toppop.boss') || '{}') || {}; } catch (e) {}
  function size() {
    const w = innerWidth, h = innerHeight, tall = h >= w; let cw = w;
    if (tall) { K = w / 232; H = h / K; if (H < 330) { K = h / 330; H = 330; } W = w / K; } else { H = 262; K = h / H; W = Math.min(w / K, 470); cw = W * K; }
    dpr = Math.min(2, devicePixelRatio || 1); HX = Math.min(W * .33, 116); BY = tall ? H * .64 : H * .74;
    cv.style.width = cw + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(cw * dpr); cv.height = Math.round(h * dpr);
    pats = {}; if (g) g.view = W; }
  const pattern = kind => pats[kind] = pats[kind] || c.createPattern(A[kind](K * dpr), 'repeat');
  size(); addEventListener('resize', size);

  const P = [], words = []; let gold = 0, shake = 0, sx = 1, sy = 1, vx = 0, vy = 0, lean = 0, mill = 0, air = 0, bloom = null, sign = null, party = [], flash = 0, punch = 0, cy = 0, zoom = 1, shown = 0, showT = 9, leafT = 0, fly = null, nb = false, wipe = 0, dust = 0, drift = 0;
  const rnd = (a, b) => a + Math.random() * (b - a), add = o => { if (P.length < 340) P.push(Object.assign({ t: 0, vx: 0, vy: 0, g: 0, d: 0, u: g.under }, o)); };   // u: it belongs to the world under the water, where up is down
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
  // The sea. dip = 0 in the world above, 1 under water; in between the view slides through the surface. roll and hop turn him over on the way.
  let dip = 0, roll = 0, hop = 0, glow = 0, bub = 0; const holes = [];
  const bubbles = (x, y, n, w = 16) => { for (let i = 0; i < n; i++) add({ k: 'bubble', u: true, x: x + rnd(-w, w), y: y + rnd(-6, 30), vx: rnd(-14, 26), vy: rnd(-70, -14), d: .5, life: rnd(.5, 1.3), r: rnd(1.2, 4.6), ph: rnd(0, 6) }); };
  // The boss. heat = how far he is into full speed, tip = how far he has tipped over to drill, stomp = the next step the boss takes, wob = the boss after a knock, doors = how far the gate has swung open.
  let heat = 0, tip = 0, stomp = 0, bossY = 0, wob = 0, doors = 0, hx = HX, tally = null;
  function planks(x, y) { for (let i = 0; i < 14; i++) add({ k: 'plank', x: x + rnd(-22, 22), y: y + rnd(12, 120), vx: rnd(90, 340), vy: rnd(-20, 260), g: -520, d: .5, life: rnd(.8, 1.3), r: rnd(5, 11), rot: rnd(0, 6), vr: rnd(-14, 14), c: PAPER[i % 4] }); }
  function onEvent(e) {
    S.event(e); told(e);
    if (e.k === 'dive') {
      holes.length = 0; hop = -28; roll = 0; glow = 1; flash = .22; squash(.7, 1.36); buzz([30, 30, 14, 30, 14]); if (!calm) shake = 2.4;
      drops(e.x, 20); bubbles(e.x, 0, 26, 20); for (const [r, w] of [[44, 6], [92, 5]]) add({ k: 'ring', x: e.x + 6, y: 6, life: .55, r, w, c: '#eafcff' }); bloom = null; party = [];
    } else if (e.k === 'open') { holes.push(e.x); squash(.6, 1.46); buzz([20, 20, 50]); add({ k: 'ring', x: g.x, y: g.y, life: .4, r: 60, w: 7, c: '#ffe95c' }); }
    else if (e.k === 'out') { hop = 28; roll = Math.PI; glow = 1; flash = .2; squash(.6, 1.46); if (!calm) shake = 2.4; drops(e.x, 34); drops(e.x, 14); add({ k: 'ring', x: e.x, y: -50, life: .5, r: 80, w: 7, c: '#fff' }); paper(e.x, -46, calm ? 6 : 22, 1.7); }
    else if (e.k === 'charge') { flash = .12; buzz([12, 18, 12, 18, 30]); for (const [r, w, c] of [[46, 7, '#ffd23e'], [84, 5, '#ff7a3c']]) add({ k: 'ring', x: g.x, y: g.y + 12, life: .4, r, w, c }); }
    else if (e.k === 'drill') { tally = null; flash = .2; buzz([20, 14, 20, 14, 20, 14, 20, 14, 60]); add({ k: 'ring', x: e.x, y: e.y, life: .3, r: 60, w: 9, c: '#fff' }); }
    else if (e.k === 'burst') {
      const B = g.boss; punch = 1.7; shown = e.n; showT = 0; flash = .4; if (!calm) shake = 5; buzz([60, 30, 120]); tally = null;
      add({ k: 'burst', x: e.x, y: e.y, life: .1, r: 92, rot: .3, c: '#fff' }); for (const [r, w, c] of [[90, 14, '#ffd23e'], [150, 10, '#fff'], [215, 8, '#ff7fae']]) add({ k: 'ring', x: e.x, y: e.y, life: .7, r, w, c });
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9; add({ k: 'puff', x: e.x + Math.cos(a) * 30, y: e.y + Math.sin(a) * 30, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, d: 5, life: rnd(.4, .6), r: rnd(14, 22), c: '#fff' }); }
      for (let i = 0; i < 16; i++) { const a = i * TAU / 16; add({ k: 'star', x: e.x, y: e.y, vx: Math.cos(a) * 260 + 80, vy: Math.sin(a) * 230, g: -90, d: 1.8, life: .9, r: 7, vr: 7, rot: a, c: i % 2 ? '#ffd23e' : '#fff' }); }
      for (let i = 0; i < 4; i++) add({ k: 'skin', big: 1 + i % 2 * .5, x: e.x, y: e.y, a: .5 + i * .8, w: (i % 2 ? 1 : -1) * rnd(3, 6), v: rnd(130, 210), life: 1.1, col: 4 });
      planks(g.wait ? g.wait.x : e.x + 90, B.y); paper(e.x, e.y, calm ? 8 : 34, 1.3); words.push({ s: '+' + num(e.pts), x: e.x + 8, y: e.y + 48, t: 0, gold: true });
      if (!calm) party = [.12, .4, .7].map((at, i) => ({ at, dx: [60, 120, 30][i], dy: [190, 160, 220][i], c: ['#ffd23e', '#ff7fae', '#4fd1b0'][i] }));
    } else if (e.k === 'bonk') { wob = 1; tally = null; squash(1.5, .6); if (!calm) shake = 3; buzz([50, 40, 20]); add({ k: 'ring', x: e.x, y: e.y, life: .35, r: 48, w: 7, c: '#fff' }); for (let i = 0; i < 6; i++) add({ k: 'star', x: e.x, y: e.y, vx: rnd(-150, 20), vy: rnd(-40, 150), g: -200, d: 1, life: .55, r: 4.4, vr: 8, rot: 0, c: '#ffe95c' }); }
    if (e.k === 'gate') {
      bloom = { t: 0, from: e.level - 1, x: e.x, y: e.y + 60 }; sign = { t: 0, n: e.level }; flash = .16; punch = 1; buzz([18, 40, 18, 40, 45]);
      paper(e.x + A.GX, e.y + A.GH, calm ? 8 : 24, .7); paper(e.x - A.GX, e.y + A.GH, calm ? 8 : 24, .7);
      if (!calm) party = [.05, .32, .59].map((at, i) => ({ at, dx: [70, 10, 120][i], dy: [150, 205, 190][i], c: ['#ffd23e', '#ff7fae', '#4fd1b0'][i] }));
    } else if (e.k === 'pop') {
      cloud(e.x, e.y, e.c, e.n); shown = e.n; showT = 0; punch = 1; squash(1.16, .84); if (!calm) shake = Math.min(1.7, .5 + e.n * .13); buzz(e.up ? 45 : 11); if (g.under) bubbles(e.x, e.y, 3, 7);
      if (e.big) { // one total that grows on his heels, not 64 small words
        tally = { sum: e.sum, n: e.big, of: e.of, t: 0 }; if (!calm) shake = Math.min(2.6, .6 + e.big * .03); if (e.big % 8 === 0) add({ k: 'ring', x: e.x, y: e.y, life: .3, r: 30 + e.big * .6, w: 5, c: '#fff' });
        if (e.big === e.of && !e.boss) { flash = .2; punch = 1.4; buzz([30, 30, 60]); for (const [r, w, c] of [[70, 9, '#ffd23e'], [120, 7, '#fff']]) add({ k: 'ring', x: e.x, y: e.y, life: .6, r, w, c }); paper(e.x, e.y + 10, calm ? 8 : 28, 1.2); }
      } else words.push({ s: e.up ? '1UP' : String(e.pts), x: e.x, y: e.y + 24, t: 0, up: e.up });
      if (e.up) { flash = .14; add({ k: 'ring', x: e.x, y: e.y, life: .55, r: 88, w: 6, c: '#fff3b0' }); add({ k: 'ring', x: e.x, y: e.y, life: .4, r: 56, w: 5, c: '#fff' }); }
      if (e.last) { const d = -1; add({ k: 'skin', x: e.x, y: e.y, a: 2.2, w: d * rnd(6, 9), v: 150, life: .9, col: e.c }); }
    } else if (e.k === 'jump') { squash(.72, 1.32); if (e.off) { add({ k: 'ring', x: e.x, y: e.y, life: .26, r: 26, w: 4, c: '#fff' }); buzz(18); }
      if (e.air) { squash(.62, 1.42); buzz(16); add({ k: 'ring', x: e.x, y: e.y + 2, life: .32, r: 30, w: 6, c: '#ffd23e' }); add({ k: 'ring', x: e.x, y: e.y + 2, life: .22, r: 17, w: 4, c: '#fff' }); for (let i = 0; i < 6; i++) add({ k: 'star', x: e.x + rnd(-5, 5), y: e.y, vx: rnd(-90, 90), vy: rnd(-130, -50), d: 3, life: .32, r: 3, vr: 8, rot: 0, c: '#ffe95c' }); }
      puffs(e.x, e.y, 5); }
    else if (e.k === 'perfect') words.push({ s: 'Perfect', x: e.x, y: e.y + 44, t: 0, c: '#ffe95c' });
    else if (e.k === 'fever') { sign2 = { t: 0, s: 'Fever' }; flash = .16; buzz([14, 30, 40]); add({ k: 'ring', x: e.x, y: e.y, life: .5, r: 90, w: 7, c: '#ffd23e' }); if (!calm) for (let i = 0; i < 14; i++) { const a = i * TAU / 14; add({ k: 'star', x: e.x, y: e.y, vx: Math.cos(a) * 150 + 60, vy: Math.sin(a) * 150, d: 2.4, life: .7, r: 4.5, vr: 7, rot: a, c: i % 2 ? '#ffd23e' : '#ff7fae' }); } }
    else if (e.k === 'prize') { buzz([20, 40, 20]); [num(e.pts), 'Extra jump', 'Extra life'].slice(0, e.tier).forEach((s, i) => words.push({ s: i ? s : '+' + s, x: e.x + 34, y: e.y + 40 + (e.tier - 1 - i) * 19, t: -i * .12, up: true })); add({ k: 'ring', x: e.x, y: e.y, life: .5, r: 70, w: 6, c: '#fff3b0' }); paper(e.x, e.y + 8, calm ? 5 : 8 * e.tier, .9); }
    else if (e.k === 'land') { squash(1.25, .78); puffs(e.x, e.y, 4); }
    else if (e.k === 'clang') { squash(1.2, .8); if (!calm) shake = 1.6; buzz(26); words.push({ s: 'clang', x: e.x, y: e.y + 24, t: 0, c: '#dfe4ff' }); for (let i = 0; i < 9; i++) { const a = rnd(.2, 2.9), v = rnd(60, 170); add({ k: 'spark', x: e.x, y: e.y + 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -400, life: rnd(.18, .36), c: '#ffe08a' }); } }
    else if (e.k === 'saved') { flash = .35; squash(.7, 1.35); words.push({ s: 'saved', x: e.x, y: e.y + 34, t: 0, up: true }); buzz(40); if (e.y < 5) drops(e.x, 14); }
    else if (e.k === 'go') { dip = roll = hop = glow = heat = tip = wob = doors = 0; hx = HX; holes.length = 0; tally = null; runs++; wipe = 1; P.length = 0; words.length = 0; fly = null; bloom = null; party = []; sign = g.level > 1 ? { t: .25, n: g.level, small: true } : null; shown = 0; showT = 9; cy = 0; gold = 0; nb = false; zoom = 1; drift = 0; camX = g.x - HX; camV = g.v; }
    else if (e.k === 'end') { nb = e.nb && e.n > 0; if (!calm) shake = 4; buzz([25, 40, 25]); fly = { x: e.x, y: e.y, vx: -70, vy: e.why === 'sea' ? 0 : 250, r: 0, sea: e.why === 'sea' }; if (e.why === 'dark') { shake = 0; fly = { x: e.x, y: e.y, vx: 16, vy: -26, r: 0, dark: true, t: 0 }; bubbles(e.x, e.y, 16); } else if (fly.sea) drops(e.x, 22); else for (let i = 0; i < 5; i++) add({ k: 'star', x: e.x + 8, y: e.y + 10, vx: rnd(-120, 60), vy: rnd(20, 150), g: -260, life: .5, r: 4, vr: 8, rot: 0, c: '#fff' }); }
  }
  // ---- what is remembered: the best, today's best, the missions, the coins and the tops he has. One record, kept on this phone.
  const on = { missions: true, daily: false, heroes: true }, HEROES = A.HEROES, PRICE = 100, GIFT = 100;
  let mem = null, M = null;
  function load(d) {
    const o = d && typeof d === 'object' ? d : {}, n = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0, day = o.day || {};
    mem = { best: n(o.best), chain: n(o.chain), coins: n(o.coins), gift: !!o.gift, owned: [...new Set(['bolbol', ...(Array.isArray(o.owned) ? o.owned : [])])].filter(id => HEROES.some(h => h.id === id)), hero: o.hero, day: { id: String(day.id || ''), best: n(day.best), days: n(day.days) } };
    if (!mem.gift) { mem.gift = true; mem.coins += GIFT; } if (!mem.owned.includes(mem.hero)) mem.hero = 'bolbol'; M = Missions.make(o.missions); mem.missions = M.s;
  }
  const keep = () => { try { localStorage.setItem('toppop.boss', JSON.stringify(mem)); } catch (e) {} };
  const skin = () => HEROES.find(h => h.id === (on.heroes ? mem.hero : 'bolbol'));
  // ---- the day. It starts at midnight on the player's own clock. A run belongs to the day it started on.
  const SHIFT = q.get('now') ? new Date(q.get('now')) - Date.now() : 0, clock = () => new Date(Date.now() + SHIFT), two = n => String(n).padStart(2, '0');
  const idOf = d => d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()), before = id => { const [y, m, d] = id.split('-').map(Number); return idOf(new Date(y, m - 1, d - 1, 12)); };
  let today = idOf(clock()), ran = today;
  // Get the right course and the right best ready, before a run starts.
  function ready() { today = idOf(clock()); const seed = on.daily ? Engine.seedOf(today) : 0, coins = on.heroes, fresh = seed !== g.seed || coins !== g.on.coins; g.seed = seed; g.on.coins = coins; if (on.daily) g.from = 1; mark(); g.best = on.daily ? (mem.day.id === today ? mem.day.best : 0) : mem.best; if (fresh && !g.runs) Engine.reset(g); }
  function record(e) {
    if (g.nearRun) return;                                                   // started close to something, to try it
    if (on.daily) { if (mem.day.id !== ran) mem.day = { id: ran, best: 0, days: mem.day.id === before(ran) ? mem.day.days + 1 : 1 }; mem.day.best = Math.max(mem.day.best, e.n); } else if (g.from === 1) mem.best = Math.max(mem.best, e.n);
    mem.chain = Math.max(mem.chain, g.top);
  }
  const cheer = l => { for (const m of l) { S.event({ k: 'mission' }); buzz([12, 30, 12]); words.push({ s: 'Mission done', x: g.x + 34, y: g.y + 98, t: 0, up: true }); } };
  function told(e) { // what the new rules make of an event
    if (e.k === 'go') ran = today; if (e.k === 'coin') mem.coins++;
    if (on.missions) cheer(Missions.event(M, e));
    if (e.k === 'coin') { add({ k: 'ring', x: e.x, y: e.y, life: .22, r: 13, w: 3, c: '#ffd23e' }); purseT = 0; }
    if (e.k === 'end') { record(e); if (on.missions) { const r = Missions.settle(M); mem.coins += r.coins; card(r); } keep(); }
  }
  const puffs = (x, y, n) => { for (let i = 0; i < n; i++) add({ k: 'puff', x: x + rnd(-4, 4), y: y + 1, vx: rnd(-55, 20), vy: rnd(4, 26), d: 5, life: rnd(.18, .32), r: rnd(1.8, 3.4), c: '#fff4dc' }); };
  const drops = (x, n) => { for (let i = 0; i < n; i++) { const a = rnd(.7, 2.4), v = rnd(80, 230); add({ k: 'drop', u: false, x: x + rnd(-6, 6), y: -56, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -520, life: rnd(.4, .9), r: rnd(1, 2.6) }); } };

  // ---- thumb: he jumps the moment it lands, the slide right after aims that jump, and from then on left and right steer him lightly
  let sign2 = null; const num = n => n.toLocaleString('en-US');
  let pid = null, ox = 0, oy = 0;
  cv.addEventListener('pointerdown', e => { e.preventDefault(); S.unlock(); pid = e.pointerId; ox = e.clientX; oy = e.clientY; try { cv.setPointerCapture(pid); } catch (x) {} start(); });
  const start = () => { if (g.mode === 'rest') ready(); Engine.press(g); flush(); };
  addEventListener('pointermove', e => { if (e.pointerId !== pid) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; const p = l.length ? l[l.length - 1] : e; Engine.slide(g, p.clientX - ox, p.clientY - oy); });
  const up = e => { S.unlock(); if (e.pointerId === pid) { pid = null; Engine.release(g); } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('touchend', () => S.unlock(), { passive: true }); addEventListener('contextmenu', e => e.preventDefault());
  // on a computer: space or up jumps, left and right steer
  const JUMP = { Space: 1, ArrowUp: 1 }, STEER = { ArrowLeft: -1, ArrowRight: 1 }, down = new Set();
  const arrows = () => Engine.key(g, (down.has('ArrowRight') ? 1 : 0) - (down.has('ArrowLeft') ? 1 : 0));
  addEventListener('keydown', e => { if (!(e.code in JUMP || e.code in STEER) || e.target.tagName === 'BUTTON') return; e.preventDefault(); if (e.repeat) return; S.unlock(); if (e.code in STEER) { down.add(e.code); arrows(); } else { if (!shop.hidden) return; if (g.mode === 'rest') ready(); Engine.press(g); if (e.code === 'ArrowUp') Engine.slide(g, 0, -60); else if (down.has('ArrowRight')) Engine.slide(g, 60, 0); arrows(); flush(); } });
  addEventListener('keyup', e => { if (e.code in STEER) { down.delete(e.code); arrows(); } else if (e.code in JUMP) Engine.release(g); });
  addEventListener('blur', () => { down.clear(); if (g) arrows(); });
  const mb = document.getElementById('mute'); let muted = false; mb.onclick = () => { muted = !muted; S.setMuted(muted); mb.setAttribute('aria-pressed', muted); document.getElementById('on').style.display = muted ? 'none' : ''; document.getElementById('off').style.display = muted ? '' : 'none'; mb.blur(); };
  // straight into a run at a later level, to try it. Only after a run: the title stays clean.
  const picks = document.getElementById('levels'), nums = [...picks.querySelectorAll('button')]; let picksOn = null;
  const mark = () => nums.forEach((q, i) => q.setAttribute('aria-pressed', i + 1 === g.from));
  nums.forEach((q, i) => q.onclick = () => { q.blur(); if (g.mode !== 'rest' || !g.runs) return; S.unlock(); g.from = i + 1; ready(); Engine.press(g); Engine.release(g); flush(); });
  // the rules on trial: switched between runs, off at every visit. What was earned stays.
  const $ = id => document.getElementById(id), foot = $('foot'), shop = $('shop'), cardEl = $('card'), tabs = [...$('foot').querySelectorAll('[data-rule]')], nears = [...$('foot').querySelectorAll('[data-near]')]; let footOn = null, wasDaily = false, flip = 0;
  const dayName = (id = today) => { const [y, m, d] = id.split('-').map(Number); return new Date(y, m - 1, d, 12).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); };
  function show() { tabs.forEach(b => b.setAttribute('aria-pressed', b.dataset.rule in on ? on[b.dataset.rule] : g.on[b.dataset.rule])); cardEl.hidden = !on.missions; $('open').hidden = !on.heroes; if (on.missions) { Missions.fill(M, on.heroes); card(); } shopText(); }
  function turn(r, v) { if (r in on) on[r] = v; else { g.on[r] = v; if (!g.runs) Engine.reset(g); } nb = false; ready(); show(); keep(); }
  tabs.forEach(b => b.onclick = () => { b.blur(); if (g.mode !== 'rest') return; S.unlock(); turn(b.dataset.rule, b.getAttribute('aria-pressed') !== 'true'); });
  // straight into a run that starts close to one of the two. Its switch goes on with it, and the level picked last stays.
  nears.forEach(b => b.onclick = () => { b.blur(); if (g.mode !== 'rest') return; S.unlock(); const l = g.from; on.daily = false; g.on[b.dataset.near] = true; ready(); g.from = Math.min(8, l); show(); g.near = b.dataset.near; g.restT = 9; if (!g.runs) Engine.reset(g); Engine.press(g); Engine.release(g); g.near = ''; mark(); flush(); });
  // the missions. After a run the finished ones are shown first, then the new ones take their place.
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const star = lit => '<svg viewBox="0 0 24 24"><path fill="' + (lit ? '#ffd23e' : '#ffffff3a') + '" d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3 1.7 9.3l7.2-.9z"/></svg>';
  function card(r) {
    clearTimeout(flip); cardEl.textContent = '';
    (r ? r.rows : M.s.list.map(m => ({ now: m }))).forEach(q => { const m = r ? q.old : q.now, d = Missions.BY[m.id], row = el('div', null, q.done ? 'got' : r === 0 ? 'new' : ''); row.append(el('b', d.t)); if (q.done) row.append(el('i', 'Done')); else if (d.n > 1) row.append(el('i', num(Math.floor(m.n)) + ' / ' + num(d.n))); const s = el('span'); s.innerHTML = [0, 1, 2].slice(0, d.s).map(() => star(q.done)).join(''); row.append(s); cardEl.append(row); });
    const p = el('p'), up = r && r.up; p.append(up ? el('u', 'Rank ' + M.s.rank + ', ' + r.coins + ' coins') : 'Rank ' + M.s.rank); const w = el('span'); w.innerHTML = ' ' + Array.from({ length: Missions.RANK.stars }, (_, i) => star(i < M.s.stars)).join(''); p.append(w); cardEl.append(p);
    if (r && r.rows.some(q => q.done)) flip = setTimeout(() => { if (g.mode === 'rest') card(0); }, 2200);
  }
  // the tops: 100 coins open one prize, any of them, and it can be one he already has. Looks only.
  const tiles = HEROES.map(h => { const b = el('button'), v = el('canvas'); v.width = 184; v.height = 208; b.append(v, el('div', h.name)); b.onclick = () => { mem.hero = h.id; $('won').textContent = ''; keep(); shopText(); }; $('tops').append(b); return { h, b, x: v.getContext('2d') }; });
  function shopText() {
    const gold = n => { const s = el('span'); s.append(el('span', null, 'gold'), ' ' + num(n)); return s; }; $('purse').replaceChildren(gold(mem.coins)); $('open').replaceChildren('Heroes', gold(mem.coins));
    $('pull').disabled = mem.coins < PRICE; $('pull').replaceChildren(mem.coins < PRICE ? num(PRICE - mem.coins) + ' more coins for a prize' : 'Open a prize, ' + PRICE + ' coins');
    tiles.forEach(({ h, b }) => { const has = mem.owned.includes(h.id); b.disabled = !has; b.setAttribute('aria-pressed', mem.hero === h.id); b.setAttribute('aria-label', has ? h.name : 'Not won yet'); b.lastChild.textContent = has ? h.name : '?'; });
  }
  $('open').onclick = () => { S.unlock(); $('won').textContent = ''; shopText(); shop.hidden = false; $('shut').focus({ preventScroll: true }); };
  $('shut').onclick = () => { shop.hidden = true; $('shut').blur(); };
  $('pull').onclick = () => {
    if (mem.coins < PRICE) return; mem.coins -= PRICE; const pool = HEROES.slice(1), h = pool[Math.floor(Math.random() * pool.length)], fresh = !mem.owned.includes(h.id); if (fresh) { mem.owned.push(h.id); mem.hero = h.id; } keep(); shopText();
    S.event({ k: 'hero', fresh }); buzz(fresh ? [20, 40, 20, 40, 60] : 20); $('won').textContent = fresh ? h.name + ' is yours' : h.name + ' again'; const b = tiles.find(q => q.h === h).b; b.classList.remove('win'); void b.offsetWidth; b.classList.add('win');
  };
  function drawShop(t) { if (shop.hidden) return; for (const { h, x } of tiles) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 184, 208); x.translate(92, 192); x.scale(2, 2); const me = mem.hero === h.id; A.hero(x, 0, 0, { skin: h, phi: me ? t * 5 : Math.sin(t * 1.4) * .25, spin: me ? 1.6 : .6, sx: 1, sy: 1, lean: 0, t, look: 0 }); } }
  const flush = () => { for (const e of g.events.splice(0)) { onEvent(e); for (const w of words) w.u ??= g.under; } };

  const X = x => x - camX, Y = y => BY - (y - cy); let camX = 0, camV = 0, tail = 0, purseT = 9;
  function text(s, x, y, px, col, o = {}) { c.save(); c.translate(x, y); if (o.k) c.scale(o.k, o.k); c.globalAlpha = o.a ?? 1; c.font = px + 'px Lalezar,"Arial Black",Impact,sans-serif'; c.textAlign = o.al || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (o.edge !== 0) { c.strokeStyle = o.ec || '#2b2138'; c.lineWidth = px * .17; c.strokeText(s, 0, 0); } c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); }

  function look(dt) {
    const k = 460, d = 21; vx += (-(sx - 1) * k - vx * d) * dt; vy += (-(sy - 1) * k - vy * d) * dt; sx += vx * dt; sy += vy * dt;
    shake = Math.max(0, shake - dt * 9); flash = Math.max(0, flash - dt * 1.8); punch = Math.max(0, punch - dt * 7); wipe = Math.max(0, wipe - dt * 5); showT += dt; purseT += dt;
    const run = g.mode === 'run', want = run ? (g.ground ? .16 : Math.max(-.34, Math.min(.42, (g.hv / g.v - 1) * .62 + .06))) : 0; lean += (want - lean) * Math.min(1, dt * 16);
    // the air: the trees and the grass follow the gust from its first warning, streaks and leaves cross the screen
    const gw = g.mode === 'run' ? g.gust * Math.min(1, g.gustT / .7) * (.55 + .45 * Math.abs(g.wind)) : 0; air += (gw - air) * Math.min(1, dt * 4); mill += dt * (.7 + 3.6 * Math.abs(air));
    if (g.gust && run && !calm && (leafT -= dt) < 0) { leafT = .085; const d = g.gust, w = worldOf(g.level); add({ k: 'leaf', x: camX + (d > 0 ? -12 : W + 12), y: rnd(20, 230) + cy, vx: (d > 0 ? g.v : 0) + d * rnd(110, 190), vy: rnd(-14, 14), life: 2.6, r: rnd(2, 3.4), rot: rnd(0, 6), vr: rnd(-6, 6), ph: rnd(0, 6), c: [['#8fd04a', '#ff8aa0'], ['#ffd15a', '#ff8f4a'], ['#fff', '#4bb36a']][w][Math.random() * 2 | 0] }); }
    if (bloom && (bloom.t += dt) > .7) bloom = null; if (sign && (sign.t += dt) > 2) sign = null;
    for (let i = party.length - 1; i >= 0; i--) if ((party[i].at -= dt) <= 0) { const q = party.splice(i, 1)[0]; rocket(g.x + q.dx, cy + q.dy, q.c); }
    if (sign2 && (sign2.t += dt) > 1.1) sign2 = null; if (tally && (tally.t += dt) > 1.3) tally = null;
    // through the surface and back
    dip = Math.max(0, Math.min(1, dip + (g.under ? dt / .55 : -dt / .5))); hop -= hop * Math.min(1, dt * 9); roll += ((g.under ? Math.PI : 0) - roll) * Math.min(1, dt * 9); glow = Math.max(0, glow - dt * 1.3);
    if (dip > .4 && !calm && (bub -= dt) < 0) { bub = .13; add({ k: 'bubble', u: true, x: camX + rnd(0, W + 60), y: rnd(120, 400), vx: rnd(-6, 6), vy: rnd(-75, -35), life: rnd(2, 3.6), r: rnd(1, 3.4), ph: rnd(0, 6) }); }
    if (g.under && run && !g.ground && !calm && (tail -= dt) < 0) { tail = .05; add({ k: 'bubble', u: true, x: g.x - 7, y: g.y + rnd(4, 22), vx: -20, vy: rnd(-50, -20), life: rnd(.4, .8), r: rnd(1, 2.6), ph: 0 }); }
    // full speed: fire at his heels. Then he tips over, point first
    const B = g.boss, G = g.wait; heat += ((run && (g.charge || g.drill) ? 1 : 0) - heat) * Math.min(1, dt * 8); tip += ((g.drill || (g.charge && B && g.x > B.x - B.r - 50) ? 1 : 0) - tip) * Math.min(1, dt * 22);
    if (heat > .4 && !calm && (tail -= dt) < 0) { tail = .014; add({ k: 'flame', x: g.x - 7 + rnd(-3, 3), y: g.y + rnd(2, 24), vx: rnd(-60, 10), vy: rnd(-12, 34), d: 2, life: rnd(.2, .42), r: rnd(3.5, 7.5) }); }
    if (g.drill) { shake = calm ? 0 : 1.6 + 2.6 * g.drill.t / .34; for (let i = 0; i < (calm ? 1 : 3); i++) { const a = rnd(1.9, 4.4), v = rnd(120, 300), x = B.x - B.r + 4, y = B.y + B.r - 6; add({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -300, life: rnd(.15, .35), c: '#ffe08a' }); add({ k: 'dot', x, y, vx: Math.cos(a) * v * .8, vy: Math.sin(a) * v * .8, g: -300, life: rnd(.2, .4), r: rnd(1.5, 3.4) }); } }
    // the boss marches on the spot. Every step is felt from far away
    wob = Math.max(0, wob - dt * 1.1); if (B && run && B.st === 'wait' && X(B.x) < W + 170) { if ((stomp -= dt) < 0) { stomp += S.STEP * 4; if (stomp < 0) stomp = S.STEP * 4; const q = Math.max(0, Math.min(1, 1 - (X(B.x) - W * .5) / (W * .9))); S.event({ k: 'stomp', v: q }); if (!calm) shake = Math.max(shake, .8 + 1.8 * q); for (let i = 0; i < 5; i++) add({ k: 'puff', x: B.x + rnd(-34, 34), y: B.y + 1, vx: rnd(-60, 60), vy: rnd(6, 30), d: 5, life: rnd(.2, .36), r: rnd(2.4, 5), c: '#fff4dc' }); } bossY = Math.abs(Math.sin((1 - stomp / S.STEP / 4) * Math.PI)); } else { bossY *= .9; stomp = Math.min(stomp, .05); }
    if (!B && !G) doors = 0; else if (B && B.st !== 'wait' && B.st !== 'drill') doors = Math.min(1, doors + dt * 2.6);
    gold += ((g.fever && run ? 1 : 0) - gold) * Math.min(1, dt * 7);
    if (g.fever && run && !calm && (tail -= dt) < 0) { tail = .035; add({ k: 'star', x: g.x - 6 + rnd(-4, 4), y: g.y + rnd(2, 24), vx: -30, vy: rnd(-40, 30), g: -80, life: rnd(.35, .6), r: rnd(2, 3.8), vr: 7, rot: rnd(0, 6), c: Math.random() < .5 ? '#ffd23e' : '#ff7fae' }); }
    const ry = Engine.roadY(g), gy = g.under ? 0 : run ? Math.max(0, (ry != null ? ry : cy) * .75 + Math.max(0, g.y - 62) * .5) : cy; cy += (gy - cy) * Math.min(1, dt * 3.4);
    zoom += ((run && g.chain > 1 ? 1 + Math.min(.075, g.chain * .009) : 1) - zoom) * Math.min(1, dt * (g.chain ? 7 : 2.5));
    // The screen only ever moves forward. On a short jump he drifts back in the frame, on a long one he gets ahead, then it evens out.
    const far = run && (g.big || g.drill || (B && B.st === 'wait' && B.row.w.length && g.x > B.row.x0 - 60)); hx += ((far ? Math.min(HX, W * .2) : HX) - hx) * Math.min(1, dt * 2.2);   // on a long row he runs further back, so the end of it is seen sooner
    if (run) { const off = g.x - camX - hx, wantV = Math.max(0, (g.drill ? g.v * .4 : far ? g.hv : g.v) * (g.wall ? 0 : 1) + (g.drill ? 0 : off * (Math.abs(off) > 26 ? 5.5 : 3))); camV += (wantV - camV) * Math.min(1, dt * (g.drill ? 30 : 9)); camX += camV * dt; camX = Math.max(camX, g.x - W * .60); if (g.x - camX < 20) camX = Math.max(camX - camV * dt, g.x - 20); } else if (!g.runs) camX = g.x - HX;
    if (run && g.ground && !g.wall && (dust -= dt) < 0) { dust = .07; add({ k: 'puff', x: g.x - 3, y: g.y + 1, vx: -20, vy: rnd(5, 16), d: 4, life: .24, r: rnd(1.2, 2.2), c: '#fff4dc' }); }
    if (fly && fly.dark) { fly.t += dt; fly.vx *= 1 - dt; fly.x += fly.vx * dt; fly.y += fly.vy * dt; fly.r += dt * 1.4; if (!calm && fly.t < 1.4 && Math.random() < dt * 14) bubbles(fly.x, fly.y, 1, 5); }
    else if (fly) { fly.vy -= 720 * dt; fly.x += fly.vx * dt; fly.y += fly.vy * dt; fly.r -= dt * 9; }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.life) { P.splice(i, 1); continue; } if (p.k === 'skin') { p.a += p.w * dt * (1 + p.t * 2); p.x += Math.cos(p.a) * p.v * dt; p.y += Math.sin(p.a) * p.v * dt + 30 * dt; continue; } if (p.t < (p.wait || 0)) continue; p.vy += p.g * dt; if (p.d) { const f = Math.exp(-p.d * dt); p.vx *= f; p.vy *= f; } p.x += p.vx * dt; p.y += p.vy * dt; if (p.vr) p.rot += p.vr * dt; }
    for (let i = words.length - 1; i >= 0; i--) { words[i].t += dt; if (words[i].t > (words[i].up ? 1.3 : .85)) words.splice(i, 1); }
  }
  function particle(p) {
    if (p.k === 'bubble') return bubble(p);
    if (p.k === 'flame') { const u = p.t / p.life, x = X(p.x), y = Y(p.y), r = p.r * (1 - u * .8); c.globalAlpha = 1 - u * .5; c.fillStyle = u < .3 ? '#fff3a0' : u < .62 ? '#ffb01f' : '#ff5a2c'; A.el(c, x, y, r, r); c.fill(); c.globalAlpha = 1; return; }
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
    else if (p.k === 'plank') { c.save(); c.translate(x, y); c.rotate(p.rot); c.globalAlpha = Math.min(1, o * 4); c.fillStyle = p.c; c.strokeStyle = '#2b2138'; c.lineWidth = 1.6; c.beginPath(); c.rect(-p.r, -2.6, p.r * 2, 5.2); c.fill(); c.stroke(); c.restore(); }
    else if (p.k === 'drop') { c.globalAlpha = Math.min(1, o * 2) * .9; c.fillStyle = '#e4fbff'; A.el(c, x, y, p.r * (.5 + .5 * o), p.r * (.6 + .6 * o)); c.fill(); }
    else if (p.k === 'skin') { c.save(); c.translate(x, y); c.scale(p.big || .5, p.big || .5); A.skin(c, 0, 0, -p.a + Math.PI, p.col, Math.min(1, o * 4)); c.restore(); }
    c.globalAlpha = 1;
  }

  function bubble(p) {
    const u = p.t / p.life, x = X(p.x) + Math.sin(p.t * 5 + p.ph) * 2.4, y = Y(p.y), r = p.r * (.7 + .3 * Math.min(1, u * 4)); if (x < -10 || x > W + 10 || p.y < -90) return;
    c.globalAlpha = Math.min(1, (1 - u) * 4) * .85; c.strokeStyle = '#f2ffff'; c.lineWidth = .9; c.fillStyle = '#d8fbff44'; A.el(c, x, y, r, r); c.fill(); c.stroke(); c.fillStyle = '#fff'; A.el(c, x - r * .35, y + r * .35, r * .24, r * .24); c.fill(); c.globalAlpha = 1;
  }
  const count = rest => { if (shown > 1 && showT < 1.1 && !rest) text(String(shown), W * .5, Math.max(118, BY - 206) + (sign && !sign.small && sign.t < 1.8 ? (sign2 ? 112 : 62) : sign2 ? 58 : g.wait ? 12 : 0) + (H > W ? H * .48 : 60) * (g.under ? ease(dip) : 0), 78, shown % 8 === 0 ? '#ffe95c' : '#fff', { k: 1 + punch * .28, a: Math.min(1, (1.1 - showT) * 3), ec: '#2b213866' }); };
  function scene(level, t, k, rest, segs = g.segs) {
    const w = WORLDS[worldOf(level)], Pal = w.pal; if (dip > 0) paste(); else A.world(worldOf(level), c, W, H, BY - 104, camX, cy, t, Pal, air, mill);
    // the count, big in the sky. It moves down a little while the level's name is up
    if (dip <= 0) count(rest);
    // sea at the bottom of the gaps, then the terraces
    A.wave(c, W, H, Y(-52), 1.6, 15, 1.3, t, Pal[10], '#ffffff88'); A.wave(c, W, H, Y(-64), 1.8, 21, -1, t, A.mix(Pal[10], '#0c2038', .4));
    segs.forEach((s, i) => { const a = X(s.a), b = X(s.b); if (b < -40 || a > W + 40) return; const l = segs[i - 1], r = segs[i + 1]; A.terrace(c, Math.max(-30, a), Math.min(W + 30, r && r.a <= s.b + 1 && r.y === s.y ? b + 1 : b), Y(s.y), H + 20, camX, Pal, k, pattern(w.ground), a > -30 && (!l || l.b < s.a - 1 || l.y < s.y), b < W + 30 && (!r || r.a > s.b + 1 || r.y < s.y), w.ground, air); });
  }
  // the high road, one deck after another
  function decks(t, k, list = g.decks) { if (!list.length) return; const w = WORLDS[worldOf(g.level)]; for (const d of list) { const a = X(d.a), b = X(d.b); if (b > -30 && a < W + 60) A.deck(c, a, b, Y(d.y), W, camX, w.pal, k, pattern(w.ground), w.ground, air); } }
  // Full speed: the air burns in front of him and the world streaks past
  function rush(t) {
    const x = X(g.x), y = Y(g.y + 13), a = heat; c.save(); c.lineCap = 'round'; c.strokeStyle = '#fff'; for (let i = 0; i < 9; i++) { const span = W + 160, u = W + 60 - ((t * (720 + i * 60) + i * 131) % span), yy = BY - 230 + i * 31 + (i % 3) * 7, l = 50 + i % 4 * 22; c.globalAlpha = a * (.5 - i % 3 * .12); c.lineWidth = 2.4 - i % 3 * .6; c.beginPath(); c.moveTo(u, yy); c.lineTo(u + l, yy); c.stroke(); }
    for (const [r, col, al] of [[25, '#ff5a2c', .5], [20, '#ffb01f', .75], [15.5, '#fff3a0', .95]]) { const f = 1 + .07 * Math.sin(t * 50 + r); c.globalAlpha = a * al; c.fillStyle = col; c.beginPath(); c.moveTo(x + r * f, y); c.bezierCurveTo(x + r * .8, y - r * 1.05 * f, x - r * .3, y - r * 1.1, x - r * 2.5 * f, y - r * .35 + Math.sin(t * 38 + r) * 3); c.bezierCurveTo(x - r * 1.4, y, x - r * 1.5, y, x - r * 2 * f, y + r * .5 + Math.sin(t * 44 + r) * 3); c.bezierCurveTo(x - r * .3, y + r * 1.1, x + r * .8, y + r * 1.05 * f, x + r * f, y); c.fill(); }
    c.restore();
  }
  // the wind itself: long white strokes with a curl at the front, there from the first warning
  function streaks(t) {
    const e = Math.min(1, Math.abs(air) * 1.7); if (e < .04) return; const d = air > 0 ? 1 : -1; c.save(); c.strokeStyle = '#fff'; c.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const span = W + 190, u = ((d * t * (250 + i * 23) + i * 97) % span + span) % span - 95, y = BY - 212 + i * 33 + Math.sin(t * 2 + i) * 4, l = 52 + i % 3 * 16; c.globalAlpha = e * (.75 - i % 2 * .2); c.lineWidth = 2.1 - i % 3 * .4; c.beginPath(); c.moveTo(u - d * l, y + 3); c.quadraticCurveTo(u - d * l * .4, y - 4, u, y); if (i % 2) c.bezierCurveTo(u + d * 13, y + 2, u + d * 13, y - 11, u + d * 4, y - 9); c.stroke(); }
    c.restore();
  }

  // the marching rows, back to front so each one overlaps the one behind it. swim: under water, no feet
  function march(rows, t, rest, swim) {
    for (const r of rows) { if (X(r.x0) > W + 60 || X(r.x0 + Engine.wide(r)) < -60) continue; for (let i = r.w.length - 1; i >= 0; i--) { const w = r.w[i], x = X(w.x), y = Y(r.y); if (x < -30 || x > W + 30) continue; const near = !rest && !g.ground && w.x - g.x < 70 && w.x > g.x - 4 ? 1 : 0, o = { t: t + w.ph, dir: r.dir, c: w.c ?? r.col, lx: X(g.x), ly: Y(g.y + 12), scared: near };
      if (w.k === 'u') { c.save(); c.translate(x, y - 10.5); c.scale(.38, .38); A.urchin(c, 0, 0, 25, { t: t + w.ph, sq: w.hit || 0, flash: w.hit > .6 ? .8 : 0 }); c.restore(); }
      else if (swim) { const R = 9.6, b = Math.sin(t * 3 + w.ph * 2) * 1.2; c.save(); c.translate(x, y - 11.5 + b); c.scale(R / 25, R / 25); A.fish(c, 0, 0, 25, { ...o, lx: (o.lx - x) * 25 / R, ly: (o.ly - y + 11.5) * 25 / R }); c.restore(); }
      else A.walker(c, x, r.big ? y - Math.max(0, Math.sin(t * 13 + w.i * .8)) * 2.4 : y, 9, o); } }
  }
  function boss(t) {
    const B = g.boss; if (!B || B.st === 'burst') return; const x = X(B.x), y = Y(B.y); if (x < -90 || x > W + 90) return; const D = g.drill, u = D ? Math.min(1, D.t / .34) : 0;
    A.boss(c, x, y, B.r, { t, up: bossY, lx: X(g.x), ly: Y(g.y + 12), mad: B.st === 'wait' ? heat : 0, drill: u, wob, laugh: B.st === 'bonk' || B.st === 'over' });
  }
  // the surface, from above and from below
  const ease = u => u * u * (3 - 2 * u), BED = Engine.FLIP.sea.deep;       // BED: from the surface to where the rows hang
  const surf = () => { const a = BY + 52 + cy, b = H > W ? -4 : -40; return a + (b - a) * ease(dip); };
  // where he is on the screen: the middle of his body
  const midY = () => g.under ? surf() + BED + g.y + 14 + hop : Y(g.y) + surf() - BY - 52 - cy - 14 + hop;
  // The view is painted once and used twice, upright and in the mirror: two full worlds a frame would be heavy for a phone.
  const view = document.createElement('canvas'), M0 = 12, paste = () => c.drawImage(view, -M0, -M0, W + 2 * M0, H + 2 * M0);
  function paint(t, k) { const w = Math.round((W + 2 * M0) * k), h = Math.round((H + 2 * M0) * k); if (view.width !== w || view.height !== h) { view.width = w; view.height = h; } const v = view.getContext('2d'); v.setTransform(k, 0, 0, k, M0 * k, M0 * k); A.world(worldOf(g.level), v, W, H, BY - 104, camX, cy, t, WORLDS[worldOf(g.level)].pal, air, mill); }
  // Both worlds, cut at the surface. The one below is the one above in the mirror of the water: hills hanging down, sky at the bottom, and the dark overhead where the gaps have their sea.
  function sea(t, k, rest, him) {
    const s = surf(), up = s - BY - 52 - cy, A1 = g.under ? g.above : null, B1 = g.under ? g.rows : g.below ? g.below.rows : [], Pal = WORLDS[worldOf(g.level)].pal; paint(t, k);
    if (s > -8) { c.save(); c.beginPath(); c.rect(-40, -60, W + 80, s + 60); c.clip(); c.translate(0, up); scene(g.level, t, k, rest, A1 ? A1.segs : g.segs); decks(t, k, A1 ? A1.decks : g.decks); march(A1 ? A1.rows.concat(A1.hrows) : Engine.rowsOf(g), t, rest); for (const p of P) if (!p.u && p.k !== 'drop') particle(p); c.restore(); }
    c.save(); c.beginPath(); c.moveTo(-40, H + 60); for (let x = -40; x <= W + 40; x += 8) c.lineTo(x, s + Math.sin(x / 15 + t * 1.3) * 1.6); c.lineTo(W + 40, H + 60); c.clip();
    c.fillStyle = Pal[0]; c.fillRect(-40, s - 4, W + 80, H * 2); c.save(); c.translate(0, s + BED + BY + cy); c.scale(1, -1); paste(); c.restore();
    let q = c.createLinearGradient(0, s, 0, s + 460); q.addColorStop(0, '#0a7f9eaa'); q.addColorStop(.3, '#10a3b84d'); q.addColorStop(.7, '#0d6fae4d'); q.addColorStop(1, '#123a8699'); c.fillStyle = q; c.fillRect(-40, s - 4, W + 80, H * 2);
    // the deep: over their heads, thick and slow. What drifts up into it does not come back
    const e = s + BED - 34, deep = (y, amp, len, sp, col, foam) => { const f = x => y + Math.sin(x / len + t * sp + camX / len * .4) * amp; c.beginPath(); c.moveTo(-30, s - 6); for (let x = -30; x <= W + 30; x += 6) c.lineTo(x, f(x)); c.lineTo(W + 30, s - 6); c.closePath(); c.fillStyle = col; c.fill(); if (foam) { c.beginPath(); for (let x = -30; x <= W + 30; x += 6) x < -29 ? c.moveTo(x, f(x)) : c.lineTo(x, f(x)); c.strokeStyle = foam; c.lineWidth = 2; c.stroke(); } };
    deep(e + 5, 3.4, 23, -.9, '#0d2f6cb0'); q = c.createLinearGradient(0, s, 0, e); q.addColorStop(0, '#050817'); q.addColorStop(.55, '#0a1138'); q.addColorStop(1, '#142a66'); deep(e - 4, 3, 17, 1.2, q, '#7fb4ff88');
    for (const h of holes) { const x = X(h); if (x < -120 || x > W + 60) continue; q = c.createLinearGradient(0, s, 0, s + 230); q.addColorStop(0, '#fffbe0ff'); q.addColorStop(.45, '#fffbe0cc'); q.addColorStop(1, '#fffbe000'); c.fillStyle = q; c.beginPath(); c.moveTo(x - 26, s); c.lineTo(x + 26, s); c.lineTo(x + 40, s + 230); c.lineTo(x - 52, s + 230); c.fill(); }
    if (g.under) count(rest); else { c.restore(); count(rest); c.save(); }
    c.save(); c.translate(0, s + BED + BY + cy); c.scale(1, -1); march(B1, t, rest, true); for (const p of P) if (p.u) particle(p); c.restore(); c.restore();
    c.beginPath(); for (let x = -20; x <= W + 20; x += 8) { const y = s + Math.sin(x / 15 + t * 1.3) * 1.6; x < -19 ? c.moveTo(x, y) : c.lineTo(x, y); } c.strokeStyle = '#ffffffcc'; c.lineWidth = 2.6; c.stroke();
    if (fly && fly.dark) { const a = Math.max(0, 1 - fly.t / 1.25); if (a > 0) { c.globalAlpha = a; him(X(fly.x), s + BED + fly.y + 28, Math.PI + fly.r, { dizzy: true, spin: .6 }); c.globalAlpha = 1; } }
    else if (fly) { if (!fly.sea) him(X(fly.x), (g.under ? s + BED + fly.y : Y(fly.y) + up) + 14, Math.PI + fly.r, { dizzy: true, spin: 1 }); }
    else if (!(g.safe > 0 && Math.floor(g.safe * 14) % 2)) him(X(g.x), midY() + 14, roll, { drop: !rest && !g.ground && g.vy > 40 });
    c.save(); c.translate(0, up); for (const p of P) if (p.k === 'drop') particle(p); c.restore();
  }

  function draw() {
    const t = g.t, k = K * dpr, rest = g.mode === 'rest'; c.setTransform(k, 0, 0, k, 0, 0); c.save();
    if (shake) c.translate(rnd(-shake, shake) * .6, rnd(-shake, shake)); const zx = X(g.x) + 20, zy = dip > 0 ? midY() : Y(g.y + 12); c.translate(zx, zy); c.scale(zoom, zoom); c.translate(-zx, -zy);
    const him = (x, y, rot, o) => { c.save(); c.translate(x, y); if (rot) { c.translate(0, -14); c.rotate(rot); c.translate(0, 14); } c.scale(.35, .35); A.hero(c, 0, 0, Object.assign({ skin: skin(), phi: g.phi, spin: g.spin, sx, sy, lean, t, look: 1.5 }, o)); c.restore(); };
    if (dip > 0) sea(t, k, rest, him);
    else if (bloom) { // two worlds at once: the old one, and the new one opening out from the gate
      const u = bloom.t / .7, r = 8 + 620 * u * u * (2 - u), bx = X(bloom.x), by = Y(bloom.y); if (r < Math.hypot(Math.max(bx, W - bx), Math.max(by, H - by)) + 20) scene(bloom.from, t, k, rest); c.save(); A.el(c, bx, by, r, r); c.clip(); scene(g.level, t, k, rest); c.restore();
      c.globalAlpha = 1 - u; c.strokeStyle = '#fff'; c.lineWidth = 7; A.el(c, bx, by, r, r); c.stroke(); c.globalAlpha = 1;
    } else scene(g.level, t, k, rest);
    if (dip <= 0) {
      const gates = g.gates.map(G => [X(G.x), Y(G.y), { n: G.to, t, done: !!G.at, wind: air + Math.sin(t * 2) * .15 }, G]).filter(q => q[0] > -90 && q[0] < W + 90);
      for (const q of gates) A.gateBack(c, ...q);
      decks(t, k); march(Engine.rowsOf(g), t, rest);
      if (g.boss && g.boss.st !== 'burst') for (const q of gates) if (Math.abs(q[3].x - g.boss.x) < 130) A.doors(c, q[0], q[1], doors, t);
      for (const o of g.coins) { const x = X(o.x); if (x > -20 && x < W + 20) A.coin(c, x, Y(o.y), 5.6, t); }
      const inside = g.drill && g.drill.t > .06; if (!inside) boss(t);
      for (const p of P) if (!p.u) particle(p);
      if (!rest) streaks(t);
      if (!rest && !g.ground && g.hv > g.v * 1.15) { c.strokeStyle = '#fff'; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.globalAlpha = .55 - i * .12; c.lineWidth = 1.6 - i * .3; const yy = Y(g.y + 8 + i * 7), x1 = X(g.x) - 11 - i * 2, l = 13 + 7 * Math.sin(t * 40 + i * 2); c.beginPath(); c.moveTo(x1, yy); c.lineTo(x1 - l, yy + g.vy * -.02); c.stroke(); } c.globalAlpha = 1; }
      if (heat > .03 && !rest) rush(t);
      // him
      if (fly) { if (!fly.sea) him(X(fly.x), Y(fly.y), fly.r, { dizzy: true, spin: 1 }); }
      else if (!(g.safe > 0 && Math.floor(g.safe * 14) % 2)) { const s = Engine.floor(g); if (s && !g.ground) { c.fillStyle = '#1b1028'; c.globalAlpha = Math.max(.08, .3 - (g.y - s.y) * .002); A.el(c, X(g.x), Y(s.y) + 1, Math.max(3, 8 - (g.y - s.y) * .04), 1.7); c.fill(); c.globalAlpha = 1; } him(X(g.x), Y(g.y), -tip * Math.PI / 2, { drop: !rest && !g.ground && g.vy > 40, spin: g.spin + heat * 5, phi: g.phi + heat * t * 40 }); }
      if (inside) boss(t);
      for (const q of gates) A.gateFront(c, ...q);
    }
    // points climbing behind him
    for (const w of words) { if (w.t < 0) continue; if (w.u && dip <= 0) continue; const u = w.t, r0 = 30 * (1 - Math.exp(-u * 2.6)), y = w.u ? surf() + BED + w.y + 6 + r0 : Y(w.y) - r0 + (dip > 0 ? surf() - BY - 52 - cy : 0), a = Math.min(1, ((w.up ? 1.3 : .85) - u) * 6), k = u < .09 ? .6 + u / .09 * .6 : u < .16 ? 1.2 - (u - .09) / .07 * .2 : 1; text(w.s, w.gold ? Math.max(76, X(w.x)) : X(w.x), y, w.gold ? 30 : w.up ? 15 : 10, w.gold ? '#ffd23e' : w.up ? '#ff5a4d' : w.c || '#fff', { k, a, ec: w.up ? '#fff' : '#2b2138' }); }
    if (tally && dip <= 0) { const q = tally.t, u = tally.n / tally.of, done = tally.n === tally.of, px = 13 + 13 * u; text('+' + num(tally.sum), Math.max(px * 2.15 + 8, X(g.x) - 8), Y(g.y) - 44 - 14 * u, px, done ? '#ffd23e' : '#fff', { a: Math.min(1, (1.3 - q) * 4), k: 1 + Math.max(0, .1 - q) * (done ? 5 : 2) }); }
    c.restore();
    if (glow > 0) { c.globalAlpha = glow * .3; c.fillStyle = '#bffcff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (flash > 0) { c.globalAlpha = Math.min(.45, flash); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (wipe > 0 && runs > 1) { c.globalAlpha = wipe; c.fillStyle = '#fff4dc'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    const under = H > W ? 76 / K : 0, ey = Math.max(H * .13, under + 27); // under = below the level buttons
    if (!rest) {
      text(num(g.score), W / 2, 24, 27, gold > .5 ? '#ffd23e' : '#fff');
      if (gold > .02) { c.font = '27px Lalezar,"Arial Black",Impact,sans-serif'; text('x2', W / 2 + c.measureText(num(g.score)).width / 2 + 17, 24, 19, '#ff7fae', { a: Math.min(1, gold * 1.4), k: .7 + .3 * gold + .06 * Math.sin(t * 12) }); }
      if (on.heroes) { A.coin(c, 15, 24, 6, 0); text(num(mem.coins), 25, 25, 14 + 3 * Math.max(0, 1 - purseT * 5), '#ffd23e', { al: 'left' }); }
      if (sign2) { const q = sign2.t; text(sign2.s, W / 2, sign ? 150 : 88, 44, '#ffd23e', { a: Math.min(1, q * 10, (1.1 - q) * 5), k: q < .12 ? .5 + q / .12 * .7 : q < .22 ? 1.2 - (q - .12) * 2 : 1 }); }
      for (let i = 0; i < g.spare; i++) { const x = 14 + i * 12, y = g.lives ? 86 : 68; c.strokeStyle = '#2b2138'; c.lineWidth = 4.6; c.lineCap = c.lineJoin = 'round'; const v = () => { c.beginPath(); [0, 5].forEach(o => { c.moveTo(x - 4, y + o); c.lineTo(x, y - 4 + o); c.lineTo(x + 4, y + o); }); c.stroke(); }; v(); c.strokeStyle = '#ffd23e'; c.lineWidth = 2.2; v(); }
      // how far to the next gate
      const lv = g.level, G1 = Engine.GATES[lv - 1], near = !!g.wait, bw = 92, bx = W / 2 - bw / 2, u = near && g.boss ? 1 : Engine.progress(g);
      const bar = (w, h, col) => { c.strokeStyle = col; c.lineWidth = h; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, 44); c.lineTo(bx + w, 44); c.stroke(); };
      bar(bw, 8, '#2b2138'); bar(bw, 4.6, '#ffffff55'); if (u > .01) bar(bw * u, 4.6, near && Math.sin(t * 12) > 0 ? '#fff' : '#ffd23e'); text(String(lv), bx - 11, 45, 13, '#fff'); if (G1) text(String(lv + 1), bx + bw + 11, 45, 13, near ? '#ffd23e' : '#ffffffcc');
      if (sign) { const q = sign.t, a = Math.min(1, q * 8, (2 - q) * 4), z = sign.small ? .62 : q < .12 ? .5 + q / .12 * .7 : q < .22 ? 1.2 - (q - .12) * 2 : 1, y = sign.small ? 78 : 86; text('Level ' + sign.n, W / 2, y, 40, '#ffd23e', { a, k: z }); text(WORLDS[worldOf(sign.n)].name, W / 2, y + (sign.small ? 19 : 28), sign.small ? 13 : 19, '#fff', { a }); }
      for (let i = 0; i < g.lives; i++) { c.save(); c.translate(14 + i * 12, 68); c.scale(.38, .38); c.fillStyle = '#c9314f'; c.strokeStyle = '#2b2138'; c.lineWidth = 3.4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-14, 8); c.lineTo(-10, -13); c.lineTo(10, -13); c.lineTo(14, 8); c.closePath(); c.stroke(); c.fill(); c.strokeStyle = '#f2a11f'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -13); c.quadraticCurveTo(14, -18, 15, -4); c.stroke(); c.restore(); }
    } else if (!g.runs) { text('TOP', W / 2, H * .15, 56, '#fff'); text('POP', W / 2, H * .15 + 45, 64, '#ffd23e'); if (on.daily) text(dayName(), W / 2, H * .15 + 88, 18, '#ffd23e'); if (g.best) text((on.daily ? "Today's best " : 'Best ') + num(g.best), W / 2, H * .15 + (on.daily ? 108 : 86), 16, '#fff'); }
    else { const a = Math.min(1, Math.max(0, (g.restT - .3) * 6)); text(num(g.last), W / 2, ey, 50, '#fff', { a, k: .85 + .15 * a }); text(g.from > 1 || g.nearRun ? 'Practice, not counted' : wasDaily ? (nb ? 'Best today' : "Today's best " + num(mem.day.best)) : nb ? 'New best' : 'Best ' + num(mem.best), W / 2, ey + 34, 18, nb ? '#ffd23e' : '#fff', { a }); const G1 = Engine.GATES[g.level - 1]; text((g.lastChain > 1 ? g.lastChain + ' in a row, level ' : 'Level ') + g.level, W / 2, ey + 56, 15, '#fff', { a });
      text(g.wait ? 'The gate was right there' : G1 && Engine.left(g) > 0 ? num(Engine.left(g)) + ' short of the next gate' : G1 ? 'The gate was close' : 'The last level', W / 2, ey + 76, 13, '#ffd23e', { a }); if (wasDaily) text('Daily run, ' + dayName(ran) + (mem.day.days > 1 ? ', ' + mem.day.days + ' days in a row' : ''), W / 2, ey + 95, 13, '#fff', { a }); }
  }
  let last = 0, acc = 0;
  function tick(dt) { acc += dt; const h = 1 / 120; while (acc >= h) { Engine.step(g, h); if (on.missions && g.fever && g.mode === 'run') cheer(Missions.count(M, 'hot', h)); acc -= h; flush(); } S.frame(g); look(dt); }
  function between() { if (on.daily && g.mode === 'rest' && idOf(clock()) !== today) ready(); const over = g.mode === 'rest' && g.runs > 0 && g.restT > .5; picksOn = over; const hide = !over || on.daily; if (picks.hidden !== hide) picks.hidden = hide; const o2 = g.mode === 'rest' && (!g.runs || g.restT > .5); if (o2 !== footOn) { foot.hidden = !(footOn = o2); shopText(); } if (g.mode !== 'rest') wasDaily = on.daily; }
  function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0) * SLOW; last = now; tick(dt); draw(); drawShop(g.t); between(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { S.sleep(); if (mem) keep(); pid = null; if (g) g.held = false; } });
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => mem);
  try { document.fonts.load('40px Lalezar', 'TOP 0123'); } catch (e) {}
  const go = d => { d = d || {}; g = Engine.make(); load(d.missions ? d : saved); (q.get('on') || '').split(',').forEach(r => { if (r in on || r === 'boss' || r === 'sea') turn(r, true); }); ready(); show(); g.view = W; g.from = Math.max(1, Math.min(9, +q.get('level') || 1)); if (g.from > 1) Engine.reset(g); mark(); if (q.get('hold') !== '1') requestAnimationFrame(frame); };
  hot && hot.ready ? hot.ready(go) : go(hot && hot.data);
  window.__game = { get g() { return g; }, get mem() { return mem; }, on, ready, tick, draw, flush, get cam() { return camX; } };
})();
