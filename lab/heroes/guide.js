// Does a line of coins ever lead to a miss? A make-believe thumb follows every line on real courses, a little late and a little off, in the real game with wind, holes and urchins.
// Run: node lab/heroes/guide.js [courses per level]  HERO=bee and so on gives them a power. LAST=1 follows them with the launch from the last fish.
const E = require('./engine.js'), T = E.T, dt = 1 / 120, C = +process.argv[2] || 20;
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const all = { hit: 0, miss: 0 }, kinds = {}, got = [], why = {};
for (let lv = +process.argv[3] || 1; lv <= (+process.argv[3] || 9); lv++) { let n = 0, bad = 0, gaps = 0, lined = 0, wait = 0;
  for (let c = 0; c < C; c++) for (const near of ['', 'boss', 'sea']) {
    if (near === 'boss' && lv > 8) continue; const g = E.make(rng(c * 97 + lv)), r = rng(c * 13 + lv); g.from = lv; g.near = near; g.on.guide = true; g.on.fast = !process.env.OLDFALL; g.on.last = !!process.env.LAST; g.hero = process.env.HERO || ''; g.on.chain = c % 2 === 1; g.on.rocket = false; g.on.prize = false; g.learned = -1e9; E.reset(g); E.press(g); E.release(g); g.near = ''; let L = null, t = 0, took = 0, went = 0, late = 0, turn = 0, seenRows = new Set();
    for (let i = 0; i < 120 * 60 && g.mode === 'run'; i++) {
      g.seen = {}; g.under2 = 0; g.lives = 0; E.step(g, dt);
      for (const e of g.events.splice(0)) {
        if (e.k === 'pop') { const row = E.rowsOf(g).find(q => q.id === g.met); if (L && went) { if (g.met !== L.p) { n++; if (g.met !== L.q) { bad++; } got.push(took / L.count); const k = L.first || (row && row.kind) || '-'; (kinds[k] = kinds[k] || [0, 0])[g.met === L.q ? 0 : 1]++; L = null; } } }
        if (e.k === 'coin') took++;
        if (L && went && (e.k === 'land' || e.k === 'end' || e.k === 'dive')) { n++; bad++; const k = L.first || 'x'; (kinds[k] = kinds[k] || [0, 0])[1]++; why[e.k + (g.gust ? ' wind' : '')] = (why[e.k + (g.gust ? ' wind' : '')] || 0) + 1; if (process.env.WHY) console.log(e.k, lv, c, near, L.first, JSON.stringify(L.jump), 'gust', g.gust, g.wind.toFixed(1), 'late', late.toFixed(2), 'turn', turn.toFixed(2), 'x', (g.x - L.end).toFixed(0), 'dy', (g.y - (E.rowsOf(g).find(q => q.id === L.q) || {}).y), 'n', (E.rowsOf(g).find(q => q.id === L.q) || {}).n, (E.rowsOf(g).find(q => q.id === L.q) || {}).kind, 'big', !!E.rowsOf(g).find(q=>q.id===L.p)?.big, 'coins', took, L.count, 'rows', JSON.stringify(g.rows.filter(q => q.id >= L.p && q.id <= L.q).map(q => [q.id, q.x0 | 0, q.w.length, q.w[0] && q.w[0].x | 0, q.on, q.dir])), 'x', g.x | 0, 'popped at', L.t0 && L.t0.map(Math.round), 'v', g.v, 'lvl', g.level, g.gen); L = null; } }
      if (g.ground) { const q = g.rows.find(q => q.w.length && q.w[0].x > g.x); E.release(g); if (g.wall || (q && q.w[0].x - g.x < (g.v + T.walk) * .84)) E.press(g); }
      const row = E.rowsOf(g).find(q => q.id === g.met);
      if (row && !L && g.popT < .02 && !row.w.some(w => w.x > g.x - 9)) { if (!seenRows.has(row.id)) { seenRows.add(row.id); gaps++; const f = g.lines.filter(L => L.p === row.id && L.jump); if (f.length) { lined++; L = f[f.length - 1]; L.count = g.coins.filter(c => c.L === L).length; took = 0; went = 0; L.t0 = [g.x, g.y]; t = 0; late = r() * .07; turn = (r() - .5) * .3; } else { E.press(g); E.slide(g, 42, -42); } } }
      if (g.hero === 'bee' && !process.env.HOLD && L && went && t - late > .3 && g.vy >= 0) E.release(g);   // HOLD=1: a thumb that never lets go
      if (L) { const J = L.jump, a = J.aim && [J.aim[0] * Math.cos(turn) - J.aim[1] * Math.sin(turn), J.aim[0] * Math.sin(turn) + J.aim[1] * Math.cos(turn)]; if (!went && t >= late) { E.release(g); E.press(g); went = 1; } const u = t - late; if (went === 1 && a && u < .2) E.slide(g, a[0] * Math.min(1, u / .08), a[1] * Math.min(1, u / .08)); if (went === 1 && J.again && u >= J.again) { E.release(g); E.press(g); went = 2; } if (went && u > .3 && g.gust && g.popT > .16 && g.shape <= 0) { const P = L.path, c = P[Math.min(P.length - 1, Math.round(u * 120))]; g.s = Math.max(-1, Math.min(1, (c[0] - g.x) / 14)); } t += dt; }
    } }
  console.log('level', lv, 'gaps', gaps, 'with a line', (lined / gaps * 100).toFixed(0) + '%', 'followed', n, 'missed', bad); all.hit += n - bad; all.miss += bad; }
console.log(kinds, why, 'missed in all', all.miss, 'of', all.hit + all.miss, '| coins caught on the way', (got.reduce((a, b) => a + b, 0) / got.length * 100).toFixed(0) + '%');
module.exports = all;
