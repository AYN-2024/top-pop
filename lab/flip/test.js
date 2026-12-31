// Checks for the three experiments. Run: node lab/flip/test.js
const E = require('./engine.js'), O = require('../hits/engine.js'), T = E.T, F = E.FLIP, dt = 1 / 120; let bad = 0;
const ok = (name, v, more = '') => { if (!v) bad++; console.log((v ? '  ok   ' : '  FAIL ') + name, more); };
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const start = (seed, on, level = 1, near = '') => { const g = E.make(rng(seed)); g.from = level; g.near = near; Object.assign(g.on, on); E.reset(g); E.press(g); E.release(g); return g; };
const run = (g, until, max = 9, act) => { const ev = []; let t = 0; while (t < max && g.mode === 'run' && !until(g, ev)) { act && act(g, t); E.step(g, dt); t += dt; ev.push(...g.events.splice(0).map(e => ({ t, ...e }))); } ev.t = t; return ev; };

console.log('all switches off');
{ const KEYS = ['mode', 'level', 'x', 'y', 'vy', 'v', 'hv', 'score', 'chain', 'top', 'lives', 'spare', 'fever', 'streak', 'popped', 'air', 'ground', 'wind', 'spin', 'nextX', 'n', 'buf', 's', 'up'];
  let steps = 0, same = true, pops = 0, gates = 0, fevers = 0;
  for (let seed = 1; seed <= 270 && same; seed++) {
    const a = E.make(rng(seed)), b = O.make(rng(seed)), r = rng(seed * 77); Object.assign(b.on, { road: true, prize: true, fever: true }); for (const g of [a, b]) { g.from = 1 + seed % 9; g.rnd = rng(seed); }
    E.reset(a); O.reset(b); let down = false, dx = 0, dy = 0;
    for (let i = 0; i < 9000 && same; i++) {
      const act = r(); if (a.lives < 3 && a.mode === 'run' && i % 900 < 600) a.lives = b.lives = 3;
      if (!down && act < .05) { E.press(a); O.press(b); down = true; dx = (r() - .4) * 120; dy = -r() * 60; } else if (down && act < .02) { E.release(a); O.release(b); down = false; } else if (down) { E.slide(a, dx, dy); O.slide(b, dx, dy); }
      E.step(a, dt); O.step(b, dt); steps++;
      const ea = JSON.stringify(a.events.splice(0)), eb = JSON.stringify(b.events.splice(0)); pops += (eb.match(/"pop"/g) || []).length; gates += (eb.match(/"gate"/g) || []).length; fevers += (eb.match(/"fever"/g) || []).length;
      if (ea !== eb || KEYS.some(k => a[k] !== b[k]) || (i % 50 === 0 && ['rows', 'segs', 'decks', 'hrows'].some(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])))) { same = false; console.log('       differs: course', seed, 'step', i, KEYS.filter(k => a[k] !== b[k]), ea === eb, ['rows', 'segs', 'decks', 'hrows'].filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]))); }
    }
  }
  ok('plays exactly like the approved build with its three rules on', same, `${(steps / 7200).toFixed(0)} minutes, ${pops} pops, ${gates} gates, ${fevers} fevers`); }

const splash = (seed, lv) => { const g = start(seed, { sea: true }, lv); Object.assign(g, { rows: [], segs: [], nextX: 1e9, y: -57, vy: 150, ground: false, lives: 0, hv: 160, base: 160 }); run(g, g => g.under, 1); g.events = []; return g; };
console.log('the sea');
{ let free = 0, all = 0, first = 0, wait = [], leap = 0, leaps = 0, out = 0, outs = 0, land = 0, chain = 0, back = 0, times = [], miss = 0, tapped = 0;
  // the thumb that plays it well: one tap on the last head of each row
  const last = g => { if (g.under && !g.out && g.popT < .02 && !g.rows.some(r => r.w.some(w => w.x > g.x + 4 && w.x < g.x + 40))) E.press(g); };
  for (let c = 1; c <= 180; c++) {
    const lv = 1 + c % 9, g = start(c * 7, { sea: true }, lv); g.x = 200 + c * 31; g.y = -57; g.vy = 60 + c % 180; g.ground = false; g.chain = c % 12; g.air = 0; g.aimed = true; g.v = E.LEVELS[lv - 1].v; g.lives = 0; const c0 = g.chain;
    for (let k = 0; k < 90; k++) if (g.nextX < g.x + 900) E.step(g, 1e-9); g.y = -59; E.step(g, 1e-9); if (!g.under) { console.log('no dive', c, g.mode); continue; } g.events = []; all++;
    const px = [g.x], row = g.rows[0], f0 = row.w[0].x; let a = run(g, (g, e) => e.some(q => q.k === 'pop')); if (g.chain === c0 + 1) free++; if (row.w.length === 7 && row.w[0].x > g.x) first++; wait.push(a.t);
    a = run(g, g => !g.under, 20, last); times.push(a.t + wait[wait.length - 1]); outs++; if (g.mode !== 'run') { console.log('       died', c, 'level', lv, g.deep); continue; } out++; const c1 = g.chain;
    a = run(g, (g, e) => e.some(q => q.k === 'pop'), 4); if (g.mode === 'run' && g.chain === c1 + 1) land++; if (g.dived && g.chain > c0) chain++;
    // again into the water: this time it is over
    g.rows = []; g.segs = []; g.nextX = 1e9; g.lives = 0; run(g, () => false, 5); if (g.mode === 'rest' && g.why === 'sea') back++;
  }
  const s = a => { a.sort((x, y) => x - y); return `${a[0].toFixed(2)} to ${a[a.length - 1].toFixed(2)} s`; };
  ok('with no thumb at all he lands on the first row down there', free === all, `${free}/${all}, ${s(wait)} after the splash`); ok('on its first fish', first === all, first + '/' + all);
  ok('one tap for each row gets him out', out === outs, `${out}/${outs}, ${s(times)}`); ok('he lands on a full row with the chain alive', land === out && chain === out, land + '/' + out); ok('the second fall ends the run', back === out, back + '/' + out);
  // doing nothing after the first row ends the run
  let ends = 0, saved = 0; for (let c = 1; c <= 40; c++) { const g = splash(c, 1 + c % 9); run(g, () => false, 9); if (g.why === 'spikes') ends++;
    const h = splash(c, 1 + c % 9); h.lives = 1; const e = run(h, () => false, 9); if (e.some(q => q.k === 'saved')) saved++; } ok('a miss ends the run', ends === 40, ends + '/40'); ok('unless there is a spare life', saved === 40);
  // tapping in a panic at the splash
  let fine = 0; for (let c = 1; c <= 60; c++) { const g = splash(c, 1 + c % 9); const r = rng(c); run(g, (g, e) => e.some(q => q.k === 'pop'), 3, (g, t) => { if (t < .9 && r() < .05) { E.press(g); E.release(g); } }); if (g.deep) fine++; } ok('tapping in a panic after the splash still lands on the row', fine >= 57, fine + '/60'); }

console.log('the giant row');
{ let full = 0, n = 0, sec = [], next = 0, off = 0; const gaps = [];
  for (let c = 1; c <= 90; c++) { const lv = 1 + c % 9, g = start(c * 3, { giant: true }, lv, 'giant'), r = g.rows.find(r => r.big); n++;
    Object.assign(g, { x: r.x0 - 40 + (c % 9) * 2.2, y: r.y + 50, vy: 100, ground: false, chain: 0, popT: 9, v: E.LEVELS[lv - 1].v, hv: 160, base: 160, lives: 0, aimed: true, up: false }); g.events = [];
    const e = run(g, g => !r.w.length || g.ground, 9), p = e.filter(q => q.k === 'pop'); if (p[p.length - 1].big === 64 && p.length > 61) full++; sec.push(p[p.length - 1].t - p[0].t); for (let i = 1; i < p.length; i++) (gaps[p[i].big] = gaps[p[i].big] || []).push(p[i].t - p[i - 1].t);
    E.press(g); const c1 = g.chain; run(g, (g, e) => g.chain > c1 || g.ground, 3); if (g.chain > c1) next++; else console.log('       missed', c, lv, g.wind.toFixed(1)); }
  const m = i => (gaps.slice(i).reduce((a, b) => a.concat(b), []).slice(0, 700)), av = a => a.reduce((x, y) => x + y, 0) / a.length;
  ok('one landing pops the whole row, at every level', full === n && n > 80, `${full}/${n}, ${av(sec).toFixed(2)} s`); console.log(`       pop to pop: ${[4, 20, 45].map(i => (av(m(i)) * 1000).toFixed(0) + ' ms').join(', ')}`);
  ok('a plain tap on the last one reaches the next row', next / n > .8, next + '/' + n); }

console.log('urchins in a fever');
{ const flat = on => { const g = start(5, on); Object.assign(g, { rows: [], hrows: [], decks: [], hi: null, hiWait: 1e9, segs: [{ a: -999, b: 1e6, y: 0 }], nextX: 1e9, wait: { x: 1e9 }, events: [] }); return g; };
  const row = (g, u, n = 8, at = 0) => { g.rows = [{ x0: g.x + 60, n, y: 0, wake: 999, on: true, dir: -1, col: 0, id: Math.random(), w: Array.from({ length: n }, (_, i) => ({ x: g.x + 60 + i * T.gap, k: u.includes(i) ? 'u' : 'f', ph: 0 })) }]; Object.assign(g, { x: g.x + 57 + at * T.gap, y: T.head + 3, vy: 150, ground: false, popT: 9, buf: 0, met: -1 }); };
  let g = flat({ iron: true }); g.chain = 20; row(g, [3]); let e = run(g, g => g.ground, 2); ok('no fever: it is iron', e.some(q => q.k === 'clang') && !e.some(q => q.iron));
  g = flat({ iron: true }); g.fever = true; g.streak = 3; g.chain = 20; row(g, [3]); e = run(g, g => g.ground, 2); ok('fever: it pops and pays the most', e.some(q => q.iron && q.pts === 40000) && !e.some(q => q.k === 'clang') && Math.max(...e.filter(q => q.k === 'pop' && !q.iron).map(q => q.pts)) === 16000, '40,000');
  let clangs = 0, popped = 0, n = 0; for (let at = 1; at < 5; at++) for (let u = at; u < 8; u++) { g = flat({ iron: true }); g.fever = true; g.chain = 20; row(g, [u], 8, at); e = run(g, g => g.ground, 2); n++; if (e.some(q => q.k === 'clang')) clangs++; popped += e.some(q => q.iron); } ok('a fever lost on a row leaves its urchins soft to the end of it', !clangs, `${n} ways to lose it, ${popped} popped`);
  g = flat({ iron: true }); g.fever = true; g.chain = 9; g.cool = 0; row(g, [], 8, 2); run(g, g => g.ground, 2); run(g, () => false, 1.05); row(g, [3]); e = run(g, g => g.ground, 2); ok('after that they are iron again', e.some(q => q.k === 'clang'));
  g = flat({}); g.fever = true; row(g, [3]); e = run(g, g => g.ground, 2); ok('switch off: iron even in a fever', e.some(q => q.k === 'clang')); }

console.log('all together');
{ let steps = 0, broke = 0, seen = {}, both = 0; for (let m = 1; m < 8; m++) for (let s = 1; s <= 36; s++) { const g = start(s * 7 + m, { sea: !!(m & 1), giant: !!(m & 2), iron: !!(m & 4) }, 1 + s % 9, ['', 'sea', 'giant', 'iron'][s % 4]), r = rng(s * 991 + m); if (!g.on[g.near]) { g.near = ''; E.reset(g); g.mode = 'run'; } let down = false, px = g.x;
    for (let i = 0; i < 9000; i++) { if (g.lives < 2) g.lives = 2; if (i % 1500 === 0) g.dived = false; const act = r(); if (!down && act < .05) { E.press(g); down = true; const a = r() < .5; E.slide(g, a ? 0 : (r() - .4) * 120, a ? -60 : -r() * 60); } else if (down && act < .02) { E.release(g); down = false; } E.step(g, dt); steps++; if (g.under && g.fever) both++; for (const e of g.events.splice(0)) { const k = e.iron ? 'soft urchin' : e.big ? 'giant pop' : e.k; seen[k] = (seen[k] || 0) + 1; }
      if (![g.x, g.y, g.vy, g.score].every(Number.isFinite) || g.x < px || g.lives > 5 || g.mode !== 'run' || (!g.under && !g.segs.length)) { broke++; console.log('       broke', m, s, i, g.x, px, g.mode, g.why); break; } px = g.x; } }
  ok('every mix of switches runs without breaking', !broke, `${(steps / 7200).toFixed(0)} minutes; ` + JSON.stringify(seen)); }
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
