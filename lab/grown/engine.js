// The joined build: every rule accepted so far as a fixed part of the game (high road, combo prizes, fever, boss row, sea, rocket landing, row to row), plus two on trial:
// chain (the longest chain is the record, and the road gets tighter while it grows) and guide (coins that draw the jump from one row to the next).
// Each of the fixed ones can be turned off on its own in g.on: air (the second jump), fever, sea, rocket and so on. With boss and sea off it plays like lab/leaps, with rocket and leap off like lab/boss.
// Top Pop v5: the row, a jump you aim with your slide, light steering after it, one more jump up there, and nine levels with a gate between them. Rules and movement only; no drawing, no sound.
// Distances are in game pixels; the design screen is 256 wide. Times are in seconds.
(function (root) {
  const T = {
    run: 160,                    // running speed in level 1; the others are in LEVELS
    walk: 35,                    // the walkers come towards you
    gap: 19.5,                   // heads this far apart: one pop about every 0.1 s
    jump: 323, g: 675, gCut: 1350, fall: 240, // full jump: about 77 high, 0.95 s
    leap: 385,                   // a fresh tap on a head throws him higher than the ground does: about 110 high, 1.15 s
    skim: 38,                    // the tiny hop after each pop. This is what lets him run along their heads
    // The slide. Forward is the longest leap, straight up is the highest, back is the shortest. Everything in between is in between.
    // far = share of his running speed in the air, high = share of the normal jump force.
    aim: { fwd: { far: 1.5, high: 0.97 }, up: { far: 0.3, high: 1.12 }, back: { far: 0.22, high: 0.58 } },
    slideMin: 8, slideFull: 42,  // thumb travel (screen px): under the first it is a tap, at the second the slide counts in full
    aimFor: 0.26,                // he leaves at once; the slide bends the jump during this first moment, then it is set
    // After that the thumb still steers, but lightly: the launch decides most of the flight.
    more: 0.25, less: 0.425,     // share of running speed that full steering adds or takes away
    push: 450,                   // how fast the steering takes hold, px per second per second
    fwd: 1.5, slow: 0.15,        // launch and steering together never go past these. He never goes backwards
    steer: 34, dead: 0.12,       // thumb travel (screen px) from the middle to full; the first bit does nothing
    air: 310, airHead: 0.08,     // the second jump, about 71 high. One for each flight; any head or the ground gives it back
    iron: 130,                   // the bounce off an urchin: over the next three or four heads
    head: 21, reach: 11.5, body: 9, // walker height, how close counts from above, how close hurts from the side
    early: 0.13, late: 0.10, coyote: 0.07, // forgiveness for the thumb
    ledge: 48, safe: 1.4, lock: 0.45,
    // The wind comes in gusts. You see it for `warn` seconds before it pushes. It only pushes in the air, never on a row.
    wind: { push: 0.10, calm: [3, 5.5], warn: 1.2, blow: 2.4, ramp: 0.45 },   // push = share of running speed: light steering is enough to cancel it
  };
  // Points that open the gate out of each level. Eight gates, nine levels.
  // Falling after a jump is this much faster than the old fall: gravity and top speed both, so the way down takes that much less time. The way up never changes.
  //   one = after a single jump, two = after a double jump. 1.10 is 10% faster. The hops along a row are no jumps, so the beat of the pops stays as it is.
  const DIVE = { one: 1.10, two: 1.30 };
  const pull = g => g.out || !g.jumps ? 1 : (is(g, 'comet') ? POWER.comet.fall : 1) * (!g.on.fast || g.under ? 1 : g.jumps > 1 ? DIVE.two : DIVE.one);
  // g.on.sky: gravity as it is. Nothing holds the fall back any more, so the higher he comes from, the faster he lands. free = the rule of the game that is being worked on right now.
  let free = false; const high = g => !!(g.on.sky && g.on.craft), use = g => { free = high(g); };
  const drop = (vy, f, h) => free ? vy + T.g * (vy <= 0 ? 1 : f) * h : vy <= 0 ? Math.min(T.fall, vy + T.g * h) : Math.min(T.fall * f, vy + T.g * f * h);
  // Last fish (g.on.last): the one decision of a row, leap now or one more fish? Every pop makes the next leap stronger, the last fish gives the biggest launch there is.
  //   from, to = share of the full leap's force from the first fish to the one before the last. edge = from the last. carry = his speed across, so that all of it goes into height and he lands where the old leap landed, not past the row.
  //   hop, late, least = on the last fish he hangs for a moment, so it is a decision and no reflex: the push, how long a tap still counts, and what is left of that with an endless chain.
  //   snap = a tap this long after the last pop but one is meant for the last fish and waits for it.
  const EDGE = { from: .92, to: 1, edge: 1.2, carry: .95, hop: 80, late: .22, least: .15, snap: .045 };
  // 69% (g.on.share, on top of g.on.last): the big leap is ready as soon as he has popped this share of a wave, rounded up, and stays the same from every fish after that. Before it: the plain leap.
  //   g.ripe = it is ready. r.f = the fish the wave had. On the last fish he still hangs for a moment (g.edge), only so that a late thumb is forgiven: it is not stronger there.
  //   The giant row before the boss has rules of its own (FLIP.boss.need) and keeps them.
  // craft (g.on.craft): every jump is the player's. Small groups of one to three fish, each with one tap that matters: the one on its last fish.
  //   win = when that tap counts, in real seconds around the touch: perfect from `before` to `after`, too early up to `early`, too late up to `late`. After that only the second jump is left.
  //   PERFECT carries him to the next group at full speed, however far (up to `reach`, in plain leaps), and gives the second jump back. EARLY is low and flat, LATE is a tired hop: each falls short beyond its own reach, and takes half of the speed he had gained.
  //     high = share of the perfect leap's force. A slide still bends any of them, and then nothing helps him to land.
  //   near, mid, wide = the gaps, in plain leaps: all three get over the first, late falls short of the second, only perfect gets over the third. They get wider with the chain (tight).
  //   lit = perfect leaps without touching the ground that call a school of eight; it is laid behind the next group that is out of sight. A perfect eight counts as the first of the next.
  //   goal = pops that end a level. run, mid = schools before the boss and halfway. need = pops in one chain, out of run x 8, that bring full speed: 69%.
  //   jumps, lives = chains that give one more jump, and one more life (each once in a run), at most `most` of each. shock = how far the rocket landing reaches.
  const CRAFT = { door: 70, win: { before: .07, after: .10, early: .16, late: .24 }, perfect: { high: 1, reach: 1.42 }, early: { high: .8, reach: .8 }, late: { high: .88, reach: .68 }, keep: .5, near: [.64, .08], mid: [.76, .13], wide: [.98, .17], lit: 5, goal: [70, 90, 110, 130, 150, 170, 190, 210], run: 3, mid2: 2, need: 17, coins: 100, most: 2, shock: 170, slow: .85, start: .12, full: 1 / .85 - 1, beat: 16, mini: [7, 4], first: 9,
    // the first minute, group by group: [fish, gap, how much higher or lower]
    open: [[1], [2, 'near', 0], [2, 'near', 0], [3, 'near', 0], [1, 'near', -24], [3, 'near', -24], [8, 'mid', 0], [2, 'near', 0], [1, 'mid', 0], [3, 'mid', 24]] };
  // sky (g.on.sky, on top of craft): the streak is height, and there is no top to it.
  //   per = pops that add one more plain leap of height: 50 pops = twice as high, 100 = three times, and so on for ever. bird = every bird on the way makes the next leap this much higher again. base = the plain leap, so that it lasts as long as before although he falls faster.
  //   low = the least of his height a perfect leap uses, so a close group doesn't make it small. gain = what the speed goes on growing by, each second off the ground past x2: there is no top, and only the ground takes it away. flow = the higher he leaps, the further apart the groups, or he would hang over a near one and seem to slow down: from a streak of `from`, all of it `over` pops later; late, early = how much further a mistimed leap then carries, so it still gets over the same gaps. The gaps are laid for the streak he will have when he gets there; when it breaks, the road out of sight is laid again for a small one.
  //   Birds: first = groups before the first ones, rest = groups between two flights of them. more = the streak that puts a second and a third bird into a flight. at = how high a bird waits, in shares of the leap towards him. leg, down = how far, in shares of what a leap at running speed covers, to a bird and from the last one down to the school of eight.
  const SKY = { per: 50, bird: 1.2, base: 1, low: .95, gain: .05, flow: { from: 10, over: 40, near: [.84, .08], mid: [.92, .10], wide: [1.04, .13], late: .2, early: .12 }, first: 10, rest: [4, 3], more: [20, 45], at: .6, leg: [.94, 1.01], down: .97, reach: 14 };
  const flow = (g, c = g.chain) => high(g) ? Math.max(0, Math.min(1, (c - SKY.flow.from) / SKY.flow.over)) : 0;
  const lift = (g, c = g.chain, loft = g.loft) => high(g) ? SKY.base * Math.sqrt((1 + c / SKY.per) * SKY.bird ** loft) : 1;   // times his speed at the start of a jump
  const SHARE = .69, fishOf = r => r.w.reduce((n, w) => n + (w.k === 'f'), 0), needOf = r => Math.ceil(SHARE * (r.f ?? fishOf(r)) - 1e-9), popped = r => (r.f ?? fishOf(r)) - fishOf(r);
  // One power for each hero (g.hero), none in the daily run. BolBol is the game as it is.
  //   captain: a wind of his own, on every level and under water, always from behind. While it blows and he would come down short, it carries him on to the row: carry = by this share of running speed at most. calm, first = seconds between gusts, and before the first.
  //   chef: after every `every` pops he tosses a fish up with each of the next `toss`; it pops over him `up` seconds later and counts like any other.
  //   bee: a thumb still down when he starts to fall holds him in the air, `hover` seconds in each flight. drift = how fast he goes on meanwhile, steer = what the thumb adds or takes away.
  //   frost: the row he lands on freezes. The fish stand, their urchins pop like fish, and the last fish holds him `late` seconds longer. He slides faster on ice, so the beat stays.
  //   queen: `more` fish in every row.
  //   comet: falls `fall` times as hard and flies `fast` times as fast on the way down, so he comes down as far as the others. His landing pops the nearest three at once, also those he flew past. steer = what is left of the steering.
  const POWER = { captain: { carry: .6, calm: [1.4, 2.6], first: .8 }, chef: { every: 10, toss: 3, up: .17 }, bee: { hover: .45, drift: .2, steer: 1 }, frost: { late: .12 }, queen: { more: 2 }, comet: { fall: 1.35, fast: 1.25, pops: 3, steer: .45 } };
  const is = (g, h) => g.hero === h && !g.seed, more = g => is(g, 'queen') ? POWER.queen.more : 0;
  // speed (g.on.speed): every row reached without touching the ground makes the whole game run a little faster, steadily, up to a cap; the ground takes half of it back.
  //   It is the clock that speeds up (g.rate), not only his feet: run, jumps, fish, wind and music together. So every jump keeps its shape, no fish is skipped, the coins stay true, and the pops stay on the beat.
  //   What belongs to the thumb is measured in real time and never shrinks: all the moments of forgiveness, and the wait on the last fish.
  //   row = share of the way to the cap for each row, big = on a long row the same again for this many fish, mini = extra for a mini boss, keep = what is left after touching the ground, bleed = lost for each second of running on the ground,
  //   top = the most the clock speeds up, max = running speed (px a real second) that is never passed, so later levels get less. len = a row has this much more fish for its extra speed. least = the shortest row at the cap.
  const SPEED = { row: .08, big: 8, mini: .04, keep: .5, bleed: .08, top: 1.35, max: 258, len: .6, least: 5, ease: 2.5 };
  // The second try (g.rush): the cap after six clean waves, and every clean wave is a kick that is felt at once.
  //   kick = what the clock jumps ahead for a moment, over = how long that takes to fade (s). near = share of the far and the wide gaps that become plain ones at the cap. most = the longest row speed can make.
  const RUSH = { row: .17, big: 16, mini: .06, keep: .5, bleed: .08, top: 1.45, max: 270, len: 1.3, least: 6, ease: 7, kick: .14, over: .45, near: .85, most: 12 };
  const sp = g => g.rush ? RUSH : SPEED, capOf = (v, S = SPEED) => Math.max(1, Math.min(S.top, S.max / v));
  // The third try (g.curve): the clock runs up by itself for as long as BolBol stays off the ground, quickly at first, then slower and slower.
  //   fast = [up to this many times today's speed, gained in each real second]. Touching the ground ends the streak and takes all of it back, in a quarter of a second (RUSH.ease). max = running speed (px a real second) that is never passed, so all nine levels reach the top.
  //   steady = the balanced one: about 4% more each second, all the way, so it always feels like the same gentle push. x1.3 after 7 s off the ground, x1.6 after 12, x2 after 18, x2.6 after 25.
  //     Its max is x2.6 of level 1, so the faster feet of the later levels do not come on top of it. kick = how much the clock jumps ahead for a moment after a clean wave: not at all here.
  //   g.pace = the way to the top speed, 0 to 1, so everything that shows or tells speed goes on growing until the top.
  //   wait = beyond this speed the wait on the last fish gets shorter in real time. Else he would hop so far that he lands on the next row by himself.
  //   slide = how far the view moves ahead at the top speed, in shares of the screen, over = the seconds a change that has nothing to do with speed takes to go all the way. edge = he is never closer to the left edge than this.
  // open (g.on.open): the open speed run. The same run-up to times 3, and then no top at all: from there the clock gains `over3` in every real second for as long as he stays off the ground.
  const OPEN = { over3: .08, len: [6, 1.5, .75, 9, 1.8], lock: .8, wide: [.15, .6] };
  //   len = fish in a row. At least 6, and 1.5 more for each step of speed up to times 3, .75 more after that, so that the latest leap still comes down on the row. At most 9, and 1.8 more for each step. No long or wide gaps: every row is in reach of a plain tap on the last fish, because at speed there is no time for a slide. wide = the view opens this much for each step over times 3, and at most.
  const RUNUP = { sky: [[1.3, .030], [1.6, .036], [2, .042], [Infinity, SKY.gain]], open: [[1.6, .2], [2, .1334], [3, .1111], [Infinity, OPEN.over3]], fast: [[1.6, .2], [2, .1334], [2.6, .1111]], steady: [[1.3, .045], [1.6, .057], [2, .068], [2.6, .085]], gentle: [[1.3, .030], [1.6, .036], [2, .042], [2.6, .05]], max: { fast: 640, steady: 416, gentle: 416, open: Infinity }, wait: 3, kick: { fast: .1, steady: 0, gentle: 0, open: .1 }, slide: .2, over: .53, edge: .09 };
  const PEAK = 3, climbOf = g => high(g) && g.curve === 'gentle' ? RUNUP.sky : RUNUP[g.curve], topOf = g => { const C = climbOf(g); return Math.max(1, Math.min(C[C.length - 1][0], (C === RUNUP.sky ? Infinity : RUNUP.max[g.curve]) / g.v)); };
  // Every whole step of speed is a milestone, and the coast changes its mood there. g.level only says which mood it is: the road stays that of level 1.
  function miles(g) { g.fastest = Math.max(g.fastest, g.times); const n = Math.floor(g.times); if (n > g.level) { g.level = n; g.events.push({ k: 'mile', n, x: g.x, y: g.y }); } }
  // How fast he will be when he gets to x, if he stays up. A row is laid well ahead, and has to fit the speed he comes with.
  function speedAt(g, x) { let u = g.times, d = x - g.x; if (g.on.speed) while (d > 0) { u += RUNUP[g.curve].find(s => u < s[0])[1] * .1; d -= g.v * u * .1; } return u; }
  const peakOf = g => g.on && (g.on.open || high(g)) ? PEAK : topOf(g);   // where the view and everything that shows speed are at their fullest
  // beat = ticks (120ths of a second) from fish to fish when he runs along a group. skimOf = the small hop that brings him to the next head at the same height, however long the beat.
  const beat = g => g.on.craft ? high(g) && g.stride || CRAFT.beat : 13, skimOf = g => { if (!g.on.craft) return T.skim; const a = 13 / 120, b = beat(g) / 120; return (T.skim * a - T.g * a * a / 2 + T.g * b * b / 2) / b; };
  // The first steps, and every new start after the ground, are quicker. It blends into the climb and is gone at times 1.3. g.brisk = by how much: CRAFT.start, or CRAFT.full for exactly the running speed of level 1, as in lab/land.
  const early = g => g.curve === 'gentle' ? 1 + (g.brisk ?? CRAFT.start) * Math.max(0, 1 - (g.times - 1) / .3) : 1;
  function pickUp(g, dt) { if (g.chain) { const s = climbOf(g).find(s => g.times < s[0]); if (s) g.times += s[1] * dt / g.rate / g.tide; } g.times = Math.min(g.times, topOf(g)); g.pace = Math.min(1, (g.times - 1) / (peakOf(g) - 1)); if (g.on.open) miles(g); if (g.surge) g.surge = Math.max(0, g.surge - dt / RUSH.over); if (g.push) g.push = Math.max(0, g.push - dt / g.rate / PUSH.last); g.rate += (g.slow * early(g) * (high(g) && !fighting(g) ? 1 + PUSH.clock * g.push : 1) * Math.min(fighting(g) ? FLIP.boss.calm : high(g) ? Infinity : 9, g.times + RUNUP.kick[g.curve] * g.surge, topOf(g)) - g.rate) * Math.min(1, dt * RUSH.ease); }
  // Momentum (sky): what he falls with goes on as speed, and is never braked by what he lands on. The fall, `from` to `full` in landing speed, pushes the clock by up to `clock`, which wears off over `last` real seconds unless the next landing renews it;
  //   and it carries him along the group: from fish to fish he is never slower than in the air (`run` times running speed), and up to `row` faster, less with every fish (`keep`). least = ticks from fish to fish, no fewer. long = only groups of this many get the faster step: in a small one the thumb knows the beat by heart, and it has to stay the same.
  const PUSH = { from: 520, full: 1300, clock: .25, last: 3, run: 1.06, row: .5, keep: .93, least: 8, long: 6 };
  function carryOn(g, vy, n = 9) { if (!high(g)) return; if (vy != null) { const u = Math.max(0, Math.min(1, (vy - PUSH.from) / (PUSH.full - PUSH.from))); g.roll = n < PUSH.long ? 0 : u; if (u > g.push) g.push = u; } else g.roll *= PUSH.keep;
    const base = CRAFT.beat + (Math.min(CRAFT.beat, T.gap * 120 / (g.v * PUSH.run)) - CRAFT.beat) * Math.max(flow(g), g.roll); g.stride = Math.max(PUSH.least, Math.round(base / (1 + PUSH.row * g.roll))); }
  const faster = (g, k) => { if (!g.on.speed) return; if (g.curve) { g.surge = 1; g.waves++; g.events.push({ k: 'surge', n: g.waves, pace: g.pace, x: g.x, y: g.y }); return; } g.pace = Math.min(1, g.pace + k); if (g.rush) { g.surge = 1; g.waves++; g.events.push({ k: 'surge', n: g.waves, pace: g.pace, x: g.x, y: g.y }); } };
  const slower = g => { const was = g.pace; if (g.curve) { g.times = 1; g.pace = 0; g.push = g.roll = g.stride = 0; } else g.pace *= sp(g).keep; g.waves = 0; g.surge = 0; g.owed = false; if (g.rush && was > (g.curve ? .15 : .3)) g.events.push({ k: 'slow', was, x: g.x, y: g.y }); };
  // The view's share of the way ahead. It follows the clock itself, so when the ground takes the speed, view and game come back together.
  // It moves most at first and never stops before the top speed.
  const ahead = g => { const z = Math.max(0, Math.min(1, (g.rate - 1) / (peakOf(g) - 1))); return z * (1.9 - .9 * z); };
  // How much wider than usual the picture should be, and how far from the left edge BolBol stands, 0 = as usual, 1 = as far left as he goes. Here and not in the view, so that the make-believe players can measure what a run looks like.
  //   more = wider at full speed, most = at the very most while a mini boss waits further off, left = BolBol's place then, in shares of the screen.
  const VIEW = { before: { more: .2, most: .25, left: .26 }, now: { more: .06, most: .1, left: .2 } };
  function view(g, w) { const V = g.rush ? VIEW.now : VIEW.before, M = trip(g) ? null : g.minis.find(m => m.st === 'wait' && m.x > g.x && m.x < g.x + 470), fast = Math.min(1, g.pace + Math.max(0, g.v / 160 - 1) * .6); return { mini: !!M, fast, left: V.left, wide: Math.max(g.on.open ? Math.min(OPEN.wide[1], Math.max(0, g.rate - PEAK) * OPEN.wide[0]) : g.curve ? 0 : V.more * fast, M ? Math.min(V.most, (M.x + M.r + 14 - g.x + w * V.left) / w - 1) : 0) }; }
  // Between the waves (g.mini: '', 'target', 'block' or 'mixed').
  // target: a mini boss in the gap. He needs a jump of his own: he stands past where BolBol drops if the thumb does nothing. From above he is one fat pop that throws BolBol to the next wave; his side is an enemy's side.
  //   spot = how far he stands from the last fish, in plain leaps, by how many came before: first in reach of the last three fish, then only of the last, then it takes the second jump. on = the next wave, in plain leaps behind him.
  // block: he stands at the end of a wave with spikes on top. Whoever runs on to the last fish runs into him, so leave early, over him. at = behind the last fish, short = the fish to leave from, counted from the end.
  //   first = no mini before this row, rest = waves between two of them, at least; late = in 'mixed', the first blocker comes after this many targets. road = rows before the first high road, and between two: more than usual, because nobody stands under one.
  const MINI = { r: 24, spot: [.93, .93, .93, 1, 1, 1, 1, 1.26], on: .9, up: 440, pts: 10000, foot: 14, br: 28, at: 34, short: 2.5, first: 3, rest: 1, late: 2, road: [6, 5] };
  const GATES = [50e3, 200e3, 450e3, 700e3, 1000e3, 1300e3, 1600e3, 2000e3];
  // The nine levels. v = running speed, pit = chance of a hole before a row, iron = chance of an urchin in a row of six or more,
  // len = shortest and longest row, mix = shares of plain, long and high gaps (the rest are wide), wind = which way gusts blow: 0 none, 1 from behind, 2 either way.
  const LEVELS = [
    { v: 160, pit: .20, iron: 0,   len: [5, 8], mix: [.40, .20, .24], wind: 0 },
    { v: 168, pit: .35, iron: 0,   len: [4, 8], mix: [.36, .22, .24], wind: 1 },
    { v: 176, pit: .45, iron: .15, len: [4, 8], mix: [.33, .22, .24], wind: 2 },
    { v: 183, pit: .52, iron: .22, len: [4, 8], mix: [.30, .22, .24], wind: 2 },
    { v: 190, pit: .58, iron: .28, len: [4, 7], mix: [.30, .22, .24], wind: 2 },
    { v: 197, pit: .63, iron: .34, len: [3, 7], mix: [.28, .23, .24], wind: 2 },
    { v: 203, pit: .67, iron: .40, len: [3, 7], mix: [.27, .23, .24], wind: 2 },
    { v: 209, pit: .71, iron: .45, len: [3, 7], mix: [.26, .24, .24], wind: 2 },
    { v: 215, pit: .75, iron: .50, len: [3, 7], mix: [.25, .24, .24], wind: 2 },
  ];
  // road: a second road above the first. Hard to get onto, easy to cross, a full row on every deck. Miss, and you are back on the low one.
  //   up = how far above the low road: out of reach for a plain leap (131), in reach for a leap slid straight up (159) or a second jump.
  // prize (Downwell): a chain of 8, 15 or 25 pays, but only when he lands on solid ground. After 25 there is nothing more. Being hit does not end the chain.
  // fever (Tiny Wings): three perfect landings in a row double all points until one is missed. Safe for the first seconds after a gate.
  const HITS = { road: { up: 142, rows: 4, len: 8, first: 3, rest: 2 }, prize: { at: [8, 15, 25], pts: 20000, most: 5 }, fever: { row: 3, times: 2, safe: 5 } };
  // The two experiments. Both off at the start.
  // boss: rows run in stages. ticks = 120ths of a second from pop to pop: sixteenth notes, then triplets, then thirty-seconds, so they speed up on the beat.
  //   run = the run-up to the boss, mid = the shorter one halfway. pts = for each fish. need = pops in the run-up that bring full speed: 69% of 64.
  //   cut = fish missing from the run-up, by level: from level 3 it takes one leap in the middle, and leaves less room for a late landing.
  //   What these rows and the boss pay does not move the level on. rest = rows between the one halfway and the run-up.
  // sea: the water is a mirror. Falling in is a jump in the world below it, so y counts away from the surface there and every other rule stays as it is.
  //   deep = from the surface to the rows, in = the push of the plunge, up = the shot back out, goal = pops that open the way out (at the end of a row),
  //   lost = here the dark has him, lock = the first moment, when a panicked tap does nothing.
  const FLIP = {
    boss: { run: [{ n: 16, ticks: 13, gap: 19.5 }, { n: 24, ticks: 26 / 3, gap: 17 }, { n: 24, ticks: 6.5, gap: 15 }], mid: [{ n: 16, ticks: 13, gap: 19.5 }, { n: 16, ticks: 26 / 3, gap: 17 }],
      pts: 2000, need: 45, prize: 50000, r: 46, cut: [[], [], [29, 30, 31, 32, 33, 34]], rest: 3, drill: .34, burst: 430, bonk: 540, late: 300, daze: .32,
      hits: 3, up: 440, carry: .62, short: 62, slide: .55, wide: .8, calm: 2, points: 10000 },
    sea: { deep: 100, at: -58, y: -94, in: 494, up: 520, rise: 520, goal: 20, len: 8, lost: -54, lock: .5 },
  };
  const table = l => { const o = []; let x = 0, t = 0; for (const s of l) for (let i = 0; i < s.n; i++) { if (o.length) { x += s.gap; t += s.ticks; } o.push({ x, t: Math.round(t) }); } return o; };
  // The gate boss, on his feet. One sign for the whole game: rings are for landing on, red spikes are not. From above he always loses.
  //   hits = landings that beat him; with the charge from the run-up one is enough. Each landing throws BolBol up and knocks the boss on ahead, towards the gate, so nobody ever stops or turns back.
  //   up, carry = how BolBol is thrown, slide = how long the boss takes to his next stand (s). short = he stands this far past the spot where BolBol comes down if the thumb does nothing, so each landing is the player's own.
  //   wide = half the width of the rings, in shares of r. calm = the clock never runs faster than this between two landings.
  const RUN = table(FLIP.boss.run), MID = table(FLIP.boss.mid);
  // rocket: a chain of this many charges it, and it stays charged until used. A hard swipe down in the air sets it off: he hangs a moment, dives, and the ground shakes.
  //   The shock runs forward from there and pops the fish one after another, two for every pop of a row. They pay less than fish he lands on, or one slam would open two gates.
  const ROCKET = { chain: 16, swipe: 44, within: 0.18, hang: 0.16, lift: 95, dive: 620, speed: 325, reach: 460, behind: 90, pts: 2000 };
  // row to row: between the last fish of a row and the ground, a press this close to touching down is a full leap, aimed like any other, with the second jump still to come.
  //   late = the chain waits this long after touching down for a thumb that is a hair behind. In between, a press is only the weaker second jump, as before.
  //   step = how far off a high step begins, in seconds of running (without the switch: 74 px). wide = the widest gap, in plain leaps (without: 1.62 to 1.78). len = shortest row after a long or wide gap, so there is something to aim at. tail = how much longer the high road's decks are, so there is something to leap from
  const LEAP = { early: 0.12, late: 0.06, step: 0.65, wide: [1.4, 0.14], len: 5, tail: 36 };
  // chain first: the longer the chain, the tighter the road. Nothing changes up to `from` pops; then it closes in, half of the way every `half` pops, and never all the way. It eases as soon as the chain breaks.
  //   head = what is left of the moment to leap after the last fish. early, late = the same just before and after the ground. rocket = pops more to charge it. lives = the most he can save up. far, wide, tap = how much longer those gaps get. mix = share of plain gaps that turn into long ones.
  //   len = fish taken off a row (never under `least`). hole = from here on fish are missing from the long rows: one hole, then two, then three, each to be leapt.
  //   life = a chain paid out on the ground still buys an extra life, but each one in a run costs a longer chain than the last. So a run lives off its chains.
  const HARD = { from: 8, half: 20, head: 0.05, rocket: 32, lives: 2, early: 0.05, late: 0.03, tap: 0.12, far: 0.08, wide: 0.01, mix: 0.6, len: 3, least: 3, hole: [.05, .4, .7], life: [25, 50, 100, 150, 200, 300] };
  const HOLES = { run: [[], [29, 30, 31, 32, 33, 34], [18, 19, 20, 21, 22, 41, 42, 43, 44, 45], [15, 16, 17, 18, 30, 31, 32, 33, 46, 47, 48, 49, 50]], mid: [[], [14, 15, 16, 17], [9, 10, 11, 12, 21, 22, 23, 24], [9, 10, 11, 12, 21, 22, 23, 24]] };
  const tight = g => g.on.chain && !g.on.open && g.chain > HARD.from ? 1 - Math.pow(.5, (g.chain - HARD.from) / HARD.half) : 0;
  // Coins only ever draw a jump: the real path from the last fish of a row to the first of the next, worked out with this engine itself. They never touch his movement.
  //   full = this many whole lines, few = after that only the first coins of each, up to `part` lines, then none. dx = from coin to coin along the path. reach, high = how close counts.
  const COIN = { full: 8, part: 16, few: 4, dx: 19, reach: 17, high: 24, work: 40 };
  // The world has two sides. Missing the rows under water flips him back up instead of drowning him.
  // flip (only enemies kill): every fall, on either side, flips him to the other one, as often as he likes; without it only the first fall of a run does, and the next one ends it.
  //   The chain lives through a flip only if he popped something since the last one, and after the first one no row is laid under him: it takes a second jump to reach it. off = how much further off that row is, in seconds.
  // foe: iron urchins that stand alone in the gaps, on both sides. From above he bounces off, from the side they kill. chance = from the first gap to the last, over `rows` rows. room = clear ground before and after.
  // The sea as a level of its own (g.on.deep). Every second level lies under water, upside down, at the surface: y counts away from the surface, down into the deep. Jumps go down, and he floats back up.
  //   home = the side this level is on, under = he is in the water. They differ only on a trip, after a fall through a gap on land: `goal` pops, or a touch of the surface, and he bursts out again.
  //   The surface is the ground there: it ends the chain and the speed. It is flat, without gaps. Nothing stands on it but the boss at the end.
  //   The boss is the door. Beaten on land, BolBol goes on down through the ground into the water. Beaten under water, he shoots up through the surface on to the land. Past him any other way it happens as well, without the prize.
  //   Until the first dive of a player there are no gaps in level 1; in the daily run never, so that it is the same road for everyone.
  //   bore = seconds from the boss to the other side, hop = how high he hops first.
  // SHOAL: the fish down there swim in shapes instead of rows. w.d = how deep a fish swims below the first line. steep = at most this much deeper or higher from one fish to the next, most = the deepest a shape goes, len = shortest and longest, low = only fish this close to the surface block the way of somebody who skims along it.
  //   He hops from fish to fish on the same beat as on a row, however steep it is.
  // WATER: what the thumb feels. high = everything goes this much further from the surface. up, down = the clock while he floats, on the way out and on the way back (g.tide), so a jump takes longer in real time, but reaches exactly as far as on land.
  //   The faster fall after a jump (DIVE) is a land rule: in the water every way back is the same slow one.
  const DEEP = { bore: .52, hop: 34 }, WATER = { high: 1.15, up: .92, down: .74, ease: 9 }, SHOAL = { steep: 17, most: 58, len: [8, 13], low: 16, big: 44, turns: 16 };
  const SHAPES = { flat: () => 0, arc: u => Math.sin(Math.PI * u), dive: u => (1 - Math.cos(Math.PI * u)) / 2, rise: u => (1 + Math.cos(Math.PI * u)) / 2, wave: u => (1 - Math.cos(4 * Math.PI * u)) / 2 }, SLOPE = { flat: 0, arc: Math.PI, dive: Math.PI / 2, rise: Math.PI / 2, wave: Math.PI * 2 };
  const yOf = (r, w) => r.y + (w && w.d || 0), headY = r => yOf(r, r.w[0]), tailY = r => r.y + (r.tail || 0);   // how far a fish, the first and the last one are from the ground or the surface
  const tall = g => g.under ? WATER.high : 1;
  // SEA.from = the first level under water; from there on land and sea take turns. 0 = no sea at all: every boss leads on to the next level on land.
  //   There are no gaps to fall through before the level that leads down, so nothing drops him into the water by accident.
  const SEA = { from: 0 };
  const trip = g => g.under !== g.home, wet = (g, l) => !!(g.on.deep && g.on.boss && g.on.sea && SEA.from) && l >= SEA.from && (l - SEA.from) % 2 === 0, dry = g => g.on.deep && (!SEA.from || g.gen < SEA.from - 1 || (g.gen === SEA.from - 1 && !!(g.seed || !g.seen.deep)));
  const FLIPS = { off: .3 }, FOE = { chance: [.15, .85], first: 5, rows: 40, room: [78, 84], pit: 26 };
  const LADDER = [200, 400, 800, 1000, 2000, 4000, 8000];
  const full = (dh, v0 = T.leap) => { const d = v0 * v0 - 2 * T.g * dh; return d < 0 ? 0 : (v0 + Math.sqrt(d)) / T.g; };
  const tapH = T.leap * T.leap / 2 / T.gCut, tapT = T.leap / T.gCut;
  const least = dh => dh > tapH - 6 ? 0 : tapT + Math.sqrt(2 * (tapH - dh) / T.g); // time in the air for the shortest tap

  // Steering, -1 to 1, to the speed it adds or takes away.
  const steerOf = s => { const a = Math.max(0, Math.abs(s) - T.dead) / (1 - T.dead); return s > 0 ? T.more * a : -T.less * a; };
  const clamp = s => Math.max(-1, Math.min(1, s));

  // Turn a slide into a jump. Continuous: no fixed set of jumps. dx, dy in screen px (dy up is negative).
  function aimOf(dx, dy) {
    dy = Math.min(0, dy); const d = Math.hypot(dx, dy), w = Math.max(0, Math.min(1, (d - T.slideMin) / (T.slideFull - T.slideMin)));
    if (!w) return { w: 0, far: 1, high: 1 };
    const co = dx / d, si = -dy / d, A = T.aim, e = co >= 0 ? A.fwd : A.back, c2 = Math.abs(co);
    const far = A.up.far + (e.far - A.up.far) * c2, high = e.high + (A.up.high - e.high) * si;
    return { w, far: 1 + (far - 1) * w, high: 1 + (high - 1) * w, a: Math.atan2(si, co) };
  }

  // The daily course. Every row draws its chances from its own place in the day's numbers, counted from the last gate.
  // So each level is the same road for everyone, however early or late they reach its gate.
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hash = (...a) => { let h = 2166136261; for (const c of a.join(':')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const seedOf = day => hash('top pop', day) || 1;                          // day = '2026-12-31'
  const rowRnd = g => g.seed ? rng(hash(g.seed, g.gen, g.k)) : g.rnd;
  const newLevel = g => { g.k = 0; g.gusts = g.seed ? rng(hash(g.seed, g.gen, 'wind')) : null; };

  function make(rnd) {
    const g = { T, rnd: rnd || Math.random, best: 0, bestChain: 0, runs: 0, last: 0, lastChain: 0, events: [], seed: 0, hero: '', mini: '', rush: false, curve: '', slow: 1, on: { speed: false, air: true, road: true, prize: true, fever: true, boss: true, sea: true, rocket: true, leap: true, chain: false, guide: false, flip: false, fast: false, last: false, share: false, deep: false, open: false, craft: false, sky: false }, learned: 0, seen: {}, near: '', ready: false, mode: 'rest', restT: 9, t: 0, from: 1, view: 240 };
    reset(g); return g;
  }
  const wetFrom = g => { for (let l = g.from || 1; l < LEVELS.length; l++) if (wet(g, l)) return l; return SEA.from || g.from || 1; };   // to try the sea: the next level that lies under water
  function reset(g) {
    // level = where he is, gen = the level the road ahead is being laid for. from > 1 starts a practice run further on.
    use(g); const from = g.on.deep && (g.near === 'sea' || g.near === 'up') ? wetFrom(g) : g.from || 1, v0 = LEVELS[from - 1].v;
    Object.assign(g, { level: from, gen: from, gates: [], wait: null, wind: 0, gust: 0, gustT: 0, calm: 3, x: 0, y: 0, vy: 0, v: v0, hv: v0, aim: aimOf(0, 0), sl: [0, 0], shape: 0, v0: 0, aimed: false, base: v0, off: 0, s: 0, tx: 0, ax: 0, key: 0, air: g.on.air ? 1 : 0, ground: true, held: false, cut: false, phi: 0, spin: 2, score: from > 1 && !g.on.craft ? GATES[from - 2] : 0, chain: 0, top: 0, lives: 0, segs: [], rows: [], n: 0, buf: 0, popT: 9, airT: 0, offT: 0, safe: 0, jumps: 0, daze: null, wall: false, nextX: 0, col: 0, popped: 0,
      hi: null, decks: [], hrows: [], hiWait: g.mini ? MINI.road[0] : HITS.road.first, deck: null, up: false, spare: 0, purse: 0, streak: 0, fever: false, cool: 0, met: -1, paid: 0, coins: [], got: 0, road: null,
      base0: from > 1 ? GATES[from - 2] : 0, extra: 0, mid: null, boss: null, charge: false, drill: null, beaten: 0,
      under: false, home: false, dived: false, falls: 0, out: false, deep: 0, past: null, bore: null, rise: false, hole: null, lockT: 0, nearRun: g.near, big: 0, push: 0, roll: 0, stride: 0, missed: false, stuck: 0, came: 0,
      fresh: false, hang: 0, rocket: g.on.rocket && g.ready, power: 0, slam: null, shock: null, track: [], lines: [], plans: [], under2: 0, foes: [], bought: 0, flips: 0, since: 0, step: 0, build: 0, edge: false, ripe: false, carry: 1, hopT: 0, hover: 0, float: 0, cook: 0, toss: 0, pan: [], borne: false, next: null, pace: 0, rate: g.slow * (g.curve === 'gentle' ? 1 + (g.brisk ?? CRAFT.start) : 1), mark: null, lit: 0, owe: false, runHits: 0, pop0: 0, tapT: -9, tide: 1, times: 1, surge: 0, fastest: 1, waves: 0, owed: false, minis: [], birds: [], birdN: 0, birdWait: 0, loft: 0, miniN: 0, miniB: 0, miniWait: 0, ...(is(g, 'captain') && { calm: POWER.captain.first }) });
    newLevel(g);
    // The opening: flat ground, a ledge, eight in a row, then down again.
    const e = 135;
    if (g.near === 'streak') Object.assign(g, { chain: 50, top: 50, times: 1.6, y: T.ledge + 480, ground: false, aimed: true, x: e + 130, birdWait: 1, n: 0 });   // to try the heights at once: he falls on to the first group with a streak of 50. Such a run is not recorded
    g.segs.push({ a: -200, b: e, y: 0 });
    g.segs.push({ a: e, b: e + 172 + 45 + 57 + (8 + more(g)) * T.gap + 26, y: T.ledge });
    if (g.on.craft) { g.segs[1].b = e + 290; addRow(g, e + 225, CRAFT.open[0][0], T.ledge, []); } else addRow(g, e + 172 + 45 + 57, 8 + more(g), T.ledge, []);
    // a run that starts close to one of the experiments, for testing
    if (wet(g, from)) { Object.assign(g, { segs: [], rows: [], n: 5, nextX: 0 }); cross(g, 'start'); if (g.near === 'up') { const p = g.rows[0]; g.rows.length = 1; g.segs.length = 1; g.minis = []; g.foes = []; g.hi = null; g.decks = []; g.hrows = []; dropLines(g, () => true); g.n = p.id + 1; runUp(g, p); } }
    else if (g.near === 'sea') g.nextX = 1e9;                                       // after the first row there is nothing but sea
    if (g.near === 'boss') runUp(g, g.rows[0]);
    if (g.near === 'streak') { const w = g.rows[0].w[0], t = fall(g, g.y - g.rows[0].y, 0, DIVE.one); g.mark = { x: w.x - 1, b: g.rows[0].y }; g.jumps = 1; g.x = w.x - 1 - g.v * t; g.segs[0].b = g.segs[1].a = g.x - 60; }
    while (g.nextX < 900) grow(g);
    while (g.plans.length) plot(g, 1e5);
  }
  const wide = r => r.big ? r.big[r.big.length - 1].x : (r.n - 1) * T.gap;   // from the first head to the last
  const drift = wake => wake * T.walk / (T.run + T.walk);
  function addRow(g, x, n, y, iron) {
    const r = { x0: x, n, y, wake: g.n ? 130 : 250, on: false, dir: -1, col: g.col++ % 4, id: g.n, w: [] };
    for (let i = 0; i < n; i++) r.w.push({ x: x + i * T.gap, j: i, k: iron.includes(i) ? 'u' : 'f', ph: i * 0.35, ...(i >= n - more(g) && { queen: true }) });
    g.rows.push(r); g.n++;
    r.contact = x - drift(r.wake); r.lastContact = r.contact + (n - 1) * T.gap * T.run / (T.run + T.walk); g.nextX = x + n * T.gap;
    if (g.on.open || g.on.craft) { r.still = true; r.contact = x; r.lastContact = x + (n - 1) * T.gap; }   // these rows are long, so they march on the spot: a row that walks and turns round under him would end somewhere else than it was laid for
    return r;
  }
  // A long row marches on the spot, so that its beat is exact. cut = the ones that are missing.
  function addBig(g, x, y, big, cut = []) {
    const w = big.map((b, i) => ({ x: x + b.x, k: 'f', ph: i * .35, i, j: i, ...(g.under && { d: SHOAL.big * (1 - Math.cos(2 * Math.PI * Math.round(big.length / SHOAL.turns) * i / (big.length - 1))) / 2 }), c: g.under ? (i >> 3) % 3 : (i >> 3) % 4 })).filter(w => !cut.includes(w.i));
    const r = { x0: x, n: w.length, y, wake: 130, on: false, dir: -1, col: g.col++ % 4, id: g.n, big, w, hit: 0 };
    if (g.under) lean(r); g.rows.push(r); g.n++; r.contact = x; r.lastContact = x + wide(r); g.nextX = r.lastContact + T.gap; return r;
  }
  const holes = (g, k, usual) => { const u = tight(g), n = HARD.hole.filter(h => u >= h).length; return n ? HOLES[k][n] : usual; };
  function longRow(g, p, big, cut) {
    const dh = p.y > 0 && g.n < 2 ? -T.ledge : 0, y = p.y + dh, x = p.lastContact + full(dh + (p.y - tailY(p)) / tall(g)) * LEVELS[g.gen - 1].v * .8;
    g.segs[g.segs.length - 1].b = x - 62; g.segs.push({ a: x - 62, b: x + big[big.length - 1].x + 45, y }); const r = addBig(g, x, y, big, cut); guide(g, p, r, 'giant'); return r;
  }
  // The march (sky). The fish live on a clock of their own: `pace` for every real second, whatever speed he has, as in the first versions of the game.
  //   While his streak lasts the plan is kept: a group sets off so that it gets to its place as he does (r.off = how far it still has to go), and the gaps are the ones that were laid. Not so once he has missed, or stands at a wall: then they walk on, over every step of the ground, past him, and the next ones come after them.
  //   lead = the longest way before they meet. brink = a group about to drop on him at a wall first gives him so long. stuck = seconds at a wall that count as a miss. near = how close behind the edge of the picture the next group waits.
  const MARCH = { pace: 35, lead: 56, brink: 1.1, stuck: .25, near: 70, drop: 700, hop: 170 };
  const marches = r => r.still && !r.part && !r.plain && !r.gift && !r.big;
  const shift = (r, d) => { r.x0 += d; r.contact += d; r.lastContact += d; for (const w of r.w) w.x += d; };
  function parade(g, dt) {
    if (!high(g) || trip(g) || g.dream) return; const real = dt / (g.rate * g.tide), P = MARCH.pace * real, end = g.x + g.view; g.stuck = g.wall && (g.stuck || g.vy >= 0) ? g.stuck + real : 0;
    if (!g.chain && (g.stuck > MARCH.stuck || g.rows.some(r => marches(r) && r.w.length && r.x0 + wide(r) < g.x - 30))) g.missed = true;
    const loose = !g.chain && g.missed, met = g.rows.find(r => r.id === g.met); let again = false;
    for (const r of g.rows) {
      if (!r.w.length || !r.still || r.ice) continue; const first = r.w[0].x, last = r.w[r.w.length - 1].x, behind = last < g.x - 24;
      if (r.off == null) { const s = segAt(g, r.x0 + wide(r)); r.off = s ? Math.max(0, Math.min(MARCH.lead, s.b - r.x0 - wide(r) * 1.1 - 8)) : 0; r.go = false; }
      if (marches(r) && (behind || loose) && first < end + MARCH.near + 10) {
        if (r.off) { shift(r, r.off); r.off = 0; } const s = segAt(g, r.w[0].x), stop = x => x < r.w[0].x && r.w[0].x - x < 40;
        const held = (g.stuck && g.stuck < MARCH.brink && s && r.w[0].x > g.x && r.w[0].x - P < s.a + 7 && s.y > g.y + 5) || g.minis.some(m => m.st === 'wait' && stop(m.x + m.r - 12)) || (g.boss && g.boss.st === 'wait' && stop(g.boss.x + g.boss.r - 12));
        if (!held) { shift(r, -P); r.free = (r.free || 0) + P; g.came = (g.came || 0) + P; } if (r.free > 10 && !r.bare) { r.bare = true; loosen(g, L => L.q === r.id || L.p === r.id); }
      } else if (r.free && !behind && r !== met) { // his streak runs again: from here on they meet him a little nearer than they are
        r.free = 0; again = true; const s = segAt(g, r.w[0].x), eta = (first - g.x) / (g.v * g.rate), aimed = g.mark && Math.abs(g.mark.x - first) < 30;
        if (!aimed && s && s === segAt(g, last)) { const d = Math.max(0, Math.min(MARCH.lead, MARCH.pace * eta, first - s.a - 14)); shift(r, -d); r.off = d; r.go = true; }
      }
      if (r.off) { const eta = (r.w[0].x - g.x) / (g.v * g.rate); if (eta < .04) r.off = 0; else { if (!r.go && r.off >= MARCH.pace * eta) r.go = true; if (r.go) r.off = Math.max(0, r.off - real * Math.max(MARCH.pace * .6, Math.min(MARCH.pace * 3, r.off / eta))); } }
      level(g, r, real);
    }
    if (again && met) refill(g); if (loose && g.came > 16) { g.came = 0; closeUp(g); refill(g); }
  }
  // The coins between two groups. In the picture a coin stays where it is. Those that are still outside it are laid again as soon as the gap has changed, so the line always fits. g.sight = from him to the right edge of the picture, as it is drawn now.
  const sight = g => g.x + (g.sight || g.view * .75);
  function loosen(g, f) { const out = g.lines.filter(f), at = sight(g); if (!out.length) return; g.lines = g.lines.filter(L => !out.includes(L)); g.plans = g.plans.filter(P => !out.includes(P.L)); g.coins = g.coins.filter(c => c.x <= at || !out.includes(c.L)); }
  const late = (g, r) => { for (const L of g.lines) if (L.q === r.id) L.late = true; };   // a line laid again: only its coins outside the picture
  function refill(g) {
    for (let i = 1; i < g.rows.length; i++) { const p = g.rows[i - 1], q = g.rows[i]; if (!(p.bare || q.bare) || !p.w.length || q.x0 < sight(g) || g.birds.some(b => b.q === q.id && b.st === 'wait')) continue; loosen(g, L => L.p === p.id || L.q === q.id); guide(g, p, q, false, undefined, Math.max(1, g.chain)); late(g, q); }
    for (const r of g.rows) r.bare = false;
  }
  // Every fish stands on the ground that is under it: off a step it drops, up a step it hops.
  function level(g, r, real) {
    if (!r.free && !r.uneven) return; const s0 = segAt(g, r.w[0].x); if (s0 && s0.y !== r.y) { for (const w of r.w) w.d = yOf(r, w) - s0.y; r.y = s0.y; } r.uneven = false;
    for (const w of r.w) { const s = segAt(g, w.x - 3), to = s ? s.y - r.y : w.d || 0, d = w.d || 0; if (d > to) { w.fall = (w.fall || 0) + MARCH.drop * real; w.d = Math.max(to, d - w.fall * real); } else { w.fall = 0; w.d = Math.min(to, d + MARCH.hop * real); } if (w.d) r.uneven = true; else w.d = 0; }
  }
  // The road that is still out of sight comes closer as well, or he would wait for a long time at a wall: its first group is laid again just behind the edge of the picture.
  function closeUp(g) {
    if (g.wait || g.boss) return; const end = g.x + g.view, k = g.rows.findIndex(r => r.x0 - 62 > end); if (k < 1) return; const p = g.rows[k - 1], q = g.rows[k]; if (g.rows.slice(k - 1).some(r => r.part || r.big || r.gift || r.school && r.kind !== 'sky')) return;
    const X = Math.max(p.lastContact + LEAPT * LEVELS[g.gen - 1].v * .7, end + MARCH.near); if (q.x0 - X < 24) return; const y = unseen(g, p, end), r = crowd(g, p, Math.min(3, q.n), X - p.lastContact, y, 'near'); g.birdWait = Math.max(1, g.birdWait); guide(g, p, r, false, undefined, 1); late(g, r); while (g.nextX < far(g)) grow(g);
  }
  // Takes away all of the road behind p that is out of sight, and says how high the last piece of ground is.
  function unseen(g, p, end) {
    g.rows.length = g.rows.indexOf(p) + 1; g.birds = g.birds.filter(b => b.q <= p.id || b.st === 'gone'); g.minis = g.minis.filter(m => m.q <= p.id); g.segs.length = Math.max(g.segs.findIndex(s => p.x0 >= s.a && p.x0 < s.b), g.segs.reduce((n, s, i) => s.a <= end ? i : n, 0)) + 1; g.n = p.id + 1; loosen(g, L => L.end > end || (typeof L.q === 'number' && L.q > p.id)); return g.segs[g.segs.length - 1].y;
  }
  // ---- craft: the road of small groups. A plain leap, in seconds: how long he is in the air from one head to another at the same height.
  const LEAPT = flight(T.head, -T.leap, DIVE.one);
  { free = true; let a = 1, b = 1.5; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (flight(T.head, -T.leap * m, DIVE.one) < LEAPT) a = m; else b = m; } SKY.base = b; free = false; }
  // free (g.on.free, on top of sky): his own jump. Without it a good tap is led onto the next group, however near or far it stands. With it a leap goes as far as a leap goes, and the help that is left gets smaller as the streak grows.
  //   help = [streak, share]: how far off a group may be, in shares of his leap, and he is still led onto it: from the first pops, where nearly everything is, to long streaks, where he has to steer, leap early or late, or use the second jump. more = that help, times this, for the second jump. kind = never less than this for a bird, and on the schools before the boss. Led to the group that lies nearest to where he would come down, so he can also leap over one.
  //   near, wide = gaps at a long streak, in leaps: further from 1 than in SKY, so that not every leap is the same. coins = from this streak on the coins show only the way up.
  const FREE = { help: [[0, .5], [5, .32], [12, .17], [30, .11], [80, .08], [200, .06]], more: 2.2, kind: .22, near: [.78, .1], wide: [1.06, .16], coins: [25, .45] };
  const freed = g => high(g) && g.on.free && !g.dream && !trip(g);
  function helpOf(c) { const H = FREE.help; for (let i = 1; i < H.length; i++) if (c < H[i][0]) { const [a, u] = H[i - 1], [b, v] = H[i]; return u + (v - u) * (c - a) / (b - a); } return H[H.length - 1][1]; }
  function ownJump(g, v0, carry, pl, air) {
    let best = null; const put = (x, b, what) => { if (x < g.x + 24 || b > g.y + v0 * v0 / 2 / T.g - T.head - 2) return; const t = flight(g.y - b, -v0, pl), k = (x - g.x) / (g.v * t), off = Math.abs(k / carry - 1); if (off <= Math.max(helpOf(g.chain) * (air ? FREE.more : 1), what === 'bird' || g.boss ? FREE.kind : 0) && (!best || off < best.off)) best = { x, b, what, k, off }; };
    for (const r of g.rows) { const w = r.w[0]; if (w && r.id !== g.met) put(w.x - 1, yOf(r, w), 'row'); } for (const b of g.birds) if (b.st === 'wait' && b.id !== g.met) put(b.x - 1, b.y, 'bird');
    return best;
  }
  const leapt = (g, c, loft = 0) => high(g) ? flight(T.head, -T.leap * lift(g, c, loft), DIVE.one) : LEAPT;
  const due = g => g.chain + g.rows.reduce((n, r) => n + r.w.reduce((n, w) => n + (w.x > g.x), 0), 0);   // the streak he will have at the end of the road laid so far, if he keeps it
  function crowd(g, p, n, D, y, kind) {
    const X = p.lastContact + D, start = Math.max(p.x0 + wide(p) + 12, X - (y > p.y ? 44 : 62)); g.segs[g.segs.length - 1].b = start; g.segs.push({ a: start, b: X + n * T.gap + 26, y });
    const r = addRow(g, X, n, y, []); r.kind = kind; r.school = n >= 8; return r;
  }
  function craftRow(g) {
    g.k++; const r = rowRnd(g), n = g.n, p = g.rows[g.rows.length - 1], l = g.gen, v = LEVELS[l - 1].v, u = tight(g), ec = due(g), lp = leapt(g, ec) * v, O = l === 1 && !g.nearRun && !g.owe ? CRAFT.open[n] : null, a = r(), b = r(), c = r(), d = r();
    const wideShare = Math.min(.6, .04 + .5 * u + .03 * (l - 1)), nearShare = Math.max(.15, .72 - .55 * u - .05 * (l - 1)); let school = g.owe || (O && O[0] === 8), kind = O ? O[1] : p.gift ? 'near' : p.school ? 'wide' : a < nearShare ? 'near' : a < 1 - wideShare ? 'mid' : 'wide'; if (school && kind === 'wide') kind = 'mid';
    let dh = O ? O[2] : kind === 'wide' ? [-36, -24, 0, 0][Math.floor(c * 4)] : [-48, -24, 0, 0, 24, kind === 'mid' ? 36 : 24][Math.floor(c * 6)]; if (p.y + dh > 120) dh = -T.ledge; if (p.y + dh < 0) dh = -p.y;
    const size = school ? 8 : O ? O[0] : d < .28 ? 1 : d < .68 ? 2 : 3; g.owe = false;
    let m = null; if (g.mini && !O && !school && !p.school && !p.gift && n >= CRAFT.first && g.miniWait-- <= 0) { g.miniWait = CRAFT.mini[0] + Math.floor(r() * CRAFT.mini[1]); m = true; dh = 0; }
    if (high(g) && O && O[0] === 8) return flock(g, p, ec, r);   // in the first minute the first bird stands before the first eight
    if (high(g) && !O && !m && !school && !p.school && !p.gift && (n >= SKY.first || g.nearRun === 'streak') && g.birdWait-- <= 0) { g.birdWait = SKY.rest[0] + Math.floor(r() * SKY.rest[1]); return flock(g, p, ec, r); }
    const fl = g.on.free && high(g) ? (ec > 2 ? 1 : 0) : flow(g, ec), [lo, more1] = CRAFT[kind].map((a, i) => a + ((g.on.free && FREE[kind] || SKY.flow[kind])[i] - a) * fl), D = m ? lp * 1.72 : lp * (lo + b * more1 + (kind === 'wide' ? .1 : .03) * u), q = crowd(g, p, size + (is(g, 'queen') ? 1 : 0), D, p.y + dh, m ? 'target' : kind);
    if (m) { g.minis.push(m = { id: 'm' + q.id, q: q.id, x: p.lastContact + lp * .84, y: q.y, r: MINI.r, st: 'wait', t: 0 }); g.miniN++; }
    guide(g, p, q, m ? 'target' : false, m || undefined, ec);
  }
  // A flight of birds: each one higher than the last, each in reach of a perfect leap from the one before, and under the long fall eight fish for every bird: the higher the fall, the longer the row.
  function flock(g, p, ec, r) {
    const v = LEVELS[g.gen - 1].v, k = 1 + SKY.more.filter(n => ec >= n).length, pl = DIVE.one; let x = p.lastContact, y = p.y, last = null; const made = [], id = g.n;
    for (let i = 0; i < k; i++) { const v0 = T.leap * lift(g, ec, i), up = v0 * v0 / 2 / T.g * SKY.at; x += v * flight(T.head - up, -v0, pl) * (SKY.leg[0] + r() * (SKY.leg[1] - SKY.leg[0])); y += up; made.push(last = { id: 'b' + id + '.' + i, q: id, i, of: k, x, y, st: 'wait', t: 0 }); }
    const D = x - p.lastContact + v * flight(T.head + y - p.y, -T.leap * lift(g, ec, k), pl) * SKY.down, q = crowd(g, p, 8 * k + (is(g, 'queen') ? 1 : 0), D, p.y, 'sky'); g.birds.push(...made); g.birdN++;
    let from = p; for (const b of [...made, q]) { guide(g, from, b, false, undefined, ec); from = b; }
  }
  // The streak is over: birds he can't reach any more fly off, and the road that is still out of sight, laid for a hero who leaps higher, is laid again for this one. So he never runs along an empty road for long.
  function lower(g, n) {
    if (!high(g) || g.mode !== 'run') return; for (const b of g.birds) if (b.st === 'wait' && (b.of > 1 || b.x < g.x)) { b.st = 'gone'; b.t = 0; for (const L of g.lines.filter(L => L.q === b.id || L.p === b.id)) fade(g, L); }
    if (g.wait || g.boss) return; const end = g.x + g.view, k = g.rows.findIndex(r => r.x0 - 62 > end); if (k < 1 || (n < 10 && g.rows[k].kind !== 'sky')) return;
    const p = g.rows[k - 1], ground = unseen(g, p, end);
    const v = LEVELS[g.gen - 1].v, q = crowd(g, p, 2, Math.max(LEAPT * v * (g.on.free ? .8 : .68), end + 66 - p.lastContact), ground, 'near'); g.birdWait = Math.max(1, g.birdWait); guide(g, p, q, false, undefined, 1); late(g, q); while (g.nextX < far(g)) grow(g);
  }
  const far = g => g.x + (high(g) ? Math.max(700, g.view * 1.7) : 700);
  // Schools in a row, each a leap from the one before. Nothing carries him from one to the next but his own tap.
  function schools(g, p, k) { const v = LEVELS[g.gen - 1].v; let r; for (let i = 0; i < k; i++) { r = crowd(g, p, 8, LEAPT * v * (i ? .88 : .74), p.y, 'mid'); r.part = r.plain = true; p = r; } return r; }
  // Enough perfect leaps (CRAFT.lit): the road ahead is laid again behind the first group out of sight, with a school in it.
  function callSchool(g) { if (g.wait || g.boss || g.lit < CRAFT.lit || g.rows.some(r => r.school && r.w.length && r.x0 > g.x)) return; const p = relay(g); trim(g, p); g.nextX = p.x0 + wide(p) + T.gap; g.owe = true; g.lit = 0; craftRow(g); g.events.push({ k: 'called' }); }
  // What lies ahead to land on: the next group, a mini boss, or the boss when he leaps off the last school. b = the height his feet are measured from.
  function ahead1(g, from, min, up = g.vy < 0 ? g.vy * g.vy / 2 / T.g : 0) {
    let o = null; const put = (x, b, what, walk = 0, m = min) => { if (x > g.x + m && (!o || x < o.x)) o = { x, b, what, walk }; };
    for (const r of g.rows) { const go = high(g) && marches(r) && !g.chain && g.missed ? MARCH.pace / (g.rate * g.tide) : 0, off = go && r.off || 0, w = r.w.find(w => w.x + off > g.x + (go ? 8 + go * LEAPT * .8 : min)); if (w && (r.id !== g.met || from !== 'head')) put(w.x + off - 1, yOf(r, w), r.plain ? 'plain' : 'row', go, go ? 8 : min); }
    for (const b of g.birds) if (b.st === 'wait' && b.y + T.head + 10 < g.y + up) put(b.x - 1, b.y, 'bird');
    for (const m of g.minis) if (m.st === 'wait') put(m.x, m.y + 2 * m.r - 6 - T.head, 'mini');
    if (g.boss && g.boss.st === 'wait' && !g.boss.hits && from === 'head') put(g.boss.x, rings(g.boss.y, g.boss.r) - T.head, 'boss'); return o;
  }
  // How good was the tap? Before the last fish of a group it is early, except on a school whose big leap is ready (69%).
  function judge(g) {
    const r = g.rows.find(r => r.id === g.met), W = CRAFT.win, more = r && after(r, g.x), off = g.popT > 0 ? g.popT / g.rate : (g.tapT - g.t) / g.rate;
    if (more) return r.school && g.ripe ? 'ripe' : 'early'; return off < -W.before ? 'early' : off <= W.after ? 'perfect' : 'late';
  }
  function hopTo(g, from) {
    const head = from === 'head', air = from === 'air', r = head && g.rows.find(r => r.id === g.met), q = head ? judge(g) : '', Q = CRAFT[q === 'ripe' ? 'perfect' : q] || { high: 1, reach: 9 }, whole = q === 'perfect' && r && r.school && r.whole && !r.w.length, x0 = g.x, up0 = g.vy < 0 && g.jumps > 0;   // up0: tapped again while still going up. Only a second jump on the way down is a save that finds the next group; before that it is a plain hop, so hammering the screen leads nowhere
    if (!air) straight(g, head);
    g.big = 0; g.hopT = 0; g.float = 0; g.fresh = false; g.hang = 0; g.edge = g.ripe = false; g.jumps = air ? Math.min(2, g.jumps + 1) : 1;
    const sky = high(g), L = lift(g); let top = (head ? T.leap * 1.1 : air ? T.air : T.jump) * L, low = (head ? T.leap * (sky ? SKY.low : .6) : air ? T.air : T.jump * .62) * L; const pl = pull(g), time = v0 => flight(g.y - aim.b, -v0, pl), plain = head ? T.leap * (q === 'early' ? CRAFT.early.high : q === 'late' ? CRAFT.late.high : 1.04) * L : top; let aim = air && up0 ? null : ahead1(g, from, air ? 14 : 24, top * top / 2 / T.g), v0 = plain, mark = null, carry = q === 'late' ? .8 : 1;
    if (aim) { if (aim.walk) aim.x -= aim.walk * time(Math.max(low, top * .8)); const d = aim.x - g.x, need = Math.sqrt(Math.max(0, 2 * T.g * (aim.b + T.head + 12 - g.y))); if (sky && head && (aim.what === 'plain' || aim.what === 'boss')) low = T.leap * .6;   // before the boss he leaps as high as it takes, like everywhere without the heights
      const far = (sky && head && (g.loft || aim.what === 'bird') ? time(T.leap * L) : leapt(g, g.chain)) * g.v * (Q.reach + (SKY.flow[q] || 0) * flow(g));
      // as high as it takes to get there at full speed, and no higher
      let lo = Math.min(top, Math.max(low, need)), hi = top; if (time(lo) * g.v * 1.06 < d) for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (time(m) * g.v * 1.06 < d) lo = m; else hi = m; } v0 = (time(hi) * g.v * 1.06 < d ? hi : (lo + hi) / 2) * (head ? Math.max(Q.high, Math.min(1, need / lo)) : 1);
      const to = Math.min(d, far), t = time(v0), k = to / (g.v * t); if (k <= (head ? T.fwd : 1.36)) { mark = { x: g.x + to, b: aim.b, what: aim.what }; carry = k; } else v0 = plain; }
    if (freed(g) && g.chain && (head || (air && !up0)) && (!aim || aim.what === 'row' || aim.what === 'bird')) { v0 = plain; carry = q === 'late' ? .94 : 1; const M = ownJump(g, v0, carry, pl, air); mark = M && M.k <= T.fwd ? { x: M.x, b: M.b, what: M.what } : null; if (mark) carry = M.k; }
    g.v0 = v0; g.vy = -v0; g.carry = carry; g.mark = mark; g.plain = plain; g.ground = false; g.buf = 0; g.popT = 9; g.offT = 9; g.next = null; g.aimed = true;
    if (head && !sky && q !== 'perfect' && q !== 'ripe') g.times = 1 + (g.times - 1) * CRAFT.keep;
    g.events.push({ k: 'jump', off: head, air, x: g.x, y: g.y, n: g.chain, ...(head && { q, lit: q === 'perfect' ? Math.min(CRAFT.lit, g.lit + 1) : g.lit }) });
    if (q === 'perfect') { g.lit = whole ? 1 : g.lit + 1; if (whole) g.events.push({ k: 'eight', n: g.chain, x: x0, y: g.y }); callSchool(g); }
    if (air) { if (g.air) g.air = 0; else g.spare--; return; } g.shape = T.aimFor * g.rate; bend(g); if (!g.held) g.shape = 0;
  }
  // Until he lands, the leap keeps its word: he goes across as fast as it takes. A slide or a hard turn of the thumb takes over.
  function keepMark(g) {
    const M = g.mark; if (Math.abs(g.s) > .4 || g.slam || (g.y < M.b + T.head - 3 && (g.vy > 0 || !high(g)))) { g.mark = null; g.base = g.hv; g.carry = 1; return; }
    const t = flight(g.y - M.b, g.vy, pull(g)); g.hv = Math.max(g.v * T.slow, Math.min(g.v * T.fwd, (M.x - g.x) / Math.max(.03, t))) / (g.vy > 0 && is(g, 'comet') ? POWER.comet.fast : 1); g.base = g.hv; g.off = 0;
  }
  // Two jumps in one flight at most: the first, and one in the air that any touch gives back (a head, a mini boss, the ground). Nothing is stored.
  // Coins fill an extra life, and nothing else gives one. `most` in hand; then the last coin waits until one is used.
  function purse(g) { g.purse = Math.min(g.purse + 1, CRAFT.coins); fill(g); }
  function fill(g) { if (g.purse < CRAFT.coins || g.lives >= CRAFT.most) return; g.purse = 0; g.lives++; g.events.push({ k: 'fill', n: g.lives, x: g.x, y: g.y }); }
  // What a pop is worth: its place in the chain. The first 1, the tenth 10. The ground starts it at 1 again.
  const worth = (g, pts) => g.on.craft ? g.chain : pts;
  // The end of a level: the giant row, the boss, the gate behind him. What comes after the gate is laid when it is known how he gets past the boss.
  function runUp(g, p) {
    const B = FLIP.boss; if (g.on.craft) { g.runHits = 0; g.lit = 0; g.owe = false; } const r = g.on.craft ? schools(g, p, CRAFT.run) : longRow(g, p, RUN, holes(g, 'run', B.cut[Math.min(g.level, B.cut.length) - 1])), v = LEVELS[g.gen - 1].v, up = T.leap * (g.on.last ? EDGE.edge : 1);
    const x = r.lastContact + v * (g.on.last ? EDGE.carry : 1) * fall(g, T.head * 2 - rings(0, B.r), -up, g.on.fast && !g.under ? DIVE.one : 1);   // a plain leap from the last fish comes down on him
    g.boss = { x, y: r.y, r: B.r, row: r, st: 'wait', t: 9, hits: 0 }; g.segs[g.segs.length - 1].b = x + 1800; g.nextX = 1e9;
    const G = { x: x + 600, y: r.y, to: g.level + 1, at: 0, shut: true, side: wet(g, g.level + 1) !== g.home }; if (!G.side) g.gates.push(G); g.wait = G; g.events.push({ k: 'near', to: g.level + 1 });
  }
  // Four kinds of gap: a plain jump, a long one (steer forward), a close one or a high step (hold back), and a wide one that takes the second jump.
  // And the stretch with the gate in it: always a plain jump over solid, level ground, with eight in a row behind it.
  const lean = r => r.w.forEach((w, i) => { const a = r.w[Math.max(0, i - 1)], b = r.w[Math.min(r.w.length - 1, i + 1)]; w.a = b.x > a.x ? (b.d - a.d) / (b.x - a.x) : 0; });   // which way each fish leans, only for the picture
  // Under water: the next shoal. The gaps are the ones of the land, measured from the last fish to the first, however deep they swim.
  function shoal(g, contact, len, shape, most = SHOAL.most) {
    const x = contact + drift(130), r = addRow(g, x, len + more(g), 0, []), n = r.n - 1, H = shape === 'flat' ? 0 : Math.min(most, SHOAL.steep * n / SLOPE[shape]); r.wake = 130; r.shape = shape; r.col = (g.n + g.level) % 3;   // the green ones stay on land, green would drown in the blue
   
    for (const w of r.w) w.d = H * SHAPES[shape](w.j / n); r.tail = r.w[n].d; lean(r); r.contact = contact; r.lastContact = contact + n * T.gap * T.run / (T.run + T.walk); return r;
  }
  function school(g) {
    g.k++; const r = rowRnd(g), L = LEVELS[g.gen - 1], v = trip(g) ? g.v : L.v, p = g.rows[g.rows.length - 1], u = tight(g), [m1, m2] = L.mix, easy = trip(g) || p.big || p.gift, a = r(), b = r(), z = r();
    let kind = easy || a < m1 + .2 ? 'tap' : a < m1 + m2 + .2 ? 'far' : 'wide'; if (kind === 'tap' && !easy && (g.k * 7 % 10) / 10 < HARD.mix * u) kind = 'far'; if (g.on.speed && g.rush && kind !== 'tap' && (g.k * 7 % 10 + .5) / 10 < RUSH.near * g.pace) kind = 'tap';
    let shape = ['arc', 'wave', 'dive', 'arc', 'rise', 'flat'][Math.floor(b * 6)]; if (shape === p.shape && shape !== 'arc') shape = 'arc'; if (kind === 'wide' && shape === 'rise') shape = 'dive';
    let len = trip(g) ? FLIP.sea.len : SHOAL.len[0] + Math.floor(z * 3); if (g.on.speed) len = Math.round(len * (1 + (g.rate - 1) * .4)); if (shape === 'wave') len = Math.max(11, len); len = Math.min(SHOAL.len[1], len);
    const H = shape === 'rise' ? Math.min(SHOAL.most, 40) : SHOAL.most * (.7 + .3 * r()), d0 = shape === 'rise' ? Math.min(H, SHOAL.steep * (len + more(g) - 1) / SLOPE.rise) : 0, dh = (d0 - tailY(p)) / tall(g), s = r();
    const D = kind === 'tap' ? Math.max(least(dh) + .05, full(dh) * (.72 + s * .2 + HARD.tap * u)) : kind === 'far' ? full(dh) * (1.12 + s * .14 + HARD.far * u) : full(dh) * (LEAP.wide[0] + s * LEAP.wide[1] + HARD.wide * u);
    const q = shoal(g, p.lastContact + D * v, len, shape, H); q.kind = kind; if (shape === 'flat' && !easy && r() < L.iron) q.w[Math.floor(r() * (len - 4))].k = 'u';
    if (g.segs.length) g.segs[g.segs.length - 1].b = q.x0 + wide(q) + 400; if (!trip(g) || g.rows.length < 4) guide(g, p, q, trip(g) && 'sea'); return q;
  }
  function grow(g, gate) {
    if (g.under) return school(g); if (g.on.craft) return craftRow(g);
    g.k++; const r = rowRnd(g), n = g.n, p = g.rows[g.rows.length - 1], sg = g.segs[g.segs.length - 1], L = LEVELS[g.gen - 1], v = L.v, [m1, m2, m3] = L.mix;
    let kind = gate ? 'gate' : n < 2 ? 'tap' : n === 2 ? 'far' : n === 3 ? 'high' : n === 4 ? 'wide' : (k => k < m1 ? 'tap' : k < m1 + m2 ? 'far' : k < m1 + m2 + m3 ? 'high' : 'wide')(r());
    if (g.on.open && !gate) { if (n < 5) kind = n === 3 ? 'high' : 'tap'; else if (kind !== 'high') kind = 'tap'; }
    const u = tight(g); if (u && kind === 'tap' && !gate && n > 4 && (g.k * 7 % 10) / 10 < HARD.mix * u) kind = 'far';
    if (g.on.speed && g.rush && !gate && n > 4 && (kind === 'far' || kind === 'wide') && (g.k * 7 % 10 + .5) / 10 < RUSH.near * g.pace) kind = 'tap';   // at speed the waves come closer together
    if ((p.big || p.gift) && !gate) kind = 'tap';                              // after a long row, the boss or the sea: a plain leap
    let dh = gate ? 0 : n < 2 ? -T.ledge : kind === 'high' ? [36, 48, 60][Math.floor(r() * 3)] : [-48, -24, 0, 0, 24][Math.floor(r() * 5)];
    if (g.on.leap && kind === 'wide') dh = Math.min(0, dh);
    const link = g.seed && g.gates.length && p.kind === 'gate'; if (link) { dh = 48 - p.y; kind = dh >= 30 ? 'high' : 'tap'; }   // daily: the first row after a gate brings everyone to the same height
    // between the waves: a mini boss in this gap, or a blocker at the end of the row that is laid now
    let turn = ''; if (g.mini && !g.home && !gate && !link && n >= MINI.first && g.miniWait-- <= 0 && !p.big && !p.gift && !p.guard && (!g.hi || p.lastContact > g.hi.b)) { const m = g.seed ? rng(hash(g.seed, g.gen, g.k, 'mini')) : g.rnd; turn = g.mini === 'mixed' ? (g.miniN < MINI.late || (m() < .5 && g.miniB) ? 'target' : 'block') : g.mini; g.miniWait = MINI.rest + Math.floor(m() * 2); }
    const over = !!p.guard && !gate; if (turn === 'target') { kind = 'target'; dh = 0; } else if (over) { kind = 'over'; dh = 0; } else if (turn && kind === 'high') { kind = 'tap'; dh = 0; }
    let y = p.y + dh; if (y > 140) { kind = kind === 'high' ? 'tap' : kind; dh = -T.ledge; y = p.y + dh; } if (y < 0) { y = 0; dh = y - p.y; }
    const hi = g.hi, under = hi && p.lastContact + 60 < hi.b;                  // the low road stays low under the high one
    if (under && y > hi.y - HITS.road.up) { y = hi.y - HITS.road.up; dh = y - p.y; if (kind === 'high' && dh < 30) kind = 'tap'; }
    const lp = full(0) * v, spot = turn === 'target' ? MINI.spot[g.on.air ? Math.min(MINI.spot.length - 1, g.miniN) : 0] : 0;
    let D; if (gate) D = full(0) * v * 0.84; else if (spot) D = lp * (spot + MINI.on); else if (over) D = lp * .95; else if (kind === 'tap' || g.on.open) D = Math.max(least(dh) + 0.05, full(dh) * (n < 4 ? 0.80 + r() * 0.08 : 0.72 + r() * 0.20 + HARD.tap * u)) * v;
    else if (kind === 'far') D = full(dh, T.leap) * v * (1.12 + r() * 0.14 + HARD.far * u);
    else if (kind === 'wide') D = full(dh) * v * (g.on.leap ? LEAP.wide[0] + r() * LEAP.wide[1] + HARD.wide * u : 1.62 + r() * 0.16);
    else D = (g.on.leap ? v * LEAP.step : 74) + r() * 26;
    let len = gate ? 8 : n < 4 ? 6 + Math.floor(r() * 3) : L.len[0] + Math.floor(r() * (L.len[1] - L.len[0] + 1));
    if (g.on.leap && (kind === 'far' || kind === 'wide')) len = Math.max(len, LEAP.len);
    if (u && !gate) len = Math.max(kind === 'far' || kind === 'wide' ? LEAP.len : HARD.least, len - Math.round(HARD.len * u));
    if (g.on.speed && !gate) len = Math.max(Math.round(len * (1 + (g.rate - 1) * sp(g).len)), g.pace > (g.curve ? .25 : .5) ? sp(g).least : 0); if (g.on.speed && g.rush && !gate) len = Math.max(Math.min(len, RUSH.most), L.len[0]);
    if (g.on.open) { const [a, da, da3, b, db] = OPEN.len, u = speedAt(g, p.lastContact), lo = Math.round(a + da * (Math.min(PEAK, u) - 1) + da3 * Math.max(0, u - PEAK)), hi = Math.round(b + db * (u - 1)); len = lo + Math.floor(r() * (hi - lo + 1)); }
    if (turn || over) len = Math.max(6, len); if (turn === 'block') len = Math.min(7, len);
    const iron = []; if (!gate && !turn && !over && len >= 6 && r() < L.iron) iron.push(Math.floor(r() * (len - 4))); len += more(g);
    const X = p.lastContact + D + (g.on.open ? 0 : drift(130)), end = X + len * T.gap + 26, lastP = p.x0 + wide(p);
    const start = kind === 'high' ? Math.max(lastP + 12, X - 40) : X - 62;
    const land = Math.max(lastP + 14, p.lastContact + 95), pit = !gate && !spot && !over && n >= 5 && start - land > 14 && r() < L.pit && !dry(g) && !g.home && !g.on.open;
    if (!pit || (hi && land < hi.b + 220 && start > hi.b - 60)) sg.b = start; else sg.b = Math.max(land, start - 105);
    g.segs.push({ a: start, b: end, y });
    const row = addRow(g, X, len, y, iron); row.kind = kind; let m = null;
    if (spot) { g.minis.push(m = { id: 'm' + row.id, q: row.id, x: p.lastContact + lp * spot + (is(g, 'frost') ? (p.n - 1) * T.gap * T.walk / (T.run + T.walk) : 0), y, r: MINI.r, st: 'wait', t: 0 }); g.miniN++; }
    if (turn === 'block') { row.guard = true; row.gx = X + (len - 1) * T.gap + MINI.at; g.miniB++; row.lastContact -= MINI.short * T.gap * T.run / (T.run + T.walk); g.segs[g.segs.length - 1].b += 70; g.nextX += 70; }
    if (g.on.road && !gate && !turn && !over && (!hi || row.contact > hi.b) && --g.hiWait < 0) highRoad(g, row, v, r); if (!gate && !spot && !over) foe(g, lastP, row.contact); if (m) guide(g, p, row, 'target', m); else guide(g, p, row, over && 'block');
    if (gate) { const G = { x: p.lastContact + D * 0.5, y, to: g.gen, at: 0 }; g.gates.push(G); g.wait = G; }
  }
  // A high road over the low one, from the last head of row p. Every gap on it is a plain leap; between the decks there is only air.
  function highRoad(g, p, v, rnd) {
    const R = { ...HITS.road, len: HITS.road.len + more(g) }, y = p.y + R.up; let contact = p.lastContact + v, a = p.lastContact + 24, b = 0;
    for (let i = 0; i < R.rows; i++) {
      const x = contact + drift(130), d = { a: i ? x - 62 : a, b: b = x + (R.len - 1) * T.gap + 14, y };
      const r = { x0: x, n: R.len, y, wake: 130, on: false, dir: -1, col: g.col++ % 4, id: 'h' + p.id + '.' + i, high: true, seg: d, contact, w: [] };
      for (let j = 0; j < R.len; j++) r.w.push({ x: x + j * T.gap, k: 'f', ph: j * 0.35, ...(j >= R.len - more(g) && { queen: true }) });
      g.decks.push(d); g.hrows.push(r);
      contact += (R.len - 1) * T.gap * T.run / (T.run + T.walk) + full(0) * v * (0.74 + rnd() * 0.10);
      r.lastContact = r.contact + (R.len - 1) * T.gap * T.run / (T.run + T.walk); if (g.on.leap) b = d.b = Math.max(b, r.lastContact + v * 0.312 + LEAP.tail);
    }
    g.hi = { a, b, y }; g.hiWait = g.mini ? MINI.road[1] : R.rest; guide(g, p, g.hrows[0], 'high');
  }
  // The road ahead is laid again for a gate: the high one stops short of it, out of sight.
  function cutHigh(g, x) {
    dropLines(g, L => L.first === 'high' && g.hi && g.hi.b > x && L.end > x - 60); if (!g.hi) return; g.decks = g.decks.filter(d => d.a < x - 2); for (const d of g.decks) d.b = Math.min(d.b, x);
    g.hrows = g.hrows.filter(r => { if (!g.decks.includes(r.seg)) return false; r.w = r.w.filter(w => w.x < r.seg.b - 1); return r.w.length; });
    if (g.hi.a > x - 2) g.hi = null; else g.hi.b = Math.min(g.hi.b, x); g.hiWait = HITS.road.rest;
  }
  // The points for the next gate are in. Nothing on the screen may change, so the gate goes behind the first row that ends out of sight,
  // and the road from there on is laid again for the next level.
  function openGate(g) {
    const p = relay(g); g.gen = g.level + 1;
    newLevel(g); if (g.seed) { g.col = 0; g.hiWait = HITS.road.rest; }
    trim(g, p);
    grow(g, true); g.events.push({ k: 'near', to: g.gen });
  }
  function relay(g) {
    let j = -1; while (j < 0) { j = g.rows.findIndex(r => r.x0 + wide(r) + T.gap > g.x + g.view); if (j < 0) grow(g); }
    const p = g.rows[j]; g.rows.length = j + 1; g.birds = g.birds.filter(b => b.q <= p.id); if (p.guard) { p.guard = false; p.lastContact += MINI.short * T.gap * T.run / (T.run + T.walk); } g.minis = g.minis.filter(m => m.q <= p.id); g.segs.length = (high(g) ? Math.max(g.segs.findIndex(s => p.x0 >= s.a && p.x0 < s.b), g.segs.reduce((n, s, i) => s.a <= g.x + g.view ? i : n, 0)) : g.segs.findIndex(s => p.x0 >= s.a && p.x0 < s.b)) + 1; g.n = p.id + 1; g.foes = g.foes.filter(f => f.x < p.x0 + wide(p)); dropLines(g, L => (L.mini ? L.mini.q : L.q) > p.id || (L.first === 'high' && L.p >= p.id)); return p;
  }
  const trim = (g, p) => cutHigh(g, Math.max(g.x + g.view + 2, p.x0 + wide(p) + T.gap - 34));
  // With the boss: how far the level has come, 0 to 1. At a half the shorter long row comes, at the end the run-up.
  const goal = g => GATES[g.level - 1] - (GATES[g.level - 2] || 0), left = g => g.level > GATES.length ? 0 : g.on.craft ? Math.max(0, CRAFT.goal[g.level - 1] - (g.popped - g.pop0)) : g.on.boss ? Math.max(0, goal(g) - (g.score - g.base0 - g.extra)) : GATES[g.level - 1] - g.score;
  const progress = g => g.level > GATES.length ? 1 : Math.max(0, Math.min(1, 1 - left(g) / (g.on.craft ? CRAFT.goal[g.level - 1] : goal(g))));
  function stages(g) {
    if (g.wait || g.level > GATES.length || g.boss || (g.nearRun === 'sea' && !g.dived && !g.on.deep)) return; const u = progress(g);
    if (!g.mid && u >= .5) { const p = relay(g); trim(g, p); g.mid = g.on.craft ? schools(g, p, CRAFT.mid2) : longRow(g, p, MID, holes(g, 'mid')); g.owe = false; return; }
    if (g.mid && u >= 1 && g.rows.some(r => r.id >= g.mid.id + FLIP.boss.rest && r.x0 < g.x + g.view)) { const p = relay(g); trim(g, p); runUp(g, p); }
  }
  // g.on.moment: the gate stands CRAFT.door further behind the boss, so that beating him and going through it are two moments. His flight, the school he lands on and the clock stay as they are.
  const behind = g => FLIP.boss.r + 44 + (g.on.craft && g.on.moment ? CRAFT.door : 0);
  // Past the boss, one way or another. The road goes on from here, so that this flight ends on a full row by itself.
  const calmDown = g => { g.slam = g.shock = null; g.hang = 0; g.fresh = false; };
  // hit = the boss threw him: he comes down on bare ground, with a stretch to run before the next row. No soft landing on a full row for that.
  function past(g, vy, hit) {
    const B = g.boss, side = g.wait && g.wait.side; straight(g); calmDown(g); Object.assign(g, { vy, ground: false, deck: null, aimed: true, base: g.v, hv: g.v, off: 0, big: 0, buf: 0, popT: 9, offT: 9, met: -1, lockT: .3, charge: false, drill: null, gen: side ? g.gen : g.level + 1 });
    // To the other side without a prize, and at once: up here the ground cracks and gives way where he comes down (step), down there the bubbles pick him up. The road stays in sight all the while.
    if (side) { g.wait.open = true; g.nextX = 1e9; g.segs[g.segs.length - 1].b = g.x + 3000; if (g.under) bubble(g, 'edge'); return; }
    newLevel(g); g.hiWait = HITS.road.rest; const x = Math.max(g.x + g.v * (fall(g, g.y - B.y, vy, vy > 0 || !hit ? pull(g) : 1) + (hit ? .9 : 0)), B.x + behind(g) + 22) + (g.on.craft ? 0 : drift(130)), nf = !g.on.craft || B.st === 'burst' ? 8 : 2; g.segs[g.segs.length - 1].b = x + 8 * T.gap + 26;
    const r = addRow(g, x, nf, B.y, []); r.wake = 130; r.gift = !hit; r.school = nf === 8; if (g.seed) r.kind = 'gate';
    if (g.wait) { if (B.st === 'burst') g.wait.x = B.x + behind(g); else { g.wait.x = x + 8 * T.gap + 58; g.segs[g.segs.length - 1].b += 74; g.nextX += 74; r.lastContact += 60; } }   // beaten, he falls with his gate. Else it stands behind the next row, still out of sight
  }
  // From above, on the rings: he is hurt and BolBol is thrown up. With the charge: straight down through him. Anywhere else: it costs a life and the chain. Over him, without touching: safe, but no prize.
  // Every touch counts, on all of him: also while blinking after another hit.
  const rings = (y, r) => y + 2 * r + 6;                                          // how high BolBol's feet are when he lands on them
  const touches = (g, B) => Math.hypot(g.x - B.x, g.y + 10 - B.y - B.r) < B.r + 7;
  const onTop = (g, B) => g.y > B.y + 1.45 * B.r && ((Math.abs(g.x - B.x) < FLIP.boss.wide * B.r && g.y <= rings(B.y, B.r)) || touches(g, B));
  const fighting = g => !!g.boss && g.boss.st === 'wait' && g.boss.hits > 0;
  // Up, and down again on to x at height y: how fast he has to go across.
  const throwTo = (g, vy, x, y) => { const t = fall(g, g.y - y + T.head, vy, pull(g)); g.carry = Math.max(.1, Math.min(T.fwd, (x - g.x) / (g.v * t))); g.base = g.hv = g.v * g.carry; g.off = 0; };
  const thrown = (g, vy) => { straight(g); Object.assign(g, { vy, ground: false, deck: null, aimed: true, jumps: 0, big: 0, hopT: 0, buf: 0, popT: 9, offT: 9, step: 0, build: 0, edge: false, float: 0, met: -1, air: g.on.air ? 1 : 0, fresh: false, lockT: .1 * g.rate }); };
  function meetBoss(g) {
    const B = g.boss; if (B.st !== 'wait' || B.t < .3 || g.x < B.x - B.r - 60) return;
    if (g.charge && (touches(g, B) || onTop(g, B) || g.x >= B.x - 4)) { calmDown(g); const down = g.y > B.y + B.r; B.st = 'drill'; g.drill = { t: 0, y: g.y, x: g.x, down }; g.ground = false; g.big = 0; g.buf = 0; g.edge = false; g.events.push({ k: 'drill', x: g.x, y: down ? g.y : B.y + B.r, down }); B.t = 0; }
    else if (onTop(g, B)) land(g);
    else if (touches(g, B)) knock(g, false);
    else if (g.x > B.x + B.r + 7) { B.st = 'over'; B.t = 0; past(g, g.vy); }
  }
  function land(g) {
    const F = FLIP.boss, B = g.boss; if (g.chain) faster(g, sp(g).row); calmDown(g); B.hits++; g.chain++; g.popped++; g.since++; g.top = Math.max(g.top, g.chain);
    if (B.hits >= F.hits) return beaten(g); const pts = worth(g, F.points * (g.fever ? HITS.fever.times : 1)); g.score += pts; g.extra += pts; g.events.push({ k: 'hurt', x: g.x, y: g.y, n: g.chain, pts, hits: B.hits, of: F.hits });
    thrown(g, -F.up); g.carry = F.carry; g.base = g.hv = g.v * F.carry; g.off = 0;
    const plain = g.v * F.carry * fall(g, g.y - rings(B.y, B.r) + T.head, -F.up, pull(g)); Object.assign(B, { t: 0, from: B.x, to: Math.max(B.x + 60, g.x + plain + (g.on.air ? F.short : 0)) });
    if (g.wait) g.wait.x = B.to + behind(g) + (B.hits < F.hits - 1 ? 420 : 0);          // his last stand is right in front of the gate
  }
  // The one place where the boss is beaten, by landings or by the drill.
  function beaten(g) {
    const F = FLIP.boss, B = g.boss; B.st = 'burst'; B.t = 0; g.top = Math.max(g.top, g.chain); g.beaten++; const pts = g.on.craft ? 10 * g.chain : F.prize * (g.fever ? HITS.fever.times : 1); g.score += pts; g.extra += pts;
    if (g.wait) { g.wait.shut = false; g.wait.x = B.x + behind(g); } g.events.push({ k: 'burst', x: B.x, y: B.y + B.r, n: g.chain, pts, side: !!(g.wait && g.wait.side) }); if (g.wait && g.wait.side) descend(g, B.y); else past(g, -F.burst);
  }
  // He holds him for a moment, so that nobody misses it, and then throws him. late = on his back, when the next row is laid already.
  function knock(g, late) {
    const B = g.boss; B.st = 'bonk'; B.t = 0; calmDown(g); if (g.wait) g.wait.hit = true; if (g.on.fever) slip(g); g.events.push({ k: 'bonk', x: g.x + 8, y: g.y + 12, life: g.lives > 0, n: g.chain }); lose(g);
    if (g.lives < 1) return crash(g, 'boss'); g.lives--; g.daze = { t: FLIP.boss.daze, late }; g.buf = 0; g.big = 0; g.shape = 0;
  }
  function drilling(g, dt) {
    const F = FLIP.boss, B = g.boss, D = g.drill, u = Math.min(1, (D.t += dt / Math.max(1, g.rate / 1.5)) / F.drill); g.vy = 0; g.popT = 0;
    if (D.down) { const x = Math.max(g.x, D.x + (B.x - D.x) * Math.min(1, u * 5)); g.hv = (x - g.x) / dt; g.x = x; g.y = D.y + (B.y + 8 - D.y) * u * u; }
    else { g.hv = (B.r * 2 + 6) / F.drill; g.x += (B.r * 2 + 6) * dt / Math.max(1, g.rate / 1.5) / F.drill; g.y = D.y + (B.y + B.r - 14 - D.y) * Math.min(1, u * 4); }
    if (u < 1) return; g.chain++; g.popped++; beaten(g);
  }
  // The one way from any boss to the other side: call it when he is beaten, with the height of the ground he stands on. Whatever beats him, the rest happens by itself: boring(), cross(), and the next level.
  function descend(g, floor) { if (g.under) return bubble(g, 'drill'); const down = g.y < floor + 20; straight(g); calmDown(g); g.wait.open = true; Object.assign(g, { drill: null, charge: false, ground: false, bore: { t: down ? DEEP.bore / 2 : 0, y: g.y, hop: down ? 0 : DEEP.hop, to: floor } }); g.events.push({ k: 'bore', x: g.x, y: g.y }); }
  // The ground gives way under him. It takes no chain, he never stood on it.
  function crack(g, y) { straight(g); calmDown(g); Object.assign(g, { y, ground: false, buf: 0, big: 0, bore: { t: DEEP.bore / 2, y, hop: 0, to: y, how: 'edge' } }); g.events.push({ k: 'dig', x: g.x, y, crack: true }); }
  // Out of the water: a short dip, then straight up through the surface. how = as in cross().
  function bubble(g, how) { const near = g.y < 20; straight(g); calmDown(g); if (g.wait && (how === 'drill' || how === 'edge')) g.wait.open = true; Object.assign(g, { drill: null, charge: false, ground: false, deck: null, edge: false, buf: 0, big: 0, bore: { t: near ? DEEP.bore / 2 : 0, y: g.y, hop: near ? 0 : DEEP.hop, to: 0, how } }); g.events.push({ k: 'lift', x: g.x, y: g.y, how }); }
  // And on through the ground: a short hop, point down, and in. When he already comes from straight above, without the hop.
  function boring(g, dt) {
    const Q = g.bore; const u = Math.min(1, (Q.t += dt) / DEEP.bore), py = g.y; g.hv = g.v * .3; g.x += g.hv * dt; g.popT = 0; g.y = u < .5 ? Q.y + Q.hop * Math.sin(Math.PI * u) : Q.y + Q.hop - (Q.y + Q.hop - Q.to + 52) * (2 * u - 1) ** 2; g.vy = (py - g.y) / dt;
    if (py > Q.to && g.y <= Q.to) g.events.push({ k: 'dig', x: g.x, y: Q.to, water: g.under }); if (u >= 1) cross(g, Q.how || 'drill');
  }
  // Into the next level, by a gate or through the ground.
  function arrive(g, G) { g.wait = null; g.cool = HITS.fever.safe; G.at = g.t; G.shut = false; g.base0 = g.score; g.extra = 0; g.pop0 = g.popped; g.mid = null; g.level = G.to; g.wind = g.gust = g.gustT = 0; g.calm = 2.6; g.events.push({ k: 'gate', hit: !!G.hit, level: g.level, x: G.x, y: G.y, hy: g.y, side: !!G.side }); }
  // ---- the mini boss between two waves. From above: one fat pop, and he throws BolBol high, on to the start of the next wave, chain and speed alive.
  const near = (g, x, y, r, more) => Math.hypot(g.x - x, g.y + 10 - y - r) < r + more;
  function fat(g, m) { m.st = 'pop'; m.t = 0; g.chain++; g.popped++; g.since++; g.top = Math.max(g.top, g.chain); const pts = worth(g, MINI.pts * (g.fever ? HITS.fever.times : 1)); g.score += pts; g.extra += pts; g.events.push({ k: 'fat', x: m.x, y: m.y + m.r, n: g.chain, pts }); }
  function strike(g, m) {
    const q = g.rows.find(r => r.id === m.q); if (g.chain) faster(g, sp(g).row + sp(g).mini); calmDown(g); fat(g, m); g.loft = 0; g.met = m.id; if (g.lines.length) follow(g, m); straight(g);
    Object.assign(g, { vy: -MINI.up * lift(g), ground: false, deck: null, aimed: true, jumps: 0, big: 0, hopT: 0, buf: 0, popT: 9, offT: 9, step: 0, build: 0, edge: false, float: 0, fresh: g.on.leap, lockT: .1 * g.rate });
    if (q && q.w.length) { const t = fall(g, g.y - q.y, g.vy, pull(g)), x = q.on ? q.w[0].x + (q.ice || q.still ? 0 : q.dir * T.walk * t) : q.contact; q.gift = true; g.carry = Math.max(.3, Math.min(T.fwd, (x - 2 - g.x) / (g.v * t))); g.base = g.hv = g.v * g.carry; g.off = 0; if (g.on.craft) g.mark = { x: x - 2, b: q.y }; }
  }
  function minis(g, dt) {
    for (const m of g.minis) { m.t += dt; if (m.st !== 'wait' || m.x - g.x > 60 || g.x - m.x > 60 || !near(g, m.x, m.y, m.r, 7)) continue;
      if (g.slam || (!g.ground && g.y - m.y > MINI.foot)) { strike(g, m); return; } if (g.safe) continue; enemy(g, m.x, m.y + m.r); return; }
    if (g.minis[0].x < g.x - 300) g.minis.shift();
  }
  // A bird is a friend: from below he lets BolBol through, from above he carries him for a moment, exactly as the last fish of a group does. A tap then is a leap, higher than the one before. He is no pop, so he doesn't count; the streak goes on.
  function birds(g, py, dt) {
    for (const b of g.birds) { b.t += dt; if (b.st !== 'wait' || g.ground || g.slam || g.vy <= 0 || Math.abs(b.x - g.x) > SKY.reach || g.y > b.y + T.head || py <= b.y + 6) continue;
      const L = g.lines.find(L => L.q === b.id); if (L) { g.lines = g.lines.filter(q => q !== L); g.plans = g.plans.filter(P => P.L !== L); }
      const v = g.vy; carryOn(g, v); b.st = 'used'; b.t = 0; straight(g); Object.assign(g, { y: b.y + T.head, met: b.id, popT: 0, jumps: 0, big: 0, hopT: 0, float: 0, hang: 0, fresh: true, ripe: false, edge: true, next: null, loft: g.loft + 1 }); g.events.push({ k: 'bird', x: b.x, y: b.y, i: b.i, v, n: g.chain });
      if (g.buf > 0 && !(g.tapT > g.t - .01)) jump(g, 'head'); else g.vy = -EDGE.hop * slack(g); break; }
    while (g.birds.length && g.birds[0].x < g.x - 500) g.birds.shift();
  }
  // Into the side of a mini boss, or into a blocker from anywhere: a life and the chain, as with the big boss.
  function enemy(g, x, y) { calmDown(g); g.events.push({ k: 'ram', x, y }); if (g.on.fever) slip(g); lose(g); g.deck = null; g.big = 0; g.edge = false; crash(g, 'mini'); }
  // ---- the sea. How long he is in the air from y at speed vy until his feet are at a head's height, in steps of the game itself.
  function flight(y, vy, f = 1, k = 1) { let t = 0; const h = 1 / 120; do { vy = drop(vy, f, h); y -= vy * h * k; t += h; } while (vy < 0 || y > T.head); return t; }
  const fall = (g, y, vy, f) => flight(y, vy, f, tall(g));
  // The chain comes along only if he popped something since the last flip.
  function flipped(g) { g.flips++; g.power = 0; if (!g.since && g.chain) { if (g.on.fever) slip(g); lose(g); } g.since = 0; }
  // Through the ground or the surface, to the other side of the world. how:
  //   fall = by accident, off the level he is on: a short trip. home = back from it, out of the opening after enough pops. back = back from it, because he missed a row.
  //   drill = straight on through the boss and the ground, edge = past the boss any other way and off the end of the land: both are the way to the next level. start = a run that begins there.
  function cross(g, how) {
    const U = FLIP.sea, to = !g.under, pass = how === 'drill' || how === 'edge' || how === 'start', G = g.wait, fell = how === 'back', again = g.falls > 0, y = to ? U.y : U.at, up = to ? U.in : U.up;
    if (how === 'fall' || how === 'back' || how === 'edge') flipped(g); dropLines(g, () => true); if (to || pass) calmDown(g);
    if (how !== 'start') g.events.push(to ? { k: 'dive', x: g.x, y: g.y, n: g.chain, again, how } : { k: 'out', x: g.x, y: g.y, n: g.chain, fell, how });
    g.past = { how, under: g.under, x: g.x, minis: g.minis, segs: g.segs, rows: g.rows, decks: g.decks, hrows: g.hrows };   // only to draw it while it slides out of view
    straight(g); Object.assign(g, { under: to, out: false, bore: null, hole: g.x, segs: [], rows: [], decks: [], hrows: [], hi: null, minis: [], foes: [], deck: null, up: false, ground: false, jumps: 0, y, vy: -up, aimed: true, base: g.v, hv: g.v, off: 0, buf: 0, popT: 9, offT: 9, met: -1, big: 0, calm: 3, ...((to || pass) && { wind: 0, gust: 0 }), lockT: to ? U.lock : .3, rise: pass });
    if (pass) { g.home = to; Object.assign(g, { gates: [], coins: [], boss: null, charge: false, wait: null }); if (how !== 'start') { arrive(g, G); if (to && !g.nearRun && g.from === 1) g.seen = { ...g.seen, deep: true }; } g.gen = g.level; newLevel(g); }
    if (how === 'fall') { g.falls++; g.dived = true; }
    if (to) { // the first shoal lies where he floats up by himself, after the first time a little further off
      if (trip(g)) Object.assign(g, { gates: [], coins: [], wait: null, boss: null, charge: false, gen: g.level, deep: 0 }); else g.segs = [{ a: g.x - 900, b: g.x + 900, y: 0 }];
      shoal(g, g.x + g.v * (fall(g, y, -up) + (trip(g) && again ? FLIPS.off : 0)), FLIP.sea.len, 'arc', 30).gift = !(trip(g) && again); while (g.nextX < g.x + 700) school(g); return; }
    // The road is laid from here, so that the shot lands on a full row by itself. Behind the drill the hole is only as wide as he is.
    g.hiWait = HITS.road.rest; const at = g.x + g.v * fall(g, y, -up), x = at + (fell ? g.v * FLIPS.off : 0) + drift(130), hole = g.rise ? 17 : 26; g.segs = [{ a: g.x - 500, b: g.x - hole, y: 0 }, { a: g.rise ? g.x + hole : at - 80, b: x + 8 * T.gap + 26, y: 0 }];
    const r = addRow(g, x, 8, 0, []); r.wake = 130; r.gift = true; while (g.nextX < g.x + 700) grow(g);
  }
  // One urchin alone in the gap from a to b, if there is room to land before it and to jump over it. Its chances are drawn apart, so the road itself stays the same.
  function foe(g, a, b) {
    if (!g.on.flip || g.n < FOE.first) return; const r = g.seed ? rng(hash(g.seed, g.gen, g.k, 'foe')) : g.rnd, go = r(), at = r(), F = FOE; if (go > F.chance[0] + (F.chance[1] - F.chance[0]) * Math.min(1, g.n / F.rows)) return;
    const lo = a + F.room[0], hi = b - F.room[1]; if (hi < lo) return; const x = lo + at * (hi - lo), s = trip(g) ? null : segAt(g, x); if (!trip(g) && (!s || x - s.a < F.pit || s.b - x < F.pit)) return;
    g.foes.push({ x, y: s ? s.y : 0, hit: 0, ph: at * 6 });
  }
  function foes(g, py) {
    for (const f of g.foes) { const dx = f.x - g.x; if (dx > 40) break; if (dx < -20) continue; if (f.hit) f.hit = Math.max(0, f.hit - 1 / 30); const h = g.y - f.y;
      if (g.slam && Math.abs(dx) < 17 && h <= T.head) { f.dead = true; g.events.push({ k: 'crack', x: f.x, y: f.y + 10 }); continue; }
      if (Math.abs(dx) < T.reach && g.vy > 0 && h <= T.head && py - f.y > 6 && !g.ground) { f.hit = 1; g.ripe = false; g.y = f.y + T.head; g.vy = -T.iron; g.jumps = 0; g.big = 0; g.popT = 0; g.events.push({ k: 'clang', x: f.x, y: f.y + 10 }); if (g.buf > 0) jump(g, 'head'); else straight(g); }
      else if (Math.abs(dx) < T.body && h < T.head - 5 && h > -14 && !g.safe && !(f.hit > 0)) { hurt(g, 'iron'); return; } }
    if (g.foes.some(f => f.dead || f.x < g.x - 300)) g.foes = g.foes.filter(f => !f.dead && f.x >= g.x - 300);
  }
  // ---- the coin guide. A line is planned when its row is laid, far out of sight, a little in every step so that no frame is held up.
  function guide(g, p, q, first, mini, c = 5) {
    if (!g.on.guide || !p || (p.w && !p.w.length) || g.lines.some(L => L.p === p.id)) return; const known = (g.on.craft ? g.seen.hop || 0 : g.home ? g.seen.wet || 0 : g.learned) + g.lines.filter(L => !L.first).length;
    const n = first ? (+(g.seen[first] || 0) >= (first === 'target' || first === 'block' ? 3 : 1) ? 0 : 99) : g.on.craft || known < COIN.full ? 99 : known < COIN.part ? COIN.few : 0; if (!n) return;
    const L = { p: p.id, q: mini ? mini.id : q.id, mini, n, first, c, end: mini ? mini.x : q.x0 ?? q.x }; g.lines.push(L); if (high(g) && g.on.free && c >= FREE.coins[0]) L.part = FREE.coins[1]; g.plans.push({ L, go: route(g, L, p, q) });
  }
  function dropLines(g, f) { const out = g.lines.filter(f); if (!out.length) return; g.lines = g.lines.filter(L => !out.includes(L)); g.plans = g.plans.filter(P => !out.includes(P.L)); g.coins = g.coins.filter(c => !out.includes(c.L)); }
  // The row he would leave from is not where the line starts any more, because he dawdled and it turned round. Then the line fades before it can mislead him.
  const fade = (g, L) => { g.lines = g.lines.filter(q => q !== L); g.plans = g.plans.filter(P => P.L !== L); for (const c of g.coins) if (c.L === L) c.gone ??= g.t; };
  // He is on the next row, chain and all: this one is learned. A row he missed teaches nothing, so its line comes again.
  function follow(g, r) {
    const L = g.lines.find(L => L.q === r.id); if (L && g.chain) { if (L.first) { if (L.first === 'target' || L.first === 'block') g.seen[L.first] = +(g.seen[L.first] || 0) + 1; else if (L.first !== 'sea' || ++g.under2 > 1) g.seen[L.first] = true; } else if (g.on.craft) g.seen.hop = (g.seen.hop || 0) + 1; else if (g.home) g.seen.wet = (g.seen.wet || 0) + 1; else g.learned++; g.events.push({ k: 'learned', first: L.first }); }
    if (L) { g.lines = g.lines.filter(q => q !== L); g.plans = g.plans.filter(P => P.L !== L); }
  }
  function plot(g, work) {
    const P = g.plans[0]; let r; while (work-- > 0) { r = P.go.next(); if (r.done) break; } if (!r.done) return; g.plans.shift();
    if (!r.value || g.x > r.value[0].x - 20) { g.lines = g.lines.filter(L => L !== P.L); if (P.L.first === 'high') { const p = g.rows.findIndex(r => r.id === P.L.p); if (p >= 0 && g.rows[p + 1]) guide(g, g.rows[p], g.rows[p + 1], false); } return; }      // no safe jump, or he is already there: no line at all
    P.L.jump = r.value.jump; P.L.from = r.value.from; P.L.path = r.value.path; r.value.slice(0, P.L.part ? Math.ceil(r.value.length * P.L.part) : P.L.n).forEach((c, i) => (!P.L.late || c.x > sight(g)) && g.coins.push({ x: c.x, y: c.y, i, L: P.L, born: g.t }));
  }
  const cloneRow = r => ({ ...r, w: r.w.map(w => ({ ...w })) });
  const cloneRun = s => ({ ...s, events: [], track: [], sl: [0, 0], aim: { ...s.aim }, rows: s.rows.map(cloneRow), hrows: s.hrows.map(cloneRow), minis: s.minis.map(m => ({ ...m })) });
  // One small run of its own: over row p, then every kind of jump from its last fish. A line is only drawn for a jump that also works when the thumb is late,
  // the slide is a little off, the fish stand elsewhere or the wind blows.
  function route(g, L, p, q) {
    if (g.on.craft) return drawHop(g, L, p, q); const high = !!q.high, v = trip(g) ? g.v : LEVELS[g.gen - 1].v, P = cloneRow(p), Q = cloneRow(q); P.f ??= fishOf(P); if (P.big) P.w = P.w.slice(-4); P.on = Q.on = false;
    const s0 = { ...g, rnd: () => .5, gusts: null, seed: 0, events: [], coins: [], lines: [], plans: [], track: [], gates: [], mode: 'run', nextX: 1e9, wait: { x: 1e9 }, boss: null, mid: null, minis: L.mini ? [{ ...L.mini }] : [], calm: 1e9, gust: 0, wind: 0, lives: 0, spare: 0, safe: 0, chain: 5, fever: false, slam: null, shock: null, drill: null, bore: null, rise: false, lockT: 0, hang: 0, fresh: false, out: false, charge: false, dived: true, rocket: false, held: false, big: 0, buf: 0, s: 0, tx: 0, ax: 0, key: 0, air: g.on.air ? 1 : 0, ground: false, deck: null, up: false, wall: false, popT: 9, offT: 9, met: -1, v, hv: v, base: v, off: 0,
      on: { air: g.on.air, road: true, prize: true, fever: false, boss: false, sea: false, rocket: false, leap: false, chain: false, guide: false, fast: g.on.fast, last: g.on.last, share: g.on.share, roll: g.on.speed }, step: 0, build: 0, edge: false, ripe: false, carry: 1, hopT: 0, hover: 0, float: 0, pan: [], toss: 0, hero: g.seed || g.hero === 'chef' ? '' : g.hero, jumps: 0, daze: null, x: P.w[0].x - (P.big ? 16 : P.wake + 4), y: headY(P) + T.head + 1, vy: 0, aim: aimOf(0, 0), shape: 0, aimed: false,
      segs: g.segs.filter(s => s.b > P.x0 - 300).map(s => ({ ...s })), rows: high ? [P] : [P, Q], hrows: high ? [Q] : g.hrows.filter(r => r.x0 < Q.x0 + 200 && r.x0 > P.x0 - 200).map(cloneRow), decks: g.decks.map(d => ({ ...d })), hi: g.hi ? { ...g.hi } : null };
    return search(s0, L.q, g.level < 2 && !g.under && g.gen < 2 ? 0 : 1);
  }
  // craft: the line is the perfect leap itself, from the last fish of one group to the first of the next.
  function* drawHop(g, L, p, q) {
    const up = high(g), B = p.w ? null : p, P = B ? { id: B.id } : cloneRow(p), lastW = B || P.w[P.w.length - 1], v = LEVELS[g.gen - 1].v, rows = [P, q].filter(r => r.w).map(cloneRow); if (!B) { P.w = []; rows[0].w = []; } const s = { ...g, dream: true, v, hv: v, base: v, off: 0, rnd: () => .5, gusts: null, seed: 0, hero: g.hero === 'chef' || g.hero === 'bee' ? '' : g.hero, events: [], coins: [], lines: [], plans: [], track: [], gates: [], pan: [], foes: [], hrows: [], decks: [], hi: null, mode: 'run', nextX: 1e9, wait: { x: 1e9 }, boss: null, minis: L.mini ? [{ ...L.mini }] : [], safe: 0, lit: -9, spare: 0, wind: 0, gust: 0, calm: 1e9, slam: null, shock: null, drill: null, bore: null, daze: null, lockT: 0, hang: 0, ground: false, held: false, popT: 0, tapT: g.t, met: P.id, chain: up ? L.c : 5, loft: B ? B.i + 1 : 0, birds: q.w ? [] : [{ ...q }], x: lastW.x - 2, y: p.y + T.head, rows, segs: g.segs.filter(s => s.b > lastW.x - 300).map(s => ({ ...s })), on: { ...g.on, guide: false, rocket: false, boss: false }, jumps: 0, key: 0, s: 0, sl: [0, 0], aim: { ...g.aim }, charge: false, toss: 0, big: 0, times: 1 };
    free = up; hopTo(s, 'head'); const path = [], from = s.x; for (let i = 0; i < (up ? 1500 : 260); i++) { step(s, 1 / 120); path.push([s.x, s.y + 12]); if (i % 8 === 7) yield; if (s.mode !== 'run' || s.ground) return null; if (s.met !== P.id) { const d = dots(path, up ? Math.max(1, s.t ? leapt(g, L.c, B ? B.i + 1 : 0) / LEAPT : 1) : 1); if (d) { d.from = from; d.path = path; } return d; } } return null;
  }
  const SLIDES = [null, ...[0, 12, 22, 32, 41, 50, 58, 66, 74, 90, 135, 180].map(a => [60 * Math.cos(a * Math.PI / 180), -60 * Math.sin(a * Math.PI / 180)])], AGAIN = [.4, .55, .7, .85, 1];
  const SHAKY = [[0, -6, 0, 0], [.07, 6, 0, 0], [.03, 0, .15, 0], [.03, 0, -.15, 0], [.07, 6, .15, 1], [.07, 6, -.15, 1], [0, -6, .1, -1], [0, -6, -.1, -1]];  // late by (s), ahead by (px), slide turned by (radians), wind
  const SHORT = [[0, -18], [0, -26], [18, -20], [22, -50]];                       // smaller slides, for the launch from the last fish
  const HOLD = [[.03, 0, 0, 0, 1], [.07, 6, .12, 1, 1], [0, -6, -.12, -1, 1]];
  const TARDY = [[.16, 0, 0, 0]];                                              // with the longer moment on the last fish: a tap near its end
  function* search(s, id, windy) {
    const P = s.rows[0]; let n = 0, k = P.w.length; const keep = P.guard ? 2 : 0;
    while (P.w.length > keep && P.w.some(w => w.x > s.x - 9) && n++ < 1200) { if (P.w.length === k && P.w[0].x - s.x > 14) { s.y = headY(P) + T.head + 1; s.vy = 0; } step(s, 1 / 120); s.events.length = 0; if (s.ground || s.mode !== 'run') return null; if (!(n % 4)) yield; }
    if (s.popT > .02 || n >= 1200) return null; const good = [], from = s.x;
    for (const again of [0, ...AGAIN]) {
      for (const aim of s.on.last ? SLIDES.concat(SHORT) : SLIDES) { const f = yield* fly(s, id, aim, again, .03, 0, 0, 0, true); if (f) good.push({ aim, again, ...f }); }
      good.sort((a, b) => Math.abs(a.off - 12) - Math.abs(b.off - 12));
      for (const c of good) { if (c.again !== again) continue; let safe = true; for (const [late, dx, turn, w, hold] of SHAKY.concat(s.on.last ? TARDY : [], is(s, 'bee') ? HOLD : [])) if (!(yield* fly(s, id, c.aim, c.again, late, dx, turn, w * windy, false, c.path, hold))) { safe = false; break; } if (safe) { const d = dots(c.path); if (d) { d.jump = { aim: c.aim, again: c.again }; d.from = from; d.path = c.path; } return d; } }
    } return null;
  }
  // One jump. Lands on the row: how far from its first fish, and the path. Anything else: null.
  function* fly(s, id, aim, again, late, dx, turn, w, draw, lead, hold) {
    const q = cloneRun(s); q.x += dx; if (w) { q.gust = w; q.gustT = T.wind.warn + T.wind.ramp; q.level = Math.max(2, q.level); } const path = []; let t = 0, went = 0; if (aim) aim = [aim[0] * Math.cos(turn) - aim[1] * Math.sin(turn), aim[0] * Math.sin(turn) + aim[1] * Math.cos(turn)];
    for (let i = 0; i < 300; i++) {
      if (!went && t >= late * s.rate) { press(q); went = 1; } if (w) q.gustT = T.wind.warn + T.wind.ramp; const u = t - late * s.rate, z = Math.min(1, u / s.rate / .08); if (went === 1 && aim && u < .2 * s.rate) slide(q, aim[0] * z, aim[1] * z);
      if (went === 1 && again && u >= again) { release(q); press(q); went = 2; }
      if (w && lead && went && u > .3 && q.popT > .16) { const c = lead[Math.min(lead.length - 1, Math.round(u * 120))]; q.s = clamp((c[0] - q.x) / 14); }      // in the wind he leans back towards the coins
      if (!hold && is(q, 'bee') && q.held && q.vy >= 0 && went && u > .3) release(q);                       // the line is drawn for a thumb that lets go, and also has to work for one that hangs on
      step(q, 1 / 120); t += 1 / 120; if (draw && went) path.push([q.x, q.y + 12]); if (i % 4 === 3) yield;
      if (q.mode !== 'run' || q.ground) return null;
      if (q.met === id && s.minis.length) return { off: 12 + Math.abs(q.x - s.minis[0].x + 6), path };
      if (q.met === id) { const r = q.rows.concat(q.hrows).find(r => r.id === id), k = r.n - r.w.length; const first = r.w.length ? Math.max(0, q.x - r.x0 + T.walk * .67) : 0; return k ? { off: first, path } : null; }
    } return null;
  }
  // The path as coins, evenly spread. It stops short of the fish: the last step is theirs.
  function dots(path, wider = 1) {   // wider: a longer leap is drawn with as many coins, further apart
    const dx = COIN.dx * wider, o = []; let d = dx - 22; for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i]; d += Math.hypot(b[0] - a[0], b[1] - a[1]); if (d >= dx) { d -= dx; o.push({ x: b[0], y: b[1] }); } }
    const e = path[path.length - 1]; while (o.length && Math.hypot(o[o.length - 1].x - e[0], o[o.length - 1].y - e[1]) < 14) o.pop(); return o.length > 2 ? o : null;
  }
  const segAt = (g, x) => { for (const s of g.segs) if (x >= s.a && x < s.b) return s; return null; };

  const deckAt = (g, x, y) => { for (const d of g.decks) if (x >= d.a && x < d.b && y >= d.y - 1) return d; return null; };
  const floor = g => deckAt(g, g.x, g.y) || segAt(g, g.x);                    // what is right under him
  const roadY = g => { if (trip(g)) return 0; if (g.up && g.hi) return g.hi.y - 50; const s = segAt(g, g.x); return s ? s.y : null; }; // the height the camera follows; a bit under the high road, so the low one stays in sight
  const rowsOf = g => g.hrows.length ? g.rows.concat(g.hrows) : g.rows;

  // The next fish he will run onto, if it stands right behind the one he is on. After a hole there is none: the fish before it is a last fish too.
  const after = (r, x, k = 1.7) => { const q = r && r.w.find(w => w.x > x + 1); return q && q.x - x < T.gap * k ? q : null; };
  const slack = g => g.curve ? Math.min(g.rate, RUNUP.wait) : g.rate, lateOf = g => g.on.craft ? g.rate * (CRAFT.win.late + (is(g, 'frost') ? POWER.frost.late : 0)) : g.edge ? slack(g) * (EDGE.late - (EDGE.late - EDGE.least) * tight(g) + (is(g, 'frost') ? POWER.frost.late : 0)) : g.hopT || g.rate * (trip(g) ? T.late : T.late - (T.late - HARD.head) * tight(g));
  const lockOf = g => g.on.open ? OPEN.lock : T.lock;                            // at speed the thumb is still tapping when the run ends, so it waits a little longer before it starts again
  // Into the open speed run and out of it. No bosses, no sea, no holes, no high road, no rocket landing, no coins, and the same BolBol for every hero. What was on before comes back afterwards.
  const craft = (g, v) => { g.on.craft = v; for (const k of ['road', 'fever', 'leap', 'prize']) g.on[k] = !v; };
  const SHUT = ['sky', 'craft', 'share', 'road', 'fever', 'boss', 'sea', 'rocket', 'guide', 'flip', 'deep'];
  function openRun(g, v) {
    if (v) { if (!g.on.open) g.before = { ...g.on }; for (const k of SHUT) g.on[k] = false; for (const k of ['air', 'leap', 'chain', 'fast', 'last', 'speed', 'prize', 'open']) g.on[k] = true; Object.assign(g, { hero: '', mini: '', seed: 0, from: 1, ready: false, rush: true, curve: 'open', slow: 1 }); }
    else if (g.on.open) { g.on = { ...g.before, open: false }; g.curve = 'fast'; }
  }
  function press(g) {
    use(g);    if (g.mode === 'rest') { if (g.restT < lockOf(g)) return; const b = g.best; if (g.runs) reset(g); g.mode = 'run'; g.runs++; g.best = b; g.held = false; g.events.push({ k: 'go' }); return; }
    g.track = []; g.held = true; g.tapT = g.t; g.sl = [0, 0]; g.tx = 0; g.ax = -g.s * T.steer; // a new touch carries on from the steering he already has
    if (g.lockT > 0 || g.out || g.drill || g.bore || g.slam || g.daze) return;                     // the water, the boss or the rocket has him for a moment
    if (g.charge && !g.on.craft && g.boss && (g.met === g.boss.row.id && !after(g.boss.row, g.x) || g.x > g.boss.x - g.boss.r - 45)) return;          // charged, he flies up from the last fish and down on the boss by himself
    if (g.on.leap && g.fresh && g.chain && (g.hang > 0 || (g.popT >= lateOf(g) && !g.ground && nearly(g)))) return jump(g, 'row');
    if (g.ground || (g.offT < T.coyote * g.rate && g.vy >= 0 && !g.chain)) return jump(g, 'ground');
    if (g.on.craft && !g.ground && g.popT < lateOf(g)) { const r = g.rows.find(r => r.id === g.met), q = r && after(r, g.x); if (q && !after(r, q.x) && (beat(g) / 120 - g.popT) / g.rate <= CRAFT.win.before) { g.buf = (CRAFT.win.before + .05) * g.rate; return; } return jump(g, 'head'); }   // meant for the last fish, a hair before it
    if (g.on.last && !g.edge && g.popT < T.late && g.popT > (g.big && !trip(g) ? .02 : Math.max(.02, 13 / 120 - (13 / 120 - EDGE.snap) * g.rate))) { const r = rowsOf(g).find(r => r.id === g.met), q = after(r, g.x), turn = q && (g.on.share && r.big !== RUN ? !g.ripe && popped(r) + 1 >= needOf(r) : !after(r, q.x)); if (q && !r.guard && q.k === 'f' && turn) { g.buf = T.early * g.rate; return; } }
    if (g.popT < lateOf(g)) return jump(g, 'head');
    if ((g.air || (g.spare && !g.on.craft)) && !soon(g)) return jump(g, 'air');
    g.buf = (g.on.craft ? CRAFT.win.early + .02 : T.early) * g.rate;
  }
  // Is he just about to land? Then the tap means "jump from there", not "use the spare one".
  // With a chain going, the ground does not count: the tap is there to save the chain.
  function soon(g) {
    if (g.vy <= 0) return false;
    let y = g.y, vy = g.vy; const h = 1 / 120;
    const M = g.minis.find(m => m.st === 'wait' && m.x > g.x - m.r);
    const E1 = g.on.craft ? CRAFT.win.early : T.early, H1 = g.on.craft ? CRAFT.win.early : T.airHead; for (let t = h; t <= E1 * g.rate; t += h) {
      vy = drop(vy, pull(g), h); const py = y; y -= vy * h * tall(g); const x = g.x + g.hv * t, s = segAt(g, x);
      if (M && t <= H1 * g.rate && Math.hypot(x - M.x, y + 10 - M.y - M.r) < M.r + 7) return true;
      if (t <= H1 * g.rate) for (const b of g.birds) if (b.st === 'wait' && y <= b.y + T.head && py > b.y + 6 && Math.abs(b.x - x) < SKY.reach) return true;
      if (t <= H1 * g.rate) for (const r of rowsOf(g)) for (const w of r.w) if (y <= yOf(r, w) + T.head && py > yOf(r, w) + 6 && Math.abs(w.x + (r.on && !r.big && !r.still ? r.dir * T.walk * t : 0) - x) < T.reach) return true;
      if (!g.chain && s && y <= s.y && py >= s.y - 6) return true;
      if (!g.chain && g.decks.length) for (const d of g.decks) if (x >= d.a && x < d.b && y <= d.y && py >= d.y - .5) return true;
    }
    return false;
  }
  // Row to row: off the end of a row, is the ground right there under him?
  function nearly(g) {
    let y = g.y, vy = g.vy; const h = 1 / 120;
    for (let t = h; t <= g.rate * (LEAP.early - (LEAP.early - HARD.early) * tight(g)); t += h) { vy = drop(vy, pull(g), h); const py = y; y -= vy * h * tall(g); const x = g.x + (g.wall ? 0 : g.hv * t), s = segAt(g, x); if ((s && y <= s.y && py >= s.y - 6) || g.decks.some(d => x >= d.a && x < d.b && y <= d.y && py >= d.y - .5)) return true; }
    return false;
  }
  // The thumb moved: dx, dy since it went down. During the first moment of a jump it aims the jump; after that it steers.
  // Past full travel the middle follows the thumb, so turning round answers at once.
  function slide(g, dx, dy) {
    if (!g.held) return;
    // In the sea everything is mirrored: down is away from the row, a hard swipe up is the rocket landing. But a slide up in the first moment of a jump still means "high", as it does on land, so the swipe only counts after that.
    if (g.under && g.shape > 0) g.track = []; else if (g.rocket && !g.slam && !trip(g) && !g.charge && !g.drill && !g.bore && g.lockT <= 0) { const K = g.track; if (g.under) dy = -dy; K.push([g.t, dx, dy]); while (K[0][0] < g.t - ROCKET.within * g.rate) K.shift(); let top = K[0]; for (const k of K) if (k[2] < top[2]) top = k; if (!g.ground && dy - top[2] >= ROCKET.swipe && dy - top[2] > 1.4 * Math.abs(dx - top[1])) return slamDown(g); }
    if (g.slam) return; if (g.under) dy = -Math.abs(dy); g.sl = [dx, dy]; g.tx = dx; // upside down, a slide up or down both mean away from the row
    if (g.shape > 0) { bend(g); g.ax = dx; g.s = 0; return; }
    g.ax = Math.max(dx - T.steer, Math.min(dx + T.steer, g.ax)); g.s = clamp((dx - g.ax) / T.steer);
  }
  function release(g) { g.held = false; g.shape = 0; }
  function key(g, d) { g.key = d; }                 // a keyboard arrow: -1, 0 or 1
  function jump(g, from) {
    if (g.on.craft) return hopTo(g, from);
    g.big = 0; g.hopT = 0; g.float = 0; if (from !== 'air') straight(g);                // from a head or the ground every jump starts in the middle, with the spare one ready
    g.fresh = false; g.hang = 0; g.v0 = from === 'head' || from === 'row' ? T.leap : from === 'air' ? T.air : T.jump; g.vy = -g.v0;
    const edge = from === 'head' && g.on.last && (g.on.share ? g.ripe : g.edge), build = g.build; if (from === 'head' && g.on.last) { const k = edge ? EDGE.edge : g.on.share ? 1 : EDGE.from + (EDGE.to - EDGE.from) * build; g.v0 = T.leap * k; g.vy = -g.v0; g.carry = edge ? EDGE.carry / k : 1; } g.edge = g.ripe = false;
    g.jumps = from === 'air' ? Math.min(2, g.jumps + 1) : 1; g.ground = false; g.buf = 0; g.popT = 9; g.offT = 9; g.aimed = false; g.shape = 0; g.next = null;
    g.events.push({ k: 'jump', off: from === 'head' || from === 'row', air: from === 'air', x: g.x, y: g.y, n: g.chain, ...(from === 'row' && { row: true }), ...(from === 'head' && g.on.last && { edge, build }) });
    if (from === 'air') { if (g.air) g.air = 0; else g.spare--; return; }      // the second jump goes on the way he was already going
    g.shape = T.aimFor * g.rate; bend(g); if (edge && g.boss && g.boss.st === 'wait' && g.met === g.boss.row.id && !g.boss.row.w.some(w => w.x > g.x)) { const B = g.boss; g.carry = Math.min(T.fwd, (B.x - g.x) / (g.v * fall(g, g.y - rings(B.y, B.r) + T.head, g.vy, pull(g)))); }   // the leap off the last fish comes down on the rings, however late in the wait he takes it
    if (!g.held) g.shape = 0; if (from === 'head' && g.on.last) g.aimed = true;   // how long the thumb stays down changes nothing here: only which fish
  }
  // Change the jump he is already in, so nothing waits for the slide to finish.
  function bend(g) { const a = aimOf(g.sl[0], g.sl[1]); if (g.vy < 0) g.vy -= (a.high - g.aim.high) * g.v0; g.aim = a; if (a.w > 0.25) g.aimed = true; if (g.mark && a.w > .12) { if (g.vy < 0) g.vy -= (g.plain - g.v0) * a.high; g.v0 = g.plain; g.mark = null; g.carry = 1; } }

  function pop(g, r, i) {
    const craft = g.on.craft; if (craft && g.met !== r.id) r.whole = i === 0 && r.w.length === r.n; g.mark = null; r.f ??= fishOf(r); const first = g.met !== r.id, came = g.popT > .16 + g.hopT, speed = g.vy; g.loft = 0; g.hopT = 0; g.step = came ? 1 : g.step + 1; g.edge = false; if (first) g.ripe = false; g.met = r.id; const clean = first && g.chain; if (r.high) climb(g); if (first && g.lines.length) follow(g, r);
    carryOn(g, came ? speed : null, r.w.length);
    const w = r.w[i], wy = yOf(r, w); g.next = null; g.y = wy + T.head; g.ground = false; g.popT = 0; g.jumps = 0; g.float = 0;
    if (came && !r.ice && is(g, 'frost')) { r.ice = true; g.events.push({ k: 'freeze', x: g.x, y: r.y, n: r.w.length }); }
    if (w.k === 'u' && !r.ice) { if (clean) { if (g.rush) g.owed = true; else faster(g, sp(g).row); } g.big = 0; w.hit = 1; g.vy = -T.iron; g.events.push({ k: 'clang', x: w.x, y: wy + 10 }); if (g.buf > 0) jump(g, 'head'); else straight(g); return; }
    const perfect = g.on.fever && first && i === 0 && r.w.length === r.n; if (g.on.fever && first && !perfect && !r.gift) slip(g);
    g.fresh = true; if (g.on.rocket && !g.rocket && ++g.power >= ROCKET.chain + HARD.rocket * tight(g)) { g.rocket = true; g.events.push({ k: 'charged' }); }
    if (g.lines.length && !r.w.some(q => q.x > w.x)) for (const L of g.lines.filter(L => L.p === r.id && L.from && Math.abs(L.from - g.x) > 16)) fade(g, L);
    r.w.splice(i, 1); g.chain++; g.popped++; g.since++; if (is(g, 'chef')) cook(g, r, w);
    const crater = came && speed > 60 && is(g, 'comet') && !(craft && r.school) && smash(g, r, w); g.top = Math.max(g.top, g.chain);
    const up = !g.on.prize && !craft && g.chain % 8 === 0, pts = craft ? g.chain : (r.big ? Math.min(FLIP.boss.pts, LADDER[Math.min(6, g.chain - 1)]) : g.chain <= 7 ? LADDER[g.chain - 1] : 8000) * (g.fever ? HITS.fever.times : 1);
    g.score += pts; if (up) g.lives = Math.min(5, g.lives + 1);
    g.vy = -skimOf(g);
    if (g.on.last) { let n = 0, q = w; while ((q = after(r, q.x, !n && crater ? POWER.comet.pops + .4 : 1.7))) n++; g.build = n ? Math.min(1, (g.step - 1) / Math.max(1, g.step + n - 2)) : 1; g.edge = !n && !(r.big === RUN && g.charge);
      if (g.on.share) { const was = g.ripe && !came, giant = r.big === RUN; g.ripe = giant ? g.edge : popped(r) >= needOf(r) && (!craft || !!r.school); g.build = giant ? g.build : craft && !r.school ? .25 * popped(r) / r.f : g.ripe ? 1 : popped(r) / needOf(r); if (g.ripe && !was && !giant) g.events.push({ k: 'ripe', x: w.x, y: wy + 10 }); if (g.edge && !g.ripe && g.lines.length) for (const L of g.lines.filter(L => L.p === r.id)) fade(g, L); } }
    g.events.push({ k: 'pop', x: w.x, y: wy + 10, c: w.c ?? r.col, n: g.chain, pts, up, last: !r.w.some(q => q.x > w.x), high: !!r.high, ...(g.on.last && { build: g.build, edge: g.edge && (!g.on.share || r.big === RUN) }), ...(g.on.share && { ripe: g.ripe }), ...(r.big ? { big: w.i + 1, of: r.big.length, sum: r.sum = (r.sum || 0) + pts, boss: r.big === RUN } : null) }); if (craft) { if (r.part && g.boss && !g.charge && ++g.runHits >= CRAFT.need) { g.charge = true; if (g.on.moment && g.wait && g.boss) g.wait.x = g.boss.x + behind(g); g.events.push({ k: 'charge', x: w.x, y: wy + 10 }); } } else if (clean || g.owed) { g.owed = false; faster(g, sp(g).row); }
    if (r.big) { g.extra += pts; if (!g.curve && (r.hit + 1) % sp(g).big === 0) faster(g, sp(g).row); if (++r.hit === FLIP.boss.need && r.big === RUN) { g.charge = true; if (g.on.moment && g.wait && g.boss) g.wait.x = g.boss.x + behind(g); g.events.push({ k: 'charge', x: w.x, y: wy + 10 }); } }
    if (perfect && !r.gift) { g.streak++; const start = !g.fever && g.streak >= HITS.fever.row; if (start) g.fever = true; g.events.push({ k: start ? 'fever' : 'perfect', n: g.streak, x: w.x, y: wy + 10 }); }
    if (trip(g) && ++g.deep >= FLIP.sea.goal && !r.w.some(q => q.x > w.x)) { bubble(g, 'home'); return; }
    if (r.big === RUN && g.charge && g.boss && !after(r, w.x)) { const B = g.boss; thrown(g, -T.leap); g.lockT = 0; throwTo(g, g.vy, B.x, rings(B.y, B.r)); return; }
    if (g.buf > 0 && !(craft && g.tapT > g.t - .01)) jump(g, 'head'); else { straight(g, true); g.big = 0; if (r.big || g.under || g.on.speed || g.on.roll) roll(g, r, w, crater); else if (r.ice && after(r, w.x)) g.big = g.v + T.walk; if (crater) leapOver(g, r, w); if (g.edge) g.vy = -EDGE.hop * slack(g) * (g.curve ? 1 + .25 * Math.max(0, slack(g) - 2) : 1); }
  }
  // On a long row the hop and the speed are set for each head, so that he meets the next one exactly on its beat.
  // Under water too, and on every row with speed on, so that no head is skipped at any level: a skipped last one would be the end of the run there.
  //   In a shoal the next one swims deeper or higher: the hop goes there on the same beat (g.next), also when he is still on his way up to him.
  function roll(g, r, w, wide) {
    const q = r.w.find(q => q.x > w.x); if (!q && r.big === RUN && g.charge) { g.big = 330; return; } if (!q || q.x - w.x > T.gap * (wide ? POWER.comet.pops : 1) + 1) return; const dd = (yOf(r, q) - yOf(r, w)) / tall(g);
    const to = n => { if (!g.under) return; g.vy = -T.g / 120 * (n + .5) / 2 - dd * 120 / n; g.aimed = true; g.next = { r: r.id, j: q.j, t: (n - 1.5) / 120 }; };
    if (!r.big) { if (wide) return; g.big = (q.x - (w.x - g.x) * .5 - g.x) / beat(g) * 120 - (r.on && !r.ice && !r.still ? T.walk : 0); to(beat(g)); return; }
    const n = r.big[q.i].t - r.big[w.i].t; if (wide) g.hopT = n / 120; g.vy = -T.g / 120 * (n + .5) / 2; g.big = (q.x - (w.x - g.x) * .5 - g.x) / n * 120; to(n);
  }
  // The chef: the count runs on from row to row. What he tossed pops on its own time, in step().
  function cook(g, r, w) { const C = POWER.chef; if (g.toss > 0) { g.toss--; g.pan.push({ t: C.up, y: yOf(r, w) + 74, c: r.col }); g.events.push({ k: 'toss', x: w.x, y: yOf(r, w) + 10, c: r.col }); } else if (++g.cook >= C.every) { g.cook = 0; g.toss = C.toss; } }
  function pans(g, dt) {
    for (const p of g.pan) p.t -= dt; while (g.pan.length && g.pan[0].t <= 0) { const p = g.pan.shift(); if (!g.chain) continue; g.chain++; g.popped++; g.since++; g.top = Math.max(g.top, g.chain); const pts = worth(g, ROCKET.pts * (g.fever ? HITS.fever.times : 1)); g.score += pts; g.events.push({ k: 'pop', x: g.x + 14, y: p.y, c: p.c, n: g.chain, pts, last: false, shock: true, tossed: true }); }
  }
  // The comet: the nearest fish go with the one he hits. Then he bounces over the hole he made, to the next one.
  function smash(g, r, w) {
    let n = 1; for (; n < POWER.comet.pops; n++) { let b = -1; r.w.forEach((q, j) => { const d = Math.abs(q.x - w.x); if (d < T.gap * (POWER.comet.pops - .5) && (b < 0 || d < Math.abs(r.w[b].x - w.x))) b = j; }); if (b < 0) break; blast(g, r, b); g.since++; }
    g.events.push({ k: 'crater', x: w.x, y: yOf(r, w), n }); return n > 1;
  }
  function leapOver(g, r, w) { if (g.edge || r.big) return; const q = after(r, w.x, POWER.comet.pops + .4); if (!q || q.x - w.x < T.gap * 1.3) return; const t = (q.x - g.x - 4) / (g.v - (r.on && !r.ice ? r.dir * T.walk : 0)); g.big = 0; g.hopT = t; g.vy = -T.g * t / 2 - (yOf(r, q) - yOf(r, w)) / tall(g) / t; if (g.under) g.aimed = true; }
  // The captain: where would he come down? If that is short of the row, the wind makes up for it.
  function borne(g) {
    if (g.on.craft) {   // only for a leap off a fish that falls short, and only when the wind can really make up for it
      const A = g.met !== -1 && g.jumps === 1 && ahead1(g, 'head', 6), M = g.mark; if (!A || (M && M.x > A.x - 3)) return 0; const t = flight(g.y - A.b, g.vy, pull(g)), d = A.x - 1 - g.x - g.hv * t, a = d / t; return g.y > A.b + T.head && t > 0 && a > 0 && a < g.v * POWER.captain.carry ? a : 0; }
    const M = g.minis.find(m => m.st === 'wait' && m.x > g.x); if (M) { const t = fall(g, g.y - M.y - M.r - 10, g.vy, pull(g)), d = M.x - 6 - g.x - g.hv * t; return d > 0 && t > 0 ? Math.min(g.v * POWER.captain.carry * Math.min(1, Math.abs(g.wind) * 2), d / t) : 0; }
    for (const r of rowsOf(g)) { if (!r.w.length || r.w[r.w.length - 1].x < g.x + 12) continue; const hy = yOf(r, r.w.find(w => w.x > g.x + 6)); if (hy + T.head > g.y) continue;
      const t = fall(g, g.y - hy, g.vy, pull(g)), at = g.x + g.hv * t, go = r.on && !r.big && !r.ice ? r.dir * T.walk * t : 0; if (r.w.some(w => Math.abs(w.x + go - at) < T.reach - 2)) return 0;
      const f = r.w.find(w => w.x > g.x + 6), d = f.x + go - 5 - at; return d > 0 && t > 0 ? Math.min(g.v * POWER.captain.carry * Math.min(1, Math.abs(g.wind) * 2), d / t) : 0; }
    return 0;
  }
  // Any landing, on a head or on the ground, puts him back to running speed. That keeps the row's rhythm the same after every slide.
  function straight(g, keep) { g.carry = 1; g.mark = null; g.hover = is(g, 'bee') ? POWER.bee.hover : 0; g.aim = aimOf(0, 0); g.shape = 0; g.aimed = false; g.s = 0; g.ax = g.tx; g.air = g.on.air ? 1 : 0; }
  // A landing that was not perfect: the streak is over, and the fever with it.
  function slip(g) { if (g.fever && g.cool > 0) return; if (g.fever) g.events.push({ k: 'cool' }); g.fever = false; g.streak = 0; }
  // Solid ground: the chain is paid out here and nowhere else.
  function cash(g) {
    const P = HITS.prize, tier = P.at.filter(n => g.chain >= n).length; if (!tier) return;
    const pts = P.pts * (g.fever ? HITS.fever.times : 1); g.score += pts; g.paid++; if (tier > 1) g.spare = Math.min(P.most, g.spare + 1); const life = g.on.chain ? g.chain >= HARD.life[Math.min(g.bought, HARD.life.length - 1)] : tier > 2; if (life) { g.bought++; g.lives = Math.min(g.on.chain ? HARD.lives : P.most, g.lives + 1); }
    g.events.push({ k: 'prize', tier, life, pts, n: g.chain, x: g.x, y: g.y });
  }
  // On the high road, by a head or by a deck. It counts once for each road.
  function climb(g) { g.up = true; if (g.hi && g.road !== g.hi) { g.road = g.hi; g.events.push({ k: 'high', x: g.x, y: g.y }); } }
  function touch(g, y, deck) {
    g.loft = 0;    g.big = 0; g.charge = false; g.edge = g.ripe = false; g.y = y; g.ground = true; g.jumps = 0; g.deck = deck; if (deck) climb(g); else g.up = false; g.vy = 0; straight(g);
    const late = g.on.leap && g.fresh && g.chain; if (late || (g.shock && g.chain)) g.hang = Math.max(late ? g.rate * (LEAP.late - (LEAP.late - HARD.late) * tight(g)) : 0, g.shock ? (shockOf(g) - g.shock.d) / ROCKET.speed + .05 : 0); else settle(g);
    if (g.mode !== 'run') return;
    g.events.push({ k: 'land', x: g.x, y: g.y });
    if (g.buf > 0) jump(g, late ? 'row' : 'ground');
  }
  // The landing counts: the chain is paid out and over.
  function settle(g) {
    g.lit = g.runHits = 0; if (g.on.craft) g.met = -1; g.hang = 0; g.fresh = false; if (g.on.open && g.chain) { g.top = Math.max(g.top, g.chain); return crash(g, 'ground'); }   // open speed: one touch of the ground and the run is over
    if (g.on.prize) cash(g); if (g.on.fever) slip(g); g.met = -1; g.power = 0;
    if (g.chain) { const n = g.chain; g.missed = true; slower(g); g.events.push({ k: 'chain', n: g.chain }); g.chain = 0; lower(g, n); }
  }
  // ---- the rocket landing
  function slamDown(g) { g.rocket = false; g.power = 0; g.slam = { t: 0 }; g.shape = 0; g.buf = 0; g.fresh = false; g.hang = 0; g.s = 0; g.vy = -ROCKET.lift; g.ground = false; g.events.push({ k: 'slam', x: g.x, y: g.y }); }
  const slam = g => { if (g.mode === 'run' && g.rocket && !g.ground && !g.slam && !trip(g) && !g.charge && !g.drill && !g.bore && g.lockT <= 0) slamDown(g); };   // for a keyboard
  // On the way down. Over a hole he is carried on to the next piece of ground, so an earned slam never ends in the sea.
  function plunge(g, dt) {
    const m = g.slam; m.t += dt; if (m.t < ROCKET.hang) { g.hv = g.v * .5; g.vy = -ROCKET.lift * (1 - m.t / ROCKET.hang); return; }
    const s = segAt(g, g.x), over = s ? s.y <= g.y + 5.5 : !!(g.wait && g.wait.open && !g.segs.some(s => s.b > g.x)); g.hv = g.v * (over ? .35 : T.fwd); g.vy = over ? (free ? Math.max(ROCKET.dive, g.vy + T.g * 2 * dt) : ROCKET.dive) : g.wall ? -240 : 0;
  }
  function boom(g, y, deck) {
    g.y = y; g.deck = null; g.up = !!deck; g.slam = null; g.shock = { x: g.x, y, d: 20 }; g.events.push({ k: 'boom', x: g.x, y });
    g.loft = 0; straight(g); g.aimed = true; g.ground = false; g.vy = -T.leap * lift(g); g.jumps = 0; g.popT = 9; g.offT = 9; g.met = -1; g.fresh = g.on.leap; if (g.on.craft) { const A = ahead1(g, 'boom', CRAFT.shock + 4); if (A) { const t = flight(g.y - A.b, g.vy, pull(g)), k = (A.x - g.x) / (g.v * t); if (k <= T.fwd) { g.mark = { x: A.x, b: A.b }; g.carry = k; } } }   // the ground throws him back up, chain and all
  }
  function blast(g, r, i) {
    r.f ??= fishOf(r); const w = r.w[i]; r.w.splice(i, 1); if (w.k === 'u') { g.events.push({ k: 'crack', x: w.x, y: yOf(r, w) + 10 }); return; }
    g.chain++; g.popped++; g.top = Math.max(g.top, g.chain); const pts = worth(g, ROCKET.pts * (g.fever ? HITS.fever.times : 1)); g.score += pts;
    if (g.on.craft && r.part && g.boss && !g.charge && ++g.runHits >= CRAFT.need) { g.charge = true; if (g.on.moment && g.wait && g.boss) g.wait.x = g.boss.x + behind(g); g.events.push({ k: 'charge', x: w.x, y: yOf(r, w) + 10 }); }
    if (r.big) { g.extra += pts; r.sum = (r.sum || 0) + pts; if (++r.hit === FLIP.boss.need && r.big === RUN) { g.charge = true; if (g.on.moment && g.wait && g.boss) g.wait.x = g.boss.x + behind(g); g.events.push({ k: 'charge', x: w.x, y: yOf(r, w) + 10 }); } }   // the shock helps towards full speed too
    g.events.push({ k: 'pop', x: w.x, y: yOf(r, w) + 10, c: w.c ?? r.col, n: g.chain, pts, last: false, shock: true });
  }
  const shockOf = g => g.on.craft ? CRAFT.shock : ROCKET.reach;
  function rumble(g, dt) {
    const q = g.shock; q.d += ROCKET.speed * dt;
    for (const r of rowsOf(g)) for (let i = 0; i < r.w.length; i++) { const dx = r.w[i].x - q.x; if (dx > shockOf(g) || dx > q.d) break; if (dx > -Math.min(q.d, ROCKET.behind)) blast(g, r, i--); }
    for (const f of g.foes) { const dx = f.x - q.x; if (dx < q.d && dx < shockOf(g) && dx > -ROCKET.behind) { f.dead = true; g.events.push({ k: 'crack', x: f.x, y: f.y + 10 }); } }
    const hit = x => x - q.x < q.d && x - q.x < shockOf(g) && x - q.x > -ROCKET.behind;
    for (const m of g.minis) if (m.st === 'wait' && hit(m.x)) fat(g, m); for (const r of g.rows) if (r.guard && hit(r.gx)) { r.guard = false; g.events.push({ k: 'crack', x: r.gx, y: r.y + MINI.br }); }
    if (q.d >= shockOf(g)) g.shock = null;
  }
  function hurt(g, why) {
    if (g.hang > 0) settle(g); if (g.mode !== 'run') return; const keep = g.on.prize && g.lives > 0; if (g.on.fever) slip(g);
    if (!keep) lose(g); g.deck = null;
    crash(g, why);
  }
  function lose(g) { g.missed = true; g.power = 0; g.lit = g.runHits = 0; const n = g.chain; if (g.chain) { slower(g); g.events.push({ k: 'chain', n: g.chain }); } g.chain = 0; g.loft = 0; if (n) lower(g, n); }
  const result = g => g.on.chain ? g.top : g.score;                             // what a run is worth, and what the record is
  function crash(g, why) {
    if (g.lives > 0) { g.lives--; g.safe = T.safe; g.vy = -400; g.jumps = 0; g.ground = false; straight(g); g.y = Math.max(g.y, 0); g.events.push({ k: 'saved', x: g.x, y: g.y }); return; }
    g.mode = 'rest'; g.restT = 0; g.last = g.score; g.lastChain = g.top; g.why = why;
    const nb = g.from === 1 && !g.nearRun && !g.ready && result(g) > g.best; if (nb) g.best = result(g); g.bestChain = Math.max(g.bestChain, g.top);
    g.events.push({ k: 'end', x: g.x, y: g.y, why, nb, n: g.score, top: g.top });
  }

  // gust = which way it blows, from the first warning on. wind = how hard it pushes now, -1 to 1.
  function blow(g, dt) {
    const cap = is(g, 'captain'), w = cap ? 1 : g.on.craft ? 0 : LEVELS[g.on.open ? 0 : g.level - 1].wind, W = T.wind, rest = cap ? POWER.captain.calm : W.calm; if (!w) { g.wind = g.gust = 0; return; }
    if (!g.gust) { if ((g.calm -= dt) <= 0) { const r = g.gusts || g.rnd; g.gust = w === 1 || r() < 0.5 ? 1 : -1; g.gustT = 0; g.events.push({ k: 'gust', d: g.gust }); } return; }
    g.gustT += dt; const u = g.gustT - W.warn; g.wind = g.gust * Math.max(0, Math.min(1, u / W.ramp, (W.blow - u) / W.ramp));
    if (u >= W.blow) { g.gust = g.wind = 0; g.calm = rest[0] + (g.gusts || g.rnd)() * (rest[1] - rest[0]); }
  }

  function step(g, dt) {
    use(g);    g.t += dt; if (g.on.craft && g.mode === 'run') fill(g);
    const want = g.mode === 'rest' ? (g.runs ? 0 : 1.2) : (g.ground ? 2.4 : 9) * (1 + .5 * g.pace);
    g.spin += (want - g.spin) * Math.min(1, dt * (g.ground ? 5 : 16)); g.phi += g.spin * 6.2832 * dt;
    if (g.mode === 'rest') { g.restT += dt; return; }
    if (g.on.speed && g.curve) pickUp(g, dt); else if (g.on.speed) { if (g.ground && !g.chain) g.pace = Math.max(0, g.pace - sp(g).bleed * dt); if (g.surge) g.surge = Math.max(0, g.surge - dt / RUSH.over); g.rate += (1 + (capOf(g.v, sp(g)) - 1) * g.pace + RUSH.kick * g.surge - g.rate) * Math.min(1, dt * sp(g).ease); }
    const goal = LEVELS[g.on.open ? 0 : g.level - 1].v; g.v += Math.max(-24 * dt, Math.min(24 * dt, goal - g.v));   // the next level's speed arrives over a third of a second
    if (trip(g)); else if (g.on.boss) stages(g); else if (!g.on.open && !g.wait && g.level < LEVELS.length && g.score >= GATES[g.level - 1]) openGate(g);
    { const W = WATER, floats = g.under && !g.ground && !g.slam && !g.bore && !g.drill && g.popT > .16 + g.hopT; g.tide += ((floats ? g.vy > 0 ? W.down : W.up : 1) - g.tide) * Math.min(1, dt * W.ease); }
    if (g.wait && !g.wait.side && g.x >= g.wait.x) arrive(g, g.wait);
    if (g.cool > 0) g.cool -= dt;
    if (g.lockT > 0) g.lockT -= dt;
    if (g.boss) { const B = g.boss; B.t += dt; if (B.to && B.st === 'wait') { const u = Math.min(1, B.t / FLIP.boss.slide); B.x = B.from + (B.to - B.from) * (1 - (1 - u) ** 2); } if (B.st !== 'wait' && B.st !== 'drill' && B.x < g.x - 400) g.boss = null; }
    if (g.drill) { drilling(g, dt); return; } if (g.bore) { boring(g, dt); return; }
    if (g.daze) { if ((g.daze.t -= dt) > 0) return; const late = g.daze.late; g.daze = null; g.jumps = 0; g.safe = T.safe; if (late) Object.assign(g, { vy: -FLIP.boss.late, ground: false, lockT: .3 }); else past(g, -FLIP.boss.bonk, true); }
    if ((!trip(g) || is(g, 'captain')) && !(g.boss && g.boss.st === 'wait')) blow(g, dt); if (g.pan.length) pans(g, dt);
    if (g.hang > 0 && (g.hang -= dt) <= 0) { settle(g); if (g.mode !== 'run') return; } if (g.shock) rumble(g, dt);
    if (g.buf > 0 && (g.buf -= dt) <= 0) { g.buf = 0; if ((g.air || (g.spare && !g.on.craft)) && !g.ground) jump(g, 'air'); } g.popT += dt; g.safe = Math.max(0, g.safe - dt);

    // forward
    // The launch sets his speed, as the slide aimed it. Steering adds a little or takes a little away, and only in the air.
    g.shape = Math.max(0, g.shape - dt);
    const flying = !g.ground && g.popT > 0.16 + g.hopT;
    if (flying && g.key) g.s = clamp(g.s + g.key * dt * 9);
    g.base += (g.v * g.aim.far * g.carry - g.base) * Math.min(1, dt * (g.aim.w ? 26 : 34));
    if (flying) { const w = g.v * steerOf(g.s) * (is(g, 'comet') ? POWER.comet.steer : 1); g.off += Math.max(-T.push * dt, Math.min(T.push * dt, w - g.off)); } else g.off -= g.off * Math.min(1, dt * 34);
    g.hv = Math.max(g.v * T.slow, Math.min(g.v * T.fwd, g.base + g.off)) + (flying && !is(g, 'captain') ? g.v * T.wind.push * g.wind : 0);
    if (g.mark) keepMark(g);
    if (flying && g.vy > 0 && g.jumps && is(g, 'comet')) g.hv *= POWER.comet.fast;
    g.borne = false; if (flying && g.vy > 0 && g.wind && !g.slam && !g.out && is(g, 'captain')) { const a = borne(g); if (a > 1) { g.hv += a; g.borne = true; g.mark = null; } }
    if (g.hover > 0) { const on = flying && g.held && g.vy >= 0 && !g.slam && !g.out && g.lockT <= 0 && (g.float > 0 || !soon(g)); if (on && !g.float) g.events.push({ k: 'hover', x: g.x, y: g.y }); g.float = on ? g.float + dt : 0; if (on) { g.hover -= dt; g.vy = 0; g.hv = g.v * Math.max(T.slow, POWER.bee.drift + POWER.bee.steer * g.s); } } else g.float = 0;
    if (g.big) { if (g.popT > .16 + g.hopT) g.big = 0; else { g.hv = g.big; g.off = 0; } }
    if (g.slam) plunge(g, dt);
    const nx = g.x + g.hv * dt, ahead = segAt(g, nx + 6);
    if (g.rise && (g.y >= 0 || g.vy > 0)) g.rise = false; g.wall = !!ahead && ahead.y > g.y + 5 && !g.rise;
    if (!g.wall) g.x = nx;

    // up and down
    const s = segAt(g, g.x), py = g.y;
    if (!g.ground) g.deck = null; if (g.up && !g.ground && g.hi && g.y < g.hi.y - 20) g.up = false;
    if (g.deck) { if (g.x >= g.deck.b) { g.deck = null; g.ground = false; g.offT = 0; g.vy = 0; } }
    else if (g.ground) { if (!s || s.y < g.y - 0.5) { if (g.on.open && g.hang > 0) return settle(g); g.ground = false; g.offT = 0; g.vy = 0; } else g.y = s.y; }
    if (!g.ground) {
      g.offT += dt;
      const gr = g.vy < -T.skim - 5 && !g.held && !g.aimed ? T.gCut : T.g;
      if (g.float) g.vy = 0; else if (!g.slam) g.vy = g.out ? Math.min(FLIP.sea.rise, g.vy + gr * dt) : g.vy > 0 ? drop(g.vy, pull(g), dt) : Math.min(T.fall, g.vy + gr * dt); g.y -= g.vy * dt * tall(g);
    }

    // walkers
    parade(g, dt);
    for (const r of rowsOf(g)) {
      if (!r.on && r.x0 - g.x < r.wake) r.on = true;
      if (r.on && r.w.length) {
        const sg = r.seg || segAt(g, r.w[0].x) || segAt(g, r.w[r.w.length - 1].x);
        if (!r.still && r.dir < 0 && sg && r.w[0].x < sg.a + 12) { r.dir = 1; if (g.lines.length && r.w[r.w.length - 1].x > g.x) g.lines.filter(L => L.p === r.id).forEach(L => fade(g, L)); } else if (!r.still && r.dir > 0 && sg && r.w[r.w.length - 1].x > sg.b - 10) r.dir = -1;
        for (const w of r.w) { if (!r.big && !r.ice && !r.still) w.x += r.dir * T.walk * dt; w.ph += dt; if (w.hit) w.hit = Math.max(0, w.hit - dt * 4); }
      }
      if (r.guard) { if (r.on && r.w.length && !r.ice) r.gx += r.dir * T.walk * dt; if (Math.abs(r.gx - g.x) < 60 && near(g, r.gx, r.y, MINI.br, 5)) { if (g.slam) { r.guard = false; g.events.push({ k: 'crack', x: r.gx, y: r.y + MINI.br }); } else if (!g.safe) { enemy(g, r.gx, r.y + MINI.br); return; } } }
      for (let i = 0; i < r.w.length; i++) {
        const w = r.w[i], dx = w.x - g.x; if (dx > 40) break; if (dx < -20) continue;
        if (g.slam) { if (Math.abs(dx) < T.reach + 4 && g.y - yOf(r, w) <= T.head && g.y - yOf(r, w) > -14) blast(g, r, i--); continue; }
        const wy = yOf(r, w), h = g.y - wy, ph = py - wy, due = !!g.next && g.next.r === r.id && g.next.j === w.j;                       // his feet above their ground
        if (g.on.craft && g.big && r.id === g.met && g.popT < (beat(g) - .5) / 120) continue;   // one fish to the beat, never sooner
        if (Math.abs(dx) < T.reach && (due ? g.popT >= g.next.t : g.vy > -skimOf(g) - 4) && h <= T.head && (ph > (g.under || (r.high && !g.up && g.vy > 0) ? 0 : 6) || due) && !g.ground) { pop(g, r, i); break; }
        if (Math.abs(dx) < T.body && h < T.head - 5 && h > -14 && !trip(g) && !g.safe && !due && !(w.hit > 0) && (!g.under || (w.d < SHOAL.low && g.y < T.head)) && (!r.high || g.up)) { hurt(g, 'bump'); return; }
      }
    }
    if (g.birds.length) birds(g, py, dt);
    if (g.minis.length) { minis(g, dt); if (g.mode !== 'run') return; }
    if (g.foes.length) { foes(g, py); if (g.mode !== 'run') return; }
    // the coins
    if (g.plans.length) plot(g, COIN.work);
    if (g.coins.length) {
      const m = g.y + 12; g.coins = g.coins.filter(c => { if (c.gone != null) return g.t - c.gone < .25; if (Math.abs(c.x - g.x) < COIN.reach && Math.abs(c.y - m) < COIN.high) { g.got++; if (g.on.craft) purse(g); g.events.push({ k: 'coin', x: c.x, y: c.y, i: c.i, n: g.chain }); return false; } return c.x > g.x - 200; });
    }
    if (g.boss) { meetBoss(g); if (g.drill || g.bore || g.daze || g.mode !== 'run') return; }
    // the ground
    if (!g.ground && g.vy > 0) {
      const q = segAt(g, g.x); if (q && g.wait && g.wait.open && !g.under && g.y <= q.y) { crack(g, q.y); return; } const d = g.decks.find(d => g.x >= d.a && g.x < d.b && g.y <= d.y && py >= d.y - .5);
      const land = g.slam ? boom : touch; if (d) land(g, d.y, d); else if (q && g.y <= q.y && py >= q.y - 6) land(g, q.y, null);
    }
    if (g.vy > 0) {
      if (trip(g)) { if (g.y <= 0) { g.y = 0; g.vy = 0; g.events.push({ k: 'land', x: g.x, y: 0 }); settle(g); bubble(g, 'back'); } }
      else if (g.on.sea && (g.on.flip || !g.dived)) { if (g.y < FLIP.sea.at) cross(g, 'fall'); }
      else if (g.y < -70) hurt(g, 'sea');
    }
    // the road ahead, and tidy up behind
    while (g.nextX < far(g)) grow(g);
    if (g.rows.length && g.rows[0].x0 + (g.rows[0].big || g.on.open || free ? wide(g.rows[0]) : 0) + 400 < g.x && !(free && g.rows[1] && g.rows[1].x0 > g.x)) g.rows.shift();
    if (g.hi && g.hi.b + 400 < g.x) { g.hi = null; g.decks = []; g.hrows = []; }
    if (g.gates.length && g.gates[0].at && g.gates[0].x + 500 < g.x) g.gates.shift();
    if (g.segs.length > 1 && g.segs[0].b < g.x - 260) g.segs.shift();
  }
  const api = { FREE, freed, helpOf, MARCH, SKY, lift, leapt, due, high, beat, CRAFT, craft, LEAPT, SHARE, needOf, OPEN, PEAK, openRun, lockOf, SEA, DEEP, WATER, SHOAL, SHAPES, yOf, headY, tailY, school, tall, trip, wet, descend, RUNUP, topOf, ahead, SPEED, RUSH, VIEW, view, MINI, capOf, POWER, EDGE, grow, slam, T, HITS, FLIP, DIVE, ROCKET, LEAP, COIN, HARD, RUN, MID, wide, flight, progress, left, result, tight, holes, HOLES, FLIPS, FOE, seedOf, floor, roadY, rowsOf, GATES, LEVELS, make, reset, step, press, slide, release, key, segAt, full, aimOf, steerOf };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
