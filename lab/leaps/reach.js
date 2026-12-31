// How often can the next row be reached without touching the ground? Real courses, with holes, urchins and wind, level by level.
// A skilled player sees the gap, picks the best slide for it, and is a little off every time. A careless one just taps at any moment, without a slide.
// Run: node lab/leaps/reach.js [courses per level] [on]      on = with the row to row switch
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const E = require('./engine.js'), T = E.T, dt = 1 / 120, COURSES = +process.argv[2] || 12, ON = process.argv[3] === 'on';
const OFF = { t: .035, px: 10 }, TRIES = 12, GOOD = .75;   // a skilled thumb: how far off in time (s) and on the glass (px), and how many of its tries have to work before a row counts as reachable
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const cr = r => ({ ...r, w: r.w.map(w => ({ ...w })) }), copy = g => { const q = { ...g, events: [], rnd: () => .5, rows: g.rows.map(cr), hrows: g.hrows.map(cr), segs: [...g.segs], decks: [...g.decks], gates: [], track: [], sl: [0, 0] }; return q; };
const AIMS = [null, [60, 0], [52, -30], [42, -42], [30, -52], [0, -60], [-42, -42], [-60, 0]], ONE = [], TWO = [];
for (const aim of AIMS) for (const s of [-1, 0, 1]) { ONE.push({ aim, s, s2: s, at: 0 }); for (const at of [.4, .65, .9, 1.1]) for (const s2 of [-1, 0, 1]) if (s >= 0) TWO.push({ aim, s, s2, at }); }
// One try from q: press at `when` seconds from now. Works if he pops at least two of the next row (one, if it is only a leftover) and never lost the chain on the way.
function go(q, hit, when, plan, off) {
  let t = 0, a = false, b = false, got = 0;
  for (let i = 0; i < 420 && q.mode === 'run'; i++) {
    if (!a && t >= when) { E.press(q); a = true; } const u = t - when;
    if (a && !b && plan.aim && q.held && u < .2) { const k = Math.min(1, u / .09); E.slide(q, (plan.aim[0] + off[0]) * k, (plan.aim[1] + off[1]) * k); }
    if (a && plan.at && !b && u >= plan.at) { E.release(q); E.press(q); b = true; } if (a && u > .27 && q.popT > .16 && q.shape <= 0) q.s = b ? plan.s2 : plan.s;
    E.step(q, dt); t += dt;
    for (const e of q.events.splice(0)) { if (e.k === 'chain' || e.k === 'saved' || e.k === 'end') return got >= 2; if (e.k === 'pop' && e.x > hit - 8 && ++got >= 2) return true; }
  } return got >= 2;
}
function course(lv, seed) {
  const L = E.make(rng(seed * 7919 + lv)), out = [], rr = rng(seed * 31 + lv), gauss = () => (rr() + rr() + rr() + rr() - 2) * 1.73; L.from = lv; if (ON) L.on.leap = true; E.reset(L); L.mode = 'run'; while (L.rows.length < 26) E.grow(L);
  const pairs = []; for (let i = 5; i < 25; i++) pairs.push([L.rows[i], L.rows[i + 1], L.rows[i + 1].kind]); for (let i = 0; i < L.hrows.length - 1; i++) if (L.hrows[i + 1].contact - L.hrows[i].contact < 700) pairs.push([L.hrows[i], L.hrows[i + 1], 'deck']);
  for (const [a, b, kind] of pairs) {
    const high = !!a.high, wind = E.LEVELS[lv - 1].wind, gust = wind && rr() < .5 ? (wind === 1 || rr() < .5 ? 1 : -1) : 0;
    let g = { ...copy(L), x: a.x0 - 60, y: a.y + T.head + 1, vy: 0, ground: false, up: high, hi: high ? { a: a.seg.a - 900, b: b.seg.b + 900, y: a.y } : null, lives: 0, chain: 3, nextX: 1e9, wait: { x: 1e9 }, calm: 1e9, popT: 9, air: 1, hv: E.LEVELS[lv - 1].v, v: E.LEVELS[lv - 1].v, base: E.LEVELS[lv - 1].v, segs: [...L.segs], decks: [...L.decks], rows: high ? [] : [cr(a), cr(b)], hrows: high ? [cr(a), cr(b)] : [], coins: [], on: { ...L.on, fever: false } };
    if (gust) { g.gust = gust; g.gustT = T.wind.warn + T.wind.ramp; } if (!high) { g.decks = []; g.hi = null; }
    const A = high ? g.hrows[0] : g.rows[0]; let z = 0, S = null, full = A.w.length;
    while (z++ < 900 && g.mode === 'run' && A.w.filter(w => w.k === 'f').length) { if (A.w.length === full && A.w[0].x - g.x > 14) { g.y = a.y + T.head + 1; g.vy = 0; } if (gust) g.gustT = T.wind.warn + T.wind.ramp + .1; const left = A.w.filter(w => w.k === 'f' && w.x > g.x - 20).length; if (left === 1 && !S) { S = copy(g); S.z = z; } if (!left) break; E.step(g, dt); g.events = []; if (g.ground) break; }
    if (!S || g.mode !== 'run' || g.ground) { out.push({ kind, skip: 1 }); continue; }
    const pop = (z - S.z - 1) * dt; let land = 0; { const q = copy(g); while (q.mode === 'run' && !q.ground && land < 1.2) { E.step(q, dt); land += dt; } if (q.mode !== 'run') land = .3; }
    const hit = b.x0 - 60, best = (plans, mid) => { let top = 0; for (const p of plans) { let n = 0; for (let i = 0; i < TRIES; i++) { const r = noise[i]; if (go(copy(S), hit, Math.max(0, pop + mid + r[0]), p, [r[1], r[2]])) n++; if (n + TRIES - 1 - i <= top * TRIES) break; } top = Math.max(top, n / TRIES); if (top === 1) break; } return top; };
    const noise = Array.from({ length: TRIES }, () => [gauss() * OFF.t, gauss() * OFF.px, gauss() * OFF.px]), row = { kind, D: b.contact - a.lastContact, dh: b.y - a.y, v: g.v, gust, n: b.w.length, iron: b.w.some(w => w.k === 'u') };
    for (const [k, mid] of [['head', .02], ['land', land - .06]]) { row[k] = best(ONE, mid); row[k + '2'] = row[k] >= GOOD ? row[k] : Math.max(row[k], best(TWO, mid)); }
    let n = 0; for (let i = 0; i < 24; i++) if (go(copy(S), hit, pop + rr() * (land + .1), { aim: null, s: 0, at: 0 }, [0, 0])) n++; row.any = n / 24; row.land0 = land; out.push(row);
  } return out;
}
if (!isMainThread) { const o = []; for (const [lv, s] of workerData) o.push([lv, course(lv, s)]); parentPort.postMessage(o); return; }
(async () => {
  const jobs = []; for (let lv = 1; lv <= 9; lv++) for (let c = 1; c <= COURSES; c++) jobs.push([lv, c]); const N = 4;
  const R = (await Promise.all(Array.from({ length: N }, (_, k) => new Promise((ok, no) => { const w = new Worker(__filename, { workerData: jobs.filter((_, i) => i % N === k), argv: process.argv.slice(2) }); w.on('message', ok); w.on('error', no); })))).flat();
  const pc = (l, f) => l.length ? (l.filter(f).length / l.length * 100).toFixed(0).padStart(4) + '%' : '   -', mean = (l, k) => l.length ? (l.reduce((a, r) => a + r[k], 0) / l.length * 100).toFixed(0).padStart(4) + '%' : '-';
  const line = (name, l) => console.log(name.padEnd(9), String(l.length).padStart(5), '|', pc(l, r => r.head >= GOOD), pc(l, r => r.head2 >= GOOD), '|', pc(l, r => r.land >= GOOD), pc(l, r => r.land2 >= GOOD), '|', mean(l, 'any'));
  console.log(ON ? 'ROW TO ROW ON' : 'as approved', '\n           rows | leap off the last fish: one jump, with the second | press just before landing: one, with the second | a careless tap');
  const all = R.flatMap(r => r[1]), good = all.filter(r => !r.skip); for (let lv = 1; lv <= 9; lv++) line('level ' + lv, R.filter(r => r[0] === lv).flatMap(r => r[1]).filter(r => !r.skip));
  line('all', good); if (process.argv[4]) for (const k of ['tap', 'far', 'high', 'wide', 'deck']) for (const lv of [1, 3, 5, 7, 9]) line(k + lv, R.filter(r => r[0] === lv).flatMap(r => r[1]).filter(r => !r.skip && r.kind === k)); for (const k of ['tap', 'far', 'high', 'wide', 'deck']) line(k, good.filter(r => r.kind === k)); if (process.argv[4] === 'why') for (const r of good.filter(r => r.kind === 'wide')) console.log(r.land.toFixed(2), r.land2.toFixed(2), r.head2.toFixed(2), 'D', (r.D / r.v).toFixed(2), 'dh', r.dh, 'gust', r.gust, 'n', r.n, r.iron ? 'iron' : '', 'v', r.v); console.log('left out (never reached the last fish):', all.length - good.length, '| fall from the last fish to the ground', (good.reduce((a, r) => a + r.land0, 0) / good.length).toFixed(2), 's');
})();
