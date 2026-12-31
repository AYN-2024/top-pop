// Checks for the three rules on trial. Run: node lab/hits/test.js
const fs = require('fs'), path = require('path'), E = require('./engine.js'), O = require('../../engine.js'), T = E.T, H = E.HITS, dt = 1 / 120; let bad = 0;
const ok = (name, v, more = '') => { if (!v) bad++; console.log((v ? '  ok   ' : '  FAIL ') + name, more); };
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const copy = g => ({ ...g, rnd: () => .5, on: { ...g.on }, events: [], nextX: 1e9, wait: { x: 1e9 }, calm: 1e9, segs: g.segs.map(s => ({ ...s })), decks: g.decks, rows: g.rows.map(r => ({ ...r, w: r.w.map(w => ({ ...w })) })), hrows: g.hrows.map(r => ({ ...r, w: r.w.map(w => ({ ...w })) })) });
const start = (seed, on, level = 1) => { const g = E.make(rng(seed)); g.from = level; Object.assign(g.on, on); E.reset(g); E.press(g); E.release(g); return g; };
const place = (g, x, y, vy) => Object.assign(g, { x, y, vy, ground: false, deck: null, popT: 9, offT: 9, buf: 0, air: 1, held: false, shape: 0 });

console.log('all switches off');
{ // the same thumb on both engines: everything the game shows has to match at every step
  const KEYS = ['mode', 'level', 'x', 'y', 'vy', 'v', 'hv', 'score', 'chain', 'top', 'lives', 'popped', 'air', 'ground', 'wind', 'spin', 'nextX', 'n', 'buf', 's'];
  let steps = 0, same = true, runs = 0, pops = 0, gates = 0;
  for (let seed = 1; seed <= 270; seed++) {
    const a = E.make(rng(seed)), b = O.make(rng(seed)), r = rng(seed * 77); for (const g of [a, b]) { g.from = 1 + seed % 9; }
    E.reset(a); O.reset(b); let down = false, dx = 0, dy = 0;
    for (let i = 0; i < 9000 && same; i++) {
      const act = r(); if (a.lives < 3) a.lives = b.lives = 3;
      if (!down && act < .05) { E.press(a); O.press(b); down = true; dx = (r() - .4) * 120; dy = -r() * 60; } else if (down && act < .02) { E.release(a); O.release(b); down = false; } else if (down) { E.slide(a, dx, dy); O.slide(b, dx, dy); }
      E.step(a, dt); O.step(b, dt); steps++;
      const ea = JSON.stringify(a.events.splice(0)), eb = JSON.stringify(b.events.splice(0)); pops += (eb.match(/"pop"/g) || []).length; gates += (eb.match(/"gate"/g) || []).length;
      if (ea !== eb || KEYS.some(k => a[k] !== b[k]) || (i % 50 === 0 && (JSON.stringify(a.rows) !== JSON.stringify(b.rows) || JSON.stringify(a.segs) !== JSON.stringify(b.segs)))) { same = false; console.log('       differs: course', seed, 'step', i); }
    } runs++;
  }
  ok('plays exactly like the levels version', same, `${runs} courses on all nine levels, ${(steps / 120 / 60).toFixed(0)} minutes of play, ${pops} pops, ${gates} gates`);
}

console.log('high road');
{
  // from the last head of the low row: which ways up work?
  const AIM = { tap: null, forward: [60, 0], up: [0, -60], 'up-forward': [42, -42], back: [-60, 0] }, W = {}; let roads = 0, first = 1e9;
  const pays = { high: [0, 0], low: [0, 0] }; let ends = 0, landed = 0, gapsOk = 0, gaps = 0;
  for (let c = 1; c <= 54; c++) {
    const lv = 1 + (c - 1) % 9, g = start(c * 101, { road: true }, lv); g.lives = 0; while (!g.hi) { g.x += 50; g.nextX = 0; E.step(g, 1e-9); if (g.x > 6000) break; } if (!g.hi) continue; roads++; for (let k = 0; k < 40 && g.nextX < g.hi.b + 500; k++) { g.nextX = 0; E.step(g, 1e-9); }
    const p = g.rows.find(r => g.hrows[0].id.startsWith('h' + r.id + '.')); if (lv === 1) first = Math.min(first, p.contact / 160);
    const last = p.w[p.w.length - 1], base = () => { const q = copy(g); q.v = q.hv = q.base = E.LEVELS[lv - 1].v; q.rows = q.rows.filter(r => r.id > p.id); place(q, p.lastContact, p.y + T.head, 0); q.popT = 0; q.chain = 6; return q; };
    for (const n in AIM) for (const at of [0, .3, .5, .7]) { const q = base(), key = n + (at ? ' + second jump' : ''); W[key] = W[key] || { on: 0, row: 0, all: 0 }; E.press(q); let t = 0, two = false, on = false, chain = false; while (t < 2 && q.mode === 'run') { if (AIM[n] && t < .2) E.slide(q, ...AIM[n]); if (at && !two && t >= at) { E.press(q); two = true; } E.step(q, dt); t += dt; if (q.events.splice(0).some(e => e.k === 'pop' && q.up)) { on = chain = true; break; } if (q.deck) { on = true; break; } if (q.ground) break; } W[key].all++; W[key].on += on; W[key].row += chain; }
    // plain leaps from deck to deck
    g.hrows.slice(0, 3).forEach((r, i) => { const n = g.hrows[i + 1]; if (n.w.length < 8) return; gaps++; const q = copy(g); q.v = q.hv = q.base = E.LEVELS[lv - 1].v; q.rows = []; q.hrows = q.hrows.filter(z => z.id === n.id); place(q, r.contact + 7 * T.gap * T.run / (T.run + T.walk), r.y + T.head, 0); q.popT = 0; q.up = true; E.press(q); let t = 0; while (t < 1.6 && q.popped < 3 && q.mode === 'run') { E.step(q, dt); t += dt; } if (q.popped >= 3) gapsOk++; });
    // run off the end without touching anything: is there something to stand on?
    const q = copy(g), d = q.decks[3]; q.v = q.hv = q.base = E.LEVELS[lv - 1].v; q.rows = []; q.hrows = []; place(q, d.b - 5, d.y + .1, 1); let t = 0; while (t < 2 && q.mode === 'run' && !(q.ground && !q.deck)) { E.step(q, dt); t += dt; } ends++; if (q.ground && !q.deck) landed++;
  }
  for (const n in W) console.log('      ', n.padEnd(26), `gets up ${(W[n].on / W[n].all * 100).toFixed(0)}%, straight onto the row ${(W[n].row / W[n].all * 100).toFixed(0)}%`);
  ok('a plain tap or a long leap does not reach it', W.tap.on === 0 && W.forward.on === 0); ok('a leap slid straight up does', W.up.on === W.up.all); ok('a second jump can keep the chain going onto it', W['tap + second jump'].row / W['tap + second jump'].all > .6);
  ok('once up, a plain tap crosses every gap', gapsOk === gaps, gapsOk + '/' + gaps); ok('running off its end always meets solid ground', landed === ends, landed + '/' + ends);
  ok('there is one on every course', roads === 54); console.log('       first way up, from level 1:', first.toFixed(1), 's into the run');
}
{ // nothing on the screen may change when a gate is laid, and the high road stops before the gate
  let wrong = 0, n = 0, over = 0; for (let c = 1; c <= 240; c++) { const lv = 1 + c % 8, g = start(c * 13, { road: true }, lv); g.x = 300 + c * 23; g.lives = 5; for (let k = 0; k < 200 && g.nextX < g.x + 700; k++) E.step(g, 1e-9); if (!g.hi) continue; const V = g.x + g.view, seen = () => JSON.stringify([E.rowsOf(g).map(r => r.w.filter(w => w.x < V && w.x > g.x - 70).map(w => w.x.toFixed(2))).filter(w => w.length), g.decks.filter(d => d.a < V).map(d => [d.a, Math.min(V, d.b)])]), was = seen(); g.score = E.GATES[lv - 1]; g.wait = null; E.step(g, 1e-9); n++; if (seen() !== was) wrong++; if (g.wait && g.decks.some(d => d.b > g.wait.x)) over++; }
  ok('a gate changes nothing on the screen', !wrong && n > 100, n + ' tried'); ok('and the high road ends before it', over < 1, over + ' over'); }

console.log('combo prizes');
const flat = on => { const g = start(5, on); g.rows = []; g.hrows = []; g.decks = []; g.hi = null; g.hiWait = 1e9; g.segs = [{ a: -999, b: 1e6, y: 0 }]; g.nextX = 1e9; g.wait = { x: 1e9 }; g.events = []; return g; };
const fall = (g, n) => { place(g, g.x, 20, 100); g.chain = n; while (!g.ground) E.step(g, dt); return g; };
for (const [n, pts, spare, lives] of [[7, 0, 0, 0], [8, 20000, 0, 0], [14, 20000, 0, 0], [15, 20000, 1, 0], [24, 20000, 1, 0], [25, 20000, 1, 1], [60, 20000, 1, 1]]) { const g = fall(flat({ prize: true }), n); ok(`landing ${n} in a row`, g.score === pts && g.spare === spare && g.lives === lives, `${g.score} points, ${g.spare} extra jump, ${g.lives} life`); }
{ const row = (g, n) => { g.rows = [{ x0: g.x + 60, n, y: 0, wake: 999, on: true, dir: -1, col: 0, id: 9, w: Array.from({ length: n }, (_, i) => ({ x: g.x + 60 + i * T.gap, k: 'f', ph: 0 })) }]; place(g, g.x + 32, 40, 0); };
  const g = flat({ prize: true }); row(g, 20); let early = false; while (g.mode === 'run' && !g.ground) { E.step(g, dt); if (!g.ground && (g.lives || g.spare)) early = true; } ok('nothing is paid in the air, not even the old life at 8', !early && g.paid === 1, g.top + ' pops');
  const h = flat({ prize: true }); h.lives = 1; h.y = -69; h.vy = 200; h.ground = false; h.chain = 12; h.segs = []; E.step(h, dt); ok('being saved keeps the chain', h.lives === 0 && h.chain === 12);
  const e = flat({ prize: true }); e.y = -69; e.vy = 200; e.ground = false; e.chain = 30; e.segs = []; const s0 = e.score; E.step(e, dt); ok('a run that ends in the air loses the prize', e.mode === 'rest' && e.score === s0);
  const j = flat({ prize: true }); j.spare = 1; E.press(j); for (let i = 0; i < 20; i++) E.step(j, dt); E.press(j); for (let i = 0; i < 20; i++) E.step(j, dt); E.press(j); ok('the extra jump is a third one, once', j.air === 0 && j.spare === 0 && j.events.filter(e => e.air).length === 2); }

console.log('fever');
{ const hop = (g, id, i, n = 8) => { g.rows = [{ x0: g.x + 60, n, y: 0, wake: 999, on: true, dir: -1, col: 0, id, w: Array.from({ length: n }, (_, k) => ({ x: g.x + 60 + k * T.gap, k: 'f', ph: 0 })) }]; const x = g.x; place(g, x + 60 + i * T.gap - 3, T.head + 3, 150); const s = g.score, p = g.popped; for (let k = 0; k < 6 && g.popped === p; k++) E.step(g, dt); return g.popped === p ? 'missed' : g.score - s; };
  const g = flat({ fever: true }); g.chain = 20; const a = [hop(g, 1, 0), hop(g, 2, 0), hop(g, 3, 0)], f = g.fever, b = hop(g, 4, 0), c = hop(g, 5, 2);
  ok('three perfect landings start it, and points double from the next pop', f && a.join() === '8000,8000,8000' && b === 16000, a.concat(b).join(', ')); ok('landing past the first fish ends it', !g.fever && c === 8000);
  hop(g, 6, 0); hop(g, 7, 0); fall(g, g.chain); hop(g, 8, 0); ok('touching the ground starts the count again', !g.fever && g.streak === 1);
  const h = flat({ fever: true }); h.fever = true; h.cool = 1; hop(h, 1, 3); const kept = h.fever; for (let i = 0; i < 130; i++) E.step(h, dt); h.y = 20; h.ground = false; h.vy = 10; while (!h.ground) E.step(h, dt); ok('it cannot be lost just after a gate, then it can', kept && !h.fever);
  const j = flat({ fever: true, prize: true }); j.fever = true; fall(j, 8); ok('with combo prizes on, the prize doubles too', j.score === 40000); }

console.log('all together');
{ let steps = 0, broke = 0, seen = {}; for (let m = 1; m < 8; m++) for (let s = 1; s <= 27; s++) { const g = start(s * 7 + m, { road: !!(m & 1), prize: !!(m & 2), fever: !!(m & 4) }, 1 + s % 9), r = rng(s * 991 + m); let down = false, px = g.x;
    for (let i = 0; i < 9000; i++) { if (g.lives < 2) g.lives = 2; const act = r(); if (!down && act < .05) { E.press(g); down = true; const a = r() < .5; E.slide(g, a ? 0 : (r() - .4) * 120, a ? -60 : -r() * 60); } else if (down && act < .02) { E.release(g); down = false; } E.step(g, dt); steps++; for (const e of g.events.splice(0)) seen[e.k] = (seen[e.k] || 0) + 1; if (g.up) seen.high = (seen.high || 0) + 1; if (![g.x, g.y, g.vy, g.score].every(Number.isFinite) || g.x < px || g.spare < 0 || g.spare > 5 || g.lives > 5 || g.mode !== 'run') { broke++; break; } px = g.x; } }
  ok('every mix of switches runs without breaking', !broke, `${(steps / 7200).toFixed(0)} minutes; ` + JSON.stringify(seen)); }
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
