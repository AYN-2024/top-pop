// Checks for the coins, the daily course and the missions. Run: node lab/hits2/test.js
const E = require('./engine.js'), O = require('../hits/engine.js'), M = require('./missions.js'), T = E.T, dt = 1 / 120; let bad = 0;
const ok = (name, v, more = '') => { if (!v) bad++; console.log((v ? '  ok   ' : '  FAIL ') + name, more); };
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

console.log('new switches off, against the approved three switched on');
for (const coins of [false, true]) { // the same thumb on both engines: every step has to match. With coins too: they may not touch the course or his movement
  const KEYS = ['mode', 'level', 'x', 'y', 'vy', 'v', 'hv', 'score', 'chain', 'top', 'lives', 'spare', 'fever', 'streak', 'popped', 'air', 'ground', 'up', 'wind', 'spin', 'nextX', 'n', 'buf', 's'];
  const road = g => JSON.stringify([g.rows, g.hrows, g.segs, g.decks].map(l => l.map(r => ({ ...r, lastContact: 0, seg: 0 })))), ev = g => JSON.stringify(g.events.splice(0).filter(e => e.k !== 'high' && e.k !== 'coin').map(e => ({ ...e, high: 0 })));
  let same = true, steps = 0, got = 0, seen = {};
  for (let seed = 1; seed <= 144 && same; seed++) {
    const a = E.make(rng(seed)), b = O.make(rng(seed)), r = rng(seed * 77); a.on.coins = coins; Object.assign(b.on, { road: true, prize: true, fever: true }); a.from = b.from = 1 + seed % 9; E.reset(a); O.reset(b); let down = false, dx = 0, dy = 0;
    for (let i = 0; i < 9000 && same; i++) {
      const act = r(); if (a.lives < 3) a.lives = b.lives = 3;
      if (!down && act < .05) { E.press(a); O.press(b); down = true; const up = r() < .5; dx = up ? 0 : (r() - .4) * 120; dy = up ? -60 : -r() * 60; } else if (down && act < .02) { E.release(a); O.release(b); down = false; } else if (down) { E.slide(a, dx, dy); O.slide(b, dx, dy); }
      E.step(a, dt); O.step(b, dt); steps++; const q = ev(b); for (const m of q.match(/"k":"\w+"/g) || []) seen[m.slice(5, -1)] = (seen[m.slice(5, -1)] || 0) + 1;
      if (ev(a) !== q || KEYS.some(k => a[k] !== b[k]) || (i % 60 === 0 && road(a) !== road(b))) { same = false; console.log('       differs: course', seed, 'step', i); }
    } got += a.got;
  }
  ok(coins ? 'coins on: the same course and the same movement' : 'plays exactly the same', same && !!got === coins, `${(steps / 7200).toFixed(0)} minutes, ${JSON.stringify(seen)}${coins ? ', ' + got + ' coins' : ''}`);
}

console.log('daily course');
{ // counted from the first row after the gate, because the gap before it depends on how high the gate stood.
  // two players on the same day: one opens every gate early, the other late. Each level has to be the same road for both
  const lay = (day, when, coins = true) => { const g = E.make(Math.random); g.seed = E.seedOf(day); g.on.coins = coins; E.reset(g); E.press(g); g.lives = 0; const out = []; let from = g.x;
    for (let l = 1; l <= 9; l++) { let guard = 0; const base = g.gates.length && l > 1 ? g.gates[g.gates.length - 1].x : 0; while (g.x < base + when(l) && guard++ < 1e5) { g.x += 40; for (const r of [...g.rows, ...g.hrows]) if (!r.seen) { r.seen = 1; (out[g.gen] = out[g.gen] || {})[r.id] = { base, r: (r.x0 - base).toFixed(1), n: r.n, y: r.y, u: r.w.map(w => w.k).join('') }; } for (const c of g.coins) if (!c.seen) { c.seen = 1; const o = out[g.gen]; o['c' + c.x] = { base, r: (c.x - base).toFixed(1), y: c.y.toFixed(1) }; } const y = g.y; g.mode = 'run'; g.ground = true; g.nextX = Math.min(g.nextX, g.nextX); step(g); }
      if (l < 9) { g.score = E.GATES[l - 1]; g.wait = null; step(g); const G = g.wait; g.wait = null; g.level = l + 1; if (!G) return null; g.gates = [G]; } } return out; };
  // one step of the road only: no movement, no pops
  const step = g => { const x = g.x; g.y = 900; g.vy = 0; g.ground = false; g.up = false; E.step(g, 1e-9); g.x = x; g.mode = 'run'; };
  const DAY = '2026-12-31', shape = o => { const V = Object.values(o), z = V.filter(v => v.n && v.r > 0).map(v => +v.r).sort((p, q) => p - q)[1]; return V.map(v => ({ ...v, r: (v.r - z).toFixed(0) })).map(v => `${v.r}|${v.n || ''}|${(+v.y).toFixed(1)}|${v.u || ''}`); }, a = lay(DAY, () => 2600), b = lay(DAY, l => 3100 + l * 137), c = lay('2027-01-01', () => 2600);
  let same = 0, all = 0, other = 0; for (let l = 1; l <= 9; l++) { const A = shape(a[l]), B = new Set(shape(b[l])), C = new Set(shape(c[l])), cut = A.filter(s => +s.split('|')[0] < 1900 && +s.split('|')[0] >= 0); all += cut.length; same += cut.filter(s => { const [r, ...z] = s.split('|'); return [-1, 0, 1].some(d => B.has([+r + d, ...z].join('|'))); }).length; other += cut.filter(s => C.has(s)).length; }
  ok('the same road for everyone on one day, whenever they reach a gate', same === all && all > 100, `${same}/${all} rows and coins, all nine levels`); ok('another road the next day', other < all * .1, other + '/' + all + ' the same');
  const runs = [1, 2].map(k => { const g = E.make(rng(k)); g.seed = E.seedOf(DAY); E.reset(g); return JSON.stringify([g.rows, g.segs]); }); ok('trying again gives the same start', runs[0] === runs[1]);
  const gusts = [1, 2].map(k => { const g = E.make(rng(k)); g.seed = E.seedOf(DAY); g.from = 3; E.reset(g); E.press(g); const o = []; for (let i = 0; i < 120 * 60; i++) { g.lives = 3; g.y = 200; g.ground = false; E.step(g, dt); for (const e of g.events.splice(0)) if (e.k === 'gust') o.push(i, e.d); } return o.join(); }); ok('and the same wind', gusts[0] === gusts[1] && gusts[0].length > 20);
  let days = new Set(); for (let i = 0; i < 3650; i++) days.add(E.seedOf(new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10))); ok('no two days alike in ten years', days.size === 3650);
}

console.log('coins');
{ let deck = 0, low = 0, late = 0; for (let c = 1; c <= 40; c++) { const g = E.make(rng(c)); g.luck = rng(c * 9); g.on.coins = true; g.from = 1 + c % 8; E.reset(g); E.press(g); for (let i = 0; i < 60; i++) { g.x += 60; g.y = 900; g.ground = false; E.step(g, 1e-9); } for (const o of g.coins) o.high ? deck++ : low++; const V = g.x + g.view, was = g.coins.filter(o => o.x < V && o.x > g.x - 100).length; g.score = 9e6; g.wait = null; E.step(g, 1e-9); if (g.coins.filter(o => o.x < V && o.x > g.x - 100).length !== was) late++; }
  ok('on both roads', deck > 0 && low > 0, `${low} low, ${deck} high in view of 40 runs`); ok('a gate takes none off the screen', !late); }

console.log('missions');
{ const E1 = { road1: [{ k: 'high' }], land8: [{ k: 'prize', tier: 1, pts: 20000 }], perf5: [{ k: 'perfect' }, { k: 'perfect' }] }, m = M.make(null, rng(4)); M.fill(m, false); ok('starts with one for each of the best parts', m.s.list.map(q => q.id).join() === 'road1,land8,perf5');
  M.event(m, { k: 'go' }); const d1 = M.event(m, { k: 'high' }), d2 = M.event(m, { k: 'high' }); M.event(m, { k: 'perfect' }); ok('finished once, not twice', d1.length === 1 && !d2.length); ok('the new one waits for the end of the run', m.s.list[0].id === 'road1');
  M.event(m, { k: 'end' }); const r = M.settle(m); ok('then it is replaced, and the others stay', r.rows[0].done && r.rows[0].now.id !== 'road1' && m.s.list[1].id === 'land8' && m.s.stars === 1); ok('a total carries over to the next run', m.s.list[2].n === 1);
  const back = M.make(JSON.parse(JSON.stringify(m.s)), rng(5)); M.fill(back, false); ok('a reload changes nothing', JSON.stringify(back.s) === JSON.stringify(m.s)); ok('a broken save is put right', M.fill(M.make({ list: [{ id: 'x' }, null, { id: 'road5', n: 'a' }], done: 3 }, rng(1)), false).length === 3);
  // every mission can be finished, and long play never breaks the rules
  let wrong = 0, done = new Set(), ranks = 0; for (let s = 1; s <= 60; s++) { const q = M.make(null, rng(s)), r = rng(s * 7), coins = s % 2 === 0; M.fill(q, coins);
    for (let i = 0; i < 120; i++) { M.event(q, { k: 'go' }); for (let k = 0; k < 90; k++) { const v = r(), e = v < .6 ? { k: 'pop', pts: 8000, high: r() < .4 } : v < .7 ? { k: 'prize', tier: 1 + Math.floor(r() * 3), pts: 20000 } : v < .8 ? { k: 'perfect' } : v < .84 ? { k: 'fever' } : v < .88 ? { k: 'high' } : v < .91 ? { k: 'gate' } : { k: 'coin' }; if (coins || e.k !== 'coin') M.event(q, e).forEach(d => done.add(d.id)); M.count(q, 'hot', .15).forEach(d => done.add(d.id)); } M.event(q, { k: 'end' }).forEach(d => done.add(d.id)); const was = q.s.rank, o = M.settle(q); ranks += o.up; if (o.coins !== o.up * 50 || q.s.rank !== was + o.up) wrong++; const L = q.s.list; if (L.length !== 3 || new Set(L.map(m => M.BY[m.id].g)).size !== 3 || (!coins && L.some(m => M.BY[m.id].coins)) || q.s.stars >= 6) wrong++; } }
  ok('always three, from three different parts of the game', !wrong, ranks + ' ranks'); ok('every mission in the list can be finished', done.size === M.POOL.length, done.size + '/' + M.POOL.length); ok('coin missions leave when coins do', (() => { const q = M.make({ list: [{ id: 'coin10', n: 0 }, { id: 'road1', n: 0 }, { id: 'land8', n: 0 }], done: 1 }, rng(2)); return !M.fill(q, false).some(m => M.BY[m.id].coins) && q.s.list.length === 3; })()); }
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
