// Top Pop engine: rules and movement only. No drawing, no sound.
// The view reads the state; one-off moments (hit, pop, splash) come out through g.events.
(function (root) {
  // Every number that decides how the hit feels is here.
  const T = {
    W: 360,
    gravity: 1500,        // px/s2 while he is in the air on his own
    launch: 960,          // jump off the water
    bounce: 760,          // jump off a full pop (about 190 px high)
    bounceSmall: 520,     // jump off a soft landing (no drop)
    bounceIron: 800,      // jump off an urchin
    sink: 95, sinkMax: 235, // how fast he sinks while you hold
    windup: 0.045,        // the tiny hang before the drop
    dropStart: 620, dropAcc: 5200, dropMax: 1350,
    drill: 760,           // speed while going through a tower
    freeze: 0.070, freezeSoft: 0.030, freezeTower: 0.042, freezeLast: 0.105, freezeBull: 0.095, freezeIron: 0.055,
    fishR: 25, gap: 39, reach: 13, bull: 7,
    spinIdle: 2.6, spinHold: 6.5, spinDrop: 11,
    restLock: 0.35,
  };
  const COLORS = 4;

  function make(H, rnd) {
    const g = {
      T, W: T.W, H, sea: H - 66, rnd: rnd || Math.random, t: 0,
      mode: 'rest', x: T.W / 2, tx: T.W / 2, y: H - 66, vx: 0, vy: 0,
      phi: 0, spin: 0, hold: false, drop: false, wind: 0, windTo: 0,
      freeze: 0, freezeLen: 0, pend: null, restT: 9, spawnT: 0, tower: 0,
      cols: [], score: 0, best: 0, last: 0, runs: 0, events: [], aim: null, id: 1,
    };
    // Opening picture: one fish right under his path, a small tower beside it.
    addCol(g, { x: 180, y: lane(g, 2), members: ['f'], ready: true }).sp = 5;
    addCol(g, { x: 268, y: lane(g, 1), members: ['f', 'f', 'f'], ready: true });
    addCol(g, { x: 66, y: lane(g, 1), members: ['f'], ready: true });
    addCol(g, { x: 215, y: lane(g, 3), members: ['f'], ready: true });
    return g;
  }
  // Four heights. 0 is the highest.
  function lane(g, i) { const top = g.H * 0.40, bot = g.sea - 96; return top + (bot - top) * i / 3; }

  function addCol(g, o) {
    const c = {
      id: g.id++, x: o.x, base: o.y, y: o.y, dir: g.rnd() < 0.5 ? -1 : 1, sp: speed(g),
      ph: g.rnd() * 6.28, age: 0, rise: o.ready ? 1 : 0, scared: 0, sq: 0, life: Infinity,
      members: o.members.map(k => ({ k, c: k === 'f' ? Math.floor(g.rnd() * COLORS) : -1, off: 0 })), fall: 0,
    };
    for (let i = 1; i < c.members.length; i++) // no two same colours touching in a tower
      if (c.members[i].k === 'f' && c.members[i].c === c.members[i - 1].c) c.members[i].c = (c.members[i].c + 1) % COLORS;
    if (o.members[0] === 'u') c.life = 9;
    g.cols.push(c);
    return c;
  }
  function speed(g) { return Math.min(100, 12 + g.score * 1.1) * (0.75 + g.rnd() * 0.5); }

  function spawn(g) {
    const s = g.score, r = g.rnd;
    const fish = g.cols.filter(c => c.members[0].k === 'f' && !c.fall).length;
    const iron = g.cols.filter(c => c.members[0].k === 'u' && !c.fall).length;
    const want = s < 10 ? 5 : s < 35 ? 4 : 3;
    let members = null;
    if (fish < want) {
      members = ['f'];
      if (r() < 0.34) {
        const max = s < 6 ? 2 : s < 18 ? 3 : 4;
        const n = 1 + Math.ceil(r() * (max - 1));
        while (members.length < n) members.push('f');
        if (s > 24 && r() < 0.3) members.push('u');
      }
    } else if (s >= 8 && iron < (s < 25 ? 1 : 2) && r() < 0.25) members = ['u'];
    if (!members) return;
    // Pick the emptiest spot out of a few tries.
    let bx = 0, by = 0, bd = -1;
    for (let k = 0; k < 8; k++) {
      const x = 42 + r() * (g.W - 84);
      const y = lane(g, Math.floor(r() * 4));
      const yy = Math.min(y, g.sea - 60 - (members.length - 1) * T.gap);
      let d = 999;
      for (const c of g.cols) d = Math.min(d, Math.hypot((c.x - x) * 1.4, c.y - yy));
      if (d > bd) { bd = d; bx = x; by = yy; }
    }
    addCol(g, { x: bx, y: by, members });
  }

  function press(g) {
    if (g.mode === 'rest') {
      if (g.restT < T.restLock) return;
      g.mode = 'air'; g.score = 0; g.tower = 0; g.runs++;
      g.cols = g.cols.filter(c => c.members[0].k === 'f');
      for (const c of g.cols) { c.sp = Math.min(c.sp, 16); c.members = c.members.filter(m => m.k === 'f'); }
      g.vy = -T.launch; g.y = g.sea - 1; g.hold = true; g.drop = false; g.tx = g.x;
      g.events.push({ k: 'launch', x: g.x, y: g.sea });
      return;
    }
    g.hold = true; g.tx = g.x;
    if (g.drop) { g.drop = false; g.windTo = 0; g.vy = Math.min(g.vy, 160); g.events.push({ k: 'catch' }); }
  }
  function move(g, dx) { if (g.hold) g.tx = Math.max(20, Math.min(g.W - 20, g.tx + dx)); }
  function release(g) {
    if (!g.hold) return;
    g.hold = false;
    if (g.mode !== 'air') return;
    if (g.freeze > 0) { g.queued = true; return; } // let go during the freeze: drop as soon as it ends
    startDrop(g);
  }
  function startDrop(g) { g.drop = true; g.windTo = T.windup; g.vy = -40; g.events.push({ k: 'drop', x: g.x, y: g.y }); }

  function topY(c, i) { return c.y - T.fishR * 0.86 + (i || 0) * T.gap; }
  // Which member of a column does his tip meet? He can also start a drop from inside a tower.
  function meet(g, c, from, to, win) {
    if (c.fall || c.rise < 0.7 || Math.abs(c.x - g.x) >= T.fishR + T.reach) return -1;
    for (let i = g.drill === c ? g.skip : 0; i < c.members.length; i++) { const ty = topY(c, i); if (to >= ty && from <= ty + win) return i; }
    return -1;
  }

  function findAim(g) {
    let b = null, by = 1e9;
    for (const c of g.cols) {
      if (c.fall || c.rise < 0.7 || Math.abs(c.x - g.x) >= T.fishR + T.reach) continue;
      for (let i = 0; i < c.members.length; i++) { const ty = topY(c, i); if (ty > g.y - 34) { if (ty < by) { b = c; by = ty; } break; } }
    }
    g.aimY = by;
    return b;
  }

  function hit(g, c, i) {
    const m = c.members[i], soft = !g.drop;
    const off = c.x - g.x, bull = !soft && Math.abs(off) < T.bull;
    const last = i === c.members.length - 1 || c.members[i + 1].k === 'u';
    g.y = topY(c, i);
    c.sq = 0.001; c.hitI = i;
    let f;
    if (m.k === 'u') f = T.freezeIron;
    else if (soft) f = T.freezeSoft;
    else if (g.tower > 0 && last) f = T.freezeLast;
    else if (!last) f = T.freezeTower;
    else f = bull ? T.freezeBull : T.freeze;
    g.freeze = g.freezeLen = f;
    g.pend = { c, m, i, soft, bull: bull && g.tower === 0, last };
    g.events.push({ k: m.k === 'u' ? 'clang' : 'hit', x: g.x, y: g.y, soft, bull, n: g.score, tower: g.tower, last, fz: f });
  }

  function resolve(g) {
    const { c, m, i, soft, bull, last } = g.pend; g.pend = null; c.sq = 0;
    if (m.k === 'u') {
      g.vy = -T.bounceIron; g.drop = false; if (i > 0) { const up = addCol(g, { x: c.x, y: c.y, members: c.members.slice(0, i).map(q => q.k), ready: true }); up.members = c.members.slice(0, i); up.age = c.age; up.ph = c.ph; } c.members = [m]; c.y += i * T.gap; c.base = c.y; c.fall = 1; g.tower = 0; g.drill = null;
    } else {
      const add = bull ? 2 : 1, before = g.score;
      g.score += add;
      c.members.splice(i, 1);
      g.events.push({ k: 'pop', x: c.x, y: c.y + i * T.gap, c: m.c, soft, bull, n: g.score, add, tower: g.tower, last });
      if (Math.floor(g.score / 10) > Math.floor(before / 10)) g.events.push({ k: 'mile', n: g.score });
      if (c.members.length) { c.base += T.gap; c.y += T.gap; for (let j = 0; j < i; j++) c.members[j].off -= T.gap; } // the ones above drop onto the ones below
      if (!soft && c.members.length > i) { g.vy = T.drill; g.tower++; g.drill = c; g.skip = i; }
      else { g.drill = null; g.vy = -(soft ? T.bounceSmall : T.bounce); g.drop = false; g.tower = 0; }
      if (!c.members.length) g.cols.splice(g.cols.indexOf(c), 1);
    }
    if (g.queued) { g.queued = false; if (!g.drop) startDrop(g); }
  }

  function step(g, dt) {
    g.t += dt;
    const want = g.mode === 'rest' ? 0 : g.drop ? T.spinDrop : g.hold ? T.spinHold : T.spinIdle;
    g.spin += (want - g.spin) * Math.min(1, dt * (g.drop ? 26 : g.mode === 'rest' ? 3 : 7));
    g.phi += g.spin * 6.2832 * dt;               // he keeps turning even while the world is frozen
    if (g.freeze > 0) {
      if (g.pend) g.pend.c.sq = Math.min(1, g.pend.c.sq + dt / Math.min(0.035, g.freezeLen * 0.7));
      g.freeze -= dt;
      if (g.freeze <= 0) { g.freeze = 0; resolve(g); }
      return;
    }
    // creatures
    for (let i = g.cols.length - 1; i >= 0; i--) {
      const c = g.cols[i];
      c.age += dt; for (const m of c.members) if (m.off) { m.v = (m.v || 0) + 1600 * dt; m.off = Math.min(0, m.off + m.v * dt); if (!m.off) m.v = 0; }
      if (c.fall) { c.fall += dt; c.y += (c.fall - 1) * 900 * dt + 60 * dt; if (c.y > g.sea + 20) { g.events.push({ k: 'plop', x: c.x }); g.cols.splice(i, 1); } continue; }
      if (c.rise < 1) c.rise = Math.min(1, c.rise + dt / 0.55);
      c.x += c.dir * c.sp * dt;
      if (c.x < 36) c.dir = 1; else if (c.x > g.W - 36) c.dir = -1;
      const e = 1 - Math.pow(1 - c.rise, 3);
      c.y = g.sea + 24 + (c.base - g.sea - 24) * e + Math.sin(c.age * 1.7 + c.ph) * 5;
      c.scared += ((g.aim === c ? 1 : 0) - c.scared) * Math.min(1, dt * 14);
      if (c.age > c.life) c.fall = 1;
    }
    for (let i = 0; i < g.cols.length; i++) for (let j = i + 1; j < g.cols.length; j++) { // keep columns from sliding into each other
      const a = g.cols[i], b = g.cols[j], dx = b.x - a.x;
      const ov = a.y - 30 < b.y + (b.members.length - 1) * T.gap + 30 && b.y - 30 < a.y + (a.members.length - 1) * T.gap + 30;
      if (ov && Math.abs(dx) < 58) { const s = dx >= 0 ? 1 : -1; a.dir = -s; b.dir = s; a.x -= s * 20 * dt; b.x += s * 20 * dt; }
    }
    g.spawnT -= dt;
    if (g.spawnT <= 0) { g.spawnT = 0.28; spawn(g); }

    if (g.mode === 'rest') { g.restT += dt; g.y = g.sea; g.aim = null; return; }

    // side to side: straight to the thumb, with a hair of smoothing
    const ox = g.x;
    if (g.hold) g.x += (g.tx - g.x) * Math.min(1, dt * 28);
    g.aim = findAim(g);
    const py = g.y;
    if (g.drop) {
      if (g.windTo > 0) { g.windTo -= dt; g.y += g.vy * dt; if (g.windTo <= 0) g.vy = T.dropStart; }
      else {
        g.vy = Math.min(T.dropMax, g.vy + T.dropAcc * dt);
        if (g.aim) { const d = g.aim.x - g.x; if (Math.abs(d) > 15) g.x += Math.sign(d) * Math.min(Math.abs(d) - 15, 260 * dt); }
        g.y += g.vy * dt;
      }
    } else {
      const sink = Math.min(T.sinkMax, T.sink + g.score * 1.4);
      g.vy += T.gravity * dt;
      if (g.hold && g.vy > sink) g.vy += (sink - g.vy) * Math.min(1, dt * 18);
      g.y += g.vy * dt;
    }
    if (g.y < 128) { g.y = 128; if (g.vy < 0) g.vy *= 0.6; }
    g.vx += ((g.x - ox) / dt - g.vx) * Math.min(1, dt * 16);

    if (g.vy > 0 && !(g.windTo > 0)) {
      let b = null, bi = 0, by = 1e9;
      for (const c of g.cols) { const i = meet(g, c, py, g.y, g.drop ? 36 : 20); if (i >= 0 && topY(c, i) < by) { b = c; bi = i; by = topY(c, i); } }
      if (b) { hit(g, b, bi); return; }
    }
    if (g.y >= g.sea) {
      g.mode = 'rest'; g.restT = 0; g.last = g.score; g.hold = false; g.drop = false; g.queued = false; g.y = g.sea; g.vy = 0; g.tower = 0; g.drill = null;
      const nb = g.score > g.best; if (nb) g.best = g.score;
      g.events.push({ k: 'splash', x: g.x, n: g.score, nb });
    }
  }
  const api = { T, make, step, press, move, release, topY };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
