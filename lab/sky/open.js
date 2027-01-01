// The open speed run, measured. node open.js 1 = the road at fixed speeds; 2 = make-believe players, whole runs; 3 = the rules. All without a number.
//   RUNS=200 node open.js 2      OPEN='{"over3":.1}' node open.js 2  to try other numbers
const E = require('./engine.js'), T = E.T, dt = 1 / 120, PART = +process.argv[2] || 0; Object.assign(E.OPEN, JSON.parse(process.env.OPEN || '{}')); E.RUNUP.open[3][1] = E.OPEN.over3; let bad = 0;
const ok = (name, v, more = '') => { if (!v) bad++; console.log((v ? '  ok   ' : '  FAIL ') + name, more); }, rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const med = (a, p = .5) => a.length ? [...a].sort((x, y) => x - y)[Math.min(a.length - 1, a.length * p | 0)] : NaN;
const make = seed => { const g = E.make(rng(seed)); E.openRun(g, true); E.reset(g); return g; };
const copy = g => ({ ...g, rnd: () => .5, events: [], track: [], sl: [0, 0], nextX: 1e9, on: { ...g.on }, rows: g.rows.map(r => ({ ...r, w: r.w.map(w => ({ ...w })) })), segs: g.segs.map(s => ({ ...s })) });
const SCREEN = 232, room = x => { const g = { ...E.make(), rate: x }; E.openRun(g, true); g.pace = 1; const wide = E.view(g, SCREEN).wide; return SCREEN * (1 + wide) - (SCREEN * (.33 - .22 * Math.min(1, E.ahead({ ...g, curve: 'open' })))); };   // how far he sees, in game pixels

if (!PART || PART === 1) { console.log('the road at a fixed speed: from every last fish on to the next row');
  for (const x of process.env.X ? [+process.env.X] : [1, 2, 3, 4, 5, 6, 8, 10, 12, 15]) { let n = 0, skip = 0, how = {}, idle = 0, dead = 0; const reach = [0, 0, 0], fail = {}, win = [], save = [], beat = [], row = [], lead = [], next = [], mid = [0, 0];
    for (let s = 1; s <= 10; s++) { const g = make(s); Object.assign(g, { rate: x, times: x, pace: Math.min(1, (x - 1) / 2) }); g.on.speed = false; g.n = 5; while (g.n < 34) E.grow(g); g.rows = g.rows.slice(-28);
      for (let i = 5; i < g.rows.length - 2; i++) { const a = copy(g), p = a.rows[i], q = a.rows[i + 1], all = p.n; a.rows = [p, q, a.rows[i + 2]];
        Object.assign(a, { on: { ...a.on, speed: false, roll: true }, rate: x, mode: 'run', x: p.x0 - 134, y: p.y + 22, vy: 0, ground: false, popT: 9, met: -1, chain: 5, aimed: true, calm: 1e9 }); a.segs = a.segs.filter(k => k.b > p.x0 && k.b > k.a).map((k, j) => j ? k : { ...k, a: -1e6 });
        const lands = (from, wait) => { const c = copy(from); let t = 0; while (t < wait - 1e-9 && c.met !== q.id) { E.step(c, dt); t += dt; } if (c.mode !== 'run') return false; if (c.met === q.id) return 'idle'; E.press(c); for (let k = 0; k < 400 && c.mode === 'run'; k++) { if (k === 6) E.release(c); E.step(c, dt); if (c.met === q.id) return true; } return false; };
        let t = 0, t0 = null, left = all; while (t < 20 && a.mode === 'run' && !a.edge && a.met !== q.id) { if (p.w.length === all && p.w[0].x - a.x > 14) { a.y = p.y + 22; a.vy = 0; } E.step(a, dt); t += dt; if (p.w.length < left) { if (left === all) t0 = t; left = p.w.length; if (left === 2) { mid[1]++; if (lands(a, .03)) mid[0]++; } } }
        n++; if (!a.edge || p.w.length) { skip++; continue; } beat.push((t - t0) / x); row.push(all); lead.push(Math.min((t - t0) / x + 9, (t - t0) / x + (room(x) - (p.n - 1) * T.gap) / (g.v * x))); next.push((room(x) - (q.contact - p.lastContact)) / (g.v * x));
        // the tap after the last pop: how late may it come (real time)? First the big launch, then the rescue just before the ground
        const w = E.EDGE.late * Math.min(x, E.RUNUP.wait); [.01, .5, .97].forEach((f, k) => { if (lands(a, w * f)) reach[k]++; else { const y = k + q.kind + (q.y - p.y); fail[y] = (fail[y] || 0) + 1; } }); { const c = copy(a); let k = 0; while (k++ < 400 && c.mode === 'run' && c.met !== q.id) E.step(c, dt); if (c.met === q.id) { idle++; how[q.kind + (q.y - p.y)] = (how[q.kind + (q.y - p.y)] || 0) + 1; } } let z = 0; while (z < 3) { const l = lands(a, z); if (l === 'idle') break; if (!l) break; z += dt; } win.push(w / x); save.push(z / x); } }
    const pc = v => (v / (n - skip) * 100).toFixed(0) + '%', ms = v => (v * 1000).toFixed(0);
    console.log(`  x${x}`.padEnd(6), `rows ${n}, fish skipped ${skip} | tap early/middle/late reaches ${reach.map(pc).join(' ')}, one fish early ${(mid[0] / mid[1] * 100).toFixed(0)}%, thumb asleep ${idle} ${JSON.stringify(how)} missed ${JSON.stringify(fail)} | time for the tap ${ms(med(win))} ms, with the rescue ${ms(med(save, .1))} to ${ms(med(save, .9))} | on a row ${ms(med(beat))} ms (${med(row, 0)} to ${med(row, .99)} fish) | end of the row in sight ${ms(med(lead, .1))} to ${ms(med(lead, .9))} ms before its last pop, next row ${ms(med(next, .1))} to ${ms(med(next, .9))} ms before that pop`);
    if (skip || (x >= 3 && reach.some(r => r < n - skip))) bad++; } }

// A player who plays the rhythm: he aims at the middle of the time for the tap, but his thumb is off by `off` ms (standard deviation), he cannot answer to a row's end sooner than `see` ms after it came into sight,
// he forgets one row in `slip`, and when nothing happened he taps again after `again` ms if he is still in the air. These numbers are guesses, not measured on people.
const PLAYER = { beginner: { off: 80, see: 420, slip: 14, again: 380 }, middling: { off: 45, see: 320, slip: 60, again: 280 }, strong: { off: 26, see: 250, slip: 300, again: 220 }, perfect: { off: 0, see: 0, slip: 1e9, again: 100 } };
function play(P, seed, max = 400) {
  const r = rng(seed * 7 + 1), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r()), g = make(seed); g.restT = 9; E.press(g); E.release(g); let real = 0, tap = null, row = null, taps = 0, first = true, seen = {}; const cam = [];
  while (g.mode === 'run' && real < max) {
    if (tap != null && real >= tap) { E.press(g); E.release(g); taps++; tap = null; }
    if (first && g.ground && g.x > 90 && g.y < 1) { E.press(g); first = 0; } if (first === 0 && g.ground && g.y > 9 && g.rows[0].w.length && g.rows[0].w[0].x - g.x < 105) { E.press(g); first = -1; }
    const p = g.rows.find(k => k.id === g.met), sight = g.x + room(g.rate); for (const k of g.rows) if (k.w.length && seen[k.id] == null && k.w[k.w.length - 1].x < sight) seen[k.id] = real;
    if (p && row !== p.id && g.popT < .02) { row = p.id; const left = p.w.filter(w => w.x > g.x).length, end = real + left * 13 / 120 / g.rate, mid = E.EDGE.late * Math.min(g.rate, E.RUNUP.wait) / g.rate / 2; tap = Math.max(end + mid + gauss() * P.off / 1000, (seen[p.id] ?? real) + P.see / 1000 + Math.abs(gauss()) * P.off / 1000); if (r() < 1 / P.slip) tap = end + P.again / 1000; }
    E.step(g, dt); real += dt / g.rate; g.events.length = 0;
  }
  return { real, pops: g.top, top: g.fastest, why: g.mode === 'run' ? 'still going' : g.why, taps: taps / real };
}
if (!PART || PART === 2) { console.log('whole runs by make-believe players'); const N = +process.env.RUNS || 60;
  for (const name in PLAYER) { if (process.env.WHO && process.env.WHO !== name) continue; const R = Array.from({ length: name === 'perfect' ? 3 : N }, (_, i) => play(PLAYER[name], i + 1, name === 'perfect' ? 200 : 400)), why = {}; for (const r of R) why[r.why] = (why[r.why] || 0) + 1; const l = (k, d = 0) => [.1, .5, .9].map(p => med(R.map(r => r[k]), p).toFixed(d)).join(' / ');
    console.log(`  ${name.padEnd(9)} pops ${l('pops')} | top speed x${l('top', 1)} | seconds ${l('real')} | taps a second ${l('taps', 1)} | ${JSON.stringify(why)}`); } }
if (!PART || PART === 3) { console.log('the rules');
  let grounds = 0, back = 0, odd = 0, runs = 0, after = 0; const kinds = {};
  for (let s = 1; s <= 150; s++) { const g = make(s), r = rng(s * 3), ev = []; g.restT = 9; E.press(g); let px = 0, t = 0; while (g.mode === 'run' && t++ < 9000) { if (g.edge ? r() < .2 : r() < .012) { E.press(g); if (r() < .5) E.slide(g, (r() - .4) * 120, -r() * 60); } if (r() < .1) E.release(g); const c = g.chain, on = g.ground; E.step(g, dt); if (g.x < px || ![g.x, g.y, g.vy, g.times].every(Number.isFinite)) back++; px = g.x; ev.push(...g.events.splice(0)); if (c && !g.chain && g.mode === 'run') after++; if (g.under || g.boss || g.minis.length || g.foes.length || g.coins.length || g.hrows.length || g.lives) odd++; }
    runs++; const e = ev.find(e => e.k === 'end'); if (e) kinds[e.why] = (kinds[e.why] || 0) + 1; if (e && e.why === 'ground') { grounds++; if (e.top !== ev.filter(q => q.k === 'pop').length) odd++; } if (ev.filter(q => q.k === 'end').length > 1) odd++; }
  ok('one touch of the ground ends the run, the pops are the chain, and nothing else is on the road', !odd && !after && grounds > 60 && Object.keys(kinds).every(k => k === "ground" || k === "bump"), JSON.stringify(kinds) + ' of ' + runs); ok('never backwards', !back); }
process.exitCode = bad ? 1 : 0;
