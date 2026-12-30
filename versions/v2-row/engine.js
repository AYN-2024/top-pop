// Top Pop v2: the row. Rules and movement only; no drawing, no sound.
// Distances are in game pixels; the design screen is 256 wide. Times are in seconds.
(function (root) {
  const T = {
    run: 160, runMax: 215,       // running speed
    walk: 35,                    // the walkers come towards you
    gap: 19.5,                   // heads this far apart: one pop about every 0.1 s
    jump: 323, g: 675, gCut: 1350, fall: 240, // full jump: about 77 high, 0.95 s
    leap: 385,                   // a fresh tap on a head throws him higher than the ground does: about 110 high, 1.15 s
    skim: 38,                    // the tiny hop after each pop. This is what lets him run along their heads
    iron: 130,                   // the bounce off an urchin: over the next three or four heads
    head: 21, reach: 11.5, body: 9, // walker height, how close counts from above, how close hurts from the side
    early: 0.13, late: 0.10, coyote: 0.07, // forgiveness for the thumb
    ledge: 48, safe: 1.4, lock: 0.45,
  };
  const LADDER = [200, 400, 800, 1000, 2000, 4000, 8000];
  const full = (dh, v0 = T.leap) => { const d = v0 * v0 - 2 * T.g * dh; return d < 0 ? 0 : (v0 + Math.sqrt(d)) / T.g; };
  const tapH = T.leap * T.leap / 2 / T.gCut, tapT = T.leap / T.gCut;
  const least = dh => dh > tapH - 6 ? 0 : tapT + Math.sqrt(2 * (tapH - dh) / T.g); // time in the air for the shortest tap

  function make(rnd) {
    const g = { T, rnd: rnd || Math.random, best: 0, bestChain: 0, runs: 0, last: 0, lastChain: 0, events: [], mode: 'rest', restT: 9, t: 0 };
    reset(g); return g;
  }
  function reset(g) {
    Object.assign(g, { x: 0, y: 0, vy: 0, v: T.run, ground: true, held: false, cut: false, phi: 0, spin: 2, score: 0, chain: 0, top: 0, lives: 0, segs: [], rows: [], n: 0, buf: 0, popT: 9, airT: 0, offT: 0, safe: 0, wall: false, nextX: 0, col: 0, popped: 0 });
    // The opening: flat ground, a ledge, eight in a row, then down again.
    const e = 135;
    g.segs.push({ a: -200, b: e, y: 0 });
    g.segs.push({ a: e, b: e + 172 + 45 + 33 + 8 * T.gap + 26, y: T.ledge });
    addRow(g, e + 172 + 45 + 33, 8, T.ledge, []);
    while (g.nextX < 900) grow(g);
  }
  function addRow(g, x, n, y, iron) {
    const r = { x0: x, n, y, on: false, dir: -1, col: g.col++ % 4, id: g.n, w: [] };
    for (let i = 0; i < n; i++) r.w.push({ x: x + i * T.gap, k: iron.includes(i) ? 'u' : 'f', ph: i * 0.35 });
    g.rows.push(r); g.n++;
    r.contact = x - 45; r.lastContact = r.contact + (n - 1) * T.gap * T.run / (T.run + T.walk); g.nextX = x + n * T.gap;
    return r;
  }
  function grow(g) {
    const r = g.rnd, n = g.n, p = g.rows[g.rows.length - 1], sg = g.segs[g.segs.length - 1], v = Math.min(T.runMax, T.run + n * 2.2);
    let dh = n < 2 ? -T.ledge : [-48, -24, 0, 0, 24, 40][Math.floor(r() * 6)];
    let y = p.y + dh; if (y < 0 || y > 130) { dh = -dh; y = p.y + dh; } if (y < 0) { y = 0; dh = y - p.y; }
    const hi = full(dh), lo = least(dh);
    const air = Math.max(lo + 0.05, hi * (n < 4 ? 0.80 + r() * 0.08 : 0.72 + r() * 0.20));
    const len = n < 3 ? 6 + Math.floor(r() * 3) : n < 8 ? 4 + Math.floor(r() * 5) : 2 + Math.floor(r() * 6);
    const iron = []; if (n >= 7 && len >= 6 && r() < Math.min(0.6, (n - 6) * 0.09)) iron.push(Math.floor(r() * (len - 4)));
    const contact = p.lastContact + air * v, X = contact + 45;
    const start = X - 80, end = X + len * T.gap + 26;
    const land = Math.max(sg.b, p.lastContact + 95), pit = n >= 5 && start - land > 14 && r() < Math.min(0.75, (n - 4) * 0.13);
    if (!pit) sg.b = Math.max(sg.b, start); else sg.b = Math.max(land, start - 105);
    g.segs.push({ a: Math.max(start, sg.b), b: end, y });
    addRow(g, X, len, y, iron);
  }
  const segAt = (g, x) => { for (const s of g.segs) if (x >= s.a && x < s.b) return s; return null; };

  function press(g) {
    if (g.mode === 'rest') { if (g.restT < T.lock) return; const b = g.best; if (g.runs) reset(g); g.mode = 'run'; g.runs++; g.best = b; g.held = true; g.events.push({ k: 'go' }); return; }
    g.held = true;
    if (g.ground || (g.offT < T.coyote && g.vy >= 0 && !g.chain)) return jump(g, false);
    if (g.popT < T.late) return jump(g, true);
    g.buf = T.early;
  }
  function release(g) { g.held = false; }
  function jump(g, off) { g.vy = -(off ? T.leap : T.jump); g.ground = false; g.buf = 0; g.popT = 9; g.offT = 9; g.events.push({ k: 'jump', off, x: g.x, y: g.y, n: g.chain }); }

  function pop(g, r, i) {
    const w = r.w[i]; g.y = r.y + T.head; g.ground = false; g.popT = 0;
    if (w.k === 'u') { w.hit = 1; g.vy = -T.iron; g.events.push({ k: 'clang', x: w.x, y: r.y + 10 }); if (g.buf > 0) jump(g, true); return; }
    r.w.splice(i, 1); g.chain++; g.popped++; g.top = Math.max(g.top, g.chain);
    const up = g.chain % 8 === 0, pts = g.chain <= 7 ? LADDER[g.chain - 1] : 8000;
    g.score += pts; if (up) g.lives = Math.min(5, g.lives + 1);
    g.vy = -T.skim;
    g.events.push({ k: 'pop', x: w.x, y: r.y + 10, c: r.col, n: g.chain, pts, up, last: !r.w.some(q => q.x > w.x) });
    if (g.buf > 0) jump(g, true);
  }
  function hurt(g, why) {
    if (g.chain) g.events.push({ k: 'chain', n: g.chain }); g.chain = 0;
    if (g.lives > 0) { g.lives--; g.safe = T.safe; g.vy = -400; g.ground = false; g.y = Math.max(g.y, 0); g.events.push({ k: 'saved', x: g.x, y: g.y }); return; }
    g.mode = 'rest'; g.restT = 0; g.last = g.score; g.lastChain = g.top; g.why = why;
    const nb = g.score > g.best; if (nb) g.best = g.score; g.bestChain = Math.max(g.bestChain, g.top);
    g.events.push({ k: 'end', x: g.x, y: g.y, why, nb, n: g.score });
  }

  function step(g, dt) {
    g.t += dt;
    const want = g.mode === 'rest' ? (g.runs ? 0 : 1.2) : g.ground ? 2.4 : 9;
    g.spin += (want - g.spin) * Math.min(1, dt * (g.ground ? 5 : 16)); g.phi += g.spin * 6.2832 * dt;
    if (g.mode === 'rest') { g.restT += dt; return; }
    g.v = Math.min(T.runMax, T.run + Math.max(0, g.n - 5) * 2.2);
    g.buf = Math.max(0, g.buf - dt); g.popT += dt; g.safe = Math.max(0, g.safe - dt);

    // forward
    const nx = g.x + g.v * dt, ahead = segAt(g, nx + 6);
    g.wall = !!ahead && ahead.y > g.y + 5;
    if (!g.wall) g.x = nx;

    // up and down
    const s = segAt(g, g.x), py = g.y;
    if (g.ground) { if (!s || s.y < g.y - 0.5) { g.ground = false; g.offT = 0; g.vy = 0; } else g.y = s.y; }
    if (!g.ground) {
      g.offT += dt;
      const gr = g.vy < -T.skim - 5 && !g.held ? T.gCut : T.g;
      g.vy = Math.min(T.fall, g.vy + gr * dt); g.y -= g.vy * dt;
    }

    // walkers
    for (const r of g.rows) {
      if (!r.on && r.x0 - g.x < 250) r.on = true;
      if (r.on && r.w.length) {
        const sg = segAt(g, r.w[0].x) || segAt(g, r.w[r.w.length - 1].x);
        if (r.dir < 0 && sg && r.w[0].x < sg.a + 12) r.dir = 1; else if (r.dir > 0 && sg && r.w[r.w.length - 1].x > sg.b - 10) r.dir = -1;
        for (const w of r.w) { w.x += r.dir * T.walk * dt; w.ph += dt; if (w.hit) w.hit = Math.max(0, w.hit - dt * 4); }
      }
      for (let i = 0; i < r.w.length; i++) {
        const w = r.w[i], dx = w.x - g.x; if (dx > 40) break; if (dx < -20) continue;
        const h = g.y - r.y, ph = py - r.y;                       // his feet above their ground
        if (Math.abs(dx) < T.reach && g.vy > -T.skim - 4 && h <= T.head && ph > 6 && !g.ground) { pop(g, r, i); break; }
        if (Math.abs(dx) < T.body && h < T.head - 5 && h > -14 && !g.safe && !(w.hit > 0)) { hurt(g, 'bump'); return; }
      }
    }
    // the ground
    if (!g.ground && g.vy > 0) {
      const q = segAt(g, g.x);
      if (q && g.y <= q.y && py >= q.y - 6) {
        g.y = q.y; g.ground = true; g.vy = 0;
        if (g.chain) { g.events.push({ k: 'chain', n: g.chain }); g.chain = 0; }
        g.events.push({ k: 'land', x: g.x, y: g.y });
        if (g.buf > 0) jump(g, false);
      }
    }
    if (g.y < -70) hurt(g, 'sea');
    // the road ahead, and tidy up behind
    while (g.nextX < g.x + 700) grow(g);
    if (g.rows.length && g.rows[0].x0 + 400 < g.x) g.rows.shift();
    if (g.segs[0].b < g.x - 260) g.segs.shift();
  }
  const api = { T, make, step, press, release, segAt, full };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
