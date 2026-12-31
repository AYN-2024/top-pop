// Lets make-believe players of different skill play whole runs, to place the gates and check the difficulty.
// Run: node lab/boss/players.js [runs for each player] [start level] [switches, such as sea,boss]
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), CPUS = require('os').cpus().length;
const E = require('./engine.js'), T = E.T, dt = 1 / 120, RUNS = +process.argv[2] || 12, FROM = +process.argv[3] || 1, ON = (process.argv[4] || '').split(',');
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const copy = g => ({ ...g, boss: g.boss && { ...g.boss }, gusts: null, rnd: () => .5, events: [], nextX: 1e9, wait: { x: 1e9 }, calm: 1e9, segs: g.segs.map(s => ({ ...s })), rows: g.rows.map(r => ({ ...r, w: r.w.map(w => ({ ...w })) })), hrows: g.hrows.map(r => ({ ...r, w: r.w.map(w => ({ ...w })) })) });
// late = how far off the thumb is (s), aim = how far off the slide is (px), lapse = how often he does not see the leap coming, air = share of second jumps he thinks of, steer = steers at all
const PLAYER = { weak: { late: .20, aim: 34, lapse: .6, air: .25, steer: 0 }, middling: { late: .10, aim: 22, lapse: .35, air: .6, steer: 1 }, strong: { late: .04, aim: 8, lapse: .08, air: 1, steer: 1 } };
const AIMS = [null, [60, 0], [42, -42], [0, -60], [-42, -42], [-60, 0]];
function play(P, seed, max = 150) {
  const rnd = rng(seed), gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.0, g = E.make(rng(seed * 31 + 7)), out = { gates: [], pops: [], t: 0, time: { low: 0, high: 0 }, pts: { low: 0, high: 0 }, prizes: [0, 0, 0], fevers: 0, hot: 0, dives: 0, outs: 0, under: [], giant: [], met: 0, burst: 0, long: 0, wait: [], calls: 0 };
  g.from = FROM; for (const k of ON) if (k in g.on) g.on[k] = true; E.reset(g); g.restT = 9; E.press(g); E.release(g); let t = 0, f = 0, due = null, skip = 0;
  while (g.mode === 'run' && t < max) {
    if (due && t >= due.at) { E.press(g); if (due.aim) E.slide(g, ...due.aim); due = null; }
    if (++f % 8 === 0 && !due && t > skip) {
      const rowOn = g.popT < .2 && E.rowsOf(g).some(r => r.w.some(w => w.x > g.x + 4 && w.x < g.x + 40)), C = [[0, g.s]];
      if (P.steer && g.held && g.popT > .16 && !g.ground) C.push([0, -1], [0, 1]);
      if (!rowOn && (g.ground || g.popT < .1)) for (const a of AIMS) C.push([1, 0, a]); else if (!rowOn && g.air && g.vy > 0) C.push([1, g.s]);
      let best = -1e9, act = C[0];
      for (const c of C) {
        const q = copy(g); if (c[0]) { E.press(q); if (c[2]) E.slide(q, ...c[2]); } const c0 = q.popped, l0 = q.lives;
        for (let i = 0; i < 250 && q.mode === 'run'; i++) { if (i > 32) q.shape = 0; if (!c[0] && q.popT > .16) q.s = c[1]; E.step(q, dt); }
        const v = (q.mode === 'run' ? 100 : 0) - (l0 - q.lives) * 70 + (q.popped - c0) * 12 + q.chain * 4 + (q.x - g.x) / 15 - (c[0] && !g.wall ? 9 : 0) + q.air * 3 - (q.wall ? 120 : 0); if (v > best) { best = v; act = c; }
      }
      if (act[0]) { const air = !g.ground && g.popT >= .1; if (rnd() < (air ? 1 - P.air : P.lapse)) skip = t + .25; else due = { at: t + Math.abs(gauss()) * P.late, aim: act[2] && act[2].map(v => v + gauss() * P.aim) }; }
      else if (g.held && g.popT > .16) g.s = act[1];
    }
    E.step(g, dt); t += dt; if (g.big || g.drill) out.long += dt; const road = g.up ? 'high' : 'low'; out.time[road] += dt; if (g.fever) out.hot += dt; for (const e of g.events.splice(0)) { if (e.k === 'pop') out.pts[road] += e.pts; if (e.k === 'prize') out.prizes[e.tier - 1]++; if (e.k === 'fever') out.fevers++; if (e.k === 'dive') { out.dives++; out.at = t; } if (e.k === 'out') { out.outs++; out.under.push(t - out.at); } if (e.k === 'burst') out.burst++; if (e.k === 'burst' || e.k === 'bonk') out.met++; if (e.k === 'near') { out.calls++; out.called = t; } if (e.k === 'gate') out.wait.push(t - out.called); if (e.boss) { const G = out.giant; if (!G.length || G[G.length - 1].id !== g.met) G.push({ id: g.met, n: 0 }); G[G.length - 1].n++; } if (e.k === 'pop') out.pops.push([t, g.score]); if (e.k === 'gate') { out.gates.push(t); out.kept = (out.kept || 0) + (g.chain > 0); } if (e.k === 'near') (out.near = out.near || []).push(t); }
  }
  out.t = t; out.score = g.score; out.top = g.top; out.level = g.level; return out;
}
if (!isMainThread) { const o = []; for (let i = workerData.k; i < RUNS; i += CPUS) o.push(play(PLAYER[workerData.name], i + 1)); parentPort.postMessage(o); return; }
const med = a => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : NaN, s1 = v => isNaN(v) ? '-' : v.toFixed(0);
(async () => { for (const name in PLAYER) {
  const R = (await Promise.all(Array.from({ length: CPUS }, (_, k) => new Promise((ok, no) => { const w = new Worker(__filename, { workerData: { name, k }, argv: process.argv.slice(2) }); w.on('message', ok); w.on('error', no); })))).flat(); const at = p => R.map(r => (r.pops.find(q => q[1] >= p) || [])[0]).filter(v => v);
  console.log(`\n${name}: run ${s1(med(R.map(r => r.t)))} s (longest ${s1(Math.max(...R.map(r => r.t)))}), score ${med(R.map(r => r.score)).toLocaleString('en-US')} (best ${Math.max(...R.map(r => r.score)).toLocaleString('en-US')}), longest chain ${med(R.map(r => r.top))}, level reached ${R.map(r => r.level).sort().join(' ')}`);
  console.log('  a gate every 50k:   ', [1, 2, 3, 4, 5, 6, 7, 8].map(i => { const a = at(i * 50e3); return `${i}: ${s1(med(a))}s ${a.length}/${RUNS}`; }).join(' | '));
  console.log('  the gates as they are:', E.GATES.map((_, i) => { const a = R.map(r => r.gates[i]).filter(v => v); return `${i + 1}: ${s1(med(a))}s ${a.length}/${RUNS}`; }).join(' | '));
  const S = f => R.reduce((a, r) => a + f(r), 0), T0 = S(r => r.t); console.log(`  time on the high road ${(S(r => r.time.high) / T0 * 100).toFixed(0)}% | points a second: low ${(S(r => r.pts.low) / S(r => r.time.low)).toFixed(0)}, high ${(S(r => r.pts.high) / (S(r => r.time.high) || 1)).toFixed(0)} | prizes ${[0, 1, 2].map(i => S(r => r.prizes[i])).join('/')} | fevers ${S(r => r.fevers)}, ${(S(r => r.hot) / T0 * 100).toFixed(0)}% of the time`);
  console.log(`  falls into the sea ${S(r => r.dives)}, out again ${S(r => r.outs)}, after ${med(R.flatMap(r => r.under)).toFixed(1)} s | giant rows ${S(r => r.giant.length)}, popped of each: ${R.flatMap(r => r.giant.map(q => q.n)).sort((x, y) => x - y).join(' ')} | bosses met ${S(r => r.met)}, beaten ${S(r => r.burst)} | on long rows ${(S(r => r.long) / T0 * 100).toFixed(0)}% of the time`);
  const w = R.flatMap(r => r.gates.map((v, i) => v - r.near[i])); if (w.length) console.log('  still in a chain at the gate:', R.reduce((a, r) => a + (r.kept || 0), 0) + '/' + w.length), console.log('  from the points to the gate:', med(w).toFixed(1), 's, longest', Math.max(...w).toFixed(1), 's');
} })();
