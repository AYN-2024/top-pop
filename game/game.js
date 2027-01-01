// The view for the row: camera, clouds, climbing scores, the worlds and the gates between them, the boss, the sea, and the thumb that steers him.
(function () {
  const cv = document.getElementById('c'), c = cv.getContext('2d'), TAU = Math.PI * 2, A = window.Art, S = window.Sound, T = Engine.T;
  const q = new URLSearchParams(''), SLOW = +q.get('slow') || 1, PULL = (q.get('fall') || '').split(',').map(Number), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (q.get('sea')) Engine.SEA.from = +q.get('sea') || 0;   // ?sea=2: to try the sea again, from that level on
  if (PULL[0] >= 0 && PULL[1] >= 0 && PULL.length === 2) Object.assign(Engine.DIVE, { one: 1 + PULL[0] / 100, two: 1 + PULL[1] / 100 });   // ?fall=10,30: to try other numbers, in percent
  let WORLDS = A.WORLDS, worldOf = l => (l - 1) % WORLDS.length; // three worlds; levels 4 to 9 go round them again
  const dress = v => { WORLDS = v ? Coast.WORLDS : A.WORLDS; worldOf = v ? Coast.moodOf : l => (l - 1) % A.WORLDS.length; }; dress(true);   // the coast or the first look
  let W = 232, H = 500, K = 1, dpr = 1, HX = 70, BY = 320, pats = {}, g, runs = 0;
  // The lens: how much of the world fits on the screen. The world is drawn in a wider frame, so the coast fills it to the edges by itself and everything stays sharp. The numbers at the top are drawn at lens(1).
  //   How wide it should be is worked out in Engine.view. zo = where it is now, 1 is the usual size.
  let W0 = W, H0 = H, K0 = K, BY0 = BY, zo = 1; const lens = z => { W = W0 / z; H = H0 / z; K = K0 * z; BY = BY0 / z; };
  // The new rules' camera: one value, cam, 0 at the first step and 1 at top speed, moves his place and the lens together. 1 is the view as it was tuned at top speed; 0 is closer, with him further to the right.
  const CAM = { from: 1.15, close: 1.07, boss: .78, up: 2.2, down: 1.5 }; let cam = 0, mo = 0, kept = null;
  // The heights (on.sky): the picture opens as he climbs, so that he and the ground he comes down on are both in it, and closes again as he falls. Higher than that it goes up with him, and comes down ahead of him.
  //   head, foot = how far down the screen he and the ground may be. least = the widest it opens. lead = in a long fall he is this much higher up, so more of what is under him is seen. open, shut = how fast. fast = from this speed on the picture stays wider, by at most this share, so much for each step of speed.
  // While the streak lasts the lens holds still: it opens for the leaps of this streak (ever a little more as they grow), stays open for `hold` seconds after the last one that needed it, and then closes by `slow` a second. The ground lets go of it. The seconds are the player's, however fast the game runs.
  //   floor = the widest it gets, all in all, on a tall and on a wide screen; higher than that the picture goes up with him. calm = from which speed on, and over how much more, the picture stops nodding with every leap and only moves when he or the ground would leave it. more = how much wider it may open for a flight of birds than for a plain leap; the rest of that height the picture goes up with him. top = how near the upper edge he may come then, low = where the ground may go.
  const AIR = { head: .24, lead: .1, foot: .9, floor: [.42, .36], more: .75, open: 3.2, shut: 1.6, hold: 2.5, slow: .15, fast: [2.4, .6, .17], calm: [1.3, .9], top: .13, low: .93 }; let held = 0; let fastZ = 1, wideAir = 1, baseZ = 1; const least = () => AIR.floor[H0 < 300 ? 1 : 0];
  const airy = () => neat() && on.sky;
  const zk = () => airy() ? 1 + (Math.max(1, baseZ / zo) - 1) * .5 : 1;   // the wider the picture, the further left he stands in it, so more of what comes is seen
  const spot = u => { const a = HX * CAM.from, b = HX - Math.min(W0 * .184, (HX - W0 * .09 - 7) * .92); return (a + (b - a) * u) / W0 * W; }, close = u => 1 + (CAM.close - 1) * (1 - u);
  let saved = {}; try { saved = JSON.parse(localStorage.getItem('bolbol.v1') || '{}') || {}; } catch (e) {}
  const MOST = 2.6e6;   // the most points a big screen is drawn with: more than that and the graphics of a plain laptop fall behind
  function size() { lens(1);
    const w = innerWidth, h = innerHeight, tall = h >= w; let cw = w;
    if (tall) { K = w / 232; H = h / K; if (H < 330) { K = h / 330; H = 330; } W = w / K; } else { H = 262; K = h / H; W = Math.min(w / K, 560); cw = W * K; }
    dpr = Math.min(window.Shell && window.Shell.sharp ? 4 : 2, devicePixelRatio || 1); if (!tall && w > 1000) dpr = Math.min(dpr, Math.max(1, Math.sqrt(MOST / (cw * h)))); HX = Math.min(W * .33, 116); BY = tall ? H * .64 : H * .74;
    cv.style.width = cw + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(cw * dpr); cv.height = Math.round(h * dpr);
    pats = {}; W0 = W; H0 = H; K0 = K; BY0 = BY; if (g) g.view = W * 1.27; lens(zo); }
  const pattern = kind => pats[kind] = pats[kind] || c.createPattern(A[kind](K0 * dpr), 'repeat');
  size(); addEventListener('resize', size);

  const P = [], words = []; let gold = 0, shake = 0, sx = 1, sy = 1, vx = 0, vy = 0, lean = 0, mill = 0, air = 0, bloom = null, sign = null, party = [], flash = 0, punch = 0, cy = 0, zoom = 1, practice = false, quake = 0, waveT = 0, hotT = 0, shown = 0, showT = 9, leafT = 0, fly = null, rage = 0, ouch = 0, lost = 9, nb = false, wipe = 0, dust = 0, drift = 0, stop = 0, wound = 0, lit = false, fling = 0, kick = 0, slump = 0; const ghost = [];   // kick = the push of a clean wave, slump = the speed just lost, ghost = where he was, for the trail. stop = the picture holds its breath, wound = how far this row has wound him up, fling = the launch from the last fish
  const rnd = (a, b) => a + Math.random() * (b - a), add = o => { if (P.length < 340) P.push(Object.assign({ t: 0, vx: 0, vy: 0, g: 0, d: 0, u: g.under }, o)); };   // u: it belongs to the world under the water, where up is down
  const squash = (x, y) => { sx = x; sy = y; vx = vy = 0; }, buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

  // One pop: a white cloud stays where he was, four stars leave on the diagonals, the points climb. Nothing stops.
  // soft = in an open speed run the shaking, the flashes and the held breath get smaller with speed, because there are more of them in every second
  const soft = () => on.open ? Math.min(1, 2 / g.rate) : 1;
  function cloud(x, y, col, n) {
    const F = A.FISH[col];
    if (on.open && g.rate > 2.5) { add({ k: 'burst', x, y, life: .07, r: 15, rot: rnd(0, 1), c: '#fff' }); for (const d of [-4, 4]) add({ k: 'puff', x: x + d, y, vx: d * 6, vy: rnd(0, 26), d: 9, life: rnd(.22, .32), r: 7.4, c: '#ffffff' }); add({ k: 'star', x, y, vx: rnd(-110, 40), vy: rnd(30, 110), d: 2.6, life: .3, r: 4.4, vr: 9, rot: 0, c: '#ffe95c' }); for (let i = 0; i < 2; i++) add({ k: 'bit', x, y, vx: rnd(-140, 60), vy: rnd(40, 150), g: -430, d: 1, life: rnd(.3, .5), r: rnd(1.4, 2.2), rot: rnd(0, 6), vr: 9, c: F[i] }); return; }   // many a second: small, so that nothing covers the next row
    if (neat()) { // no wider than the fish itself and blown back and up, so each pop is seen on its own and the next fish stays clear
      add({ k: 'burst', x, y, life: .06, r: 10.5, rot: rnd(0, 1), c: '#fff' }); for (const [dx, dy, r] of [[-1, 0, 6.4], [-5, 3, 4.6], [3, 4, 4.2]]) add({ k: 'puff', x: x + dx, y: y + dy, vx: dx * 6 - 14, vy: dy * 7 + 8, d: 9, life: rnd(.2, .27), r, c: '#ffffff' });
      for (let i = 0; i < 3; i++) { const a = rnd(1.5, 2.8), v = rnd(60, 130); add({ k: 'bit', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -430, d: 1, life: rnd(.3, .5), r: rnd(1.1, 2), rot: rnd(0, 6), vr: rnd(-14, 14), c: F[i % 2] }); } return; }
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
  let dip = 0, roll = 0, hop = 0, glow = 0, bub = 0, link = 152, cyP = 0, pastLevel = 1; const digs = [];
  const bubbles = (x, y, n, w = 16) => { for (let i = 0; i < n; i++) add({ k: 'bubble', u: true, x: x + rnd(-w, w), y: y + rnd(-6, 30), vx: rnd(-14, 26), vy: rnd(-70, -14), d: .5, life: rnd(.5, 1.3), r: rnd(1.2, 4.6), ph: rnd(0, 6) }); };
  // The boss. heat = how far he is into full speed, tip = how far he has tipped over to drill, stomp = the next step the boss takes, wob = the boss after a knock, doors = how far the gate has swung open.
  let eightT = 9, taps = { perfect: 0, all: 0 };   // eightT = since the last perfect eight, taps = how the leaps of this run were timed
  let halo = 0, heat = 0, tip = 0, stomp = 0, bossY = 0, wob = 0, doors = 0, hx = HX, front = 0, owe = 0, tally = null, full = 9, nbS = false, reels = null; const flies = [];
  function planks(x, y) { for (let i = 0; i < 14; i++) add({ k: 'plank', x: x + rnd(-22, 22), y: y + rnd(12, 120), vx: rnd(90, 340), vy: rnd(-20, 260), g: -520, d: .5, life: rnd(.8, 1.3), r: rnd(5, 11), rot: rnd(0, 6), vr: rnd(-14, 14), c: PAPER[i % 4] }); }
  // Through to the other side: the camera there starts at the ground, and the two pictures are laid so that he stays where he is.
  function through(e) { link = cy - e.y - g.y; cyP = cy; pastLevel = e.how === 'drill' || e.how === 'edge' ? g.level - 1 : g.level; cy = 0; roll = Math.PI; dip = g.under ? 0 : 1; }
  // A huge jump that lands on a fish. apex = the highest he has been since he last touched anything. SMACK.from = a fall that is not special yet, SMACK.full = the biggest there is to show. e.fell is 0 to 1 between them.
  //   The fish of the group jump with fright, dust runs out along the ground, and from `party` on paper shoots up over the fish and flies along with him. Nothing stops for it: the fall goes on as speed (PUSH in engine.js), and his trail grows with it.
  const SMACK = { from: 210, full: 1100, party: .6 }; let apex = 0, fright = 0;   // fright = the fish jump, without turning the whole picture, which is slow to draw
  function fell(e) { if (e.k === 'pop' && !e.shock && !e.tossed && airy()) { const d = apex - e.y; if (d > SMACK.from) e.fell = Math.min(1, .08 + .92 * Math.sqrt((d - SMACK.from) / (SMACK.full - SMACK.from))); } if (e.k === 'pop' || e.k === 'bird' || e.k === 'land' || e.k === 'go') apex = g.y; }
  function smack(e) { const u = e.fell, y = e.y - 9; kick = Math.max(kick, u); squash(1.2 + .45 * u, .8 - .34 * u); punch = Math.max(punch, 1 + .9 * u); flash = Math.max(flash, (calm ? .06 : .2) * u); fright = Math.max(fright, .3 + .5 * u); if (!calm) shake = Math.max(shake, 1 + 4.5 * u); buzz([Math.round(20 + 70 * u), 25, Math.round(15 + 45 * u)]);
    add({ k: 'burst', x: e.x, y: e.y, life: .07 + .07 * u, r: 16 + 46 * u, rot: .2, c: '#fff' }); add({ k: 'ring', x: e.x, y: e.y, life: .3 + .25 * u, r: 40 + 110 * u, w: 4 + 8 * u, c: '#fff' });
    for (let i = 0, n = Math.round((calm ? 4 : 12) * (.4 + u)); i < n; i++) { const d = i % 2 ? 1 : -1, v = (90 + 260 * u) * rnd(.35, 1); add({ k: 'puff', x: e.x + d * 8, y, vx: d * v, vy: rnd(6, 26 + 50 * u), d: 3, life: rnd(.3, .45 + .25 * u), r: rnd(2.5, 4 + 4 * u), c: '#fff4dc' }); }
    if (u > SMACK.party) for (let i = 0, n = Math.round((calm ? 10 : 64) * u); i < n; i++) add({ k: 'paper', x: e.x + rnd(-26, 30), y: e.y + 14, vx: T.gap * 120 / Engine.beat(g) * g.rate * rnd(.95, 1.35), vy: rnd(200, 330 + 170 * u), g: -250, d: .45, life: rnd(1, 1.7), r: rnd(2.4, 4.2), rot: rnd(0, 6), vr: rnd(-9, 9), c: PAPER[i % 5] }); }
  function onEvent(e) {
    fell(e); S.event(e); told(e);
    if (e.k === 'dive') {
      through(e); hop = -28; glow = 1; flash = .22; squash(.7, 1.36); buzz([30, 30, 14, 30, 14]); if (!calm) shake = 2.4;
      drops(e.x, 20); bubbles(e.x, 0, 26, 20); for (const [r, w] of [[44, 6], [92, 5]]) add({ k: 'ring', x: e.x + 6, y: 6, life: .55, r, w, c: '#eafcff' }); bloom = null; party = [];
    } else if (e.k === 'bore') { flash = .2; squash(.6, 1.5); buzz([30, 20, 30, 20, 30, 20, 90]); }
    else if (e.k === 'lift') { const big = e.how === 'drill'; flash = big ? .25 : .1; squash(.6, 1.5); buzz(big ? [40, 20, 40, 20, 90] : [20, 20, 50]); if (!calm) shake = big ? 4 : 1.6; bubbles(e.x, e.y, calm ? 14 : big ? 60 : 26, big ? 60 : 24); add({ k: 'ring', x: e.x, y: e.y + 4, life: .45, r: big ? 110 : 60, w: 8, c: '#eafcff' }); }
    else if (e.k === 'dig' && g.under) { flash = .25; if (!calm) shake = 3; buzz([60, 20, 60]); for (const [r, w] of [[60, 9], [110, 6]]) add({ k: 'ring', x: e.x, y: 4, life: .45, r, w, c: '#ffffff' }); for (let i = 0; i < (calm ? 6 : 18); i++) add({ k: 'puff', x: e.x + rnd(-16, 16), y: rnd(2, 12), vx: rnd(-150, 150), vy: rnd(0, 50), d: 4, life: rnd(.3, .6), r: rnd(3, 7), c: '#ffffff' }); }
    else if (e.k === 'dig') { digs.length = 0; digs.push({ x: e.x + 4, y: e.y, u: g.under, wide: e.crack ? 34 : 17 }); if (e.crack) for (let i = 0; i < 9; i++) add({ k: 'plank', x: e.x + rnd(-34, 40), y: e.y - rnd(0, 10), vx: rnd(-60, 90), vy: rnd(-30, 120), g: -620, d: .4, life: rnd(.5, .9), r: rnd(5, 11), rot: rnd(0, 6), vr: rnd(-8, 8), c: ['#0f4a4f', '#ffc53d', '#17383f'][i % 3] }); quake = calm ? 0 : .8; if (!calm) shake = 5; flash = .25; buzz([90, 20, 90]); for (const [r, w, c] of [[60, 9, '#fff'], [110, 8, '#ffd23e']]) add({ k: 'ring', x: e.x, y: e.y + 4, life: .45, r, w, c }); for (let i = 0; i < (calm ? 8 : 26); i++) { const a = rnd(.3, 2.84), v = rnd(110, 330); add({ k: i % 3 ? 'bit' : 'puff', x: e.x + rnd(-12, 12), y: e.y + 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -560, d: 1, life: rnd(.4, .9), r: rnd(2.4, 6), rot: rnd(0, 6), vr: rnd(-12, 12), c: i % 3 ? ['#c79a63', '#ffc53d', '#7a5638'][i % 3] : '#fff4dc' }); } }
    else if (e.k === 'out') { through(e); hop = 28; glow = 1; flash = .2; squash(.6, 1.46); if (!calm) shake = 2.4; drops(e.x, e.fell ? 18 : 34); add({ k: 'ring', x: e.x, y: -50, life: .5, r: 80, w: 7, c: '#fff' }); if (!e.fell) { drops(e.x, 14); paper(e.x, -46, calm ? 6 : 22, 1.7); } }
    else if (e.k === 'charge') { flash = .12; buzz([12, 18, 12, 18, 30]); if (!neat()) for (const [r, w, c] of [[46, 7, '#ffd23e'], [84, 5, '#ff7a3c']]) add({ k: 'ring', x: g.x, y: g.y + 12, life: .4, r, w, c }); }
    else if (e.k === 'drill') { tally = null; flash = .2; buzz([20, 14, 20, 14, 20, 14, 20, 14, 60]); add({ k: 'ring', x: e.x, y: e.y, life: .3, r: 60, w: 9, c: '#fff' }); }
    else if (e.k === 'burst') {
      const B = g.boss; if (neat() && on.moment) { stop = MOMENT.hold; mo = MOMENT.last + MOMENT.back; } punch = 1.7; shown = e.n; showT = 0; flash = mo ? .16 : .4; if (!calm) shake = 5; buzz([60, 30, 120]); tally = null;
      add({ k: 'burst', x: e.x, y: e.y, life: .1, r: 92, rot: .3, c: '#fff' }); for (const [r, w, c] of neat() ? [[90, 14, '#fff'], [150, 10, '#ff4a5c']] : [[90, 14, '#ffd23e'], [150, 10, '#fff'], [215, 8, '#ff7fae']]) add({ k: 'ring', x: e.x, y: e.y, life: .7, r, w, c });
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9; add({ k: 'puff', x: e.x + Math.cos(a) * 30, y: e.y + Math.sin(a) * 30, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, d: 5, life: rnd(.4, .6), r: rnd(14, 22), c: '#fff' }); }
      if (!neat()) for (let i = 0; i < 16; i++) { const a = i * TAU / 16; add({ k: 'star', x: e.x, y: e.y, vx: Math.cos(a) * 260 + 80, vy: Math.sin(a) * 230, g: -90, d: 1.8, life: .9, r: 7, vr: 7, rot: a, c: i % 2 ? '#ffd23e' : '#fff' }); }
      for (let i = 0; i < 4; i++) add({ k: 'skin', big: 1 + i % 2 * .5, x: e.x, y: e.y, a: .5 + i * .8, w: (i % 2 ? 1 : -1) * rnd(3, 6), v: rnd(130, 210), life: 1.1, col: 4 });
      if (!(neat() && on.moment)) { if (!e.side) planks(g.wait ? g.wait.x : e.x + 90, B.y); paper(e.x, e.y, calm ? 8 : 34, 1.3); } words.push({ s: '+' + num(e.pts), x: e.x + 8, y: e.y + 48, t: 0, gold: true });
      if (!calm && !neat()) party = [.12, .4, .7].map((at, i) => ({ at, dx: [60, 120, 30][i], dy: [190, 160, 220][i], c: ['#ffd23e', '#ff7fae', '#4fd1b0'][i] }));
    } else if (e.k === 'bonk') { wob = 1; ouch = 1; showT = 9; if (e.life) lost = 0; tally = null; squash(.45, 1.5); if (!calm) { shake = 7; quake = .5; } buzz([140, 40, 60]); add({ k: 'burst', x: e.x, y: e.y, life: .14, r: 62, rot: .2, c: '#fff' }); for (const [r, w, c] of [[52, 8, '#fff'], [96, 8, '#ff4a3d']]) add({ k: 'ring', x: e.x, y: e.y, life: .4, r, w, c }); for (let i = 0; i < 6; i++) add({ k: 'star', x: e.x, y: e.y, vx: rnd(-150, 20), vy: rnd(-40, 150), g: -200, d: 1, life: .55, r: 4.4, vr: 8, rot: 0, c: '#ffe95c' }); }
    if (e.k === 'bird') { squash(1.34, .68); buzz(14); for (let i = 0; i < 3; i++) add({ k: 'leaf', x: e.x + rnd(-8, 8), y: e.y + 8, vx: rnd(-50, 30), vy: rnd(10, 60), g: -90, d: 2, life: rnd(.5, .8), r: rnd(1.6, 2.4), rot: rnd(0, 6), vr: rnd(-4, 4), ph: i, c: '#fff' }); }
    if (e.k === 'hurt') { // a landing on the gate boss: everything stops for a blink, he cracks, and BolBol is thrown up
      wob = 1; stop = Math.max(stop, .08); squash(1.6, .5); flash = .16; punch = 1.3; if (!calm) { shake = 5; quake = .35; } buzz([40, 20, 70]); shown = e.n; showT = 0;
      for (const [r, w, col] of [[64, 11, '#fff'], [112, 9, '#ff4a5c'], ...(neat() ? [] : [[160, 6, '#ffd23e']])]) add({ k: 'ring', x: e.x, y: e.y, life: .5, r, w, c: col }); add({ k: 'burst', x: e.x, y: e.y, life: .12, r: 58, rot: .3, c: '#fff' });
      for (let i = 0; i < 8 + 6 * e.hits; i++) { const a = rnd(.1, 3), v = rnd(90, 240); add({ k: 'bit', x: e.x + rnd(-20, 20), y: e.y - 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -430, d: 1, life: rnd(.4, .75), r: rnd(2.4, 4.6), rot: rnd(0, 6), vr: rnd(-14, 14), c: ['#8f6bff', '#5a35c9', '#2a1467'][i % 3] }); }
      words.push({ s: '+' + num(e.pts), x: e.x + 8, y: e.y + 34, t: 0, gold: true });
    }
    if (e.k === 'fat') { // the mini boss: one fat pop. Everything stops for a blink, then he is thrown on
      stop = calm ? 0 : .1; punch = 1.8; shown = e.n; showT = 0; flash = .3; fling = neat() ? 0 : 1; squash(1.6, .5); if (!calm) { shake = 4.6; quake = Math.max(quake, .35); } buzz([40, 20, 90]);
      add({ k: 'burst', x: e.x, y: e.y, life: .13, r: 66, rot: .3, c: '#fff' }); for (const [r, w, col] of [[56, 11, '#fff'], [98, 9, '#ff4a5c'], ...(neat() ? [] : [[146, 6, '#ffd23e']])]) add({ k: 'ring', x: e.x, y: e.y, life: .55, r, w, c: col });
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; add({ k: 'puff', x: e.x + Math.cos(a) * 16, y: e.y + Math.sin(a) * 14, vx: Math.cos(a) * 95, vy: Math.sin(a) * 85, d: 5, life: rnd(.35, .5), r: rnd(9, 15), c: '#fff' }); }
      for (let i = 0; i < (neat() ? 0 : calm ? 6 : 14); i++) { const a = i * TAU / 14; add({ k: 'star', x: e.x, y: e.y, vx: Math.cos(a) * 200 + 60, vy: Math.sin(a) * 190, g: -120, d: 2, life: .75, r: 5.6, vr: 7, rot: a, c: i % 2 ? '#ffd23e' : '#fff' }); } for (let i = 0; i < 12; i++) { const a = rnd(.2, 2.9), v = rnd(90, 240); add({ k: 'bit', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -430, d: 1, life: rnd(.4, .8), r: rnd(2, 4), rot: rnd(0, 6), vr: rnd(-14, 14), c: ['#38a9f0', '#ff4a5c', '#fff'][i % 3] }); }
      words.push({ s: '+' + num(e.pts), x: e.x, y: e.y + 34, t: 0, up: true });
    } else if (e.k === 'ram') { ouch = 1; showT = 9; lost = 0; squash(.5, 1.45); if (!calm) { shake = 6; quake = .4; } buzz([120, 40, 50]); add({ k: 'burst', x: g.x + 8, y: g.y + 12, life: .14, r: 48, rot: .2, c: '#fff' }); for (const [r, w, col] of [[44, 7, '#fff'], [80, 7, '#ff4a3d']]) add({ k: 'ring', x: g.x + 8, y: g.y + 12, life: .4, r, w, c: col }); }
    if (e.k === 'mile') { sign2 = { t: 0, s: 'x' + e.n }; bloom = { t: 0, from: e.n - 1, x: e.x + 60, y: e.y + 30 }; punch = 1; buzz([18, 30, 18]); S.event({ k: 'mission' }); if (e.n < 5) paper(e.x + 40, e.y + 20, calm ? 4 : 14, 1); }   // a whole step faster: the coast changes its mood
    if (e.k === 'gate') {
      if (!e.side) bloom = { t: 0, from: e.level - 1, x: e.x, y: e.y + 60 }; if (neat()) banner('Level ' + e.level, WORLDS[worldOf(e.level)].name); else sign = { t: 0, n: e.level }; if (!e.hit) { flash = .16; punch = 1; buzz([18, 40, 18, 40, 45]);
      if (neat() && on.moment && g.boss && g.boss.st === 'burst') for (let i = 0; i < (calm ? 12 : 60); i++) { const up = i % 2; add({ k: 'paper', x: e.x + rnd(-20, up ? 30 : 150), y: e.y + (up ? rnd(10, 90) : rnd(110, 210)), vx: g.v * g.rate * rnd(.7, 1.25), vy: up ? rnd(60, 190) : rnd(-20, 60), g: -150, d: .5, life: rnd(1, 1.7), r: rnd(2.2, 3.8), rot: rnd(0, 6), vr: rnd(-9, 9), c: PAPER[i % 5] }); }   // through the gate of a beaten boss: this is where it is celebrated
      if (!e.side && !neat()) { paper(e.x + A.GX, e.y + A.GH, calm ? 8 : 24, .7); paper(e.x - A.GX, e.y + A.GH, calm ? 8 : 24, .7); }
      if (!calm && !neat()) party = [.05, .32, .59].map((at, i) => ({ at, dx: [70, 10, 120][i], dy: [150, 205, 190][i], c: ['#ffd23e', '#ff7fae', '#4fd1b0'][i] })); }
    } else if (e.k === 'charged') { buzz([12, 25, 12, 25, 30]); flash = .12; add({ k: 'ring', x: g.x, y: g.y + 12, life: .45, r: 62, w: 6, c: '#ff8a1f' }); add({ k: 'ring', x: g.x, y: g.y + 12, life: .3, r: 36, w: 5, c: '#ffe95c' }); if (!calm) for (let i = 0; i < 12; i++) { const a = i * TAU / 12; add({ k: 'star', x: g.x, y: g.y + 12, vx: Math.cos(a) * 130 + 80, vy: Math.sin(a) * 130, d: 2.6, life: .55, r: 4, vr: 7, rot: a, c: i % 2 ? '#ff8a1f' : '#ffe95c' }); }
    } else if (e.k === 'slam') { squash(.62, 1.42); buzz(20); add({ k: 'ring', x: e.x, y: e.y + 12, life: .3, r: 44, w: 5, c: '#ff8a1f' });
    } else if (e.k === 'boom') { // the whole world shakes: the picture, the fish that are still standing, and the phone
      quake = 1; flash = calm ? .1 : .3; squash(1.55, .55); buzz([110, 35, 80, 35, 55, 35, 30]); shown = 0;
      add({ k: 'ring', x: e.x, y: e.y + 3, life: .6, r: 150, w: 10, c: '#fff3b0' }); add({ k: 'ring', x: e.x, y: e.y + 3, life: .4, r: 86, w: 8, c: '#ff8a1f' }); add({ k: 'burst', x: e.x, y: e.y + 8, life: .1, r: 40, rot: .3, c: '#fff' });
      for (let i = 0; i < (calm ? 8 : 26); i++) { const a = rnd(.15, 2.99), v = rnd(90, 260); add({ k: i % 3 ? 'puff' : 'bit', x: e.x + rnd(-10, 10), y: e.y + 3, vx: Math.cos(a) * v + 50, vy: Math.sin(a) * v, g: i % 3 ? -120 : -480, d: 3, life: rnd(.35, .75), r: rnd(2.5, 6), rot: rnd(0, 6), vr: rnd(-12, 12), c: i % 3 ? '#fff4dc' : '#8a5a34' }); }
    } else if (e.k === 'crack') { add({ k: 'burst', x: e.x, y: e.y, life: .08, r: 17, rot: 0, c: '#fff' }); for (let i = 0; i < 10; i++) { const a = rnd(.2, 2.9), v = rnd(70, 190); add({ k: 'bit', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -430, d: 1, life: rnd(.35, .6), r: rnd(1.6, 3), rot: rnd(0, 6), vr: rnd(-14, 14), c: i % 2 ? '#4a3a78' : '#241a3c' }); }
    } else if (e.k === 'pop') {
      cloud(e.x, e.y, e.c, e.n); if (e.tossed && !neat()) add({ k: 'ring', x: e.x, y: e.y, life: .3, r: 26, w: 5, c: '#ffd23e' }); shown = e.n; showT = 0; punch = 1; if (neat() && !e.shock && !e.edge && !e.ripe) { wound = 0; lit = false; fling = 0; squash(1.2, .8); buzz(11); } else if (!e.shock) { const b = e.build || 0; wound = b; lit = !!e.ripe; fling = 0; squash(1.16 + .2 * b, .84 - .2 * b); if (!calm) shake = (Math.min(1.7, .5 + e.n * .13) + 1.1 * b) * soft(); if (!on.open || g.rate < 2 || e.edge) buzz(e.up ? 45 : 11 + Math.round(15 * b)); if (b > .3) { add({ k: 'ring', x: e.x, y: e.y, life: .16 + .1 * b, r: 16 + 26 * b, w: 2 + 4 * b, c: b > .8 ? '#ffd23e' : '#fff' }); for (let i = 0; i < 5 * b; i++) add({ k: 'spark', x: e.x, y: e.y - 6, vx: rnd(-190, 60), vy: rnd(30, 190), g: -420, life: rnd(.16, .34), c: '#ffe08a' }); }
        if (e.edge && !e.big) { squash(1.42, .58); flash = Math.max(flash, .07); } } if (g.under) bubbles(e.x, e.y, 3, 7);
      if (e.big) { // one total that grows on his heels, not 64 small words
        tally = { sum: e.sum, n: e.big, of: e.of, t: 0 }; if (!calm) shake = Math.min(2.6, .6 + e.big * .03); if (e.big % 8 === 0) add({ k: 'ring', x: e.x, y: e.y, life: .3, r: 30 + e.big * .6, w: 5, c: '#fff' });
        if (e.big === e.of && !e.boss) { flash = .2; punch = 1.4; buzz([30, 30, 60]); for (const [r, w, c] of [[70, 9, '#ffd23e'], [120, 7, '#fff']]) add({ k: 'ring', x: e.x, y: e.y, life: .6, r, w, c }); paper(e.x, e.y + 10, calm ? 8 : 28, 1.2); }
      } else if (!on.open && !on.craft) words.push({ s: e.up ? '1UP' : String(e.pts), x: e.x, y: e.y + 24, t: 0, up: e.up });
      if (e.up) { flash = .14; add({ k: 'ring', x: e.x, y: e.y, life: .55, r: 88, w: 6, c: '#fff3b0' }); add({ k: 'ring', x: e.x, y: e.y, life: .4, r: 56, w: 5, c: '#fff' }); }
      if (e.fell) smack(e);
      if (e.last) { const d = -1; add({ k: 'skin', x: e.x, y: e.y, a: 2.2, w: d * rnd(6, 9), v: 150, life: .9, col: e.c }); }
    } else if (e.k === 'ripe') { // the big leap is ready: he lights up, and stays lit until he leaps
      squash(1.4, .6); flash = Math.max(flash, .1); punch = 1.3; buzz([14, 18, 34]); if (!neat()) for (const [r, w, col] of [[30, 6, '#fff'], [54, 6, '#ffd23e']]) add({ k: 'ring', x: g.x, y: g.y + 12, life: .32, r, w, c: col });
      if (!calm && !neat()) for (let i = 0; i < 8; i++) { const a = i * TAU / 8; add({ k: 'star', x: g.x, y: g.y + 12, vx: Math.cos(a) * 120 + 60, vy: Math.sin(a) * 120, d: 3, life: .4, r: 4, vr: 8, rot: a, c: '#ffe95c' }); }
    } else if (e.k === 'eight') { // all eight and a perfect leap: it is celebrated up in the sky, behind everything he has to see
      eightT = 0; punch = 1.8; buzz([20, 30, 20, 30, 70]);
    } else if (e.k === 'called') buzz([10, 20, 10]);
    else if (e.k === 'fill') { full = 0; banner('Extra life'); buzz([14, 20, 14, 20, 40]); }
    else if (e.k === 'jump' && e.q) { taps.all++; leapt(e); }
    else if (e.k === 'jump') { squash(.72, 1.32); wound = 0;
      if (e.edge) { // the launch from the last fish: everything stops for a blink, then he is gone
        fling = 1; stop = calm ? 0 : .075 * soft(); squash(.46, 1.62); flash = .3 * soft(); punch = 1.6; if (!calm) shake = 4.2 * soft(); buzz([16, 26, 70]);
        add({ k: 'burst', x: e.x, y: e.y - 2, life: .13, r: 46, rot: .2, c: '#fff' }); for (const [r, w, col] of [[40, 8, '#fff'], [78, 8, '#ffd23e'], [122, 5, '#ff7fae']]) add({ k: 'ring', x: e.x, y: e.y, life: .5, r, w, c: col });
        for (let i = 0; i < (calm ? 6 : 16); i++) { const a = i * TAU / 16; add({ k: 'star', x: e.x, y: e.y, vx: Math.cos(a) * 190 + 40, vy: Math.sin(a) * 150, g: -120, d: 2, life: .7, r: 5.4, vr: 8, rot: a, c: i % 2 ? '#ffd23e' : '#fff' }); }
        for (let i = 0; i < 8; i++) add({ k: 'puff', x: e.x + rnd(-6, 6), y: e.y - 2, vx: rnd(-130, 130), vy: rnd(-60, 10), d: 4, life: rnd(.3, .5), r: rnd(4, 9), c: '#fff' });
      } else if (e.off) { add({ k: 'ring', x: e.x, y: e.y, life: .26, r: 26, w: 4, c: '#fff' }); buzz(18); }
      if (e.air && neat()) { squash(.62, 1.42); buzz(16); add({ k: 'ring', x: e.x, y: e.y + 2, life: .28, r: 24, w: 5, c: '#fff' }); }   // the second jump
      else if (e.air) { squash(.62, 1.42); buzz(16); add({ k: 'ring', x: e.x, y: e.y + 2, life: .32, r: 30, w: 6, c: '#ffd23e' }); add({ k: 'ring', x: e.x, y: e.y + 2, life: .22, r: 17, w: 4, c: '#fff' }); for (let i = 0; i < 6; i++) add({ k: 'star', x: e.x + rnd(-5, 5), y: e.y, vx: rnd(-90, 90), vy: rnd(-130, -50), d: 3, life: .32, r: 3, vr: 8, rot: 0, c: '#ffe95c' }); }
      if (!neat() || !e.air) puffs(e.x, e.y, 5); }
    // the heroes' powers
    else if (e.k === 'freeze') { flash = Math.max(flash, .08); buzz([8, 14, 8]); add({ k: 'ring', x: e.x, y: e.y + 10, life: .45, r: 88, w: 7, c: '#c9f2ff' }); add({ k: 'ring', x: e.x, y: e.y + 10, life: .3, r: 46, w: 5, c: '#fff' }); for (let i = 0; i < (calm ? 5 : 16); i++) add({ k: 'bit', x: e.x + rnd(0, e.n * 19), y: e.y + rnd(4, 26), vx: rnd(-30, 60), vy: rnd(20, 120), g: -260, d: 1, life: rnd(.4, .8), r: rnd(1.4, 3), rot: rnd(0, 6), vr: rnd(-8, 8), c: i % 2 ? '#fff' : '#9fdcff' }); }
    else if (e.k === 'toss') { add({ k: 'fishy', x: e.x, y: e.y + 6, tx: 14, h: 62, x0: e.x, life: Engine.POWER.chef.up / g.rate, col: e.c }); if (!neat()) add({ k: 'ring', x: e.x, y: e.y + 4, life: .2, r: 20, w: 4, c: '#ff8a1f' }); }
    else if (e.k === 'hover') { if (!neat()) add({ k: 'ring', x: e.x, y: e.y + 10, life: .3, r: 34, w: 4, c: '#ffe08a' }); buzz(8); }
    else if (e.k === 'crater') { quake = Math.max(quake, calm ? 0 : .45); flash = Math.max(flash, .16); squash(1.5, .52); buzz([50, 20, 30]); for (const [r, w, col] of [[52, 9, '#fff3b0'], [92, 7, '#ff8a3c']]) add({ k: 'ring', x: e.x, y: e.y + 6, life: .45, r, w, c: col }); for (let i = 0; i < (calm ? 4 : 14); i++) { const a = rnd(.2, 2.9), v = rnd(90, 230); add({ k: i % 2 ? 'puff' : 'bit', x: e.x, y: e.y + 3, vx: Math.cos(a) * v + 40, vy: Math.sin(a) * v, g: -420, d: 2, life: rnd(.3, .6), r: rnd(2, 5), rot: rnd(0, 6), vr: rnd(-12, 12), c: i % 2 ? '#fff4dc' : '#ff8a3c' }); } }
    else if (e.k === 'perfect') words.push({ s: 'Perfect', x: e.x, y: e.y + 44, t: 0, c: '#ffe95c' });
    else if (e.k === 'fever') { sign2 = { t: 0, s: 'Fever' }; flash = .16; buzz([14, 30, 40]); add({ k: 'ring', x: e.x, y: e.y, life: .5, r: 90, w: 7, c: '#ffd23e' }); if (!calm) for (let i = 0; i < 14; i++) { const a = i * TAU / 14; add({ k: 'star', x: e.x, y: e.y, vx: Math.cos(a) * 150 + 60, vy: Math.sin(a) * 150, d: 2.4, life: .7, r: 4.5, vr: 7, rot: a, c: i % 2 ? '#ffd23e' : '#ff7fae' }); } }
    else if (e.k === 'prize') { buzz([20, 40, 20]); [num(e.pts), 'Extra jump', 'Extra life'].slice(0, e.tier).forEach((s, i) => words.push({ s: i ? s : '+' + s, x: e.x + 34, y: e.y + 40 + (e.tier - 1 - i) * 19, t: -i * .12, up: true })); add({ k: 'ring', x: e.x, y: e.y, life: .5, r: 70, w: 6, c: '#fff3b0' }); paper(e.x, e.y + 8, calm ? 5 : 8 * e.tier, .9); }
    // a clean wave at speed: he shoots forward, stretched, and the air opens behind him. Losing it: he sits down hard and the air is still
    else if (e.k === 'surge') { const K = g.curve === 'steady' ? .25 + .75 * e.pace : 1; squash(1 + .5 * K, 1 - .34 * K); kick = K; buzz([10, 14, 22]); if (!neat()) add({ k: 'ring', x: e.x - 6, y: e.y + 12, life: .3, r: 34 + 30 * e.pace, w: 5, c: '#fff' }); for (let i = 0; i < (neat() ? 0 : calm ? 2 : 5 + 6 * e.pace); i++) add({ k: 'spark', x: e.x - 10, y: e.y + rnd(0, 26), vx: -rnd(220, 480), vy: rnd(-24, 24), d: 1.5, life: rnd(.18, .36), c: i % 3 ? '#ffffff' : '#ffe08a' }); }
    else if (e.k === 'slow') { slump = e.was; squash(1.5, .6); if (!calm) shake = Math.max(shake, 1.2 + 2 * e.was); buzz([50]); for (let i = 0; i < 5 + 8 * e.was; i++) add({ k: 'puff', x: e.x + rnd(-4, 14), y: e.y + 2, vx: rnd(20, 150), vy: rnd(4, 46), d: 4, life: rnd(.3, .55), r: rnd(3, 6), c: '#e9dcc4' }); }
    else if (e.k === 'land') { squash(1.25, .78); puffs(e.x, e.y, 4); }
    else if (e.k === 'clang') { squash(1.2, .8); if (!calm) shake = 1.6; buzz(26); words.push({ s: 'clang', x: e.x, y: e.y + 24, t: 0, c: '#dfe4ff' }); for (let i = 0; i < 9; i++) { const a = rnd(.2, 2.9), v = rnd(60, 170); add({ k: 'spark', x: e.x, y: e.y + 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -400, life: rnd(.18, .36), c: '#ffe08a' }); } }
    else if (e.k === 'saved') { flash = .35; squash(.7, 1.35); words.push({ s: 'saved', x: e.x, y: e.y + 34, t: 0, up: true }); buzz(40); if (e.y < 5) drops(e.x, 14); }
    else if (e.k === 'go') { queue.length = 0; eightT = 9; taps = { perfect: 0, all: 0 }; won = null; if (neat() && g.level > 1) banner('Level ' + g.level); dip = g.under ? 1 : 0; digs.length = 0; link = 152; roll = hop = glow = heat = tip = wob = doors = rage = ouch = 0; lost = 9; hx = HX; front = owe = 0; tally = null; reels = null; nbS = false; full = 9; flies.length = wheels.length = 0; runs++; wipe = 1; stop = 0; P.length = 0; words.length = 0; fly = null; quake = fright = 0; bloom = null; party = []; sign = g.level > 1 && !neat() ? { t: .25, n: g.level, small: true } : null; shown = 0; showT = 9; cy = 0; gold = 0; nb = false; Coast.rush = 0; ghost.length = 0; zoom = 1; cam = mo = 0; kept = null; zo = neat() ? close(0) : 1; baseZ = zo; wideAir = 1; lens(zo); hx = neat() ? spot(0) : HX; drift = 0; if (airy() && g.y > 200) { wideAir = zo = least(); lens(zo); cy = g.y - H * (.64 - AIR.head); hx = spot(0) / zk(); } camX = g.x - hx; camV = g.v; }
    else if (e.k === 'end') { queue.length = 0; flies.length = 0; reels = neat() ? { s: num(g.score), n: 0, tick: 0 } : null; if (neat()) words.length = 0; nb = e.nb && e.n > 0; practice = g.from > 1 || g.nearRun || g.ready; if (!calm) shake = 4; buzz([25, 40, 25]); fly = { x: e.x, y: e.y, vx: e.why === 'boss' || e.why === 'mini' ? -230 : -70, vy: e.why === 'sea' ? 0 : e.why === 'boss' || e.why === 'mini' ? 330 : 250, r: 0, sea: e.why === 'sea' }; if (e.why === 'dark') { shake = 0; fly = { x: e.x, y: e.y, vx: 16, vy: -26, r: 0, dark: true, t: 0 }; bubbles(e.x, e.y, 16); } else if (fly.sea) drops(e.x, 22); else for (let i = 0; i < 5; i++) add({ k: 'star', x: e.x + 8, y: e.y + 10, vx: rnd(-120, 60), vy: rnd(20, 150), g: -260, life: .5, r: 4, vr: 8, rot: 0, c: '#fff' }); }
  }
  // ONE LOOK, ONE MEANING, with the new rules. Gold = a perfect leap (ring and a tail of stars), and the gold glow = the big leap is ready. White ring under him = the second jump. White streak = speed.
  // Dust = he is on the ground. Fire = he smashes through (the comet coming down, or full speed before the boss). White puff and bits = that fish popped. Nothing else is drawn round him.
  // The three leaps, told apart at a glance: perfect shoots up in gold with a tail of stars, early skips off low and flat in white, late sags off in a grey puff. The word stays behind, where he was.
  function leapt(e) {
    wound = 0; lit = false; fling = 0; const word = (s, col) => words.push({ s, x: e.x - 16, y: e.y - 2, t: 0, c: col, big: true });
    if (e.q === 'perfect' || e.q === 'ripe') { if (e.q === 'perfect') { taps.perfect++; word('Perfect', '#ffd23e'); } fling = 1; squash(.58, 1.5); buzz([10, 14, 26]); add({ k: 'ring', x: e.x, y: e.y, life: .34, r: 34, w: 6, c: '#ffd23e' }); for (let i = 0; i < (calm ? 3 : 7); i++) { const a = Math.PI * (1.05 + i * .14); add({ k: 'star', x: e.x, y: e.y, vx: Math.cos(a) * 120, vy: -Math.sin(a) * -90, d: 2.4, life: .45, r: 4, vr: 8, rot: a, c: '#ffd23e' }); } }
    else if (e.q === 'early') { word('Early', '#ffffff'); squash(1.34, .7); buzz(14); if (!neat()) for (let i = 0; i < 6; i++) add({ k: 'puff', x: e.x - 4, y: e.y + rnd(-2, 3), vx: -rnd(60, 190), vy: rnd(-10, 16), d: 4, life: rnd(.2, .36), r: rnd(2, 4), c: '#ffffff' }); }
    else { word('Late', '#c9c3d6'); squash(1.18, .74); vx = -5; buzz([30, 20, 14]); if (!neat()) for (let i = 0; i < 6; i++) add({ k: 'puff', x: e.x + rnd(-8, 8), y: e.y - 2, vx: rnd(-40, 40), vy: -rnd(20, 90), d: 3, life: rnd(.3, .5), r: rnd(2.4, 5), c: '#a9a2b8' }); }
  }
  // ---- what is remembered: the best, today's best, the missions, the coins and the tops he has. One record, kept on this phone.
  const on = { missions: true, daily: false, heroes: true, chain: true, guide: true, flip: true, coast: true, rim: false, fast: true, last: true, powers: true, speed: true, camera: true, deep: true, share: true, open: false, craft: true, moment: true, march: true, sky: true }, HEROES = A.HEROES, OPEN = [0, 10, 40, 75, 120, 180, 250], CRAFTED = [0, 10, 25, 45, 70, 100, 150];   // CRAFTED: the same for the new rules, where every pop is earned   // OPEN: the chain that opens each top
  let speed = { fast: 'fast', steady: 'steady' }[q.get('speed')] || 'gentle'; on.speed = true;   // how it picks up
  let mini = ['target', 'block', 'mixed', ''].find(m => m === q.get('mini')) ?? 'target';   // who stands between the waves
  const price = () => HEROES.forEach((h, i) => h.at = window.TRY_ALL ? 0 : (on.craft ? CRAFTED : OPEN)[i]); price();   // TRY_ALL: the test page has them all open
   let won = null; const TRAILS = Missions.TRAILS;
  let mem = null, M = null;
  function load(d) {
    const o = d && typeof d === 'object' ? d : {}, n = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0, day = o.day || {};
    mem = { best: n(o.best), score: n(o.score), chain: n(o.chain), learned: n(o.learned), seen: { ...(o.seen || {}) }, trail: o.picked ? String(o.trail || '') : '', picked: !!o.picked, owned: [...new Set(['bolbol', ...(Array.isArray(o.owned) ? o.owned : [])])].filter(id => HEROES.some(h => h.id === id)), hero: o.hero, day: { id: String(day.id || ''), best: n(day.best), score: n(day.score), chain: n(day.chain), days: n(day.days) }, open: { pops: n((o.open || {}).pops), speed: Math.max(0, +(o.open || {}).speed || 0) } };
    if (window.TRY_ALL) mem.owned = HEROES.map(h => h.id); if (!mem.owned.includes(mem.hero)) mem.hero = 'bolbol'; M = Missions.make(o.missions); mem.missions = M.s; if (!trails().some(t => t.id === mem.trail)) mem.trail = '';
  }
  const keep = () => { try { localStorage.setItem('bolbol.v1', JSON.stringify(mem)); } catch (e) {} };
  const skin = () => HEROES.find(h => h.id === (on.heroes ? mem.hero : 'bolbol'));
  // ---- the day. It starts at midnight on the player's own clock. A run belongs to the day it started on.
  const SHIFT = q.get('now') ? new Date(q.get('now')) - Date.now() : 0, clock = () => new Date(Date.now() + SHIFT), two = n => String(n).padStart(2, '0');
  const idOf = d => d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()), before = id => { const [y, m, d] = id.split('-').map(Number); return idOf(new Date(y, m - 1, d - 1, 12)); };
  const trails = () => TRAILS.slice(0, M.s.rank - 1), record0 = () => on.open ? mem.open.pops : on.chain ? (on.daily ? (mem.day.id === today ? mem.day.chain : 0) : mem.chain) : on.daily ? (mem.day.id === today ? mem.day.best : 0) : mem.best;
  let today = idOf(clock()), ran = today;
  // Get the right course and the right best ready, before a run starts.
  function ready(up) {
    if (on.open) { const fresh = !g.on.open; today = idOf(clock()); Engine.openRun(g, true); mark(); g.best = record0(); if (fresh && !g.runs) Engine.reset(g); return; }   // the open speed run brings its own rules
    const was = g.on.open; if (was) Engine.openRun(g, false);
    today = idOf(clock()); const seed = on.daily ? Engine.seedOf(today) : 0; let fresh = was || seed !== g.seed || g.ready !== !!up; g.seed = seed; g.ready = !!up;
    for (const k of ['chain', 'guide', 'flip', 'fast', 'last', 'share', 'speed', 'deep', 'moment', 'sky']) if (g.on[k] !== on[k]) { g.on[k] = on[k]; fresh = true; } if (g.on.craft !== on.craft) { Engine.craft(g, on.craft); fresh = true; } price(); if (M.craft !== on.craft) { M.craft = on.craft; Missions.fill(M); if (g.mode === 'rest') card(); } { const sl = speed === 'gentle' ? Engine.CRAFT.slow : 1; if (g.slow !== sl) { g.slow = sl; fresh = true; } const br = on.march ? Engine.CRAFT.full : Engine.CRAFT.start; if (g.brisk !== br) { g.brisk = br; fresh = true; } } g.learned = mem.learned; g.seen = mem.seen;
    won = null; const h = on.powers && !on.daily && skin().id !== 'bolbol' ? skin().id : ''; if (g.hero !== h) { g.hero = h; fresh = true; } if (g.mini !== mini) { g.mini = mini; fresh = true; } if (g.curve !== speed) { g.curve = speed; g.rush = true; fresh = true; }
    if (on.daily) g.from = 1; mark(); g.best = record0(); if (fresh && !g.runs) Engine.reset(g); }
  function record(e) {
    if (on.open) { mem.open.pops = Math.max(mem.open.pops, g.top); mem.open.speed = Math.max(mem.open.speed, g.fastest); return; }   // kept apart: these long chains open no heroes
    if (practice0()) return;                                     // started further on, or close to something, to try it
    if (on.daily) { if (mem.day.id !== ran) mem.day = { id: ran, best: 0, score: 0, chain: 0, days: mem.day.id === before(ran) ? mem.day.days + 1 : 1 }; if (on.craft) { nbS = g.score > mem.day.score; mem.day.score = Math.max(mem.day.score, g.score); } else mem.day.best = Math.max(mem.day.best, g.score); mem.day.chain = Math.max(mem.day.chain, g.top); }
    else { if (on.craft) { nbS = g.score > mem.score; mem.score = Math.max(mem.score, g.score); } else mem.best = Math.max(mem.best, g.score); mem.chain = Math.max(mem.chain, g.top); }
    for (const h of HEROES) if (h.at <= g.top && !mem.owned.includes(h.id)) { unlock(h); }   // the longest chain opens the tops. They are announced, and wait in Heroes until the player picks one
    if (won) S.event({ k: 'hero', fresh: true });
  }
  const practice0 = () => g.from > 1 || g.nearRun || g.ready;
  const unlock = h => { mem.owned.push(h.id); won = { name: h.name, id: h.id, n: (won ? won.n : 0) + 1 }; };
  const cheer = l => { for (const m of l) { S.event({ k: 'mission' }); buzz([12, 30, 12]); if (neat()) banner('Mission done'); else words.push({ s: 'Mission done', x: g.x + 34, y: g.y + 98, t: 0, up: true }); } };
  function told(e) { // what the new rules make of an event
    if (e.k === 'go') ran = today; if (e.k === 'learned') mem.learned = g.learned; if (e.k === 'gate' || e.k === 'learned') mem.seen = g.seen;
    if (on.chain && (e.k === 'pop' || e.k === 'fat') && g.best >= 5 && e.n === g.best + 1 && !(g.from > 1 || g.nearRun || g.ready)) { if (on.craft && !on.open) banner('New best'); else sign2 = { t: 0, s: 'New best' }; if (!on.craft) flash = Math.max(flash, .12); buzz([14, 30, 40]); S.event({ k: 'mission' }); if (!on.craft) paper(e.x, e.y + 20, calm ? 6 : 18, 1.2); }
    if (on.craft && !on.open && !practice0() && !on.daily && ['pop', 'fat', 'hurt', 'burst'].includes(e.k)) for (const h of HEROES) if (h.at && h.at <= g.top && !has(h.id)) { unlock(h); keep(); banner(h.name, 'New hero'); S.event({ k: 'hero', fresh: true }); }
    if (on.missions && !on.open) cheer(Missions.event(M, e));
    if (neat() && e.pts && ['pop', 'fat', 'hurt', 'burst'].includes(e.k)) { for (let i = words.length; i--;) if (words[i].pts) words.splice(i, 1); words.push({ s: '+' + num(e.pts), pts: Math.min(20, 14 + e.n / 12), x: e.x, y: Math.min(e.y, g.y) - 4, t: 0, c: '#ffffff' }); }
    if (e.k === 'coin' && neat() && flies.length < 14) flies.push({ x: X(e.x), y: SY(e.y), t: 0 });
    if (e.k === 'coin' && !neat()) { add({ k: 'ring', x: e.x, y: e.y, life: .22, r: 13, w: 3, c: '#ffd23e' }); }
    if (e.k === 'end') { record(e); if (on.missions && !on.open) { const r = Missions.settle(M); card(r); } keep(); }
  }
  const puffs = (x, y, n) => { for (let i = 0; i < n; i++) add({ k: 'puff', x: x + rnd(-4, 4), y: y + 1, vx: rnd(-55, 20), vy: rnd(4, 26), d: 5, life: rnd(.18, .32), r: rnd(1.8, 3.4), c: '#fff4dc' }); };
  const drops = (x, n) => { for (let i = 0; i < n; i++) { const a = rnd(.7, 2.4), v = rnd(80, 230); add({ k: 'drop', u: false, x: x + rnd(-6, 6), y: -56, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -520, life: rnd(.4, .9), r: rnd(1, 2.6) }); } };

  // With the new rules everything that is announced has one place at the top, one after another, so nothing lies over anything else, and never over the road ahead.
  const neat = () => on.craft && !on.open, queue = []; function banner(s, sub = '') { if (queue.length < 4) queue.push({ s, sub, t: 0 }); }
  // ---- thumb: he jumps the moment it lands, the slide right after aims that jump, and from then on left and right steer him lightly
  // The score at the end: every digit spins in a window of its own and they stop from left to right, then the longest streak comes up under it.
  const REEL = { from: .35, first: .45, each: .17 }, digits = () => reels.s.replace(/\D/g, '').length, stopAt = i => reels.skip != null ? reels.skip : calm ? 0 : REEL.from + REEL.first + REEL.each * i, reelEnd = () => stopAt(digits() - 1);
  function stopReels() { reels.skip = g.restT; }
  function turnReels() {
    if (!reels || g.mode !== 'rest' || g.restT < REEL.from) return; const D = digits(), was = reels.n; while (reels.n < D && g.restT >= stopAt(reels.n)) reels.n++;
    if (reels.n > was) { S.event({ k: 'reel', i: reels.n - 1, last: reels.n === D }); buzz(reels.n === D ? 40 : 10); } else if (reels.n < D && g.restT - reels.tick > .065) { reels.tick = g.restT; S.event({ k: 'reel', tick: true, i: Math.floor(g.restT * 15) }); }
  }
  // Only the digits, nothing behind them. Each digit is drawn once and kept as a small picture, so a rolling number costs no more than a few stamps.
  const glyphs = new Map(); if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => glyphs.clear());
  function glyph(s, px, col) {
    const q = K * dpr, key = s + px + col + q; let G = glyphs.get(key); if (G) return G; if (glyphs.size > 120) glyphs.clear();
    const w = px * .9, h = px * 1.3, cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = Math.ceil(w * q); cv.height = Math.ceil(h * q); x.setTransform(q, 0, 0, q, 0, 0); x.translate(w / 2, h / 2 + px * .05);
    x.font = px + 'px Lalezar,"Arial Black",Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = '#2b2138'; x.lineWidth = px * .17; x.strokeText(s, 0, 0); x.fillStyle = col; x.fillText(s, 0, 0);
    G = { cv, w, h }; glyphs.set(key, G); return G;
  }
  const stamp = (s, x, y, px, col, a) => { if (a < .02) return; const G = glyph(s, px, col); c.globalAlpha = a; c.drawImage(G.cv, x - G.w / 2, y - G.h / 2, G.w, G.h); };
  // one wheel: v = 3.4 is the 3 on its way down and out, the 4 coming in from above
  const wheel = (v, x, y, px, col, a) => { const d = Math.floor(v + 1e-6), f = Math.max(0, v - d), h = px * .5; stamp(String(d % 10), x, y + f * h, px, col, a * Math.min(1, (1 - f) * 1.3)); if (f > .01) stamp(String((d + 1) % 10), x, y + (f - 1) * h, px, col, a * Math.min(1, f * 1.3)); };
  const row = (s, y, px, each) => { const w = px * .58, comma = px * .26, all = [...s].reduce((n, q) => n + (q === ',' ? comma : w), 0); let x = W / 2 - all / 2, i = 0; c.save(); for (const q of s) { if (q === ',') { stamp(',', x + comma / 2, y, px, each.col, each.a); x += comma; } else { each(i++, +q, x + w / 2); x += w; } } c.restore(); };
  function drawReels(y, px, a) {
    const D = digits(), col = reels.n === D && nbS ? '#ffd23e' : '#fff', each = (i, d, x) => { const on1 = i < reels.n, since = g.restT - stopAt(i); if (on1) stamp(String(d), x, y + (since < .16 && reels.skip == null && !calm ? Math.sin(since / .16 * Math.PI) * px * .13 : 0), px, col, a); else wheel(g.restT * 17 + i * 3.7, x, y, px, col, a); };
    each.col = col; each.a = a; row(reels.s, y, px, each);
  }
  // The score during a run: every digit is a wheel that turns on to where the score is, the last one fastest.
  const wheels = []; function turnScore(dt) { for (let i = 0, n = Math.floor(g.score); i === 0 || n > 0; i++, n = Math.floor(n / 10)) { const v = wheels[i] ?? 0; wheels[i] = calm || v > n ? n : Math.min(n, Math.max(n - 9, v + (n - v) * Math.min(1, dt * 9) + dt * .6)); } }
  function drawScore(y, px, col) {
    const s = num(Math.floor(g.score)); const D = s.replace(/\D/g, '').length; px = Math.min(px, 120 / (D * .58 + (s.length - D) * .26)); const each = (i, d, x) => { const k = D - 1 - i, v = wheels[k] ?? 0; wheel(v, x, y, px, col, k && v < 1 ? v : 1); };
    each.col = col; each.a = 1; row(s, y, px, each);
  }
  // A life is a BolBol. Until it is earned his drawing is pale and empty, and the coins fill it up from the tip.
  //   Three from the start, the most there can be: the one he plays with is full, the other two wait for coins. k = four fifths of him on the road (.35), so never bigger than he is, also when the view opens up.
  const LIFE = { w: 25, h: 30, k: .28, x: 14, d: 18, y: 37 }, lives = {};
  function life(x, y, u, k = 1, a = 1, r = 0) {
    const q = K * dpr; if (lives.q !== q) { lives.q = q; for (const n of ['full', 'bare']) { const cv = lives[n] = document.createElement('canvas'), z = cv.getContext('2d'); cv.width = Math.ceil(LIFE.w * 1.3 * q); cv.height = Math.ceil(LIFE.h * 1.3 * q); z.setTransform(1.3 * q, 0, 0, 1.3 * q, 0, 0); z.save(); z.translate(LIFE.w / 2, LIFE.h - 3); z.scale(LIFE.k, LIFE.k); A.hero(z, 0, 0, { skin: HEROES[0], phi: 0, spin: 0, sx: 1, sy: 1, lean: 0, t: 0, look: 0, bare: true }); z.restore();
      if (n === 'bare') { z.globalCompositeOperation = 'saturation'; z.fillStyle = '#808080'; z.fillRect(0, 0, 99, 99); z.globalCompositeOperation = 'source-over'; z.globalAlpha = .62; z.fillStyle = '#fff'; z.fillRect(0, 0, 99, 99); z.globalAlpha = 1; z.globalCompositeOperation = 'destination-in'; z.setTransform(1, 0, 0, 1, 0, 0); z.drawImage(lives.full, 0, 0); } } }
    const w = LIFE.w, h = LIFE.h, cut = 3 + (h - 6) * u; c.save(); c.translate(x, y - h / 2); c.rotate(r); c.scale(k, k); c.globalAlpha = a; if (u < 1) c.drawImage(lives.bare, -w / 2, -h / 2, w, h);
    if (u > 0) { const F = lives.full, v = u < 1 ? cut / h : 1; c.drawImage(F, 0, F.height * (1 - v), F.width, F.height * v, -w / 2, h / 2 - h * v, w, h * v); } c.restore();
  }
  let sign2 = null; const num = n => n.toLocaleString('en-US');
  let pid = null, ox = 0, oy = 0;
  const press = e => { e.preventDefault(); S.unlock(); pid = e.pointerId; ox = e.clientX; oy = e.clientY; try { cv.setPointerCapture(pid); } catch (x) {} start(); }; cv.addEventListener('pointerdown', press);
  addEventListener('pointerdown', e => { if ((e.target === document.body || e.target === document.documentElement) && !e.button && g.mode === 'run') press(e); });   // beside the picture counts too: a mouse that strays must not cost a jump
  // The graphics chip can drop the picture (too little memory, a driver that starts again). It comes back empty, so everything that was kept as a picture is made again.
  cv.addEventListener('contextrestored', () => { glyphs.clear(); coins.clear(); lives.q = 0; pats = {}; bloom = null; Coast.again && Coast.again(); size(); });
  const start = () => { if (g.mode === 'rest') { if (reels && g.restT > .25 && g.restT < reelEnd()) { stopReels(); return; } if (g.restT < Engine.lockOf(g)) return; ready(); } if (busy()) { kept = { up: false }; return; } Engine.press(g); flush(); };
  addEventListener('pointermove', e => { if (e.pointerId !== pid) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; const p = l.length ? l[l.length - 1] : e; if (!kept) Engine.slide(g, p.clientX - ox, p.clientY - oy); });
  const up = e => { S.unlock(); if (e.pointerId === pid) { pid = null; if (kept) kept.up = true; else Engine.release(g); } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('touchend', () => S.unlock(), { passive: true }); addEventListener('contextmenu', e => e.preventDefault());
  // on a computer: space or up jumps, left and right steer
  const JUMP = { Space: 1, ArrowUp: 1, ArrowDown: 1 }, STEER = { ArrowLeft: -1, ArrowRight: 1 }, down = new Set();
  const arrows = () => Engine.key(g, (down.has('ArrowRight') ? 1 : 0) - (down.has('ArrowLeft') ? 1 : 0));
  addEventListener('keydown', e => { if (!(e.code in JUMP || e.code in STEER) || e.target.tagName === 'BUTTON') return; e.preventDefault(); if (e.repeat) return; S.unlock(); if (e.code in STEER) { down.add(e.code); arrows(); } else { if (!shop.hidden) return; if (e.code === (g.under ? 'ArrowUp' : 'ArrowDown')) { Engine.slam(g); flush(); return; } if (g.mode === 'rest') ready(); Engine.press(g); if (e.code === 'ArrowUp' || e.code === 'ArrowDown') Engine.slide(g, 0, -60); else if (down.has('ArrowRight')) Engine.slide(g, 60, 0); arrows(); flush(); } });
  addEventListener('keyup', e => { if (e.code in STEER) { down.delete(e.code); arrows(); } else if (e.code in JUMP) Engine.release(g); });
  addEventListener('blur', () => { down.clear(); if (g) arrows(); });
  const mb = document.getElementById('mute'); let muted = false; mb.onclick = () => { muted = !muted; S.setMuted(muted); mb.setAttribute('aria-pressed', muted); document.getElementById('on').style.display = muted ? 'none' : ''; document.getElementById('off').style.display = muted ? '' : 'none'; mb.blur(); };
  // straight into a run at a later level, to try it. Only after a run: the title stays clean.
  const picks = document.getElementById('levels'), nums = [...picks.querySelectorAll('button')]; let picksOn = null;
  const mark = () => nums.forEach((q, i) => q.setAttribute('aria-pressed', i + 1 === g.from));
  nums.forEach((q, i) => q.onclick = () => { q.blur(); if (g.mode !== 'rest' || !g.runs) return; S.unlock(); g.from = i + 1; ready(); Engine.press(g); Engine.release(g); flush(); });
  // the rules on trial: switched between runs, off at every visit. What was earned stays.
  const $ = id => document.getElementById(id), foot = $('foot'), shop = $('shop'), cardEl = $('card'), tabs = [...document.querySelectorAll('[data-rule]')], nears = [...document.querySelectorAll('[data-near]')], minis = document.querySelector('[data-mini]'), paces = document.querySelector('[data-pace]'); let footOn = null, wasDaily = false, flip = 0;
  const dayName = (id = today) => { const [y, m, d] = id.split('-').map(Number); return new Date(y, m - 1, d, 12).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); };
  function show() { if (paces) { paces.dataset.v = speed === 'gentle' ? 'Slower' : "Today's"; paces.setAttribute('aria-label', 'Speed: ' + paces.dataset.v); } { const b = document.querySelector('[data-leap]'); if (b) { b.dataset.v = on.share ? '69%' : 'Last fish'; b.setAttribute('aria-label', 'Big leap: ' + b.dataset.v); } } tabs.forEach(b => b.setAttribute('aria-pressed', on[b.dataset.rule])); if (minis) { minis.dataset.v = { target: 'Target', block: 'Blocker', mixed: 'Mixed', '': 'Off' }[mini]; minis.setAttribute('aria-pressed', !!mini); minis.setAttribute('aria-label', 'Mini boss: ' + minis.dataset.v); } cardEl.hidden = !on.missions; $('open').hidden = !on.heroes; if (on.missions) { Missions.fill(M); card(); } shopText(); }
  function turn(r, v) { on[r] = v; if (r === 'coast') dress(v); Coast.outline(on.coast && on.rim); if (r === 'guide' && v) { mem.learned = 0; mem.seen = {}; } nb = false; ready(); show(); keep(); }   // switched on again, the coins start teaching from the beginning
  tabs.forEach(b => b.onclick = () => { b.blur(); if (g.mode !== 'rest') return; S.unlock(); turn(b.dataset.rule, !on[b.dataset.rule]); });
  const LEAPS = document.querySelector('[data-leap]'); if (LEAPS) LEAPS.onclick = () => { LEAPS.blur(); if (g.mode !== 'rest') return; S.unlock(); on.share = !on.share; ready(); show(); };
  if (paces) paces.onclick = () => { paces.blur(); if (g.mode !== 'rest') return; S.unlock(); speed = speed === 'gentle' ? 'steady' : 'gentle'; ready(); show(); };
  if (minis) minis.onclick = () => { minis.blur(); if (g.mode !== 'rest') return; S.unlock(); const O = ['', 'target', 'block', 'mixed']; mini = O[(O.indexOf(mini) + 1) % 4]; if (mini) { delete mem.seen.target; delete mem.seen.block; } ready(); show(); keep(); };
  // straight into a run that starts close to one of them, or with the rocket landing charged. The level picked last stays.
  nears.forEach(b => b.onclick = () => { b.blur(); if (g.mode !== 'rest') return; S.unlock(); const n = b.dataset.near, f0 = g.from; on.daily = false; ready(n === 'rocket'); g.from = 1; g.near = n === 'rocket' ? '' : n; g.restT = 9; if (!g.runs) Engine.reset(g); Engine.press(g); Engine.release(g); g.near = ''; g.ready = false; g.from = f0; flush(); });
  // the missions. After a run the finished ones are shown first, then the new ones take their place.
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const star = lit => '<svg viewBox="0 0 24 24"><path fill="' + (lit ? '#ffd23e' : '#ffffff3a') + '" d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3 1.7 9.3l7.2-.9z"/></svg>';
  function card(r) {
    clearTimeout(flip); cardEl.textContent = '';
    (r ? r.rows : M.s.list.map(m => ({ now: m }))).forEach(q => { const m = r ? q.old : q.now, d = Missions.BY[m.id], row = el('div', null, q.done ? 'got' : r === 0 ? 'new' : ''); row.append(el('b', d.t)); if (q.done) row.append(el('i', 'Done')); else if (d.n > 1) row.append(el('i', num(Math.floor(m.n)) + ' / ' + num(d.n))); const s = el('span'); s.innerHTML = [0, 1, 2].slice(0, d.s).map(() => star(q.done)).join(''); row.append(s); cardEl.append(row); });
    const p = el('p'), up = r && r.up; p.append(up ? el('u', 'Rank ' + M.s.rank + (M.s.rank - 1 <= TRAILS.length ? ', new trail: ' + TRAILS[M.s.rank - 2].name : '')) : 'Rank ' + M.s.rank); const w = el('span'); w.innerHTML = ' ' + Array.from({ length: Missions.RANK.stars }, (_, i) => star(i < M.s.stars)).join(''); p.append(w); cardEl.append(p);
    if (r && r.rows.some(q => q.done)) flip = setTimeout(() => { if (g.mode === 'rest') card(0); }, 2200);
  }
  // the tops: a long enough chain opens each one. The trails come from the missions, one for each rank. Looks only.
  const tiles = HEROES.map(h => { const b = el('button'), v = el('canvas'); v.width = 368; v.height = 416; b.append(v, el('div', h.name)); b.onclick = () => { mem.hero = h.id; keep(); shopText(); if (g.mode === 'rest') ready(); }; $('tops').append(b); return { h, b, x: v.getContext('2d') }; });
  const bands = [{ id: '', name: 'No trail' }, ...TRAILS].map((t, i) => { const b = el('button', i ? '' : 'None'); if (i) b.style.background = 'linear-gradient(90deg,' + t.c.join(',') + ')'; b.onclick = () => { mem.trail = t.id; mem.picked = true; keep(); shopText(); }; $('trails').append(b); return { t, b, i }; });
  function shopText() {
    $('open').textContent = 'Heroes'; $('purse').textContent = 'Best chain ' + num(mem.chain);
    tiles.forEach(({ h, b }) => { const has = mem.owned.includes(h.id); b.disabled = !has; b.setAttribute('aria-pressed', mem.hero === h.id); b.setAttribute('aria-label', has ? h.name : 'Opens with a chain of ' + h.at); b.lastChild.textContent = has ? h.name : h.at + ' in a row'; if (has) b.lastChild.append(el('small', window.GAME.powers[h.id] || '')); });
    bands.forEach(({ t, b, i }) => { const has = i <= trails().length; b.disabled = !has; b.setAttribute('aria-pressed', mem.trail === t.id); b.setAttribute('aria-label', has ? t.name : 'Opens at rank ' + (i + 1)); if (i) b.textContent = has ? '' : 'Rank ' + (i + 1); });
  }
  $('open').onclick = () => { S.unlock(); shopText(); shop.hidden = false; $('shut').focus({ preventScroll: true }); };
  $('shut').onclick = () => { shop.hidden = true; $('shut').blur(); };
  // On his card every hero shows what he can do, without a word: the captain in the wind, the chef tossing fish, the bee on its wings, frost in ice, the queen with two more, the comet coming down.
  // back = what is drawn behind him. It returns how far off the ground he is.
  const has = id => mem.owned.includes(id);
  function demo(x, id, t, back) {
    if (calm) t = 1.3; const F = (X0, Y0, r, col, rot = 0) => { x.save(); x.translate(X0, Y0); x.rotate(rot); x.scale(r / 25, r / 25); A.fish(x, 0, 0, 25, { t, dir: -1, c: col, lx: 0, ly: -50, scared: 0 }); x.restore(); };
    if (id === 'captain' && back) { x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let i = 0; i < 5; i++) { const u = (t * (.7 + i * .07) + i * .23) % 1, a = -60 + u * 130, b = -12 - i * 15; x.globalAlpha = Math.sin(u * Math.PI) * .8; x.lineWidth = 2; x.beginPath(); x.moveTo(a - 20, b + 2); x.quadraticCurveTo(a - 6, b - 3, a, b); x.stroke(); } x.globalAlpha = 1; }
    if (id === 'chef' && !back) for (let i = 0; i < 3; i++) { const u = (t * .7 + i / 3) % 1, y = -46 - Math.sin(u * Math.PI) * 40; F(-38 + u * 76, y, 6.5, i, u * 9); }
    if (id === 'bee') { const y = -7 - Math.sin(t * 5) * 2.5; if (back) { x.save(); x.translate(0, y - 36); x.fillStyle = '#eefaffd0'; x.strokeStyle = '#33202f'; x.lineWidth = 1.6; for (const s of [-1, 1]) { x.save(); x.scale(s, 1); x.rotate(-.35 + Math.sin(t * 60) * .3); A.el(x, 30, 0, 15, 7); x.fill(); x.stroke(); x.restore(); } x.restore(); } return y; }
    if (id === 'frost' && !back) { for (const s of [-1, 1]) { F(s * 33, -10, 7.5, s < 0 ? 0 : 3); x.fillStyle = '#bfeaff88'; x.strokeStyle = '#f4fdff'; x.lineWidth = 1.6; x.beginPath(); x.roundRect(s * 33 - 10, -20.5, 20, 21, 4); x.fill(); x.stroke(); } }
    if (id === 'queen' && !back) for (const s of [-1, 1]) { const y = -9 - Math.abs(Math.sin(t * 4 + s)) * 3; F(s * 33, y, 7.5, 2); x.fillStyle = '#ffd23e'; x.strokeStyle = '#2b2138'; x.lineWidth = 1.4; x.beginPath(); [[-5, 0], [-6, -7], [-2.5, -3.5], [0, -9], [2.5, -3.5], [6, -7], [5, 0]].forEach(([a, b]) => x.lineTo(s * 33 + a, y - 7 + b)); x.closePath(); x.fill(); x.stroke(); }
    if (id === 'comet') { const u = (t * .9) % 1, y = u < .45 ? -20 * (1 - (u / .45) ** 2) : 0; if (back) for (let i = 0; i < 9 && u < .55; i++) { x.globalAlpha = .75 - i * .07; x.fillStyle = ['#fff3a0', '#ffb01f', '#ff5a2c'][i % 3]; A.el(x, -4 - i * 3.4 + Math.sin(t * 40 + i) * 2, y - 44 - i * 5, 13 - i, 13 - i); x.fill(); } else if (u > .45 && u < .8) { const q = (u - .45) / .35; x.globalAlpha = 1 - q; x.strokeStyle = '#ffd23e'; x.lineWidth = 4 * (1 - q) + .5; x.beginPath(); x.ellipse(0, -1, 14 + 30 * q, 4 + 5 * q, 0, 0, TAU); x.stroke(); } x.globalAlpha = 1; return y; }
    return 0;
  }
  function drawShop(t) { if (shop.hidden) return; for (const { h, x } of tiles) { x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 184, 208); x.translate(92, 192); x.scale(2, 2); const me = mem.hero === h.id, y = has(h.id) && on.powers ? demo(x, h.id, t, true) : 0; A.hero(x, 0, y, { skin: h, phi: me ? t * 5 : Math.sin(t * 1.4) * .25, spin: me ? 1.6 : .6, sx: 1, sy: 1, lean: 0, t, look: 0 }); if (has(h.id) && on.powers) demo(x, h.id, t, false); } }
  const flush = () => { for (const e of g.events.splice(0)) { onEvent(e); for (const w of words) w.u ??= g.under; } if (neat()) for (let i = words.length; i--;) if (!words[i].pts && (words[i].s[0] === '+' || words[i].s === 'saved')) words.splice(i, 1); };

  const X = x => x - camX, Y = y => BY - (y - cy); let camX = 0, camV = 0, tail = 0, beat = 0;   // beat: the clock of the fish's feet, which never runs faster with him
  function text(s, x, y, px, col, o = {}) { c.save(); c.translate(x, y); if (o.k) c.scale(o.k, o.k); c.globalAlpha = o.a ?? 1; c.font = px + 'px Lalezar,"Arial Black",Impact,sans-serif'; c.textAlign = o.al || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (o.edge !== 0) { c.strokeStyle = o.ec || '#2b2138'; c.lineWidth = px * .17; c.strokeText(s, 0, 0); } c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); }

  function crown(x, y, k = 1) { c.save(); c.translate(x, y); c.scale(k, k); c.beginPath(); c.moveTo(-8, 6); c.lineTo(-9, -5); c.lineTo(-4, 0); c.lineTo(0, -8); c.lineTo(4, 0); c.lineTo(9, -5); c.lineTo(8, 6); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = '#2b2138'; c.lineWidth = 4.4; c.stroke(); c.fillStyle = '#ffd23e'; c.fill(); c.restore(); }

  // On the last fish he crouches and trembles for as long as a tap still counts. On the way up from there he leaves a tail of stars.
  const crouch = () => g.edge && g.mode === 'run' && !g.ground && g.popT < (g.on.craft ? Engine.CRAFT.win.late : Engine.EDGE.late) * (on.open ? Math.min(g.rate, Engine.RUNUP.wait) : g.rate);
  const bounce = () => g.on.last && g.mode === 'run' && !g.ground && !g.big && wound && g.popT < .11 ? 7 * wound * Math.sin(Math.PI * g.popT / .11) * (g.edge ? 0 : 1) : 0;
  function look(dt) {
    wing += ((g.float > 0 && g.mode === 'run' ? 1 : 0) - wing) * Math.min(1, dt * 26);
    halo += ((lit && g.ripe && g.mode === 'run' ? 1 : 0) - halo) * Math.min(1, dt * (g.ripe ? 24 : 12)); if (halo > .3 && g.ripe && !calm && !neat() && Math.random() < dt * 40) add({ k: 'star', x: g.x + rnd(-10, 10), y: g.y + rnd(0, 24), vx: rnd(-90, 0), vy: rnd(-60, 20), d: 2, life: rnd(.2, .4), r: rnd(1.8, 3.4), vr: 8, rot: 0, c: '#ffe95c' });
    if (g.mode !== 'run' || g.ground) wound = fling = 0; if (crouch()) { sx += (1.36 + rnd(-.05, .05) - sx) * Math.min(1, dt * 30); sy += (.64 + rnd(-.05, .05) - sy) * Math.min(1, dt * 30); }
    if (fling && !g.ground && g.vy < 0 && !calm) for (let i = 0; i < 2; i++) add({ k: i || neat() ? 'star' : 'puff', x: g.x + rnd(-6, 6), y: g.y + rnd(-6, 8), vx: rnd(-40, 10), vy: rnd(-90, -10), d: 2, life: rnd(.3, .6), r: rnd(2.4, 5), vr: 7, rot: rnd(0, 6), c: i || neat() ? '#ffd23e' : '#fff' });
    const k = 460, d = 21; vx += (-(sx - 1) * k - vx * d) * dt; vy += (-(sy - 1) * k - vy * d) * dt; sx += vx * dt; sy += vy * dt;
    shake = Math.max(0, shake - dt * 9); quake = Math.max(0, quake - dt * 1.05); fright = Math.max(0, fright - dt * 1.05); flash = Math.max(0, flash - dt * 1.8); ouch = Math.max(0, ouch - dt * 1.7); lost += dt; punch = Math.max(0, punch - dt * 7); kick = Math.max(0, kick - dt * 2.4); slump = Math.max(0, slump - dt * 2.2); wipe = Math.max(0, wipe - dt * 5); showT += dt;
    const run = g.mode === 'run', want = run ? (g.ground ? .16 : Math.max(-.34, Math.min(.42, (g.hv / g.v - 1) * .62 + .06))) + .3 * kick - .3 * slump : 0; lean += (want - lean) * Math.min(1, dt * 16);
    // the air: the trees and the grass follow the gust from its first warning, streaks and leaves cross the screen
    const gw = g.mode === 'run' ? g.gust * Math.min(1, g.gustT / .7) * (.55 + .45 * Math.abs(g.wind)) : 0; air += (gw - air) * Math.min(1, dt * 4); mill += dt * (.7 + 3.6 * Math.abs(air));
    if (g.gust && run && !calm && (leafT -= dt) < 0) { leafT = .085; const d = g.gust, w = worldOf(g.level); add(g.under ? { k: 'bubble', x: camX + (d > 0 ? -8 : W + 8), y: rnd(20, 260) + cy, vx: (d > 0 ? g.v : 0) + d * rnd(130, 210), vy: rnd(-26, 0), life: 2.4, r: rnd(1.4, 3.6), ph: rnd(0, 6) } : { k: 'leaf', x: camX + (d > 0 ? -12 : W + 12), y: rnd(20, 230) + cy, vx: (d > 0 ? g.v : 0) + d * rnd(110, 190), vy: rnd(-14, 14), life: 2.6, r: rnd(2, 3.4), rot: rnd(0, 6), vr: rnd(-6, 6), ph: rnd(0, 6), c: (on.coast ? [['#ff9dbb', '#fff0ea'], ['#ffffff', '#ffe58a'], ['#ffc043', '#ff7a2e'], ['#ffffff', '#d5ebf7'], ['#ff8fb2', '#ffffff']] : [['#8fd04a', '#ff8aa0'], ['#ffd15a', '#ff8f4a'], ['#fff', '#4bb36a']])[w][Math.random() * 2 | 0] }); }
    if (bloom && (bloom.t += dt) > .7) bloom = null; if (sign && (sign.t += dt) > 2) sign = null;
    for (let i = party.length - 1; i >= 0; i--) if ((party[i].at -= dt) <= 0) { const q = party.splice(i, 1)[0]; rocket(g.x + q.dx, cy + q.dy, q.c); }
    if (queue[0] && (queue[0].t += dt) > (queue.length > 1 ? 1.1 : 1.6)) queue.shift(); eightT += dt; full += dt; turnReels(); if (neat()) turnScore(dt); for (let i = flies.length; i--;) if ((flies[i].t += dt) > .42) flies.splice(i, 1);
    if (sign2 && (sign2.t += dt) > 1.1) sign2 = null; if (tally && (tally.t += dt) > 1.3) tally = null;
    // through the surface and back
    dip = Math.max(0, Math.min(1, dip + (g.under ? dt / .55 : -dt / .5))); hop -= hop * Math.min(1, dt * 9); roll -= roll * Math.min(1, dt * 9); glow = Math.max(0, glow - dt * 1.3);
    if (dip > .4 && !calm && (bub -= dt) < 0) { bub = .13; add({ k: 'bubble', u: true, x: camX + rnd(0, W + 60), y: cy + rnd(120, 400), vx: rnd(-6, 6), vy: rnd(-75, -35), life: rnd(2, 3.6), r: rnd(1, 3.4), ph: rnd(0, 6) }); }
    if (g.bore && g.under && run) for (let i = 0; i < (calm ? 1 : 4); i++) add({ k: 'bubble', x: g.x + rnd(-18, 18), y: g.y + rnd(10, 60), vx: rnd(-20, 40), vy: -rnd(60, 200), d: 1, life: rnd(.3, .7), r: rnd(2, 7), ph: rnd(0, 6) });
    if (g.under && run && !g.ground && !calm && (tail -= dt) < 0) { tail = .05; add({ k: 'bubble', u: true, x: g.x - 7, y: g.y + rnd(4, 22), vx: -20, vy: rnd(-50, -20), life: rnd(.4, .8), r: rnd(1, 2.6), ph: 0 }); }
    // full speed: fire at his heels. Then he tips over, point first
    const B = g.boss, G = g.wait; heat += ((run && (g.charge || g.drill || g.bore) ? 1 : 0) - heat) * Math.min(1, dt * 8); tip += ((g.drill && !g.drill.down ? 1 : 0) - tip) * Math.min(1, dt * 22);
    if (heat > .4 && !calm && (tail -= dt) < 0) { tail = .014; add({ k: 'flame', x: g.x - 7 + rnd(-3, 3), y: g.y + rnd(2, 24), vx: rnd(-60, 10), vy: rnd(-12, 34), d: 2, life: rnd(.2, .42), r: rnd(3.5, 7.5) }); }
    if (g.bore) { shake = calm ? 0 : 2; for (let i = 0; i < (calm ? 1 : 3); i++) add({ k: 'spark', x: g.x + rnd(-8, 8), y: g.y + rnd(0, 10), vx: rnd(-160, 160), vy: rnd(60, 260), g: -300, life: rnd(.15, .35), c: '#ffe08a' }); }
    if (g.drill) { shake = calm ? 0 : 1.6 + 2.6 * g.drill.t / .34; for (let i = 0; i < (calm ? 1 : 3); i++) { const a = rnd(1.9, 4.4), v = rnd(120, 300), x = B.x - B.r + 4, y = B.y + B.r - 6; add({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -300, life: rnd(.15, .35), c: '#ffe08a' }); add({ k: 'dot', x, y, vx: Math.cos(a) * v * .8, vy: Math.sin(a) * v * .8, g: -300, life: rnd(.2, .4), r: rnd(1.5, 3.4) }); } }
    // As soon as full speed is out of reach he gets angry: red, spines out, stamping twice as fast. That is the only warning, and it takes no words
    { const D = Engine.FLIP.boss.need, R = B && B.row; rage += ((B && (B.st === 'bonk' || false) ? 1 : 0) - rage) * Math.min(1, dt * 7); }
    // the boss marches on the spot. Every step is felt from far away
    wob = Math.max(0, wob - dt * 1.1); if (B && run && B.st === 'wait' && X(B.x) < W + 170) { if ((stomp -= dt) < 0) { const n = rage > .5 ? 2 : 4; stomp += S.STEP * n; if (stomp < 0) stomp = S.STEP * n; const q = Math.max(0, Math.min(1, 1 - (X(B.x) - W * .5) / (W * .9))); S.event({ k: 'stomp', v: q }); if (!calm) shake = Math.max(shake, .8 + 1.8 * q); for (let i = 0; i < 5; i++) add({ k: 'puff', x: B.x + rnd(-34, 34), y: B.y + 1, vx: rnd(-60, 60), vy: rnd(6, 30), d: 5, life: rnd(.2, .36), r: rnd(2.4, 5), c: '#fff4dc' }); } bossY = Math.abs(Math.sin((1 - stomp / S.STEP / (rage > .5 ? 2 : 4)) * Math.PI)); } else { bossY *= .9; stomp = Math.min(stomp, .05); }
    if (!B && !G) doors = 0; else if (B && B.st !== 'wait' && B.st !== 'drill') doors = Math.min(1, doors + dt * 2.6);
    gold += ((g.fever && run ? 1 : 0) - gold) * Math.min(1, dt * 7);
    if (g.fever && run && !calm && (tail -= dt) < 0) { tail = .035; add({ k: 'star', x: g.x - 6 + rnd(-4, 4), y: g.y + rnd(2, 24), vx: -30, vy: rnd(-40, 30), g: -80, life: rnd(.35, .6), r: rnd(2, 3.8), vr: 7, rot: rnd(0, 6), c: Math.random() < .5 ? '#ffd23e' : '#ff7fae' }); }
    const ry = Engine.roadY(g), gy = run ? Math.max(0, (ry != null ? ry : cy) * .75 + (g.under ? Math.max(0, g.y - (H - seaTop() - 92)) : Math.max(0, g.y - 62) * .5)) : cy; const gd = dt * (run ? g.rate * g.tide : 1), tall = airy() && run, r0 = ry != null ? ry : cy;
    if (tall) { const top = g.y + (g.vy < 0 && g.jumps ? g.vy * g.vy / 2 / T.g : 0), aimY = g.vy < 0 ? top : g.y, fits = h => Math.min(1, Math.max(least(), H0 * (AIR.foot - AIR.head) / (h + 34))), leap = T.leap * Engine.lift(g, g.chain, 0), mine = g.chain > 5 ? fits(leap * leap / 2 / T.g) : 1, want = Math.min(mine, Math.max(mine * AIR.more, fits(aimY - r0 * .25))); if (want < wideAir - .005) { held = AIR.hold; wideAir += (want - wideAir) * Math.min(1, gd * AIR.open); } else if (!g.chain) wideAir += (want - wideAir) * Math.min(1, dt * AIR.shut); else if ((held -= dt) < 0) wideAir = Math.min(want, wideAir + AIR.slow * dt); } else wideAir += (1 - wideAir) * Math.min(1, dt * 6);
    { const F = BY0 / H0, u = tall && g.chain > 3 ? Math.max(0, Math.min(1, (g.rate - AIR.calm[0]) / AIR.calm[1])) : 0, dive = (AIR.lead + .2 * (1 - fastZ)) * Math.max(0, Math.min(1, (g.vy - 300) / 700)); let to = tall ? Math.max(Math.min(gy, r0 * .75 + H * (AIR.foot - F)), g.y - H * (F - AIR.head + dive)) : gy;   // F = where the ground line lies on this screen
      if (u) { const rest = cy + (r0 * .75 - cy) * Math.min(1, dt * .8); to += (Math.max(Math.min(rest, r0 * .75 + H * (AIR.low - F)), g.y - H * (F - AIR.top + Math.min(dive, AIR.top - .03))) - to) * u; } cy += (to - cy) * Math.min(1, gd * (3.4 + (tall ? Math.abs(g.vy) / (60 - 25 * u) : 0))); }
    // the faster, the wider. While a mini boss waits ahead, wide enough to see him in time. All of what is added lies in front: BolBol keeps his distance to the left edge
    const V = on.camera && run ? Engine.view(g, W0) : { wide: 0, fast: 0, mini: false, left: .26 }, M = V.mini; const follow = neat(); if (follow) { // in a boss fight he stands nearly as far left as at top speed, so the boss is seen in time
      const want = !run && !g.runs ? 0 : run ? Math.max(g.pace, g.boss && g.boss.st !== 'over' && g.boss.x - g.x < 330 && g.boss.x > g.x - 60 ? CAM.boss : 0) : cam; cam += (want - cam) * Math.min(1, dt * (want > cam ? CAM.up : CAM.down)); }
    baseZ += ((follow ? Math.min(close(cam), M ? 1 / (1 + V.wide) : 9) : 1 / (1 + V.wide)) - baseZ) * Math.min(1, dt * (follow && !M ? 9 : M ? 2 : .9)); fastZ += (1 / (1 + Math.min(AIR.fast[1], Math.max(0, tall ? g.times - AIR.fast[0] : 0) * AIR.fast[2])) - fastZ) * Math.min(1, dt * (tall ? .5 : 1.6)); zo = airy() ? Math.min(Math.max(baseZ * Math.sqrt(fastZ), least()), wideAir + (baseZ > 1 ? (baseZ - 1) * Math.max(0, wideAir - .9) * 10 : 0)) : baseZ; lens(zo); g.view = W * 1.27;
    zoom += ((mo > MOMENT.back && !calm ? MOMENT.near : run && g.chain > 1 && !on.camera ? 1 + Math.min(.075, g.chain * .009) : 1) - zoom) * Math.min(1, dt * (mo > 0 ? 24 : g.chain ? 7 : 2.5));
    // Speed moves the view at once, by as much as the clock has changed. owe = what is still missing, because the screen never stands still for it or goes back.
    // The screen only ever moves forward. On a short jump he drifts back in the frame, on a long one he gets ahead, then it evens out.
    const RU = Engine.RUNUP, slid = z => HX - Math.min(W0 * RU.slide, HX - W0 * RU.edge - 7) * z, go = (v, m) => Math.max(-m, Math.min(m, v)); const far = run && (g.big || g.drill || (B && B.st === 'wait' && ((B.row.w.length && g.x > B.row.x0 - 60) || B.hits))); if (follow && run) { const d = spot(cam) / zk() - hx; hx += d; owe += d; } else if (g.curve && run) { const at = z => far ? Math.min(slid(z), W0 * .2) : slid(z), z = Engine.ahead(g); const d = at(z) - at(front); hx += d; owe += d; front = z; hx += go(at(z) + (far ? 0 : 10 * g.surge) - hx, W0 * .2 / RU.over * dt); } else hx += ((far ? Math.min(HX, W0 * .2) : M ? Math.min(HX, W0 * Math.max(.24, V.left)) : g.rush ? HX + (Math.min(HX, W0 * V.left) - HX) * V.fast + 16 * g.surge : HX) - hx) * Math.min(1, gd * 2.2);   // on a long row he runs further back, so the end of it is seen sooner
    if (run) { const off = g.x - camX - hx + owe, wantV = Math.max(0, (g.drill ? g.v * .4 : far ? g.hv : g.v) * (g.wall ? 0 : 1) + (g.drill ? 0 : off * Math.min(Math.abs(off) > 26 ? 5.5 : 3, .6 / gd))); camV += (wantV - camV) * Math.min(1, gd * (g.drill ? 30 : 9)); camX += camV * gd; { const d = Math.min(owe, camV * gd * .75); camX -= d; owe -= d; } if (g.rush && run) Coast.rush += camV * gd * 1.3 * g.pace; camX = Math.max(camX, g.x - W0 * .60); const rim = g.curve ? W0 * RU.edge : 20; if (g.x - camX < rim) camX = Math.max(camX - camV * gd, g.x - rim); } else if (!g.runs) { if (follow) { hx = spot(cam) / zk(); } camX = g.x - (follow ? hx : HX); }
    beat += dt; g.sight = camX + W + 14 - g.x;   // where the picture ends now: coins inside it stay where they are, those outside are laid to fit the gap between two groups
    if (run && g.ground && !g.wall && (dust -= dt) < 0) { dust = .07; add({ k: 'puff', x: g.x - 3, y: g.y + 1, vx: -20, vy: rnd(5, 16), d: 4, life: .24, r: rnd(1.2, 2.2), c: '#fff4dc' }); }
    // charged: he burns. Diving: a flame above him. The shock: a wall of dust that runs along the ground
    if (run && (g.rocket || g.slam) && (hotT -= dt) < 0) { hotT = calm ? .09 : g.slam ? .012 : .03; add({ k: 'puff', x: g.x + rnd(-6, 6), y: g.y + (g.slam ? rnd(18, 34) : rnd(3, 22)), vx: g.slam ? rnd(-20, 20) : -40, vy: g.slam ? rnd(40, 110) : rnd(20, 60), d: 2, life: rnd(.2, .38), r: rnd(2, 4.4), c: ['#ff8a1f', '#ffd23e', '#ff5a2d'][Math.random() * 3 | 0] }); }
    if (run && !g.ground && !calm) {   // the comet's tail, the captain's wind at his back
      if (g.hero === 'comet' && g.vy > 30 && g.jumps) for (let i = 0; i < 2; i++) add({ k: 'flame', x: g.x - 5 + rnd(-6, 6), y: g.y + rnd(8, 26), vx: rnd(-90, -30), vy: rnd(60, 150), d: 2, life: rnd(.18, .36), r: rnd(3, 7) });
      if (g.borne) add({ k: 'spark', x: g.x - 12, y: g.y + rnd(0, 26), vx: -rnd(180, 330), vy: rnd(-12, 12), life: rnd(.15, .3), c: '#ffffff' });
    }
    if (g.shock && run && (waveT -= dt) < 0) { waveT = .02; const x = g.shock.x + g.shock.d, s = Engine.segAt(g, x); if (s) for (let i = 0; i < (calm ? 1 : 3); i++) add({ k: 'puff', x: x + rnd(-8, 8), y: s.y + rnd(0, 8), vx: rnd(20, 90), vy: rnd(40, 130), g: -160, d: 2.5, life: rnd(.25, .5), r: rnd(3, 6.5), c: i ? '#fff4dc' : '#ffd27a' }); }
    if (fly && fly.dark) { fly.t += dt; fly.vx *= 1 - dt; fly.x += fly.vx * dt; fly.y += fly.vy * dt; fly.r += dt * 1.4; if (!calm && fly.t < 1.4 && Math.random() < dt * 14) bubbles(fly.x, fly.y, 1, 5); }
    else if (fly) { fly.vy -= 720 * dt; fly.x += fly.vx * dt; fly.y += fly.vy * dt; fly.r -= dt * 9; }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.life) { P.splice(i, 1); continue; } if (p.k === 'skin') { p.a += p.w * dt * (1 + p.t * 2); p.x += Math.cos(p.a) * p.v * dt; p.y += Math.sin(p.a) * p.v * dt + 30 * dt; continue; } if (p.t < (p.wait || 0)) continue; p.vy += p.g * dt; if (p.d) { const f = Math.exp(-p.d * dt); p.vx *= f; p.vy *= f; } p.x += p.vx * dt; p.y += p.vy * dt; if (p.vr) p.rot += p.vr * dt; }
    for (let i = words.length - 1; i >= 0; i--) { words[i].t += dt; if (words[i].t > (words[i].up ? 1.3 : .85)) words.splice(i, 1); }
  }
  function particle(p) {
    if (p.k === 'bubble') return bubble(p);
    if (p.k === 'flame') { const u = p.t / p.life, x = X(p.x), y = Y(p.y), r = p.r * (1 - u * .8); c.globalAlpha = 1 - u * .5; c.fillStyle = u < .3 ? '#fff3a0' : u < .62 ? '#ffb01f' : '#ff5a2c'; A.el(c, x, y, r, r); c.fill(); c.globalAlpha = 1; return; }
    if (p.t < (p.wait || 0)) return; const u = (p.t - (p.wait || 0)) / (p.life - (p.wait || 0)), o = 1 - u, x = X(p.x), y = Y(p.y); if (x < -60 || x > W + 90) return;
    if (p.k === 'fishy') { const s = Math.sin(Math.min(1, u) * Math.PI / 2); c.save(); c.translate(X(p.x0 + (g.x + p.tx - p.x0) * u), y - p.h * s); c.rotate(u * 9); c.scale(.36, .36); A.fish(c, 0, 0, 25, { t: g.t, dir: 1, c: p.col, lx: 0, ly: -40, scared: 1 }); c.restore(); }
    else if (p.k === 'puff') { c.fillStyle = p.c; c.globalAlpha = Math.min(1, o * 2.4); const r = p.r * (u < .2 ? .75 + u * 1.6 : 1.07) * (.5 + .5 * Math.min(1, o * 1.6)); A.el(c, x, y, r, r); c.fill(); }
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
    const u = p.t / p.life, x = X(p.x) + Math.sin(p.t * 5 + p.ph) * 2.4, y = Y(p.y), r = p.r * (.7 + .3 * Math.min(1, u * 4)); if (x < -10 || x > W + 10 || p.y < (p.u ? 2 : -90 + Math.min(0, cy))) return;
    c.globalAlpha = Math.min(1, (1 - u) * 4) * .85; c.strokeStyle = '#f2ffff'; c.lineWidth = .9; c.fillStyle = '#d8fbff44'; A.el(c, x, y, r, r); c.fill(); c.stroke(); c.fillStyle = '#fff'; A.el(c, x - r * .35, y + r * .35, r * .24, r * .24); c.fill(); c.globalAlpha = 1;
  }
  const count = rest => { const stay = on.chain && g.chain > 1; if (shown > 1 && (showT < 1.1 || stay) && !rest) { const z = zo; c.save(); c.scale(1 / z, 1 / z); lens(1); text(String(shown), W * .5, neat() ? Math.max(160, BY - 170) : Math.max(118, BY - 206) + (sign && !sign.small && sign.t < 1.8 ? (sign2 ? 112 : 62) : sign2 ? 58 : g.wait ? 12 : 0) + (H > W ? H * .48 : 60) * (g.under ? 1 : 0), neat() ? 46 : 78, (neat() ? eightT < 1.7 : shown % 8 === 0) ? '#ffe95c' : '#fff', { k: 1 + punch * .28, a: Math.max(stay ? .6 : 0, Math.min(1, (1.1 - showT) * 3)), ec: '#2b213866' }); lens(z); c.restore(); } };
  // A perfect eight: eight golden fish rise over the sea one after another and burst, high above the road, behind the count and the play.
  function feast(t) {
    for (let i = 0; i < 8; i++) { const u = (eightT - i * .07) / 1.1; if (u < 0 || u > 1) continue; const x = W * (.1 + i * .114), top = Math.max(96, BY - 250) + Math.abs(i - 3.5) * 9, y = top + 90 * (1 - Math.min(1, u * 3)) ** 2;
      if (u < .42) { c.save(); c.translate(x, y); c.scale(.42, .42); c.rotate((i - 3.5) * .08); A.fish(c, 0, 0, 25, { t: t + i, dir: 1, c: 1, lx: 0, ly: -60, scared: 0 }); c.restore(); }
      else { const v = (u - .42) / .58, o = 1 - v; c.globalAlpha = o; for (let j = 0; j < 8; j++) { const a = j * TAU / 8 + i * .3, r = 8 + 30 * (1 - o * o * o); c.fillStyle = (i + j) % 2 ? '#ffd23e' : '#fff4c4'; c.beginPath(); for (let m = 0; m < 10; m++) { const b = m * TAU / 10 + a, q = (m % 2 ? 2 : 4.6) * o + .3; c.lineTo(x + Math.cos(a) * r + Math.cos(b) * q, y + Math.sin(a) * r + 12 * v * v + Math.sin(b) * q); } c.fill(); } c.globalAlpha = 1; } }
  }
  // a school of eight glows from far away
  function shine(t) { if (!g.on.craft) return; for (const r of g.rows) { if (!r.school || !r.w.length) continue; const a = X(r.w[0].x) - 12, b = X(r.w[r.w.length - 1].x) + 12, y = Y(r.y); if (b < -20 || a > W + 20) continue; c.save(); c.translate((a + b) / 2, y - 12); c.scale((b - a) / 2 + 26, 34); const q = c.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, '#fff0a8'); q.addColorStop(.55, '#ffd23e99'); q.addColorStop(1, '#ffd23e00'); c.globalAlpha = .62 + .16 * Math.sin(t * 5); c.fillStyle = q; c.fillRect(-1, -1, 2, 1.35); c.restore(); c.globalAlpha = 1; } }
  // The next level's mood opens out from the gate. Ground and count are the same in both, so only the sky and the sea are there twice, and the old ones are one picture, painted once.
  const oldSky = document.createElement('canvas');
  function opening(t) {
    const u = bloom.t / .7, r = 8 + 620 * u * u * (2 - u), bx = X(bloom.x), by = Y(bloom.y), i = worldOf(bloom.from), j = worldOf(g.level), all = r >= Math.hypot(Math.max(bx, W - bx), Math.max(by, H - by)) + 20;
    if (!bloom.pic) { bloom.pic = true; bloom.at = camX; if (oldSky.width !== cv.width || oldSky.height !== cv.height) { oldSky.width = cv.width; oldSky.height = cv.height; } const o = oldSky.getContext('2d'); o.setTransform(K * dpr, 0, 0, K * dpr, 0, 0); A.world(i, o, W, H, BY - 104, camX, cy, t, WORLDS[i].pal, air, mill); }
    if (!all) c.drawImage(oldSky, 0, 0, W, H); c.save(); if (!all) { A.el(c, bx, by, r, r); c.clip(); } A.world(j, c, W, H, BY - 104, camX, cy, t, WORLDS[j].pal, air, mill); c.restore();
    if (!all) { c.globalAlpha = 1 - u; c.strokeStyle = '#fff'; c.lineWidth = 7; A.el(c, bx, by, r, r); c.stroke(); c.globalAlpha = 1; }
  }
  function scene(level, t, k, rest, segs = g.segs, act = true, mix = false) {
    const w = WORLDS[worldOf(level)], Pal = w.pal; if (mix) opening(t); else A.world(worldOf(level), c, W, H, BY - 104, camX, cy, t, Pal, air, mill);
    // the count, big in the sky. It moves down a little while the level's name is up
    if (act && eightT < 1.7 && !rest) feast(t); if (act) count(rest);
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

  // a block of ice round a fish that Frost has caught
  function ice(x, y, ph) { c.save(); c.translate(x, y); c.rotate(Math.sin(ph * 40) * .07); c.beginPath(); c.roundRect(-10.5, -11.5, 21, 23, 4); c.fillStyle = '#bfeaff'; c.globalAlpha = .5; c.fill(); c.globalAlpha = .95; c.strokeStyle = '#f4fdff'; c.lineWidth = 1.6; c.stroke(); c.beginPath(); c.moveTo(-6, -4); c.lineTo(-1, -9); c.moveTo(-6, 2); c.lineTo(3, -7); c.stroke(); c.restore(); }
  // the bee's wings: folded away until he hovers
  let wing = 0; function wings(x, y, t) { if (wing < .05) return; c.save(); c.translate(x, y); for (const s of [-1, 1]) for (const k of [0, 1]) { c.save(); c.scale(s, 1); c.rotate(-.55 + k * .55 + Math.sin(t * 95) * .4); c.globalAlpha = .75 * wing; c.fillStyle = '#eefaff'; c.strokeStyle = '#33202f'; c.lineWidth = 1.1; A.el(c, 14 - k * 2, 0, 12 - k * 3, 5 - k); c.fill(); c.stroke(); c.restore(); } c.restore(); }
  // With the new rules the fish walk to where he meets them: each one is as far from its place in the plan as he is from it, times WALK. So they are always on the way, all at one pace,
  // and every fish is exactly in its place the moment he can touch it: the gaps, the beat and the aim are the ones the engine laid. FOOT = one turn of the feet per unit of ground.
  const WALK = .1, FOOT = Math.PI / 4.2, strolls = r => on.craft && r.still, stroll = (r, w) => !strolls(r) ? 0 : on.march ? parade(r, w) : Math.min(300, w.x - g.x) * WALK;   // further off he waits, so nobody stands over an edge
  // on.march: the walk of lab/land. The group comes at him shoulder to shoulder at that walking pace (T.walk), from the same distance (r.wake), and the feet go by the clock, twice as fast once it sets off.
  // The first fish is in its place when he lands on it; those behind close up by FILE of the way while he runs along them, so nobody stands still. room = how far the ground reaches behind the last one.
  const FILE = .1, EDGE = 8;
  function parade(r, w) {
    if (airy()) return (r.off || 0) + (w.x - r.w[0].x) * FILE * (r.w[0].x > g.x ? 1 : 0);   // with the heights the engine walks them, on a clock of their own
    const pace = Engine.T.walk / g.v, last = r.x0 + Engine.wide(r), d = w.x - g.x; if (d < -12) return (d + 12) * pace;   // flown over: he walks on
    const file = Math.max(0, w.x - Math.max(g.x, r.x0)) * FILE, s = Engine.segAt(g, last), room = s ? s.b - last - EDGE - Engine.wide(r) * FILE : 0;
    return Math.max(0, Math.min(r.wake * pace, room, (r.x0 - g.x) * pace)) + file;
  }
  // the marching rows, back to front so each one overlaps the one behind it. swim: under water, no feet
  function march(rows, t, rest, swim) {
    for (const r of rows) { if (X(r.x0) > W + 60 || X(r.x0 + Engine.wide(r) + (r.guard ? 90 : 0)) < -60) continue; if (r.guard) A.guard(c, X(r.gx), Y(r.y), Engine.MINI.br, { t, near: Math.max(0, Math.min(1, 1 - (r.gx - g.x - 40) / 130)), lx: X(g.x), ly: Y(g.y + 12), hop: r.on && r.w.length && !r.ice }); for (let i = r.w.length - 1; i >= 0; i--) { const w = r.w[i], x = X(w.x + stroll(r, w)), y = Y(r.y + (w.d || 0)); if (x < -30 || x > W + 30) continue; const near = !rest && !g.ground && w.x - g.x < 70 && w.x > g.x - 4 ? 1 : 0, o = { t: t + w.ph, dir: r.dir, c: w.c ?? r.col, lx: X(g.x), ly: Y(g.y + 12), scared: near || Math.max(quake, fright) > .2 ? 1 : 0, step: strolls(r) ? (r.ice ? 0 : on.march ? (airy() ? beat * 11 + w.ph * 11 : undefined) : 400 - stroll(r, w) * FOOT + w.j) : undefined };
      if (w.k === 'u') { c.save(); c.translate(x, y - 10.5); c.scale(.38, .38); A.urchin(c, 0, 0, 25, { t: t + w.ph, sq: w.hit || 0, flash: w.hit > .6 ? .8 : 0 }); c.restore(); }
      else if (swim) { // upright, though BolBol is not. One small shoal: a slow wave runs along the row, each fish leans into it, his body bends and his tail beats. Never more than 1.6 off the place where he can be landed on
        const R = 9.6, u = t * 3.4 - i * .62 + r.x0, b = calm ? 0 : Math.sin(u) * 1.6, d = r.dir || 1, still = r.ice || calm; c.save(); c.translate(x + (still ? 0 : Math.sin(u * .5) * .8), y - 12.6 - (still ? 0 : b)); c.scale(1, -1); c.rotate(Math.atan(w.a || 0) * .7 + (still ? 0 : -Math.cos(u) * .1 * d)); c.transform(1, still ? 0 : Math.sin(t * 9 + i) * .07, 0, 1, 0, 0); const q = R / 25, k = still ? 1 : 1 + Math.sin(t * 9 + i) * .035; c.scale(q * k * 1.04, q / k);
        c.fillStyle = A.mix(A.FISH ? A.FISH[o.c][1] : '#ffffff', '#ffffff', .25); c.strokeStyle = '#2b213899'; c.lineWidth = 1.6; const f = still ? .2 : .35 + Math.sin(t * 11 + i * 1.3) * .5; A.fish(c, 0, 0, 25, { ...o, t: t * 1.7 + w.ph, lx: (o.lx - x) / q, ly: (y - 12.6 - o.ly) / q }); c.translate(-d * 3, 7); c.rotate(d * f); c.beginPath(); c.moveTo(0, -4); c.quadraticCurveTo(-d * 13, -3, -d * 15, 5); c.quadraticCurveTo(-d * 7, 8, 0, 4); c.closePath(); c.fill(); c.stroke(); c.restore(); }
      else A.walker(c, x, (r.big ? y - Math.max(0, Math.sin(t * 13 + w.i * .8)) * 2.4 : y) - (quake > 0 || fright > 0 ? Math.abs(Math.sin(t * 15 + i * .9)) * 9 * Math.max(quake, fright) : 0), 9, o);
      if (r.ice) ice(x, y - 11, w.ph); if (w.queen) { if (swim) { c.save(); c.translate(0, 2 * y - 25.2); c.scale(1, -1); crown(x, y - 25, .62); c.restore(); } else crown(x, y - 25, .62); } } }
  }
  // the coins that draw a jump. They come in and go out softly, one after another.
  // Each coin is a small picture, made once for each of twelve turns and for a few sizes: on a wide screen there can be a hundred of them, and drawn anew they were a third of the work.
  const coins = new Map();
  function coin(x, y, t) {
    const w = Math.max(.16, Math.abs(Math.cos(t * 4 + x * .02))), n = Math.round((w - .16) / .84 * 11), z = Math.ceil(Math.min(1.2, zo) * 5) / 5, q = K0 * dpr * z, key = n + '/' + q; let v = coins.get(key);
    if (!v) { if (coins.size > 150) coins.clear(); v = document.createElement('canvas'); v.width = v.height = Math.ceil(16 * q); const o = v.getContext('2d'); o.setTransform(q, 0, 0, q, 8 * q, 8 * q); A.coin(o, 0, 0, 5.2, Math.acos(.16 + n / 11 * .84) / 4, true); coins.set(key, v); }
    c.drawImage(v, x - 8, y - 8 + Math.sin(t * 3 + x * .05) * 1.2, 16, 16);
  }
  function line(t) { if (g.mode === 'rest' && g.runs) return; for (const o of g.coins) { const x = X(o.x); if (x < -20 || x > W + 20) continue; const a = o.gone != null ? 1 - (g.t - o.gone) / .25 : Math.min(1, (g.t - o.born) * 5); if (a <= 0) continue; c.globalAlpha = Math.min(1, a); coin(x, Y(o.y) + Math.sin(t * 4 - o.i * .5) * 1.2, t - o.i * .09); c.globalAlpha = 1; } }
  // the urchins that stand alone
  function lone(t) { for (const f of g.foes) { const x = X(f.x); if (x < -30 || x > W + 30) continue; c.save(); c.translate(x, Y(f.y) - 11.5 - Math.abs(Math.sin(t * 3 + f.ph)) * 1.5); c.scale(.42, .42); A.urchin(c, 0, 0, 25, { t: t + f.ph, sq: f.hit || 0, flash: f.hit > .6 ? .8 : 0 }); c.restore(); } }
  // the mini bosses between the waves
  function between(list, t) { for (const m of list) { const x = X(m.x); if (m.st !== 'wait' || x < -50 || x > W + 50) continue; A.mini(c, x, Y(m.y), m.r, { t: t + m.x, near: Math.max(0, Math.min(1, 1 - (m.x - g.x - 30) / 130)), lx: X(g.x), ly: Y(g.y + 12) }); } }
  // In the widest picture he and the birds are drawn a little bigger than they are, or they would be too small to read. His feet and a bird's back stay exactly where they are.
  const near2 = () => airy() && zo < 1 ? Math.min(1.7, 1 / Math.sqrt(zo)) : 1;
  // The birds. They come towards him, and each is exactly where the engine laid it when he reaches it. One that has carried him dips under his weight and flies off; when the streak is over the others leave too.
  function flyers(t) {
    for (const b of g.birds) { const d = b.x - g.x, away = b.st !== 'wait' && !(g.met === b.id && g.edge && g.popT < .3); if (away) b.off = (b.off || 0) + 1 / 60; const u = b.off || 0, ease = Math.min(1, Math.abs(d) / 90), dip2 = b.st === 'used' ? 9 * Math.exp(-b.t * 5) * Math.cos(b.t * 9) : 0;
      const x = X(b.x + (b.st === 'wait' ? Math.max(0, d) * .1 : 0) - 130 * u - 60 * u * u), y = Y(b.y + Math.sin(t * 3 + b.i * 2) * 4 * ease - dip2 + 40 * u + 190 * u * u); if (x < -40 || x > W + 50 || y < -40 || y > H + 40) continue; c.save(); c.translate(x, y - 21); c.scale(near2(), near2()); c.translate(-x, 21 - y); A.bird(c, x, y, { t: t + b.i * .37, load: b.st === 'used' && !away ? 1 : 0, fast: away ? 1 : 0 }); c.restore(); }
  }
  // near the top of the speed the air itself goes by: thin lines, no meter
  //   In the second try they start with the second clean wave and lie behind everything that is played with, and so does his trail.
  function air2(t) {
    if (!g.rush || !g.on.speed || g.mode !== 'run') { ghost.length = 0; return; } const a = Math.max(0, Math.min(1, (g.pace - .12) / .88)), on2 = g.pace > .15 ? .35 + .65 * a : 0, e = calm ? 0 : Math.min(1, on2 + .3 * kick * (on2 ? 1 : 0));
    if (e) { c.save(); c.lineCap = 'round'; c.strokeStyle = '#fff'; const n = 6 + Math.round(12 * a); for (let i = 0; i < n; i++) { const far = i % 3, span = W + 260, u = W + 120 - ((camX * (1.5 + (2 - far) * .45) + i * 173) % span), y = BY - 268 + (i * 97 % 262), l = (34 + i % 4 * 18) * (.7 + 1.1 * a) + 26 * kick; c.globalAlpha = e * (.62 - far * .16); c.lineWidth = 2.3 - far * .6; c.beginPath(); c.moveTo(u, y); c.lineTo(u + l, y); c.stroke(); } c.restore(); }
    const p = ghost[ghost.length - 1]; if (p && (g.x < p.x || g.under !== p.u)) ghost.length = 0; ghost.push({ x: g.x, y: g.y + 13, t, u: g.under }); const keep = .06 + .16 * g.pace; while (ghost.length && t - ghost[0].t > keep) ghost.shift();
    if (g.pace > .15 && ghost.length > 2) { c.save(); c.lineCap = 'round'; for (const [w, col, al] of neat() ? [[14, '#ffffff', .3], [5, '#ffffff', .7]] : [[19, '#ffb01f', .34], [12, '#ffe08a', .55], [5, '#ffffff', .8]]) for (let i = 1; i < ghost.length; i++) { const u = i / ghost.length; c.globalAlpha = al * u * (.5 + .5 * a); c.strokeStyle = col; c.lineWidth = Math.max(.5, w * u); c.beginPath(); c.moveTo(X(ghost[i - 1].x) - 3, Y(ghost[i - 1].y)); c.lineTo(X(ghost[i].x) - 3, Y(ghost[i].y)); c.stroke(); } c.restore(); }
  }
  function swift(t) { if (g.rush) return; const a = calm || !g.on.speed ? 0 : Math.max(0, g.pace - .55) / .45; if (!a) return; c.save(); c.lineCap = 'round'; c.strokeStyle = '#fff'; for (let i = 0; i < 9; i++) { const span = W + 200, u = W + 80 - ((t * (430 + i * 47) + i * 137) % span), y = BY - 250 + i * 33 + (i % 3) * 8, l = 30 + i % 4 * 16 + 34 * a; c.globalAlpha = a * (.42 - i % 3 * .1); c.lineWidth = 1.7 - i % 3 * .4; c.beginPath(); c.moveTo(u, y); c.lineTo(u + l, y); c.stroke(); } c.restore(); }
  // the ribbon behind him, from the trail he wears
  const path = [];
  function ribbon(at) {
    const T1 = TRAILS.find(q => q.id === mem.trail); if (!T1 || g.mode !== 'run') { path.length = 0; return; } const p0 = path[path.length - 1]; if (p0 && (p0.u !== g.under || g.x < p0.x)) path.length = 0; if (!p0 || g.t - p0.t > .012) path.push({ x: g.x, y: g.y + 12, t: g.t, u: g.under }); while (path.length && g.t - path[0].t > .34) path.shift();
    if (path.length < 3) return; c.save(); c.lineCap = 'round'; T1.c.forEach((col, j) => { const off = (j - (T1.c.length - 1) / 2) * 4.6; c.strokeStyle = col; for (let i = 1; i < path.length; i++) { const u = i / path.length; c.globalAlpha = u * .85; c.lineWidth = 1 + 3.8 * u; c.beginPath(); c.moveTo(X(path[i - 1].x) - 4, at(path[i - 1].y) + off * u); c.lineTo(X(path[i].x) - 4, at(path[i].y) + off * u); c.stroke(); } }); c.restore();
  }
  function boss(t) {
    const B = g.boss; if (!B || B.st === 'burst') return; const x = X(B.x), y = Y(B.y); if (x < -90 || x > W + 90) return; const D = g.drill, u = D ? Math.min(1, D.t / .34) : 0;
    if (g.under) { c.save(); c.translate(0, 2 * y); c.scale(1, -1); }   // the right way up: he looks down at whoever comes, and the rings are on his belly
    A.boss(c, x - (B.st === 'bonk' ? 16 * Math.max(0, 1 - B.t / .3) : 0), y, B.r, { t, rage: B.st === 'bonk' ? rage : 0, up: B.to && B.st === 'wait' && B.t < Engine.FLIP.boss.slide ? 5 * Math.sin(Math.PI * B.t / Engine.FLIP.boss.slide) : bossY, sea: g.under, lx: X(g.x), ly: g.under ? 2 * y - Y(g.y + 12) : Y(g.y + 12), mad: B.st === 'wait' ? heat : 0, hits: B.hits, near: B.st === 'wait' && !g.charge ? Math.max(0, Math.min(1, 1 - (B.x - g.x - 40) / 170)) : 0, drill: u, wob, laugh: B.st === 'bonk' || B.st === 'over' }); if (g.under) c.restore();
  }
  // ---- the two sides. The land as always, and right under the surface the sea, where everything he does is turned over: the rows hang from the surface, his jumps go down, and he floats back up.
  //   ceil = where the surface is on the screen, for the height the camera looks at. While dip runs from 0 to 1 the land slides out at the top and the sea comes up from below. link = keeps BolBol on one line while that happens.
  const seaTop = () => (H0 > W0 ? 118 : 60) * H / H0, ease = u => u * u * (3 - 2 * u), base = () => BY + link, ceil = () => { const a = base(), b = seaTop(); return a + (b - a) * ease(dip); }, lift = () => ceil() - base();
  const SY = y => g.under ? ceil() + y - cy : Y(y) + (dip > 0 ? lift() : 0), midY = () => SY(g.y) + (g.under ? 14 : -14) + hop;
  const flat = f => { c.save(); c.scale(1, -1); c.translate(0, -ceil() - BY); f(); c.restore(); };   // upright again, for a moment, inside the sea
  function below(level, t, rest, act) { flat(() => { const i = worldOf(level), pal = WORLDS[i].pal; Sea.draw(c, W, H, ceil() - cy, camX, t, pal, calm, (v, hy) => A.world(i, v, W, 232, hy + (window.COAST.shore || 0) - 104, camX, 0, t, pal, air, mill)); if (act) count(rest); }); }
  const ground = (segs, Pal, w, k) => segs.forEach((s, i) => { const a = X(s.a), b = X(s.b); if (b < -40 || a > W + 40) return; const l = segs[i - 1], r = segs[i + 1]; A.terrace(c, Math.max(-30, a), Math.min(W + 30, r && r.a <= s.b + 1 && r.y === s.y ? b + 1 : b), Y(s.y), H + 20, camX, Pal, k, pattern(w.ground), a > -30 && (!l || l.b < s.a - 1 || l.y < s.y), b < W + 30 && (!r || r.a > s.b + 1 || r.y < s.y), w.ground, air); });
  // The shaft he drills: dark, straight down through the stone.
  function shafts(u) { for (const d of digs) { const x = X(d.x), w = d.wide || 17; if (d.u !== u || x < -60 || x > W + 60) continue; c.fillStyle = '#160d24'; c.beginPath(); if (w < 20) c.roundRect(x - w, Y(d.y) - 3, w * 2, H, 5); else { c.moveTo(x - w - 6, Y(d.y) - 3); for (let i = 0; i < 9; i++) c.lineTo(x - w + (i % 2 ? 8 : -4), Y(d.y) + 8 + i * 20); c.lineTo(x - w, H + 60); c.lineTo(x + w, H + 60); for (let i = 8; i >= 0; i--) c.lineTo(x + w - (i % 2 ? 8 : -4), Y(d.y) + 8 + i * 20); c.lineTo(x + w + 6, Y(d.y) - 3); c.closePath(); } c.fill(); c.fillStyle = '#ffc53d'; c.fillRect(x - w - 4, Y(d.y) - 4, 5, 4); c.fillRect(x + w - 1, Y(d.y) - 4, 5, 4); } }
  // One side of the world. act = he is on it; otherwise it is only sliding out of view.
  function side(u, act, t, k, rest, him) {
    const was = cy, Q = act ? g : g.past || {}, lv = act ? g.level : pastLevel; if (!act) cy = cyP; c.save(); if (u) { c.translate(0, ceil() + BY); c.scale(1, -1); } else if (dip > 0) c.translate(0, lift());
    const segs = Q.segs || [], loose = act ? Engine.trip(g) : !segs.length;
    if (u) below(lv, t, rest, act); else scene(lv, t, k, rest && act, segs, act);
    if (!u && loose) A.wave(c, W, H, Y(-3), 1.6, 15, 1.3, t, WORLDS[worldOf(lv)].pal[10], '#ffffffcc');
    shafts(u);
    if (act) field(t, k, rest, him, u, loose || u); else { decks(t, k, Q.decks || []); march((Q.rows || []).concat(Q.hrows || []), t, rest, loose || u); between(Q.minis || [], t); for (const p of P) if (!!p.u === u && p.k !== 'drop') particle(p); }
    if (!u) for (const p of P) if (p.k === 'drop' && (!act || dip > 0)) particle(p);
    c.restore(); cy = was;
  }
  // Both at once: the surface is the line between them, the land on it and the sea under it, so he goes through it in one move. Later the cut slides on up, off the screen.
  function both(t, k, rest, him) {
    const e = Math.max(0, dip * 2 - 1), cutY = ceil() - (g.under ? cy : cyP) - (H - BY) * e * e;   // the cut slides off the screen at the end
    if (cutY > -8) { c.save(); c.beginPath(); c.rect(-60, -80, W + 120, cutY + 80); c.clip(); side(false, !g.under, t, k, rest, him); c.restore(); }
    c.save(); c.beginPath(); c.rect(-60, cutY, W + 120, H - cutY + 80); c.clip(); side(true, g.under, t, k, rest, him); c.restore();
    if (cutY > -8 && dip < 1) { c.fillStyle = '#ffffffcc'; c.fillRect(-60, cutY - 1.5, W + 120, 3); }
  }

  // The clock no longer fits evenly into the pictures, so he is drawn where he is between two steps. Else he would tremble at speed.
  function draw() { const x = g.x, y = g.y, go = g.mode === 'run' && !g.drill && !g.bore && !g.daze && stop <= 0; if (go) { if (!g.wall) g.x += g.hv * acc; if (!g.ground && !g.float) g.y -= g.vy * acc * Engine.tall(g); } try { paintAll(); } catch (e) { if (c.reset) c.reset(); throw e; } finally { g.x = x; g.y = y; lens(zo); } }
  // Everything that is played with, on the side he is on.
  function field(t, k, rest, him, u, loose) {
      const gates = g.gates.map(G => [X(G.x), Y(G.y), { n: G.to, t, done: !!G.at, wind: air + Math.sin(t * 2) * .15 }, G]).filter(q => q[0] > -90 && q[0] < W + 90);
      for (const q of gates) A.gateBack(c, ...q);
      air2(t); decks(t, k); shine(t); march(Engine.rowsOf(g), t, rest, loose);
      if (g.boss && !(g.wait && g.wait.side) && (g.boss.st !== 'burst' || (neat() && on.moment))) for (const q of gates) if (Math.abs(q[3].x - g.boss.x) < (neat() && on.moment ? 200 : 130)) A.doors(c, q[0], q[1], doors, t);
      line(t); lone(t); between(g.minis, t); flyers(t);
      const inside = g.drill && g.drill.t > .06; if (!inside) boss(t);
      for (const p of P) if (!!p.u === u && p.k !== 'drop') particle(p); if (!u && dip <= 0) for (const p of P) if (p.k === 'drop') particle(p);
      if (!rest) { streaks(t); swift(t); }
      if (!rest && !g.ground && g.hv > g.v * 1.15) { c.strokeStyle = '#fff'; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.globalAlpha = .55 - i * .12; c.lineWidth = 1.6 - i * .3; const yy = Y(g.y + 8 + i * 7), x1 = X(g.x) - 11 - i * 2, l = 13 + 7 * Math.sin(t * 40 + i * 2); c.beginPath(); c.moveTo(x1, yy); c.lineTo(x1 - l, yy + g.vy * -.02); c.stroke(); } c.globalAlpha = 1; }
      if (heat > .03 && !rest) rush(t);
      ribbon(Y);
      // him
      if (fly) { if (!fly.sea) him(X(fly.x), Y(fly.y), fly.r, { dizzy: true, spin: 1 }); }
      else if (!(g.safe > 0 && Math.floor(g.safe * 14) % 2)) { const s = Engine.floor(g); if (s && !g.ground) { c.fillStyle = '#1b1028'; c.globalAlpha = Math.max(.08, .3 - (g.y - s.y) * .002); A.el(c, X(g.x), Y(s.y) + 1, Math.max(3, 8 - (g.y - s.y) * .04), 1.7); c.fill(); c.globalAlpha = 1; } 
      if (g.rocket || g.slam) { const x = X(g.x), y = Y(g.y + 13), r = (g.slam ? 34 : 26) + Math.sin(t * 20) * 2.5, q = c.createRadialGradient(x, y, 3, x, y, r); q.addColorStop(0, '#fff3a0'); q.addColorStop(.45, '#ff9a2ecc'); q.addColorStop(1, '#ff5a2d00'); c.fillStyle = q; A.el(c, x, y, r, r); c.fill(); }
      if (g.slam && g.slam.t > Engine.ROCKET.hang) { const x = X(g.x), y = Y(g.y); c.fillStyle = '#ff8a1fcc'; c.beginPath(); c.moveTo(x - 13, y - 10); c.lineTo(x - 3, y - 92 - Math.sin(t * 60) * 8); c.lineTo(x + 13, y - 10); c.fill(); c.fillStyle = '#ffe95c'; c.beginPath(); c.moveTo(x - 8, y - 10); c.lineTo(x - 1, y - 62 - Math.sin(t * 70) * 6); c.lineTo(x + 8, y - 10); c.fill(); }
      if (halo > .03 && !rest) { const x = X(g.x), y = Y(g.y + 13 + bounce()) + (u ? -hop : hop), r = 30 + 4 * Math.sin(t * 22), q = c.createRadialGradient(x, y, 4, x, y, r); q.addColorStop(0, '#fffbe0'); q.addColorStop(.45, '#ffd23ecc'); q.addColorStop(1, '#ffb01f00'); c.save(); c.globalAlpha = halo; c.fillStyle = q; A.el(c, x, y, r, r); c.fill(); c.restore(); }
      wings(X(g.x), Y(g.y + 15) + (u ? -hop : hop), t); him(X(g.x), Y(g.y + bounce()) + (u ? -hop : hop), -tip * Math.PI / 2 + roll, { drop: !rest && !g.ground && g.vy > 40, spin: (g.slam || g.bore ? 14 : g.spin) + heat * 5 + wound * 5, phi: g.phi + heat * t * 40 + wound * t * 14 }); }
      if (!fly) if (inside) boss(t);
      for (const q of gates) A.gateFront(c, ...q);
  }
  function paintAll() {
    if (on.coast) Coast.near(g.level);
    const t = g.t, k = K * dpr, rest = g.mode === 'rest'; c.setTransform(k, 0, 0, k, 0, 0); c.save();
    if (shake) c.translate(rnd(-shake, shake) * .6, rnd(-shake, shake));
    const qk = quake * quake * (calm ? .15 : 1); if (qk > .002) { c.translate(W / 2, H / 2); c.scale(1 + .07 * qk, 1 + .07 * qk); c.rotate(Math.sin(t * 47) * .012 * qk); c.translate(-W / 2 + Math.sin(t * 61) * 4 * qk, -H / 2 + Math.sin(t * 78) * 9 * qk); }
    const zx = X(g.x) + 20, zy = midY(); c.translate(zx, zy); c.scale(zoom, zoom); c.translate(-zx, -zy);
    const him = (x, y, rot, o) => { c.save(); c.translate(x, y); { const f = near2(); if (f !== 1) c.scale(f, f); } if (rot) { c.translate(0, -14); c.rotate(rot); c.translate(0, 14); } c.scale(.35, .35); A.hero(c, 0, 0, Object.assign({ skin: skin(), phi: g.phi, spin: g.spin, sx, sy, lean, t, look: 1.5 }, o)); c.restore(); };
    if (dip > 0) both(t, k, rest, him);
    else if (bloom && on.coast) { scene(g.level, t, k, rest, g.segs, true, true); field(t, k, rest, him, false, false); }
    else if (bloom) { // two worlds at once: the old one, and the new one opening out from the gate
      const u = bloom.t / .7, r = 8 + 620 * u * u * (2 - u), bx = X(bloom.x), by = Y(bloom.y); if (r < Math.hypot(Math.max(bx, W - bx), Math.max(by, H - by)) + 20) scene(bloom.from, t, k, rest); c.save(); A.el(c, bx, by, r, r); c.clip(); scene(g.level, t, k, rest); c.restore();
      c.globalAlpha = 1 - u; c.strokeStyle = '#fff'; c.lineWidth = 7; A.el(c, bx, by, r, r); c.stroke(); c.globalAlpha = 1; field(t, k, rest, him, false, false);
    } else side(false, true, t, k, rest, him);
    // points climbing behind him
    for (const w of words) { if (w.t < 0) continue; if (!!w.u !== g.under) continue; const u = w.t, r0 = 30 * (1 - Math.exp(-u * 2.6)), y = w.pts ? SY(w.y) + 27 + r0 * .25 : SY(w.y) + (w.u ? 6 + r0 : -r0), a = Math.min(1, ((w.up ? 1.3 : .85) - u) * 6), k = u < .09 ? .6 + u / .09 * .6 : u < .16 ? 1.2 - (u - .09) / .07 * .2 : 1; { const px = w.pts ? w.pts : w.gold ? 30 : w.big ? 13 : w.up ? 15 : 10; c.font = px + 'px Lalezar,"Arial Black",Impact,sans-serif'; const half = c.measureText(w.s).width / 2 + 5, x0 = X(w.x); if (w.big && x0 < -half) continue; w.at = Math.max(half, Math.min(W - half, x0)); }
      text(w.s, w.at, y, w.pts ? w.pts : w.gold ? 30 : w.big ? 13 : w.up ? 15 : 10, w.gold ? '#ffd23e' : w.up ? '#ff5a4d' : w.c || '#fff', { k, a, ec: w.up ? '#fff' : '#2b2138' }); }
    if (tally) { const q = tally.t, u = tally.n / tally.of, done = tally.n === tally.of, px = 13 + 13 * u; text('+' + num(tally.sum), Math.max(px * 2.15 + 8, X(g.x) - 8), SY(g.y) + (g.under ? 1 : -1) * (44 + 14 * u), px, done ? '#ffd23e' : '#fff', { a: Math.min(1, (1.3 - q) * 4), k: 1 + Math.max(0, .1 - q) * (done ? 5 : 2) }); }
    c.restore(); lens(1); c.setTransform(K * dpr, 0, 0, K * dpr, 0, 0);                    // from here on the numbers, always at the same size
    if (glow > 0) { c.globalAlpha = glow * .3; c.fillStyle = '#bffcff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (flash > 0) { c.globalAlpha = Math.min(.45, flash); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (ouch > 0) { const a = c.createRadialGradient(W / 2, H * .55, Math.min(W, H) * .2, W / 2, H * .55, Math.max(W, H) * .62); a.addColorStop(0, '#ff2d2d00'); a.addColorStop(1, '#e0142a'); c.globalAlpha = Math.min(.85, ouch); c.fillStyle = a; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (wipe > 0 && runs > 1) { c.globalAlpha = wipe; c.fillStyle = '#fff4dc'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    const under = H > W ? 76 / K : 0, ey = Math.max(H * .13, under + 27); // under = below the level buttons
    if (!rest) {
      const x2 = (x, y, px) => { if (gold > .02) text('x2', x, y, px, '#ff7fae', { a: Math.min(1, gold * 1.4), k: .7 + .3 * gold + .06 * Math.sin(t * 12) }); };
      if (on.chain) { // the chain to beat, and it climbs with him once he is past it. The points are small print
        const beat = g.top > g.best, v = Math.max(g.best, g.top); if (neat()) drawScore(23, 34, g.score > (on.daily ? (mem.day.id === ran ? mem.day.score : 0) : mem.score) && (mem.score || on.daily) ? '#ffd23e' : '#fff'); else if (v) { text(num(v), W / 2 + 9, 24, 27, beat ? '#ffd23e' : '#fff'); c.font = '27px Lalezar,"Arial Black",Impact,sans-serif'; crown(W / 2 - 6 - c.measureText(num(v)).width / 2, 23, beat ? 1 + .08 * Math.sin(t * 9) : 1); }
        if (!on.open && !on.craft) text(num(g.score), 12, 24, 13, gold > .5 ? '#ffd23e' : '#fff', { al: 'left' }); x2(20, 41, 13);
      } else { text(num(g.score), W / 2, 24, 27, gold > .5 ? '#ffd23e' : '#fff'); c.font = '27px Lalezar,"Arial Black",Impact,sans-serif'; x2(W / 2 + c.measureText(num(g.score)).width / 2 + 17, 24, 19); }
      if (sign2) { const q = sign2.t; text(sign2.s, W / 2, sign ? 150 : 88, 44, '#ffd23e', { a: Math.min(1, q * 10, (1.1 - q) * 5), k: q < .12 ? .5 + q / .12 * .7 : q < .22 ? 1.2 - (q - .12) * 2 : 1 }); }
      if (queue[0]) { const Q = queue[0], q = Q.t, end = queue.length > 1 ? 1.1 : 1.6, a = Math.min(1, q * 9, (end - q) * 5), k = q < .12 ? .6 + q / .12 * .5 : q < .2 ? 1.1 - (q - .12) * 1.25 : 1; text(Q.s, W / 2, 78, 27, '#ffd23e', { a, k }); if (Q.sub) text(Q.sub, W / 2, 99, 15, '#fff', { a }); }
      const hy = 68, hx0 = 14, hd = 12;
      for (let i = 0; i < (neat() ? 0 : g.spare); i++) { const x = 14 + i * 12, y = g.lives ? 86 : 68; c.strokeStyle = '#2b2138'; c.lineWidth = 4.6; c.lineCap = c.lineJoin = 'round'; const v = () => { c.beginPath(); [0, 5].forEach(o => { c.moveTo(x - 4, y + o); c.lineTo(x, y - 4 + o); c.lineTo(x + 4, y + o); }); c.stroke(); }; v(); c.strokeStyle = '#ffd23e'; c.lineWidth = 2.2; v(); }
      // how far to the next gate
      const lv = g.level, G1 = Engine.GATES[lv - 1], near = !!g.wait, bw = 92, bx = W / 2 - bw / 2, u = near && g.boss ? 1 : Engine.progress(g);
      if (on.open) text('x' + g.times.toFixed(1), W / 2, 50, 22, '#ffd23e'); else {
      const bar = (w, h, col) => { c.strokeStyle = col; c.lineWidth = h; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, 44); c.lineTo(bx + w, 44); c.stroke(); };
      bar(bw, 8, '#2b2138'); bar(bw, 4.6, '#ffffff55'); if (u > .01) bar(bw * u, 4.6, near && Math.sin(t * 12) > 0 ? '#fff' : '#ffd23e'); text(String(lv), bx - 11, 45, 13, '#fff'); if (G1) text(String(lv + 1), bx + bw + 11, 45, 13, near ? '#ffd23e' : '#ffffffcc'); }
      if (sign) { const q = sign.t, a = Math.min(1, q * 8, (2 - q) * 4), z = sign.small ? .62 : q < .12 ? .5 + q / .12 * .7 : q < .22 ? 1.2 - (q - .12) * 2 : 1, y = sign.small ? 78 : 86; text('Level ' + sign.n, W / 2, y, 40, '#ffd23e', { a, k: z }); text(Engine.wet(g, sign.n) ? 'Under water' : WORLDS[worldOf(sign.n)].name, W / 2, y + (sign.small ? 19 : 28), sign.small ? 13 : 19, '#fff', { a }); }
      const hat = (x, y, k = 1, a = 1, r = 0) => { c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(r); c.scale(.38 * k, .38 * k); c.fillStyle = '#c9314f'; c.strokeStyle = '#2b2138'; c.lineWidth = 3.4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-14, 8); c.lineTo(-10, -13); c.lineTo(10, -13); c.lineTo(14, 8); c.closePath(); c.stroke(); c.fill(); c.strokeStyle = '#f2a11f'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -13); c.quadraticCurveTo(14, -18, 15, -4); c.stroke(); c.restore(); }; 
      if (neat()) { // one empty BolBol at a time: every coin flies into him, and when he is full he is a life
        const most = Engine.CRAFT.most, at = Math.min(g.lives + 1, most), tx = LIFE.x + at * LIFE.d, ty = LIFE.y - LIFE.h / 2, u = g.lives < most ? Math.max(0, g.purse - flies.length) / Engine.CRAFT.coins : 1, k1 = flies.some(f => f.t > .34) ? 1.12 : 1;
        for (let i = 0; i <= most; i++) life(LIFE.x + i * LIFE.d, LIFE.y, i <= g.lives ? 1 : i === at ? u : 0, (i === g.lives && full < .4 ? 1 + Math.sin(full / .4 * Math.PI) * .5 : 1) * (i === at ? k1 : 1));
        for (const f of flies) { const v = f.t / .42, e = v * v * (3 - 2 * v); A.coin(c, f.x + (tx - f.x) * e, f.y + (ty - f.y) * e - Math.sin(v * Math.PI) * 14, 4.4 - 2 * v, t); }
      } else for (let i = 0; i < g.lives; i++) hat(14 + i * 12, hy);
      if (lost < 1.1) { const u = lost, z = u < .32 ? 1 + Math.sin(u / .32 * Math.PI) * 1.6 : 1, f = Math.max(0, u - .32); if (neat()) life(LIFE.x + (g.lives + 1) * LIFE.d + f * 26, LIFE.y - f * 70 + f * f * 330, 1, 1 + (z - 1) * .4, Math.min(1, (1.1 - u) * 4), f * 7); else hat(hx0 + g.lives * hd + f * 26, hy - f * 70 + f * f * 330, z, Math.min(1, (1.1 - u) * 4), f * 7); }   // the life the boss knocked off him
    } else if (!g.runs) { text('BOLBOL', W / 2, H * .15, 56, '#fff'); text('POP', W / 2, H * .15 + 45, 64, '#ffd23e'); if (on.daily) text(dayName(), W / 2, H * .15 + 88, 18, '#ffd23e'); if (g.best) text((on.daily ? "Today's best " : 'Best ') + num(g.best) + (on.chain ? ' in a row' : ''), W / 2, H * .15 + (on.daily ? 108 : 86), 16, '#fff'); }
    else {
      const a = Math.min(1, Math.max(0, (g.restT - .3) * 6)), G1 = Engine.GATES[g.level - 1], next = HEROES.find(h => !mem.owned.includes(h.id)), had = wasDaily ? "Today's best " : 'Best ';
      if (on.open) {
        text(num(g.lastChain), W / 2, ey + 4, 68, '#fff', { a, k: .85 + .15 * a }); text(g.lastChain === 1 ? 'pop' : 'pops', W / 2, ey + 40, 17, '#fff', { a });
        text(nb ? 'New best' : 'Best ' + num(mem.open.pops), W / 2, ey + 60, 18, '#ffd23e', { a }); text('Top speed x' + g.fastest.toFixed(1), W / 2, ey + 84, 22, '#fff', { a });
      } else if (reels) {
        const done = g.restT >= reelEnd(), b = done ? Math.min(1, (g.restT - reelEnd()) * 6) : 0, D = digits(), px = Math.min(58, (W - 40) / (D * .72)), best = wasDaily ? mem.day : mem;
        drawReels(ey + 6, px, a); text(practice ? 'Practice, not counted' : nbS ? 'New best score' : had + num(best.score), W / 2, ey + 51, 17, nbS ? '#ffd23e' : '#fff', { a: practice ? a : b, k: nbS ? .8 + .2 * b : 1 });
        text(num(g.lastChain), W / 2, ey + 82, 40, '#fff', { a: b, k: .7 + .3 * b }); text('longest streak' + (practice ? '' : nb ? ', new best' : ', best ' + num(best.chain)), W / 2, ey + 107, 15, nb && !practice ? '#ffd23e' : '#fff', { a: b });
      } else if (on.chain) {
        text(num(g.lastChain), W / 2, ey + 4, 68, '#fff', { a, k: .85 + .15 * a }); text('in a row', W / 2, ey + 40, 17, '#fff', { a });
        text(practice ? 'Practice, not counted' : nb ? 'New best' : had + num(wasDaily ? mem.day.chain : mem.chain), W / 2, ey + 60, 18, '#ffd23e', { a }); text(on.craft ? taps.perfect + ' of ' + taps.all + (taps.all === 1 ? ' leap' : ' leaps') + ' perfect, level ' + g.level : num(g.last) + ' points, level ' + g.level, W / 2, ey + 79, 13, '#fff', { a });
      } else {
        text(num(g.last), W / 2, ey, 50, '#fff', { a, k: .85 + .15 * a }); text(practice ? 'Practice, not counted' : nb ? 'New best' : had + num(wasDaily ? mem.day.best : mem.best), W / 2, ey + 34, 18, nb ? '#ffd23e' : '#fff', { a });
        text((g.lastChain > 1 ? g.lastChain + ' in a row, level ' : 'Level ') + g.level, W / 2, ey + 56, 15, '#fff', { a }); text(g.wait ? 'The gate was right there' : G1 && Engine.left(g) > 0 ? num(Engine.left(g)) + ' short of the next gate' : G1 ? 'The gate was close' : 'The last level', W / 2, ey + 76, 13, '#ffd23e', { a });
      }
      if (on.heroes && !on.open && !practice && (won || next)) text(won ? won.n > 1 ? won.n + ' new heroes' : won.name + ' is yours' : 'Next hero at ' + next.at, W / 2, ey + (reels ? 129 : 97), won ? 20 : 13, won ? '#ffd23e' : '#fff', { a: reels && g.restT < reelEnd() ? 0 : a, k: won ? 1 + .05 * Math.sin(t * 6) : 1 });
      if (wasDaily) text('Daily run, ' + dayName(ran) + (mem.day.days > 1 ? ', ' + mem.day.days + ' days in a row' : ''), W / 2, ey + (reels ? 146 : 115), 13, '#fff', { a });
    }
  }
  let last = 0, acc = 0;
  // The boss goes down: everything holds for a blink (hold), runs slowly (slow, for `last`), and is back at full speed (over `back`). Seconds on the player's clock. Only the picture and the rules slow down: the speed he had, the chain and the music do not.
  //   A tap in that moment is kept and counts as soon as it is over.
  const MOMENT = { hold: .09, last: .3, back: .22, slow: .3, near: 1.07 }, busy = () => mo > 0 && g.mode === 'run';
  function tick(dt) { if (stop > 0) { stop -= dt; S.frame(g); return; }
    if (mo > 0) { mo = Math.max(0, mo - dt); dt *= mo > MOMENT.back ? MOMENT.slow : 1 - (1 - MOMENT.slow) * mo / MOMENT.back; if (!mo && kept) { const k = kept; kept = null; if (g.mode === 'run') { Engine.press(g); if (k.up) Engine.release(g); } } }
    acc += dt * (g.mode === 'run' ? g.rate * g.tide : 1); const h = 1 / 120; while (acc >= h) { Engine.step(g, h); if (g.y > apex) apex = g.y; if (on.missions && g.fever && g.mode === 'run') cheer(Missions.count(M, 'hot', h)); acc -= h; flush(); } S.frame(g); look(dt); }
  function meanwhile() { if (on.daily && g.mode === 'rest' && idOf(clock()) !== today) ready(); const over = g.mode === 'rest' && g.runs > 0 && g.restT > .5; picksOn = over; const hide = !over || on.daily; if (picks.hidden !== hide) picks.hidden = hide; const o2 = g.mode === 'rest' && (!g.runs || g.restT > .5); if (o2 !== footOn) { foot.hidden = !(footOn = o2); shopText(); } if (g.mode !== 'rest') wasDaily = on.daily; }
  function frame(now) { requestAnimationFrame(frame); let dt = Math.min(.05, (now - last) / 1000 || 0) * SLOW; last = now; const SH = window.Shell; if (SH) { dt = SH.pace(dt, { c, cv, W, H, K, dpr }); if (dt === null) { S.frame(g); drawShop(performance.now() / 1000); return; } } tick(dt); draw(); drawShop(g.t); meanwhile(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { S.sleep(); if (mem) keep(); pid = null; if (g) g.held = false; } });
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => mem);
  try { document.fonts.load('40px Lalezar', 'BOLBOL 0123'); } catch (e) {}
  const go = d => { d = d || {}; g = Engine.make(); load(d.missions ? d : saved); (q.get('on') || '').split(',').forEach(r => { if (r in on) on[r] = true; }); (q.get('off') || '').split(',').forEach(r => { if (r in on) on[r] = false; }); dress(on.coast); Coast.outline(on.coast && on.rim); ready(); show(); g.view = W0 * 1.27; g.from = Math.max(1, Math.min(9, +q.get('level') || 1)); if (g.from > 1) Engine.reset(g); mark(); if (q.get('hold') !== '1') requestAnimationFrame(frame); };
  hot && hot.ready ? hot.ready(go) : go(hot && hot.data);
  window.__game = {
    size,
    // for the shell: begin a run ('daily', 'open' for the open speed run, or a free one), leave one, and where his feet are on the screen
    begin(kind) { on.daily = kind === 'daily'; if ('open' in on) on.open = kind === 'open'; g.from = 1; ready(); g.restT = 9; Engine.press(g); Engine.release(g); flush(); },
    // the test corner: what can be switched, what it is set to, and starting right before the first boss
    trial: { get sky() { return on.sky ? 'New' : 'Live'; }, get craft() { return on.craft ? 'New' : "Today's"; }, get pace() { return speed === 'gentle' ? 'Slower' : "Today's"; }, get moment() { return on.moment ? 'On' : 'Off'; }, get march() { return on.march ? 'Old' : 'Live'; }, get share() { return on.share ? '69%' : 'Last fish'; }, get speed() { return speed === 'steady' ? 'Balanced' : 'Before'; }, get mini() { return { target: 'craft' in on ? 'On' : 'Target', block: 'Blocker', mixed: 'Mixed', '': 'Off' }[mini]; }, get heroes() { return mem.owned.length === HEROES.length ? 'All open' : mem.owned.length + ' open'; },
      turn(k) { if (k === 'sky') on.sky = !on.sky; else if (k === 'craft') { on.craft = !on.craft; nb = false; } else if (k === 'moment') on.moment = !on.moment; else if (k === 'march') on.march = !on.march; else if (k === 'pace') speed = speed === 'gentle' ? 'steady' : 'gentle'; else if (k === 'share') on.share = !on.share; else if (k === 'speed') speed = speed === 'steady' ? 'fast' : 'steady'; else if (k === 'mini') { const O = ['', 'target', 'block', 'mixed']; mini = 'craft' in on ? (mini ? '' : 'target') : O[(O.indexOf(mini) + 1) % 4]; } else if (k === 'heroes') { mem.owned = HEROES.map(h => h.id); shopText(); keep(); } ready(); shopText(); card(); } },
    beginHigh() { on.daily = false; if ('open' in on) on.open = false; g.from = 1; ready(); g.near = 'streak'; g.restT = 9; if (!g.runs) Engine.reset(g); Engine.press(g); Engine.release(g); g.near = ''; flush(); },
    beginBoss() { on.daily = false; if ('open' in on) on.open = false; g.from = 1; ready(); g.near = 'boss'; g.restT = 9; if (!g.runs) Engine.reset(g); Engine.press(g); Engine.release(g); g.near = ''; flush(); },
    leave() { if (g.mode === 'run') { const nb = !(g.from > 1 || g.nearRun || g.ready) && Engine.result(g) > g.best; practice = g.from > 1 || g.nearRun || g.ready; g.mode = 'rest'; g.last = g.score; g.lastChain = g.top; told({ k: 'end', x: g.x, y: g.y, why: 'left', nb, n: g.score, top: g.top }); } g.restT = 9; g.under = false; g.held = false; words.length = P.length = 0; pid = null; on.daily = false; if ('open' in on) on.open = false; ready(); shopText(); clearTimeout(flip); card(); },
    today: () => ({ id: today, label: dayName(), chain: mem.day.id === today ? mem.day.chain : 0, days: mem.day.days }), skin, next: () => HEROES.find(h => !mem.owned.includes(h.id)), heroes: HEROES.length, looks: shopText, get kind() { return on.open ? 'open' : on.daily ? 'daily' : ''; }, hasOpen: 'open' in on, get daily() { return on.daily; }, near(n) { g.near = n; g.restT = 9; if (!g.runs) Engine.reset(g); Engine.press(g); Engine.release(g); g.near = ''; flush(); }, get g() { return g; }, get mem() { return mem; }, on, ready, tick, draw, flush, get cam() { return camX; }, get lens() { return zo; }, get picture() { return { W, H, X, Y }; } };
})();
