// Test build 3: all six approved rules, plus two on trial: the rocket landing (g.on.rocket) and row to row (g.on.leap). With both off it plays exactly like lab/hits2.
// Top Pop v5: the row, a jump you aim with your slide, light steering after it, one more jump up there, and nine levels with a gate between them. Rules and movement only; no drawing, no sound.
// Distances are in game pixels; the design screen is 256 wide. Times are in seconds.
(function (root) {
  const T = {
    run: 160,                    // running speed in level 1; the others are in LEVELS
    walk: 35,                    // the walkers come towards you
    gap: 19.5,                   // heads this far apart: one pop about every 0.1 s
    jump: 323, g: 675, gCut: 1350, fall: 240, // full jump: about 77 high, 0.95 s
    leap: 385,                   // a fresh tap on a head throws him higher than the ground does: about 110 high, 1.15 s
    skim: 38,                    // the tiny hop after each pop. This is what lets him run along their heads
    // The slide. Forward is the longest leap, straight up is the highest, back is the shortest. Everything in between is in between.
    // far = share of his running speed in the air, high = share of the normal jump force.
    aim: { fwd: { far: 1.5, high: 0.97 }, up: { far: 0.3, high: 1.12 }, back: { far: 0.22, high: 0.58 } },
    slideMin: 8, slideFull: 42,  // thumb travel (screen px): under the first it is a tap, at the second the slide counts in full
    aimFor: 0.26,                // he leaves at once; the slide bends the jump during this first moment, then it is set
    // After that the thumb still steers, but lightly: the launch decides most of the flight.
    more: 0.25, less: 0.425,     // share of running speed that full steering adds or takes away
    push: 450,                   // how fast the steering takes hold, px per second per second
    fwd: 1.5, slow: 0.15,        // launch and steering together never go past these. He never goes backwards
    steer: 34, dead: 0.12,       // thumb travel (screen px) from the middle to full; the first bit does nothing
    air: 310, airHead: 0.08,     // the second jump, about 71 high. One for each flight; any head or the ground gives it back
    iron: 130,                   // the bounce off an urchin: over the next three or four heads
    head: 21, reach: 11.5, body: 9, // walker height, how close counts from above, how close hurts from the side
    early: 0.13, late: 0.10, coyote: 0.07, // forgiveness for the thumb
    ledge: 48, safe: 1.4, lock: 0.45,
    // The wind comes in gusts. You see it for `warn` seconds before it pushes. It only pushes in the air, never on a row.
    wind: { push: 0.10, calm: [3, 5.5], warn: 1.2, blow: 2.4, ramp: 0.45 },   // push = share of running speed: light steering is enough to cancel it
  };
  // Points that open the gate out of each level. Eight gates, nine levels.
  const GATES = [50e3, 200e3, 450e3, 700e3, 1000e3, 1300e3, 1600e3, 2000e3];
  // The nine levels. v = running speed, pit = chance of a hole before a row, iron = chance of an urchin in a row of six or more,
  // len = shortest and longest row, mix = shares of plain, long and high gaps (the rest are wide), wind = which way gusts blow: 0 none, 1 from behind, 2 either way.
  const LEVELS = [
    { v: 160, pit: .20, iron: 0,   len: [5, 8], mix: [.40, .20, .24], wind: 0 },
    { v: 168, pit: .35, iron: 0,   len: [4, 8], mix: [.36, .22, .24], wind: 1 },
    { v: 176, pit: .45, iron: .15, len: [4, 8], mix: [.33, .22, .24], wind: 2 },
    { v: 183, pit: .52, iron: .22, len: [4, 8], mix: [.30, .22, .24], wind: 2 },
    { v: 190, pit: .58, iron: .28, len: [4, 7], mix: [.30, .22, .24], wind: 2 },
    { v: 197, pit: .63, iron: .34, len: [3, 7], mix: [.28, .23, .24], wind: 2 },
    { v: 203, pit: .67, iron: .40, len: [3, 7], mix: [.27, .23, .24], wind: 2 },
    { v: 209, pit: .71, iron: .45, len: [3, 7], mix: [.26, .24, .24], wind: 2 },
    { v: 215, pit: .75, iron: .50, len: [3, 7], mix: [.25, .24, .24], wind: 2 },
  ];
  // road (Sonic): a second road above the first. Hard to get onto, easy to cross, a full row on every deck. Miss, and you are back on the low one.
  //   up = how far above the low road: out of reach for a plain leap (131), in reach for a leap slid straight up (159) or a second jump.
  // prize (Downwell): a chain of 8, 15 or 25 pays, but only when he lands on solid ground. After 25 there is nothing more. Being hit does not end the chain.
  // fever (Tiny Wings): three perfect landings in a row double all points until one is missed. Safe for the first seconds after a gate.
  const HITS = { road: { up: 142, rows: 4, len: 8, first: 3, rest: 2 }, prize: { at: [8, 15, 25], pts: 20000, most: 5 }, fever: { row: 3, times: 2, safe: 5 } };
  // rocket: a chain of this many charges it, and it stays charged until used. A hard swipe down in the air sets it off: he hangs a moment, dives, and the ground shakes.
  //   The shock runs forward from there and pops the fish one after another, two for every pop of a row. They pay less than fish he lands on, or one slam would open two gates.
  const ROCKET = { chain: 16, swipe: 44, within: 0.18, hang: 0.16, lift: 95, dive: 620, speed: 325, reach: 460, behind: 90, pts: 2000 };
  // row to row: between the last fish of a row and the ground, a press this close to touching down is a full leap, aimed like any other, with the second jump still to come.
  //   late = the chain waits this long after touching down for a thumb that is a hair behind. In between, a press is only the weaker second jump, as before.
  //   step = how far off a high step begins, in seconds of running (without the switch: 74 px). wide = the widest gap, in plain leaps (without: 1.62 to 1.78). len = shortest row after a long or wide gap, so there is something to aim at. tail = how much longer the high road's decks are, so there is something to leap from
  const LEAP = { early: 0.12, late: 0.06, step: 0.65, wide: [1.4, 0.14], len: 5, tail: 36 };
  // Coins hang in the gaps: three in a row, at a height that changes. They never touch his movement. chance = how many of the low gaps have them; every gap on the high road does.
  const COIN = { chance: 0.75, dx: 13, reach: 16, high: 22, y: [84, 130] };
  const LADDER = [200, 400, 800, 1000, 2000, 4000, 8000];
  const full = (dh, v0 = T.leap) => { const d = v0 * v0 - 2 * T.g * dh; return d < 0 ? 0 : (v0 + Math.sqrt(d)) / T.g; };
  const tapH = T.leap * T.leap / 2 / T.gCut, tapT = T.leap / T.gCut;
  const least = dh => dh > tapH - 6 ? 0 : tapT + Math.sqrt(2 * (tapH - dh) / T.g); // time in the air for the shortest tap

  // Steering, -1 to 1, to the speed it adds or takes away.
  const steerOf = s => { const a = Math.max(0, Math.abs(s) - T.dead) / (1 - T.dead); return s > 0 ? T.more * a : -T.less * a; };
  const clamp = s => Math.max(-1, Math.min(1, s));

  // Turn a slide into a jump. Continuous: no fixed set of jumps. dx, dy in screen px (dy up is negative).
  function aimOf(dx, dy) {
    dy = Math.min(0, dy); const d = Math.hypot(dx, dy), w = Math.max(0, Math.min(1, (d - T.slideMin) / (T.slideFull - T.slideMin)));
    if (!w) return { w: 0, far: 1, high: 1 };
    const co = dx / d, si = -dy / d, A = T.aim, e = co >= 0 ? A.fwd : A.back, c2 = Math.abs(co);
    const far = A.up.far + (e.far - A.up.far) * c2, high = e.high + (A.up.high - e.high) * si;
    return { w, far: 1 + (far - 1) * w, high: 1 + (high - 1) * w, a: Math.atan2(si, co) };
  }

  // The daily course. Every row draws its chances from its own place in the day's numbers, counted from the last gate.
  // So each level is the same road for everyone, however early or late they reach its gate.
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hash = (...a) => { let h = 2166136261; for (const c of a.join(':')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const seedOf = day => hash('top pop', day) || 1;                          // day = '2026-12-31'
  const rowRnd = g => g.seed ? rng(hash(g.seed, g.gen, g.k)) : g.rnd, coinRnd = g => g.seed ? rng(hash(g.seed, g.gen, g.k, 'coins')) : g.luck;
  const newLevel = g => { g.k = 0; g.gusts = g.seed ? rng(hash(g.seed, g.gen, 'wind')) : null; };

  function make(rnd) {
    const g = { T, rnd: rnd || Math.random, best: 0, bestChain: 0, runs: 0, last: 0, lastChain: 0, events: [], seed: 0, luck: Math.random, on: { road: true, prize: true, fever: true, coins: false, rocket: false, leap: false }, ready: false, mode: 'rest', restT: 9, t: 0, from: 1, view: 240 };
    reset(g); return g;
  }
  function reset(g) {
    // level = where he is, gen = the level the road ahead is being laid for. from > 1 starts a practice run further on.
    const from = g.from || 1, v0 = LEVELS[from - 1].v;
    Object.assign(g, { level: from, gen: from, gates: [], wait: null, wind: 0, gust: 0, gustT: 0, calm: 3, x: 0, y: 0, vy: 0, v: v0, hv: v0, aim: aimOf(0, 0), sl: [0, 0], shape: 0, v0: 0, aimed: false, base: v0, off: 0, s: 0, tx: 0, ax: 0, key: 0, air: 1, ground: true, held: false, cut: false, phi: 0, spin: 2, score: from > 1 ? GATES[from - 2] : 0, chain: 0, top: 0, lives: 0, segs: [], rows: [], n: 0, buf: 0, popT: 9, airT: 0, offT: 0, safe: 0, wall: false, nextX: 0, col: 0, popped: 0,
      hi: null, decks: [], hrows: [], hiWait: HITS.road.first, deck: null, up: false, spare: 0, streak: 0, fever: false, cool: 0, met: -1, paid: 0, coins: [], got: 0, road: null, fresh: false, hang: 0, rocket: g.on.rocket && g.ready, power: 0, slam: null, shock: null, track: [] });
    newLevel(g);
    // The opening: flat ground, a ledge, eight in a row, then down again.
    const e = 135;
    g.segs.push({ a: -200, b: e, y: 0 });
    g.segs.push({ a: e, b: e + 172 + 45 + 57 + 8 * T.gap + 26, y: T.ledge });
    addRow(g, e + 172 + 45 + 57, 8, T.ledge, []);
    while (g.nextX < 900) grow(g);
  }
  const drift = wake => wake * T.walk / (T.run + T.walk);
  function addRow(g, x, n, y, iron) {
    const r = { x0: x, n, y, wake: g.n ? 130 : 250, on: false, dir: -1, col: g.col++ % 4, id: g.n, w: [] };
    for (let i = 0; i < n; i++) r.w.push({ x: x + i * T.gap, k: iron.includes(i) ? 'u' : 'f', ph: i * 0.35 });
    g.rows.push(r); g.n++;
    r.contact = x - drift(r.wake); r.lastContact = r.contact + (n - 1) * T.gap * T.run / (T.run + T.walk); g.nextX = x + n * T.gap;
    return r;
  }
  // Four kinds of gap: a plain jump, a long one (steer forward), a close one or a high step (hold back), and a wide one that takes the second jump.
  // And the stretch with the gate in it: always a plain jump over solid, level ground, with eight in a row behind it.
  function grow(g, gate) {
    g.k++; const r = rowRnd(g), n = g.n, p = g.rows[g.rows.length - 1], sg = g.segs[g.segs.length - 1], L = LEVELS[g.gen - 1], v = L.v, [m1, m2, m3] = L.mix;
    let kind = gate ? 'gate' : n < 2 ? 'tap' : n === 2 ? 'far' : n === 3 ? 'high' : n === 4 ? 'wide' : (k => k < m1 ? 'tap' : k < m1 + m2 ? 'far' : k < m1 + m2 + m3 ? 'high' : 'wide')(r());
    let dh = gate ? 0 : n < 2 ? -T.ledge : kind === 'high' ? [36, 48, 60][Math.floor(r() * 3)] : [-48, -24, 0, 0, 24][Math.floor(r() * 5)];
    if (g.on.leap && kind === 'wide') dh = Math.min(0, dh);
    const link = g.seed && g.gates.length && p.kind === 'gate'; if (link) { dh = 48 - p.y; kind = dh >= 30 ? 'high' : 'tap'; }   // daily: the first row after a gate brings everyone to the same height
    let y = p.y + dh; if (y > 140) { kind = kind === 'high' ? 'tap' : kind; dh = -T.ledge; y = p.y + dh; } if (y < 0) { y = 0; dh = y - p.y; }
    const hi = g.hi, under = hi && p.lastContact + 60 < hi.b;                  // the low road stays low under the high one
    if (under && y > hi.y - HITS.road.up) { y = hi.y - HITS.road.up; dh = y - p.y; if (kind === 'high' && dh < 30) kind = 'tap'; }
    let D; if (gate) D = full(0) * v * 0.84; else if (kind === 'tap') D = Math.max(least(dh) + 0.05, full(dh) * (n < 4 ? 0.80 + r() * 0.08 : 0.72 + r() * 0.20)) * v;
    else if (kind === 'far') D = full(dh, T.leap) * v * (1.12 + r() * 0.14);
    else if (kind === 'wide') D = full(dh) * v * (g.on.leap ? LEAP.wide[0] + r() * LEAP.wide[1] : 1.62 + r() * 0.16);
    else D = (g.on.leap ? v * LEAP.step : 74) + r() * 26;
    let len = gate ? 8 : n < 4 ? 6 + Math.floor(r() * 3) : L.len[0] + Math.floor(r() * (L.len[1] - L.len[0] + 1));
    if (g.on.leap && (kind === 'far' || kind === 'wide')) len = Math.max(len, LEAP.len);
    const iron = []; if (!gate && len >= 6 && r() < L.iron) iron.push(Math.floor(r() * (len - 4)));
    const X = p.lastContact + D + drift(130), end = X + len * T.gap + 26, lastP = p.x0 + (p.n - 1) * T.gap;
    const start = kind === 'high' ? Math.max(lastP + 12, X - 40) : X - 62;
    const land = Math.max(lastP + 14, p.lastContact + 95), pit = !gate && n >= 5 && start - land > 14 && r() < L.pit;
    if (!pit || (hi && land < hi.b + 220 && start > hi.b - 60)) sg.b = start; else sg.b = Math.max(land, start - 105);
    g.segs.push({ a: start, b: end, y });
    const row = addRow(g, X, len, y, iron); row.kind = kind;
    if (g.on.road && !gate && (!hi || row.contact > hi.b) && --g.hiWait < 0) highRoad(g, row, v, r);
    if (g.on.coins && !gate) coins(g, p, row, coinRnd(g));
    if (gate) { const G = { x: p.lastContact + D * 0.5, y, to: g.gen, at: 0 }; g.gates.push(G); g.wait = G; }
  }
  // A high road over the low one, from the last head of row p. Every gap on it is a plain leap; between the decks there is only air.
  function coins(g, p, q, r) {
    const high = q.high, go = r(), x = (p.lastContact + q.contact) / 2, y = (high ? p.y : Math.max(p.y, q.y - 24)) + COIN.y[0] + r() * (COIN.y[1] - COIN.y[0]); if (!high && go > COIN.chance) return;
    for (let i = -1; i < 2; i++) g.coins.push({ x: x + i * COIN.dx, y, row: q.id, high });
  }
  function highRoad(g, p, v, rnd) {
    const luck = coinRnd(g), R = HITS.road, y = p.y + R.up; let contact = p.lastContact + v, a = p.lastContact + 24, b = 0;
    for (let i = 0; i < R.rows; i++) {
      const x = contact + drift(130), d = { a: i ? x - 62 : a, b: b = x + (R.len - 1) * T.gap + 14, y };
      const r = { x0: x, n: R.len, y, wake: 130, on: false, dir: -1, col: g.col++ % 4, id: 'h' + p.id + '.' + i, high: true, seg: d, contact, w: [] };
      for (let j = 0; j < R.len; j++) r.w.push({ x: x + j * T.gap, k: 'f', ph: j * 0.35 });
      g.decks.push(d); g.hrows.push(r);
      contact += (R.len - 1) * T.gap * T.run / (T.run + T.walk) + full(0) * v * (0.74 + rnd() * 0.10);
      r.lastContact = r.contact + (R.len - 1) * T.gap * T.run / (T.run + T.walk); if (g.on.leap) b = d.b = Math.max(b, r.lastContact + v * 0.312 + LEAP.tail); if (g.on.coins && i) coins(g, g.hrows[g.hrows.length - 2], r, luck);
    }
    g.hi = { a, b, y }; g.hiWait = R.rest;
  }
  // The road ahead is laid again for a gate: the high one stops short of it, out of sight.
  function cutHigh(g, x) {
    g.coins = g.coins.filter(c => c.x < x); if (!g.hi) return; g.decks = g.decks.filter(d => d.a < x - 2); for (const d of g.decks) d.b = Math.min(d.b, x);
    g.hrows = g.hrows.filter(r => { if (!g.decks.includes(r.seg)) return false; r.w = r.w.filter(w => w.x < r.seg.b - 1); return r.w.length; });
    if (g.hi.a > x - 2) g.hi = null; else g.hi.b = Math.min(g.hi.b, x); g.hiWait = HITS.road.rest;
  }
  // The points for the next gate are in. Nothing on the screen may change, so the gate goes behind the first row that ends out of sight,
  // and the road from there on is laid again for the next level.
  function openGate(g) {
    let j = -1; while (j < 0) { j = g.rows.findIndex(r => r.x0 + r.n * T.gap > g.x + g.view); if (j < 0) grow(g); }
    const p = g.rows[j]; g.rows.length = j + 1; g.segs.length = g.segs.findIndex(s => p.x0 >= s.a && p.x0 < s.b) + 1; g.n = p.id + 1; g.gen = g.level + 1;
    newLevel(g); if (g.seed) { g.col = 0; g.hiWait = HITS.road.rest; }
    cutHigh(g, Math.max(g.x + g.view + 2, p.x0 + p.n * T.gap - 34));
    grow(g, true); g.events.push({ k: 'near', to: g.gen });
  }
  const segAt = (g, x) => { for (const s of g.segs) if (x >= s.a && x < s.b) return s; return null; };

  const deckAt = (g, x, y) => { for (const d of g.decks) if (x >= d.a && x < d.b && y >= d.y - 1) return d; return null; };
  const floor = g => deckAt(g, g.x, g.y) || segAt(g, g.x);                    // what is right under him
  const roadY = g => { if (g.up && g.hi) return g.hi.y - 50; const s = segAt(g, g.x); return s ? s.y : null; }; // the height the camera follows; a bit under the high road, so the low one stays in sight
  const rowsOf = g => g.hrows.length ? g.rows.concat(g.hrows) : g.rows;

  function press(g) {
    if (g.mode === 'rest') { if (g.restT < T.lock) return; const b = g.best; if (g.runs) reset(g); g.mode = 'run'; g.runs++; g.best = b; g.held = false; g.events.push({ k: 'go' }); return; }
    g.track = []; g.held = true; g.sl = [0, 0]; g.tx = 0; g.ax = -g.s * T.steer; // a new touch carries on from the steering he already has
    if (g.slam) return;
    if (g.on.leap && g.fresh && g.chain && (g.hang > 0 || (g.popT >= T.late && !g.ground && nearly(g)))) return jump(g, 'row');
    if (g.ground || (g.offT < T.coyote && g.vy >= 0 && !g.chain)) return jump(g, 'ground');
    if (g.popT < T.late) return jump(g, 'head');
    if ((g.air || g.spare) && !soon(g)) return jump(g, 'air');
    g.buf = T.early;
  }
  // Is he just about to land? Then the tap means "jump from there", not "use the spare one".
  // With a chain going, the ground does not count: the tap is there to save the chain.
  function soon(g) {
    if (g.vy <= 0) return false;
    let y = g.y, vy = g.vy; const h = 1 / 120;
    for (let t = h; t <= T.early; t += h) {
      vy = Math.min(T.fall, vy + T.g * h); const py = y; y -= vy * h; const x = g.x + g.hv * t, s = segAt(g, x);
      if (t <= T.airHead) for (const r of rowsOf(g)) if (y <= r.y + T.head && py > r.y + 6) for (const w of r.w) if (Math.abs(w.x + (r.on ? r.dir * T.walk * t : 0) - x) < T.reach) return true;
      if (!g.chain && s && y <= s.y && py >= s.y - 6) return true;
      if (!g.chain && g.decks.length) for (const d of g.decks) if (x >= d.a && x < d.b && y <= d.y && py >= d.y - .5) return true;
    }
    return false;
  }
  // Row to row: off the end of a row, is the ground right there under him?
  function nearly(g) {
    let y = g.y, vy = g.vy; const h = 1 / 120;
    for (let t = h; t <= LEAP.early; t += h) { vy = Math.min(T.fall, vy + T.g * h); const py = y; y -= vy * h; const x = g.x + (g.wall ? 0 : g.hv * t), s = segAt(g, x); if ((s && y <= s.y && py >= s.y - 6) || g.decks.some(d => x >= d.a && x < d.b && y <= d.y && py >= d.y - .5)) return true; }
    return false;
  }
  // The thumb moved: dx, dy since it went down. During the first moment of a jump it aims the jump; after that it steers.
  // Past full travel the middle follows the thumb, so turning round answers at once.
  function slide(g, dx, dy) {
    if (!g.held) return;
    if (g.rocket && !g.slam) { const K = g.track; K.push([g.t, dx, dy]); while (K[0][0] < g.t - ROCKET.within) K.shift(); let top = K[0]; for (const k of K) if (k[2] < top[2]) top = k; if (!g.ground && dy - top[2] >= ROCKET.swipe && dy - top[2] > 1.4 * Math.abs(dx - top[1])) return dive(g); }
    if (g.slam) return; g.sl = [dx, dy]; g.tx = dx;
    if (g.shape > 0) { bend(g); g.ax = dx; g.s = 0; return; }
    g.ax = Math.max(dx - T.steer, Math.min(dx + T.steer, g.ax)); g.s = clamp((dx - g.ax) / T.steer);
  }
  function release(g) { g.held = false; g.shape = 0; }
  function key(g, d) { g.key = d; }                 // a keyboard arrow: -1, 0 or 1
  function jump(g, from) {
    if (from !== 'air') straight(g);                // from a head or the ground every jump starts in the middle, with the spare one ready
    g.fresh = false; g.hang = 0; g.v0 = from === 'head' || from === 'row' ? T.leap : from === 'air' ? T.air : T.jump; g.vy = -g.v0;
    g.ground = false; g.buf = 0; g.popT = 9; g.offT = 9; g.aimed = false; g.shape = 0;
    g.events.push({ k: 'jump', off: from === 'head' || from === 'row', air: from === 'air', x: g.x, y: g.y, n: g.chain, ...(from === 'row' && { row: true }) });
    if (from === 'air') { if (g.air) g.air = 0; else g.spare--; return; }      // the second jump goes on the way he was already going
    g.shape = T.aimFor; bend(g); if (!g.held) g.shape = 0;
  }
  // Change the jump he is already in, so nothing waits for the slide to finish.
  function bend(g) { const a = aimOf(g.sl[0], g.sl[1]); if (g.vy < 0) g.vy -= (a.high - g.aim.high) * g.v0; g.aim = a; if (a.w > 0.25) g.aimed = true; }

  function pop(g, r, i) {
    const first = g.met !== r.id; g.met = r.id; if (r.high) climb(g);
    const w = r.w[i]; g.y = r.y + T.head; g.ground = false; g.popT = 0;
    if (w.k === 'u') { w.hit = 1; g.vy = -T.iron; g.events.push({ k: 'clang', x: w.x, y: r.y + 10 }); if (g.buf > 0) jump(g, 'head'); else straight(g); return; }
    const perfect = g.on.fever && first && i === 0 && r.w.length === r.n; if (g.on.fever && first && !perfect) slip(g);
    g.fresh = true; if (g.on.rocket && !g.rocket && ++g.power >= ROCKET.chain) { g.rocket = true; g.events.push({ k: 'charged' }); }
    r.w.splice(i, 1); g.chain++; g.popped++; g.top = Math.max(g.top, g.chain);
    const up = !g.on.prize && g.chain % 8 === 0, pts = (g.chain <= 7 ? LADDER[g.chain - 1] : 8000) * (g.fever ? HITS.fever.times : 1);
    g.score += pts; if (up) g.lives = Math.min(5, g.lives + 1);
    g.vy = -T.skim;
    g.events.push({ k: 'pop', x: w.x, y: r.y + 10, c: r.col, n: g.chain, pts, up, last: !r.w.some(q => q.x > w.x), high: !!r.high });
    if (perfect) { g.streak++; const start = !g.fever && g.streak >= HITS.fever.row; if (start) g.fever = true; g.events.push({ k: start ? 'fever' : 'perfect', n: g.streak, x: w.x, y: r.y + 10 }); }
    if (g.buf > 0) jump(g, 'head'); else straight(g);
  }
  // Any landing, on a head or on the ground, puts him back to running speed. That keeps the row's rhythm the same after every slide.
  function straight(g) { g.aim = aimOf(0, 0); g.shape = 0; g.aimed = false; g.s = 0; g.ax = g.tx; g.air = 1; }
  // A landing that was not perfect: the streak is over, and the fever with it.
  function slip(g) { if (g.fever && g.cool > 0) return; if (g.fever) g.events.push({ k: 'cool' }); g.fever = false; g.streak = 0; }
  // Solid ground: the chain is paid out here and nowhere else.
  function cash(g) {
    const P = HITS.prize, tier = P.at.filter(n => g.chain >= n).length; if (!tier) return;
    const pts = P.pts * (g.fever ? HITS.fever.times : 1); g.score += pts; g.paid++; if (tier > 1) g.spare = Math.min(P.most, g.spare + 1); if (tier > 2) g.lives = Math.min(P.most, g.lives + 1);
    g.events.push({ k: 'prize', tier, pts, n: g.chain, x: g.x, y: g.y });
  }
  // On the high road, by a head or by a deck. It counts once for each road.
  function climb(g) { g.up = true; if (g.hi && g.road !== g.hi) { g.road = g.hi; g.events.push({ k: 'high', x: g.x, y: g.y }); } }
  function touch(g, y, deck) {
    g.y = y; g.ground = true; g.deck = deck; if (deck) climb(g); else g.up = false; g.vy = 0; straight(g);
    const late = g.on.leap && g.fresh && g.chain; if (late || (g.shock && g.chain)) g.hang = Math.max(late ? LEAP.late : 0, g.shock ? (ROCKET.reach - g.shock.d) / ROCKET.speed + .05 : 0); else settle(g);
    g.events.push({ k: 'land', x: g.x, y: g.y });
    if (g.buf > 0) jump(g, late ? 'row' : 'ground');
  }
  // The landing counts: the chain is paid out and over.
  function settle(g) {
    g.hang = 0; g.fresh = false; if (g.on.prize) cash(g); if (g.on.fever) slip(g); g.met = -1; g.power = 0;
    if (g.chain) { g.events.push({ k: 'chain', n: g.chain }); g.chain = 0; }
  }
  // ---- the rocket landing
  function dive(g) { g.rocket = false; g.power = 0; g.slam = { t: 0 }; g.shape = 0; g.buf = 0; g.fresh = false; g.hang = 0; g.s = 0; g.vy = -ROCKET.lift; g.ground = false; g.events.push({ k: 'dive', x: g.x, y: g.y }); }
  const slam = g => { if (g.mode === 'run' && g.rocket && !g.ground && !g.slam) dive(g); };   // for a keyboard
  // On the way down. Over a hole he is carried on to the next piece of ground, so an earned slam never ends in the sea.
  function plunge(g, dt) {
    const m = g.slam; m.t += dt; if (m.t < ROCKET.hang) { g.hv = g.v * .5; g.vy = -ROCKET.lift * (1 - m.t / ROCKET.hang); return; }
    const s = segAt(g, g.x), over = !!s && s.y <= g.y + 5.5; g.hv = g.v * (over ? .35 : T.fwd); g.vy = over ? ROCKET.dive : g.wall ? -240 : 0;
  }
  function boom(g, y, deck) {
    g.y = y; g.deck = null; g.up = !!deck; g.slam = null; g.shock = { x: g.x, y, d: 20 }; g.events.push({ k: 'boom', x: g.x, y });
    straight(g); g.aimed = true; g.ground = false; g.vy = -T.leap; g.popT = 9; g.offT = 9; g.met = -1; g.fresh = g.on.leap;   // the ground throws him back up, chain and all
  }
  function blast(g, r, i) {
    const w = r.w[i]; r.w.splice(i, 1); if (w.k === 'u') { g.events.push({ k: 'crack', x: w.x, y: r.y + 10 }); return; }
    g.chain++; g.popped++; g.top = Math.max(g.top, g.chain); const pts = ROCKET.pts * (g.fever ? HITS.fever.times : 1); g.score += pts;
    g.events.push({ k: 'pop', x: w.x, y: r.y + 10, c: r.col, n: g.chain, pts, last: false, shock: true });
  }
  function rumble(g, dt) {
    const q = g.shock; q.d += ROCKET.speed * dt;
    for (const r of rowsOf(g)) for (let i = 0; i < r.w.length; i++) { const dx = r.w[i].x - q.x; if (dx > ROCKET.reach || dx > q.d) break; if (dx > -Math.min(q.d, ROCKET.behind)) blast(g, r, i--); }
    if (q.d >= ROCKET.reach) g.shock = null;
  }
  function hurt(g, why) {
    if (g.hang > 0) settle(g); const keep = g.on.prize && g.lives > 0; if (g.on.fever) slip(g);
    if (!keep) lose(g); g.deck = null;
    crash(g, why);
  }
  function lose(g) { g.power = 0; if (g.chain) g.events.push({ k: 'chain', n: g.chain }); g.chain = 0; }
  function crash(g, why) {
    if (g.lives > 0) { g.lives--; g.safe = T.safe; g.vy = -400; g.ground = false; straight(g); g.y = Math.max(g.y, 0); g.events.push({ k: 'saved', x: g.x, y: g.y }); return; }
    g.mode = 'rest'; g.restT = 0; g.last = g.score; g.lastChain = g.top; g.why = why;
    const nb = g.from === 1 && !g.ready && g.score > g.best; if (nb) g.best = g.score; g.bestChain = Math.max(g.bestChain, g.top);
    g.events.push({ k: 'end', x: g.x, y: g.y, why, nb, n: g.score });
  }

  // gust = which way it blows, from the first warning on. wind = how hard it pushes now, -1 to 1.
  function blow(g, dt) {
    const w = LEVELS[g.level - 1].wind, W = T.wind; if (!w) { g.wind = g.gust = 0; return; }
    if (!g.gust) { if ((g.calm -= dt) <= 0) { const r = g.gusts || g.rnd; g.gust = w === 1 || r() < 0.5 ? 1 : -1; g.gustT = 0; g.events.push({ k: 'gust', d: g.gust }); } return; }
    g.gustT += dt; const u = g.gustT - W.warn; g.wind = g.gust * Math.max(0, Math.min(1, u / W.ramp, (W.blow - u) / W.ramp));
    if (u >= W.blow) { g.gust = g.wind = 0; g.calm = W.calm[0] + (g.gusts || g.rnd)() * (W.calm[1] - W.calm[0]); }
  }

  function step(g, dt) {
    g.t += dt;
    const want = g.mode === 'rest' ? (g.runs ? 0 : 1.2) : g.ground ? 2.4 : 9;
    g.spin += (want - g.spin) * Math.min(1, dt * (g.ground ? 5 : 16)); g.phi += g.spin * 6.2832 * dt;
    if (g.mode === 'rest') { g.restT += dt; return; }
    const goal = LEVELS[g.level - 1].v; g.v += Math.max(-24 * dt, Math.min(24 * dt, goal - g.v));   // the next level's speed arrives over a third of a second
    if (!g.wait && g.level < LEVELS.length && g.score >= GATES[g.level - 1]) openGate(g);
    if (g.wait && g.x >= g.wait.x) { const G = g.wait; g.wait = null; g.cool = HITS.fever.safe; G.at = g.t; g.level = G.to; g.wind = g.gust = g.gustT = 0; g.calm = 2.6; g.events.push({ k: 'gate', level: g.level, x: G.x, y: G.y, hy: g.y }); }
    if (g.cool > 0) g.cool -= dt;
    blow(g, dt);
    if (g.hang > 0 && (g.hang -= dt) <= 0) settle(g); if (g.shock) rumble(g, dt);
    if (g.buf > 0 && (g.buf -= dt) <= 0) { g.buf = 0; if ((g.air || g.spare) && !g.ground) jump(g, 'air'); } g.popT += dt; g.safe = Math.max(0, g.safe - dt);

    // forward
    // The launch sets his speed, as the slide aimed it. Steering adds a little or takes a little away, and only in the air.
    g.shape = Math.max(0, g.shape - dt);
    const flying = !g.ground && g.popT > 0.16;
    if (flying && g.key) g.s = clamp(g.s + g.key * dt * 9);
    g.base += (g.v * g.aim.far - g.base) * Math.min(1, dt * (g.aim.w ? 26 : 34));
    if (flying) { const w = g.v * steerOf(g.s); g.off += Math.max(-T.push * dt, Math.min(T.push * dt, w - g.off)); } else g.off -= g.off * Math.min(1, dt * 34);
    g.hv = Math.max(g.v * T.slow, Math.min(g.v * T.fwd, g.base + g.off)) + (flying ? g.v * T.wind.push * g.wind : 0);
    if (g.slam) plunge(g, dt);
    const nx = g.x + g.hv * dt, ahead = segAt(g, nx + 6);
    g.wall = !!ahead && ahead.y > g.y + 5;
    if (!g.wall) g.x = nx;

    // up and down
    const s = segAt(g, g.x), py = g.y;
    if (!g.ground) g.deck = null; if (g.up && !g.ground && g.hi && g.y < g.hi.y - 20) g.up = false;
    if (g.deck) { if (g.x >= g.deck.b) { g.deck = null; g.ground = false; g.offT = 0; g.vy = 0; } }
    else if (g.ground) { if (!s || s.y < g.y - 0.5) { g.ground = false; g.offT = 0; g.vy = 0; } else g.y = s.y; }
    if (!g.ground) {
      g.offT += dt;
      const gr = g.vy < -T.skim - 5 && !g.held && !g.aimed ? T.gCut : T.g;
      if (!g.slam) g.vy = Math.min(T.fall, g.vy + gr * dt); g.y -= g.vy * dt;
    }

    // walkers
    for (const r of rowsOf(g)) {
      if (!r.on && r.x0 - g.x < r.wake) r.on = true;
      if (r.on && r.w.length) {
        const sg = r.seg || segAt(g, r.w[0].x) || segAt(g, r.w[r.w.length - 1].x);
        if (r.dir < 0 && sg && r.w[0].x < sg.a + 12) r.dir = 1; else if (r.dir > 0 && sg && r.w[r.w.length - 1].x > sg.b - 10) r.dir = -1;
        for (const w of r.w) { w.x += r.dir * T.walk * dt; w.ph += dt; if (w.hit) w.hit = Math.max(0, w.hit - dt * 4); }
      }
      for (let i = 0; i < r.w.length; i++) {
        const w = r.w[i], dx = w.x - g.x; if (dx > 40) break; if (dx < -20) continue;
        if (g.slam) { if (Math.abs(dx) < T.reach + 4 && g.y - r.y <= T.head && g.y - r.y > -14) blast(g, r, i--); continue; }
        const h = g.y - r.y, ph = py - r.y;                       // his feet above their ground
        if (Math.abs(dx) < T.reach && g.vy > -T.skim - 4 && h <= T.head && ph > (r.high && !g.up && g.vy > 0 ? 0 : 6) && !g.ground) { pop(g, r, i); break; }
        if (Math.abs(dx) < T.body && h < T.head - 5 && h > -14 && !g.safe && !(w.hit > 0) && (!r.high || g.up)) { hurt(g, 'bump'); return; }
      }
    }
    // the coins
    if (g.coins.length) {
      const m = g.y + 12; g.coins = g.coins.filter(c => { if (Math.abs(c.x - g.x) < COIN.reach && Math.abs(c.y - m) < COIN.high) { g.got++; g.events.push({ k: 'coin', x: c.x, y: c.y, n: g.got }); return false; } return c.x > g.x - 200; });
    }
    // the ground
    if (!g.ground && g.vy > 0) {
      const q = segAt(g, g.x), d = g.decks.find(d => g.x >= d.a && g.x < d.b && g.y <= d.y && py >= d.y - .5);
      const land = g.slam ? boom : touch; if (d) land(g, d.y, d); else if (q && g.y <= q.y && py >= q.y - 6) land(g, q.y, null);
    }
    if (g.y < -70) hurt(g, 'sea');
    // the road ahead, and tidy up behind
    while (g.nextX < g.x + 700) grow(g);
    if (g.rows.length && g.rows[0].x0 + 400 < g.x) g.rows.shift();
    if (g.hi && g.hi.b + 400 < g.x) { g.hi = null; g.decks = []; g.hrows = []; }
    if (g.gates.length && g.gates[0].at && g.gates[0].x + 500 < g.x) g.gates.shift();
    if (g.segs.length > 1 && g.segs[0].b < g.x - 260) g.segs.shift();
  }
  const api = { grow, slam, T, HITS, ROCKET, LEAP, COIN, seedOf, floor, roadY, rowsOf, GATES, LEVELS, make, reset, step, press, slide, release, key, segAt, full, aimOf, steerOf };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
