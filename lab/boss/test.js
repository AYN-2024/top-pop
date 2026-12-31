// Checks for the boss and the sea. Run: node lab/boss/test.js
const E = require('./engine.js'), O = require('../hits2/engine.js'), T = E.T, F = E.FLIP, dt = 1 / 120; let bad = 0;
const ok = (name, v, more = '') => { if (!v) bad++; console.log((v ? '  ok   ' : '  FAIL ') + name, more); };
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const start = (seed, on, level = 1, near = '') => { const g = E.make(rng(seed)); g.from = level; g.near = near; Object.assign(g.on, on); E.reset(g); E.press(g); E.release(g); g.events = []; return g; };
const run = (g, until, max = 9, act) => { const ev = []; let t = 0; while (t < max && g.mode === 'run' && !until(g, ev)) { act && act(g, t); E.step(g, dt); t += dt; ev.push(...g.events.splice(0).map(e => ({ t, ...e }))); } ev.t = t; return ev; };
const range = a => { a = a.slice().sort((x, y) => x - y); return `${a[0].toFixed(2)} to ${a[a.length - 1].toFixed(2)} s`; };

console.log('both switches off');
{ const KEYS = ['mode', 'level', 'x', 'y', 'vy', 'v', 'hv', 'score', 'chain', 'top', 'lives', 'spare', 'fever', 'streak', 'popped', 'air', 'ground', 'wind', 'spin', 'nextX', 'n', 'buf', 's', 'up', 'got'];
  let steps = 0, same = true, pops = 0, gates = 0, coins = 0;
  for (let seed = 1; seed <= (+process.env.N || 180) && same; seed++) {
    const a = E.make(rng(seed)), b = O.make(rng(seed)), r = rng(seed * 77); for (const g of [a, b]) { g.from = 1 + seed % 9; g.rnd = rng(seed); g.luck = rng(seed + 5); g.on.coins = seed % 2 === 1; g.seed = seed % 3 ? 0 : seed * 999; }
    E.reset(a); O.reset(b); let down = false, dx = 0, dy = 0;
    for (let i = 0; i < 9000 && same; i++) {
      const act = r(); if (a.lives < 3 && a.mode === 'run' && i % 900 < 600) a.lives = b.lives = 3;
      if (!down && act < .05) { E.press(a); O.press(b); down = true; dx = (r() - .4) * 120; dy = -r() * 60; } else if (down && act < .02) { E.release(a); O.release(b); down = false; } else if (down) { E.slide(a, dx, dy); O.slide(b, dx, dy); }
      E.step(a, dt); O.step(b, dt); steps++;
      const ea = JSON.stringify(a.events.splice(0)), eb = JSON.stringify(b.events.splice(0)); pops += (eb.match(/"pop"/g) || []).length; gates += (eb.match(/"gate"/g) || []).length; coins += (eb.match(/"coin"/g) || []).length;
      if (ea !== eb || KEYS.some(k => a[k] !== b[k]) || (i % 50 === 0 && ['rows', 'segs', 'decks', 'hrows', 'coins'].some(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])))) { same = false; console.log('       differs: course', seed, 'step', i, KEYS.filter(k => a[k] !== b[k]), ea === eb); }
    }
  }
  ok('plays exactly like test page 2, daily courses and coins too', same, `${(steps / 7200).toFixed(0)} minutes, ${pops} pops, ${gates} gates, ${coins} coins`); }

console.log('the sea');
const splash = (seed, lv) => { const g = start(seed, { sea: true }, lv); Object.assign(g, { rows: [], segs: [], nextX: 1e9, y: -57, vy: 150, ground: false, lives: 0, hv: 160, base: 160 }); run(g, g => g.under, 1); g.events = []; return g; };
{ let free = 0, all = 0, first = 0, wait = [], out = 0, land = 0, times = [], back = 0, ends = 0, saved = 0, late = 0, tries = 0;
  const last = g => { if (g.under && !g.out && g.popT < .02 && !g.rows.some(r => r.w.some(w => w.x > g.x + 4 && w.x < g.x + 40))) E.press(g); };
  for (let c = 1; c <= 90; c++) { const lv = 1 + c % 9, g = splash(c, lv); all++; const row = g.rows[0], c0 = g.chain; let a = run(g, (g, e) => e.some(q => q.k === 'pop')); if (g.chain === c0 + 1) free++; if (row.w.length === 7 && row.w[0].x > g.x) first++; wait.push(a.t);
    a = run(g, g => !g.under, 20, last); times.push(a.t + wait[wait.length - 1]); if (g.mode !== 'run') continue; out++; const c1 = g.chain; a = run(g, (g, e) => e.some(q => q.k === 'pop'), 4); if (g.chain === c1 + 1) land++;
    g.rows = []; g.segs = []; g.nextX = 1e9; g.lives = 0; g.wait = { x: 1e9 }; run(g, () => false, 5); if (g.why === 'sea') back++;
    const m = splash(c, lv); run(m, () => false, 9); if (m.why === 'dark') ends++; const h = splash(c, lv); h.lives = 1; if (run(h, () => false, 9).some(q => q.k === 'saved')) saved++;
    // a thumb that comes late on the first row, by up to 0.3 s after the last head
    for (const d of [.1, .2, .3]) { const q = splash(c, lv); let t0 = 0, done = false; tries++; run(q, q => q.deep > 8, 9, (g, t) => { if (!t0 && g.deep === 8) t0 = t; if (t0 && !done && t > t0 + d) { E.press(g); done = true; } }); if (q.deep > 8) late++; } }
  ok('with no thumb at all he lands on the first fish down there', free === all && first === all, `${range(wait)} after the splash`); ok('one tap for each row gets him out', out === all, range(times));
  ok('and he lands on a full row with the chain alive', land === out); ok('the second fall ends the run', back === out); ok('missing the rows ends the run in the dark', ends === out); ok('unless there is a spare life', saved === out); ok('a tap up to 0.3 s late can still save him', late / tries > .6, `${late}/${tries}`); }

console.log('the boss');
// n = the fish he lands on; hop = the slide for a leap over a cut, or none
const onto = (seed, lv, n, fever) => { const g = start(seed, { boss: true }, lv, 'boss'), r = g.boss.row; Object.assign(g, { x: r.x0 + r.big[n].x - 25, y: r.y + 55, vy: 60, ground: false, popT: 9, v: E.LEVELS[lv - 1].v, hv: 160, base: 160, lives: 0, aimed: true, fever: !!fever, cool: 9 }); g.rows = g.rows.filter(q => q.big); return g; };
const over = (hop, all) => g => { const r = g.boss && g.boss.row; if (!r || g.popT > .02 || !g.big && !r.w.length) return; const nx = r.w.find(w => w.x > g.x + 3), jump = all ? nx && g.nth : nx && nx.x - g.x > 40; if (jump) { E.press(g); if (hop) E.slide(g, ...hop); } };
{ const S = {}; let gates = 0, n = 0, rows = 0, lost = 0, t = [];
  for (let lv = 1; lv <= 8; lv++) for (const [name, hop] of [['plain', null], ['late', null], ['none', 0]]) for (let c = 0; c < 12; c++) {
    const g = onto(lv * 50 + c, lv, name === 'late' ? 12 + c % 4 : c % 4), r = g.boss.row, e = run(g, (g, e) => e.some(q => q.k === 'gate') && g.chain && e.some((q, i) => q.k === 'pop' && e.slice(0, i).some(p => p.k === 'gate')), 14, hop === 0 ? null : over(hop)), k = lv + name; S[k] = S[k] || { hit: [], burst: 0, bonk: 0, dead: 0 };
    S[k].hit.push(r.hit); if (e.some(q => q.k === 'burst')) S[k].burst++; else if (e.some(q => q.k === 'bonk')) S[k].bonk++; if (g.mode !== 'run') S[k].dead++; if (g.mode === 'run') { n++; if (g.level === lv + 1) gates++; if (g.chain) rows++; const p = e.filter(q => q.big); t.push(p[p.length - 1].t - p[0].t); } }
  for (let lv = 1; lv <= 8; lv++) console.log(`       level ${lv}: ` + ['plain', 'late', 'none'].map(k => { const s = S[lv + k]; return `${({ plain: 'lands early and leaps', late: 'lands 13th to 16th and leaps', none: 'lands early, no leap' })[k]}: ${Math.min(...s.hit)}-${Math.max(...s.hit)} popped, beaten ${s.burst}/12${s.dead ? ', died ' + s.dead : ''}`; }).join(' | '));
  ok('past him the gate always opens, beaten or not', gates === n, `${gates}/${n}`); ok('and the flight ends on a full row', rows === n); ok('levels 1 and 2: landing early on the row is enough', S['1none'].burst === 12 && S['2none'].burst === 12); }
{ const at = {}; for (let n = 0; n < 40; n++) { const g = onto(9, 1, n), e = run(g, (g, e) => e.some(q => q.k === 'gate'), 12); at[n] = e.some(q => q.k === 'burst') ? 'B' : e.some(q => q.k === 'bonk') ? 'x' : '?'; } const l = Object.values(at).join(''); ok('landing on fish 20 or earlier brings full speed, later does not', /^B{18,21}x+$/.test(l), l); }
{ let up = 0, n = 0, x = 0; for (let c = 0; c < 60; c++) { const g = onto(c, 1 + c % 8, 45 + c % 15), px = [g.x]; let back = false; const e = run(g, (g, e) => { if (g.x < px[0]) back = true; px[0] = g.x; return e.some(q => q.k === 'gate'); }, 9); n++; if (e.some(q => q.k === 'gate')) up++; if (back) x++; } ok('too slow: over the top, never backwards', up === n && !x, up + '/' + n);
  let w = 0; for (let c = 0; c < 20; c++) { const g = onto(c, 1, 0); g.rows = []; g.x = g.boss.x - 120; g.y = g.boss.y; g.ground = true; const e = run(g, (g, e) => e.some(q => q.k === 'gate'), 6); if (e.some(q => q.k === 'gate')) w++; } ok('running into him along the ground works too', w === 20);
  const a = onto(3, 1, 0, true); run(a, (g, e) => e.some(q => q.k === 'burst'), 9); ok('a fever doubles the prize', a.beaten === 1 && a.extra === 50000 * 2 + a.boss.row.sum); }
{ // what the long rows pay does not move the level on
  const g = start(4, { boss: true }, 2); g.mid = { id: -99 }; const s = g.score; g.score += 100000; g.extra += 100000; ok('long rows pay but do not move the level on', E.progress(g) === 0 && E.left(g) === 150000); }

console.log('everything together');
{ let steps = 0, broke = 0, seen = {}; for (let m = 1; m < 4; m++) for (let s = 1; s <= 60; s++) { const near = ['', 'sea', 'boss'][s % 3], on = { sea: !!(m & 1), boss: !!(m & 2), coins: true }, g = E.make(rng(s * 7 + m)); g.from = 1 + s % 9; if (on[near]) g.near = near; if (g.from === 9 && near === 'boss') g.near = ''; Object.assign(g.on, on); g.seed = s % 4 ? 0 : s; E.reset(g); E.press(g); E.release(g); g.near = ''; const r = rng(s * 991 + m); let down = false, px = g.x;
    for (let i = 0; i < 9000; i++) { if (g.lives < 2) g.lives = 2; if (i % 1500 === 0) g.dived = false; if (i % 700 === 0) g.score += 60000; const act = r(); if (!down && act < .05) { E.press(g); down = true; const a = r() < .5; E.slide(g, a ? 0 : (r() - .4) * 120, a ? -60 : -r() * 60); } else if (down && act < .02) { E.release(g); down = false; } E.step(g, dt); steps++; for (const e of g.events.splice(0)) { const k = e.big ? 'long row pop' : e.k; seen[k] = (seen[k] || 0) + 1; }
      if (![g.x, g.y, g.vy, g.score].every(Number.isFinite) || g.x < px || g.lives > 5 || g.mode !== 'run' || (!g.under && (!g.segs.length || !g.drill && near !== 'sea' && g.segs[g.segs.length - 1].b < g.x))) { broke++; console.log('       broke', m, s, i, g.x, px, g.mode, g.why); break; } px = g.x; } }
  ok('every mix runs without breaking', !broke, `${(steps / 7200).toFixed(0)} minutes; ` + JSON.stringify(seen)); }
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
