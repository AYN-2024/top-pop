// The acceptance test: nobody touching, a player who only jumps at what is in his way, a beginner's five tries, and an experienced player, on the new rules and on those of the public game.
// Make-believe thumbs on the real engine. node lab/craft/accept.cjs [runs] [new|today] [HERO=bee]. Times are real seconds.
//   Every player jumps at what is in his way. leap = he also taps on the last fish of a group: off, sig = how late and how scattered that tap is (s), miss = how often he forgets it. air = how often he saves a short leap with the second jump.
const E = require('./engine.js'), T = E.T, dt = 1 / 120, N = +process.argv[2] || 200, ONLY = process.argv[3];
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function mk(seed, craft) {
  const g = E.make(rng(seed * 31 + 7)); Object.assign(g.on, { chain: true, guide: true, flip: true, fast: true, last: true, share: true, speed: true, deep: true }); E.SEA.from = 0;
  g.mini = 'target'; g.curve = craft ? 'gentle' : 'steady'; g.rush = true; g.hero = process.env.HERO || ''; if (craft) { E.craft(g, true); g.on.moment = !process.env.PLAIN; g.on.free = !process.env.LED; g.slow = E.CRAFT.slow; g.brisk = process.env.START === 'live' ? E.CRAFT.start : E.CRAFT.full; g.on.sky = !process.env.NOSKY; } E.reset(g); g.restT = 9; E.press(g); E.release(g); return g;
}
function threat(g) {
  let best = null; const put = (d, closing, k) => { if (d > 0 && (!best || d < best.d)) best = { d, closing, k }; };
  for (const r of E.rowsOf(g)) { const w = r.w.find(w => w.x > g.x - 4); if (!w || Math.abs(E.yOf(r, w) - g.y) > 30) continue; put(w.x - g.x, r.free ? E.MARCH.pace / g.rate : (r.on && !r.big && !r.still && r.dir < 0) ? T.walk : 0, 'fish'); }
  for (const f of g.foes) put(f.x - g.x, 0, 'urchin'); for (const m of g.minis) if (m.st === 'wait') put(m.x - m.r - g.x, 0, 'mini');
  if (g.boss && g.boss.st === 'wait') put(g.boss.x - g.boss.r - g.x, 0, 'boss'); for (const s of g.segs) if (s.a > g.x && s.y > g.y + 5) put(s.a - g.x, 0, 'step'); return best;
}
function play(P, seed, craft, max = 180) {
  const rnd = rng(seed), gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.732, g = mk(seed, craft); const S = {}; let real = 0, due = null, upAt = null, presses = 0, tau = null, last = null, planned = null, auto = 0, air = false, mash = .5;
  const o = { perfect: 0, early: 0, late: 0, ripe: 0, eights: 0, called: 0, fat: 0, burst: 0, ten: null, fills: 0, air: 0, held: 0, fell: 0, chains: [], idle: 0 }, press = () => { E.press(g); presses++; upAt = real + .09; };
  while (g.mode === 'run' && real < max) {
    if (upAt != null && real >= upAt) { E.release(g); upAt = null; }
    if (P.mash) { if (real >= mash) { press(); mash = real + P.mash * (.5 + rnd()); } }
    else if (!P.none) {
      if (g.ground || g.wall) { const th = threat(g); if (th) { const key = th.k + Math.round((g.x + th.d) / 40); if (key !== last) { last = key; tau = Math.max(.14, P.tau + gauss() * P.tsig); } const ttc = th.d / ((g.wall ? 0 : g.hv) + th.closing + 1e-6) / g.rate; if ((ttc <= tau || (g.wall && th.k === 'step')) && due == null && upAt == null) due = real + (g.wall ? .25 + rnd() * .3 : 0); } planned = null; }
      else if (P.leap) {
        // he sees where he comes down, and plans one tap for the last fish of that group
        const r = E.rowsOf(g).find(r => r.w.length && r.w.some(w => w.x > g.x - 6) && (g.met === r.id && g.popT < .16 || (g.vy > 0 && r.w[0].x - g.x < 34 && Math.abs(r.w[0].x - g.x) < 34 && g.y > E.yOf(r, r.w[0]) + T.head)));
        if (r && planned !== r.id && r.w.length <= 5 + 3 * !E.high(g)) {   // on a long row he sees the end come, and times it then
        const w = r.w.filter(w => w.k === 'f'), n = Math.max(0, w.length - 1 - (g.hero === 'comet' && g.met !== r.id && !r.school ? 2 : 0)); const t0 = g.met === r.id ? E.beat(g) / 120 - g.popT : E.flight(g.y - E.yOf(r, w[0]), g.vy, (g.jumps > 1 ? 1.3 : 1.1) * (g.hero === 'comet' ? 1.35 : 1)); planned = r.id; due = null; if (rnd() > P.leap.miss) due = real + Math.max(0, (t0 + n * E.beat(g) / 120) / g.rate + P.leap.off + gauss() * P.leap.sig); }
        // a bird: one tap as he lands on it
        const b = g.birds.find(b => b.st === 'wait' && g.vy > 0 && Math.abs(b.x - g.x) < 40 && g.y > b.y + T.head), bt = b && E.flight(g.y - b.y, g.vy, 1.1); if (b && planned !== b.id && bt / g.rate < .25 && Math.abs(g.x + g.hv * bt - b.x) < 14) { o.birds = (o.birds || 0) + 1; planned = b.id; due = null; if (rnd() > P.leap.miss) due = real + Math.max(0, bt / g.rate + P.leap.off + gauss() * P.leap.sig); }
        // short of the next group: some think of the second jump
        if (!air && g.popT > .3 && g.vy > 100 && g.chain && (g.air || g.spare) && due == null) { const A = E.rowsOf(g).map(r => r.w[0]).filter(w => w && w.x > g.x).sort((a, b) => a.x - b.x)[0], s = E.segAt(g, g.x), ty = s ? s.y : 0, t = E.flight(g.y - ty, g.vy, 1.1); if (A && g.x + g.hv * t < A.x - 12 && g.y - ty < 46) { air = true; if (rnd() < P.air) due = real + rnd() * .08; } }
        if (g.popT < .1) air = false;
      }
      if (due != null && real >= due) { due = null; if (upAt == null || real > upAt - .05) press(); }
    }
    steer(g, P, rnd, gauss, S, real); E.step(g, dt); const r = dt / g.rate; real += r; if (g.popT < .16 && !g.ground) auto += r; { const gy = (E.segAt(g, g.x) || { y: 0 }).y; o.high = Math.max(o.high || 0, g.y - gy); if (!g.ground) o.fall = Math.max(o.fall || 0, g.vy); o.fast = Math.max(o.fast || 0, g.times); if (g.popT > .2 && !g.ground) o.air2 = (o.air2 || 0) + r; else o.longest = Math.max(o.longest || 0, o.air2 || 0), o.air2 = 0; if (g.ground && !g.chain) o.run = (o.run || 0) + r; else o.runmax = Math.max(o.runmax || 0, o.run || 0), o.run = 0; } if (g.lives) o.held += r; if (o.ten == null && g.top >= 10) o.ten = real;
    for (const e of g.events) { if (e.k === 'chain') o.chains.push(e.n); if (e.k === 'jump' && e.q) o[e.q]++; if (e.k === 'eight') o.eights++; if (e.k === 'fill') o.fills++; if (e.k === 'jump' && e.air) o.air++; if (e.k === 'called') o.called++; if (e.k === 'fat') o.fat++; if (e.k === 'burst') o.burst++; } g.events.length = 0;
  }
  return Object.assign(o, { top: g.top, score: g.score, got: g.got, t: real, why: g.mode === 'run' ? 'alive' : g.why, presses, auto, popped: g.popped, level: g.level, times: g.times });
}
const q = (a, p = .5) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];
// He steers: after a leap he sees where he is going and where the groups stand, and leans on the thumb. look = how often, wait = seconds before he does, off = how wrong he judges the distance, in shares of it.
function steer(g, P, rnd, gauss, S, real) {
  if (!P.steer || !E.freed(g) || g.ground || !g.chain || g.popT < .1) { if (S.on) { S.on = false; E.slide(g, 0, 0); E.release(g); } S.id = null; return; } const id = g.v0 + '/' + g.jumps + '/' + g.chain;
  if (S.id !== id) { S.id = id; S.at = real + P.steer.wait * (.7 + .6 * rnd()); S.err = gauss() * P.steer.off; S.look = rnd() < P.steer.look; S.goal = null; } if (!S.look || g.mark || real < S.at) return;
  const land = b => g.x + g.v * (g.carry || 1) * E.flight(g.y - b, g.vy, g.jumps > 1 ? 1.3 : 1.1), all = [...g.rows.filter(r => r.w.length && r.id !== g.met).map(r => [r.w[0].x, E.yOf(r, r.w[0])]), ...g.birds.filter(b => b.st === 'wait').map(b => [b.x, b.y])].filter(a => a[0] > g.x + 6 && a[1] < g.y + 60);
  if (!S.goal) { let m = 1e9; for (const [x, b] of all) { const d = Math.abs(x - land(b)) / (x - g.x); if (d < m) { m = d; S.goal = [x + S.err * (x - g.x), b]; } } } if (!S.goal) return;
  const t = E.flight(g.y - S.goal[1], g.vy, g.jumps > 1 ? 1.3 : 1.1), need = (S.goal[0] + 4 - g.x) / Math.max(.02, t) / g.v - 1, s = Math.max(-1, Math.min(1, need > 0 ? .12 + need / E.T.more * .88 : -.12 + need / E.T.less * .88)); if (!S.on) { S.on = true; g.held = true; } g.s = Math.abs(need) < .02 ? 0 : s;
}
const base = { tau: .42, tsig: .1 }, PLAYERS = {
  'nobody touches': { none: true },
  'mashes the screen': { mash: .3 },
  'only jumps at what is in his way': { ...base },
  'beginner, try 1 (taps late, often forgets)': { ...base, leap: { off: .10, sig: .12, miss: .5 }, air: .1, steer: { look: .25, wait: .32, off: .14 } },
  'beginner, try 2': { ...base, leap: { off: .08, sig: .11, miss: .35 }, air: .15, steer: { look: .35, wait: .3, off: .12 } },
  'beginner, try 3': { ...base, leap: { off: .06, sig: .10, miss: .25 }, air: .2, steer: { look: .45, wait: .28, off: .11 } },
  'beginner, try 4': { ...base, leap: { off: .05, sig: .09, miss: .18 }, air: .25, steer: { look: .55, wait: .26, off: .10 } },
  'beginner, try 5': { ...base, leap: { off: .04, sig: .08, miss: .12 }, air: .3, steer: { look: .65, wait: .24, off: .09 } },
  'experienced': { tau: .36, tsig: .05, leap: { off: .015, sig: .045, miss: .02 }, air: .8, steer: { look: .92, wait: .17, off: .045 } },
  'expert': { tau: .36, tsig: .04, leap: { off: .01, sig: .03, miss: .005 }, air: .95, steer: { look: .98, wait: .14, off: .03 } },
};
module.exports = { play, PLAYERS, mk, rng }; if (require.main === module) for (const craft of ONLY ? [ONLY === 'new'] : [false, true]) {
  console.log(craft ? '\nNEW RULES' : '\nTHE PUBLIC GAME'); let ex, be, exS, beS;
  for (const name in PLAYERS) { const n = name.startsWith('nobody') ? 3 : N, R = Array.from({ length: n }, (_, i) => play(PLAYERS[name], i + 1, craft, name.startsWith('nobody') ? 30 : 180)), S = f => R.reduce((a, r) => a + f(r), 0), tops = R.map(r => r.top), why = {}; for (const r of R) why[r.why] = (why[r.why] || 0) + 1; if (name === 'experienced') { ex = tops; exS = R.map(r => r.score); } if (name.endsWith('try 5')) beS = R.map(r => r.score); if (name.endsWith('try 5')) be = tops;
    const L = S(r => r.perfect + r.early + r.late + r.ripe) || 1; console.log(`${name.padEnd(44)} best chain ${[.1, .25, .5, .75, .9].map(p => String(q(tops, p)).padStart(3)).join(' ')} max ${Math.max(...tops)} | run ${q(R.map(r => r.t)).toFixed(0)} s | 10+ ${(tops.filter(t => t >= 10).length / n * 100).toFixed(0)}%` + (craft ? ` | perfect ${(S(r => r.perfect) / L * 100).toFixed(0)}% early ${(S(r => r.early) / L * 100).toFixed(0)}% late ${(S(r => r.late) / L * 100).toFixed(0)}% | schools called a run ${(S(r => r.called) / n).toFixed(1)}, perfect eights ${(S(r => r.eights) / n).toFixed(1)}` + ` | SCORE ${[.1, .5, .9].map(p => q(R.map(r => r.score), p)).join(' / ')} | coins ${(S(r => r.got) / n).toFixed(0)}, lives filled ${(S(r => r.fills) / n).toFixed(1)}, air jumps ${(S(r => r.air) / n).toFixed(1)}, one in hand ${(S(r => r.held) / S(r => r.t) * 100).toFixed(0)}% of the time` : '') + ` | HIGH ${[.5,.9].map(p => q(R.map(r => r.high || 0), p).toFixed(0)).join(' / ')}, fall ${q(R.map(r => r.fall || 0)).toFixed(0)}, top x${q(R.map(r => r.fast || 0)).toFixed(2)}, birds ${(S(r => r.birds || 0) / n).toFixed(1)}, longest flight ${[.5,.9].map(p => q(R.map(r => r.longest || 0), p).toFixed(2)).join(' / ')} s, longest run on the ground ${q(R.map(r => r.runmax || 0), .9).toFixed(1)} s | minis ${(S(r => r.fat) / n).toFixed(1)} bosses ${(S(r => r.burst) / n).toFixed(1)} level ${q(R.map(r => r.level))}-${Math.max(...R.map(r => r.level))} | no thumb needed ${(S(r => r.auto) / S(r => r.t) * 100).toFixed(0)}% | ${JSON.stringify(why)}`); }
  let w = 0; for (const a of ex) for (const b of be) w += a > b ? 1 : a === b ? .5 : 0; console.log(`the experienced player beats the beginner's fifth try in ${(w / ex.length / be.length * 100).toFixed(0)}% of pairs`); if (craft) { w = 0; for (const a of exS) for (const b of beS) w += a > b ? 1 : a === b ? .5 : 0; console.log(`by score in ${(w / exS.length / beS.length * 100).toFixed(0)}%`); }
}
