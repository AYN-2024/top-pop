// Top Pop v4: the row, steering in the air, and one more jump up there. Rules and movement only; no drawing, no sound.
// Distances are in game pixels; the design screen is 256 wide. Times are in seconds.
(function (root) {
  const T = {
    run: 160, runMax: 215,       // running speed
    walk: 35,                    // the walkers come towards you
    gap: 19.5,                   // heads this far apart: one pop about every 0.1 s
    jump: 323, g: 675, gCut: 1350, fall: 240, // full jump: about 77 high, 0.95 s
    leap: 385,                   // a fresh tap on a head throws him higher than the ground does: about 110 high, 1.15 s
    skim: 38,                    // the tiny hop after each pop. This is what lets him run along their heads
    // The air. The thumb steers for as long as he flies. He can slow almost to a stop, but he never goes backwards.
    fwd: 1.5, slow: 0.15,        // share of his running speed with the thumb full forward, and full back
    push: 900,                   // how fast the steering takes hold, px per second per second
    steer: 34, dead: 0.12,       // thumb travel (screen px) from the middle to full; the first bit does nothing
    air: 310, airHead: 0.08,     // the second jump, about 71 high. One for each flight; any head or the ground gives it back
    iron: 130,                   // the bounce off an urchin: over the next three or four heads
    head: 21, reach: 11.5, body: 9, // walker height, how close counts from above, how close hurts from the side
    early: 0.13, late: 0.10, coyote: 0.07, // forgiveness for the thumb
    ledge: 48, safe: 1.4, lock: 0.45,
  };
  const LADDER = [200, 400, 800, 1000, 2000, 4000, 8000];
  const full = (dh, v0 = T.leap) => { const d = v0 * v0 - 2 * T.g * dh; return d < 0 ? 0 : (v0 + Math.sqrt(d)) / T.g; };
  const tapH = T.leap * T.leap / 2 / T.gCut, tapT = T.leap / T.gCut;
  const least = dh => dh > tapH - 6 ? 0 : tapT + Math.sqrt(2 * (tapH - dh) / T.g); // time in the air for the shortest tap

  // Steering, -1 to 1, to a share of running speed.
  const farOf = s => { const a = Math.max(0, Math.abs(s) - T.dead) / (1 - T.dead); return s > 0 ? 1 + (T.fwd - 1) * a : 1 - (1 - T.slow) * a; };
  const clamp = s => Math.max(-1, Math.min(1, s));

  function make(rnd) {
    const g = { T, rnd: rnd || Math.random, best: 0, bestChain: 0, runs: 0, last: 0, lastChain: 0, events: [], mode: 'rest', restT: 9, t: 0 };
    reset(g); return g;
  }
  function reset(g) {
    Object.assign(g, { x: 0, y: 0, vy: 0, v: T.run, hv: T.run, s: 0, tx: 0, ax: 0, key: 0, air: 1, ground: true, held: false, cut: false, phi: 0, spin: 2, score: 0, chain: 0, top: 0, lives: 0, segs: [], rows: [], n: 0, buf: 0, popT: 9, airT: 0, offT: 0, safe: 0, wall: false, nextX: 0, col: 0, popped: 0 });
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
  function grow(g) {
    const r = g.rnd, n = g.n, p = g.rows[g.rows.length - 1], sg = g.segs[g.segs.length - 1], v = Math.min(T.runMax, T.run + Math.max(0, n - 5) * 2.2);
    let kind = n < 2 ? 'tap' : n === 2 ? 'far' : n === 3 ? 'high' : n === 4 ? 'wide' : (k => k < 0.3 ? 'tap' : k < 0.52 ? 'far' : k < 0.76 ? 'high' : 'wide')(r());
    let dh = n < 2 ? -T.ledge : kind === 'high' ? [36, 48, 60][Math.floor(r() * 3)] : [-48, -24, 0, 0, 24][Math.floor(r() * 5)];
    let y = p.y + dh; if (y > 140) { kind = kind === 'high' ? 'tap' : kind; dh = -T.ledge; y = p.y + dh; } if (y < 0) { y = 0; dh = y - p.y; }
    let D; if (kind === 'tap') D = Math.max(least(dh) + 0.05, full(dh) * (n < 4 ? 0.80 + r() * 0.08 : 0.72 + r() * 0.20)) * v;
    else if (kind === 'far') D = full(dh, T.leap) * v * (1.12 + r() * 0.14);
    else if (kind === 'wide') D = full(dh) * v * (1.62 + r() * 0.16);
    else D = 74 + r() * 26;
    const len = n < 4 ? 6 + Math.floor(r() * 3) : n < 9 ? 4 + Math.floor(r() * 5) : 3 + Math.floor(r() * 5);
    const iron = []; if (n >= 8 && len >= 6 && r() < Math.min(0.5, (n - 7) * 0.08)) iron.push(Math.floor(r() * (len - 4)));
    const X = p.lastContact + D + drift(130), end = X + len * T.gap + 26, lastP = p.x0 + (p.n - 1) * T.gap;
    const start = kind === 'high' ? Math.max(lastP + 12, X - 40) : X - 62;
    const land = Math.max(lastP + 14, p.lastContact + 95), pit = n >= 5 && start - land > 14 && r() < Math.min(0.75, (n - 4) * 0.13);
    if (!pit) sg.b = start; else sg.b = Math.max(land, start - 105);
    g.segs.push({ a: start, b: end, y });
    addRow(g, X, len, y, iron).kind = kind;
  }
  const segAt = (g, x) => { for (const s of g.segs) if (x >= s.a && x < s.b) return s; return null; };

  function press(g) {
    if (g.mode === 'rest') { if (g.restT < T.lock) return; const b = g.best; if (g.runs) reset(g); g.mode = 'run'; g.runs++; g.best = b; g.held = false; g.events.push({ k: 'go' }); return; }
    g.held = true; g.tx = 0; g.ax = -g.s * T.steer; // a new touch carries on from the steering he already has
    if (g.ground || (g.offT < T.coyote && g.vy >= 0 && !g.chain)) return jump(g, 'ground');
    if (g.popT < T.late) return jump(g, 'head');
    if (g.air && !soon(g)) return jump(g, 'air');
    g.buf = T.early;
  }
  // Is he just about to land? Then the tap means "jump from there", not "use the spare one".
  // With a chain going, the ground does not count: the tap is there to save the chain.
  function soon(g) {
    if (g.vy <= 0) return false;
    let y = g.y, vy = g.vy; const h = 1 / 120;
    for (let t = h; t <= T.early; t += h) {
      vy = Math.min(T.fall, vy + T.g * h); const py = y; y -= vy * h; const x = g.x + g.hv * t, s = segAt(g, x);
      if (t <= T.airHead) for (const r of g.rows) if (y <= r.y + T.head && py > r.y + 6) for (const w of r.w) if (Math.abs(w.x + (r.on ? r.dir * T.walk * t : 0) - x) < T.reach) return true;
      if (!g.chain && s && y <= s.y && py >= s.y - 6) return true;
    }
    return false;
  }
  // The thumb moved: dx since it went down. Past full travel the middle follows the thumb, so turning round answers at once.
  function slide(g, dx) {
    if (!g.held) return; g.tx = dx;
    g.ax = Math.max(dx - T.steer, Math.min(dx + T.steer, g.ax)); g.s = clamp((dx - g.ax) / T.steer);
  }
  function release(g) { g.held = false; }          // he keeps the speed he has; before the top of the jump, he also stops rising
  function key(g, d) { g.key = d; }                 // a keyboard arrow: -1, 0 or 1
  function jump(g, from) {
    if (from !== 'air') straight(g);                // from a head or the ground every jump starts in the middle, with the spare one ready
    g.vy = -(from === 'head' ? T.leap : from === 'air' ? T.air : T.jump);
    g.ground = false; g.buf = 0; g.popT = 9; g.offT = 9; if (from === 'air') g.air = 0;
    g.events.push({ k: 'jump', off: from === 'head', air: from === 'air', x: g.x, y: g.y, n: g.chain });
  }

  function pop(g, r, i) {
    const w = r.w[i]; g.y = r.y + T.head; g.ground = false; g.popT = 0;
    if (w.k === 'u') { w.hit = 1; g.vy = -T.iron; g.events.push({ k: 'clang', x: w.x, y: r.y + 10 }); if (g.buf > 0) jump(g, 'head'); else straight(g); return; }
    r.w.splice(i, 1); g.chain++; g.popped++; g.top = Math.max(g.top, g.chain);
    const up = g.chain % 8 === 0, pts = g.chain <= 7 ? LADDER[g.chain - 1] : 8000;
    g.score += pts; if (up) g.lives = Math.min(5, g.lives + 1);
    g.vy = -T.skim;
    g.events.push({ k: 'pop', x: w.x, y: r.y + 10, c: r.col, n: g.chain, pts, up, last: !r.w.some(q => q.x > w.x) });
    if (g.buf > 0) jump(g, 'head'); else straight(g);
  }
  // Any landing, on a head or on the ground, puts him back to running speed. That keeps the row's rhythm the same after every slide.
  function straight(g) { g.s = 0; g.ax = g.tx; g.air = 1; }
  function hurt(g, why) {
    if (g.chain) g.events.push({ k: 'chain', n: g.chain }); g.chain = 0;
    if (g.lives > 0) { g.lives--; g.safe = T.safe; g.vy = -400; g.ground = false; straight(g); g.y = Math.max(g.y, 0); g.events.push({ k: 'saved', x: g.x, y: g.y }); return; }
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
    if (g.buf > 0 && (g.buf -= dt) <= 0) { g.buf = 0; if (g.air && !g.ground) jump(g, 'air'); } g.popT += dt; g.safe = Math.max(0, g.safe - dt);

    // forward
    // On the ground and while he skims a row he holds running speed. In the air he goes where the thumb says.
    const flying = !g.ground && g.popT > 0.16;
    if (flying && g.key) g.s = clamp(g.s + g.key * dt * 9);
    const wv = g.v * (flying ? farOf(g.s) : 1);
    if (flying) g.hv += Math.max(-T.push * dt, Math.min(T.push * dt, wv - g.hv)); else g.hv += (wv - g.hv) * Math.min(1, dt * 34);
    const nx = g.x + g.hv * dt, ahead = segAt(g, nx + 6);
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
      if (!r.on && r.x0 - g.x < r.wake) r.on = true;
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
        g.y = q.y; g.ground = true; g.vy = 0; straight(g);
        if (g.chain) { g.events.push({ k: 'chain', n: g.chain }); g.chain = 0; }
        g.events.push({ k: 'land', x: g.x, y: g.y });
        if (g.buf > 0) jump(g, 'ground');
      }
    }
    if (g.y < -70) hurt(g, 'sea');
    // the road ahead, and tidy up behind
    while (g.nextX < g.x + 700) grow(g);
    if (g.rows.length && g.rows[0].x0 + 400 < g.x) g.rows.shift();
    if (g.segs.length > 1 && g.segs[0].b < g.x - 260) g.segs.shift();
  }
  const api = { T, make, step, press, slide, release, key, segAt, full, farOf };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
