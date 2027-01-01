// Lets make-believe players of different skill play whole runs, to place the gates and check the difficulty.
// HERO=bee and so on gives them a hero's power.
// Run: node lab/heroes/players.js [runs for each player] [start level] [switches, such as chain,flip; -boss turns a rule off] [weak|middling|strong]
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), CPUS = require('os').cpus().length;
const E = require('./engine.js'), T = E.T, dt = 1 / 120, RUNS = +process.argv[2] || 12, FROM = +process.argv[3] || 1, ON = (process.argv[4] || '').split(',');
Object.assign(E.HARD, JSON.parse(process.env.HARD || '{}'));   // to try other numbers
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const copy = g => ({ ...g, gusts: null, seed: 0, rnd: () => .5, events: [], nextX: 1e9, wait: { x: 1e9 }, calm: 1e9, lines: [], plans: [], coins: [], boss: g.boss && { ...g.boss }, slam: g.slam && { ...g.slam }, shock: g.shock && { ...g.shock }, track: [], pan: g.pan.map(p => ({ ...p })), foes: g.foes.map(f => ({ ...f })), minis: g.minis.map(m => ({ ...m })), segs: g.segs.map(s => ({ ...s })), rows: g.rows.map(r => ({ ...r, w: r.w.map(w => ({ ...w })) })), hrows: g.hrows.map(r => ({ ...r, w: r.w.map(w => ({ ...w })) })) });
// late = how far off the thumb is (s), aim = how far off the slide is (px), lapse = how often he does not see the leap coming, air = share of second jumps he thinks of, steer = steers at all
const PLAYER = { weak: { late: .20, aim: 34, lapse: .6, air: .25, steer: 0 }, middling: { late: .10, aim: 22, lapse: .35, air: .6, steer: 1 }, strong: { late: .04, aim: 8, lapse: .08, air: 1, steer: 1 } };
const AIMS = [null, [60, 0], [42, -42], [0, -60], [-42, -42], [-60, 0]];
const MAX = +process.env.MAX || 150;
function play(P, seed, max = MAX) {
  const rnd = rng(seed), gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.0, g = E.make(rng(seed * 31 + 7)), out = { gates: [], pops: 0, long: 0, chains: [], cause: {}, met: 0, burst: 0, dives: 0, outs: 0, back: 0, saved: 0, prizes: [0, 0, 0], slams: 0, fevers: 0, runs: [], tl: 0 };
  g.from = FROM; for (const k of ON) if (k[0] === '-') g.on[k.slice(1)] = false; else if (k in g.on) g.on[k] = true; g.hero = process.env.HERO || ''; g.mini = process.env.MINI || ''; g.rush = !!process.env.RUSH; let zo = 1, cut = 0; E.reset(g); g.restT = 9; E.press(g); E.release(g); let t = 0, f = 0, due = null, skip = 0;
  while (g.mode === 'run' && t < max) {
    if (due && t >= due.at) { E.press(g); if (due.aim) E.slide(g, ...due.aim); due = null; }
    if (++f % 8 === 0 && !due && t > skip) {
      const rowOn = g.popT < .2 && E.rowsOf(g).some(r => r.w.some(w => w.x > g.x + 4 && w.x < g.x + 40)), C = [[0, g.s]];
      if (P.steer && g.held && g.popT > .16 && !g.ground) C.push([0, -1], [0, 1]);
      if (!rowOn && (g.ground || g.popT < .1 || (g.on.leap && g.fresh && g.vy > 0))) for (const a of AIMS) C.push([1, 0, a]); else if (!rowOn && g.air && g.vy > 0) C.push([1, g.s]);
      if (g.hover && g.held && !g.ground) C.push([3]);                         // the bee: let go, or hang on
      if (g.rocket && !g.under && !g.ground && !g.slam && !rowOn && g.popT > .1 && g.vy > -60) C.push([2]);
      let best = -1e9, act = C[0];
      for (const c of C) {
        const q = copy(g); if (c[0] === 2) E.slam(q); else if (c[0] === 3) E.release(q); else if (c[0]) { E.press(q); if (c[2]) E.slide(q, ...c[2]); } const c0 = q.popped, l0 = q.lives;
        for (let i = 0; i < 250 && q.mode === 'run'; i++) { if (i > 32) q.shape = 0; if (!c[0] && q.popT > .16) q.s = c[1]; E.step(q, dt); }
        const v = (q.minis.some(m => m.st === 'pop' && m.t < 2.1) ? 45 : 0) + (q.mode === 'run' ? 100 : 0) - (l0 - q.lives) * 70 + (q.popped - c0) * 12 + Math.min(q.chain, 60) * 4 + (q.x - g.x) / 15 - (c[0] && !g.wall ? 9 : 0) + q.air * 3 - (q.wall ? 120 : 0); if (v > best) { best = v; act = c; }
      }
      if (act[0] === 3) E.release(g); else if (act[0] === 2) { E.slam(g); out.slams++; skip = t + .3; } else if (act[0]) { const air = !g.ground && g.popT >= .1; if (rnd() < (air ? 1 - P.air : P.lapse)) skip = t + .25 * g.rate; else due = { at: t + Math.abs(gauss()) * P.late * g.rate, aim: act[2] && act[2].map(v => v + gauss() * P.aim) }; }
      else if (g.held && g.popT > .16) g.s = act[1];
    }
    E.step(g, dt); t += dt; { const V = E.view(g, 232), rt = dt / g.rate; zo += ((process.env.CAM ? 1 / (1 + V.wide) : 1) - zo) * Math.min(1, rt * (V.mini ? 2 : .9)); if (!g.big && !g.drill) { cut += rt; out.world = (out.world || 0) + g.v / 160 * g.rate * rt; out.screen = (out.screen || 0) + g.v / 160 * g.rate * zo * rt; (out.peak = out.peak || []).push(g.v / 160 * g.rate * zo); } out.cut = cut; } out.real = (out.real || 0) + dt / g.rate; out.pace = (out.pace || 0) + g.pace * dt; if (g.pace > .95) out.full = (out.full || 0) + dt; for (const m of g.minis) if (m.st === 'wait' && m.x < g.x - 40 && !m.seen) { m.seen = 1; out.missed = (out.missed || 0) + 1; } for (const r of g.rows) if (r.gx && r.gx < g.x - 40 && !r.seen) { r.seen = 1; out.blocks = (out.blocks || 0) + 1; } if (g.big || g.drill) out.tl += dt; for (const e of g.events.splice(0)) { if (e.k === 'fat') out.fat = (out.fat || 0) + 1; if (e.k === 'ram') out.ram = (out.ram || 0) + 1; if (e.k === 'pop') { out.pops++; if (e.big) out.long++; } if (e.k === 'prize') out.prizes[e.tier - 1]++; if (e.k === 'fever') out.fevers++; if (e.k === 'saved') out.saved++; if (e.k === 'dive') out.dives++; if (e.k === 'out') e.fell ? out.back++ : out.outs++; if (e.k === 'burst') out.burst++; if (e.k === 'burst' || e.k === 'bonk') out.met++; if (e.k === 'bonk') out.hits = (out.hits || 0) + 1; if (e.k === 'gate' && g.boss && g.boss.st === 'over') { out.met++; out.over = (out.over || 0) + 1; } if (e.k === 'gate') { out.gates.push(t); out.kept = (out.kept || 0) + (g.chain > 0); } if (e.k === 'chain') { out.chains.push(e.n); if (e.n > 5) { const k = g.ground || g.hang ? 'ground' : g.mode === 'rest' ? 'end' : 'flip'; out.cause[k] = (out.cause[k] || 0) + 1; } } }
  }
  if (g.mode === 'run') out.capped = 1; out.why = g.mode === 'run' ? 'still going' : g.why; out.t = t; out.score = g.score; out.top = g.top; out.level = g.level; return out;
}
if (!isMainThread) { const o = []; for (let i = workerData.k; i < RUNS; i += CPUS) o.push(play(PLAYER[workerData.name], i + 1)); parentPort.postMessage(o); return; }
const q = (a, p = .5) => a.length ? [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] : NaN, n0 = v => isNaN(v) ? '-' : v.toFixed(0);
(async () => { for (const name in PLAYER) { if (process.argv[5] && process.argv[5] !== name) continue;
  const R = (await Promise.all(Array.from({ length: CPUS }, (_, k) => new Promise((ok, no) => { const w = new Worker(__filename, { workerData: { name, k }, argv: process.argv.slice(2) }); w.on('message', ok); w.on('error', no); })))).flat();
  const S = f => R.reduce((a, r) => a + f(r), 0), tops = R.map(r => r.top), T0 = S(r => r.t), cause = {}, why = {}; for (const r of R) { for (const k in r.cause) cause[k] = (cause[k] || 0) + r.cause[k]; why[r.why] = (why[r.why] || 0) + 1; }
  console.log(`${name}: best chain of a run ${[.1, .25, .5, .75, .9].map(p => q(tops, p)).join(' / ')} (10, 25, 50, 75, 90%), most ${Math.max(...tops)} | run ${n0(q(R.map(r => r.t)))} s, to the ${MAX} s limit ${S(r => r.capped || 0)}/${R.length}, ended by ${JSON.stringify(why)}`);
  console.log(`   chains over 5 broken by ${JSON.stringify(cause)}, median ${n0(q(R.flatMap(r => r.chains.filter(n => n > 5))))} | bosses met ${S(r => r.met)}: drilled ${S(r => r.burst)}, jumped over ${S(r => r.over || 0)}, ran into ${S(r => r.hits || 0)} | pops on long rows ${(S(r => r.long) / S(r => r.pops) * 100).toFixed(0)}% | falls ${S(r => r.dives)}, fell back up ${S(r => r.back)}, out by the light ${S(r => r.outs)} | saved ${S(r => r.saved)} | slams ${S(r => r.slams)} | prizes ${[0, 1, 2].map(i => S(r => r.prizes[i])).join('/')}`);
  console.log(`   average speed ${(S(r => r.pace || 0) / T0 * 100).toFixed(0)}% of the way to the cap, at the cap ${(S(r => r.full || 0) / T0 * 100).toFixed(0)}% of the time, real length ${n0(q(R.map(r => r.real)))} s | mini bosses popped ${S(r => r.fat || 0)}, missed ${S(r => r.missed || 0)}, blockers passed ${S(r => r.blocks || 0)}, rammed ${S(r => r.ram || 0)}`);
  const pk = R.flatMap(r => (r.peak || []).filter((_, i) => i % 12 === 0)); console.log(`   SPEED against level 1 at rest: in the world ${(S(r => r.world || 0) / S(r => r.cut)).toFixed(2)}, on the screen ${(S(r => r.screen || 0) / S(r => r.cut)).toFixed(2)}, tenth fastest moment on the screen ${q(pk, .9).toFixed(2)} | pops a second ${(S(r => r.pops) / S(r => r.real)).toFixed(2)}`);
  console.log(`   gates at ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = R.map(r => r.gates[i]).filter(v => v); return `${n0(q(a))}s ${a.length}/${R.length}`; }).join(', ')} | in a chain at the gate ${S(r => r.kept || 0)}/${S(r => r.gates.length)} | levels ${R.map(r => r.level).sort().join(' ')}`);
} })();
