// Top Pop's sound: the band, the pops, the jump and the spin. All of it is made here in code; nothing is sampled.
// Everything shares one key (D hijaz) and one clock: a pop is a sixteenth note, so the player plays along with the band.
(function (root) {
  const STEP = 13 / 120;                 // seconds: the time between two pops of a row, at every running speed. 138.5 beats a minute
  const LEVEL = { master: 0.9, music: 0.33, sfx: 0.42, spin: 0.020 };
  const RATE = 32000, TAU = Math.PI * 2, hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const SCALE = [0, 1, 4, 5, 7, 8, 10, 12]; // eight steps, D to D: a full row of eight climbs exactly one octave
  let ac, out, musicBus, sfxBus, duck, tone, echoIn, roomIn, spinV = null, muted = false, B = null, raw = null;

  // ---- instruments: each is a short sound worked out once, then replayed at any pitch
  function voices() {
    if (raw) return raw;
    let seed = 11; const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; }, exp = Math.exp, sin = Math.sin;
    const make = (sec, fn) => { const d = new Float32Array(Math.ceil(sec * RATE)); for (let i = 0; i < d.length; i++) { const s = i / RATE; d[i] = fn(s, i) * Math.min(1, s / .0008) * Math.min(1, (sec - s) / .012); } return d; };
    const band = (f, q) => { const w = TAU * f / RATE, a = sin(w) / 2 / q, c = Math.cos(w); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return x => { const y = (a * x - a * x2 + 2 * c * y1 - (1 - a) * y2) / (1 + a); x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };
    const high = k => { let l = 0; return x => { l += k * (x - l); return x - l; }; };
    const modes = (f, list) => s => { let v = 0; for (const [n, a, d] of list) v += a * sin(TAU * f * n * s) * exp(-s / d); return v; };
    const drum = (f, drop, dec) => s => sin(TAU * (f * s + drop * (1 - exp(-s * 30)))) * exp(-s / dec);
    const v = {};
    { const h = high(.5), b = drum(82, 2.4, .13), c = drum(168, .8, .05); v.dum = make(.42, s => .85 * b(s) + .4 * c(s) + .3 * h(noise()) * exp(-s / .004)); }
    { const b1 = band(1900, 2.2), b2 = band(4300, 1.6); v.tek = make(.13, s => { const n = noise(); return 1.5 * b1(n) * exp(-s / .02) + 1.1 * b2(n) * exp(-s / .013) + .35 * sin(TAU * 760 * s) * exp(-s / .018); }); }
    { const b1 = band(1250, 2.4); v.ka = make(.08, s => 1.6 * b1(noise()) * exp(-s / .014) + .22 * sin(TAU * 560 * s) * exp(-s / .012)); }
    { const b1 = band(1350, 1.1), b2 = band(2600, 1.4); v.clap = make(.2, s => { const n = noise(), e = [0, .011, .021].reduce((a, t) => a + (s >= t ? exp(-(s - t) / .005) : 0), 0) + (s > .026 ? 1.1 * exp(-(s - .026) / .045) : 0); return (b1(n) + .7 * b2(n)) * e; }); }
    { const h = high(.75), j = modes(1, [[6240, .1, .05], [7710, .09, .06], [9130, .07, .04]]); v.riq = make(.13, s => .5 * h(noise()) * Math.min(1, s / .004) * exp(-s / .024) + j(s)); }
    // a plucked string, for the oud and its low courses
    const string = (f, sec, damp, bright) => { const n = RATE / f, len = Math.floor(n), frac = n - len, buf = new Float32Array(len + 1); let lp = 0; for (let i = 0; i <= len; i++) { lp += bright * (noise() - lp); buf[i] = lp; } let k = 0, last = 0; const body = band(310, 1.2), nas = band(1150, 1.5); return make(sec, () => { const a = buf[k], b = buf[(k + 1) % (len + 1)], y = a * (1 - frac) + b * frac; buf[k] = damp * (.5 * y + .5 * last); last = y; k = (k + 1) % (len + 1); return 1.1 * y + 1.0 * body(y) + .8 * nas(y); }); };
    v.oud = string(hz(62), .85, .988, .55); v.bass = (() => { const f = hz(38), m = modes(f, [[1, .7, .30], [2, .42, .22], [3, .26, .14], [4, .14, .09], [6, .07, .05]]); return make(.62, s => m(s) + .15 * sin(TAU * f * 9 * s) * exp(-s / .012)); })();
    // the reed: two pipes a hair apart, so they beat against each other like a mijwiz
    { const f = hz(69), pipe = (g, ph) => { const p = []; for (let n = 1; n * g < 9000; n++) { const h = n * g, a = (1 / n) * (.35 + 1.6 * exp(-(((h - 1250) / 520) ** 2)) + .9 * exp(-(((h - 2900) / 700) ** 2))) * (n % 2 ? 1 : .6); p.push([TAU * h, a, ph * n]); } return p; }, p = [...pipe(f, 0), ...pipe(f * 1.0065, 1.3)]; const h = high(.6); v.reed = make(1.1, s => { const w = s + .00016 * sin(TAU * 5.6 * s) * Math.min(1, s / .25); let y = 0; for (const [o, a, c] of p) y += a * sin(o * w + c); return .3 * y + .03 * h(noise()); }); }
    // a wooden mallet bar, for the pops' notes
    v.bar = make(.55, modes(hz(74), [[1, .75, .15], [2, .1, .07], [3.98, .26, .04], [9.1, .1, .013]]));
    v.bell = make(1.1, modes(hz(74), [[1, .45, .34], [2.01, .26, .24], [3, .13, .15], [5.02, .08, .07]]));
    // the pop itself: a knock, a bubble that jumps up, a puff of air
    { const h = high(.5), b = band(1700, .8); let ph = 0; v.pop = make(.13, s => { const f = 340 + 1500 * Math.min(1, s / .036) ** 1.6; ph += f / RATE; return .75 * sin(TAU * ph) * exp(-s / .019) + .5 * h(noise()) * exp(-s / .0035) + .95 * b(noise()) * exp(-(((s - .022) / .026) ** 2)) + .55 * sin(TAU * (150 * s + 1.1 * (1 - exp(-s * 45)))) * exp(-s / .03); }); }
    // the jump: a string whipped off the top. Air, a rising wooden hum, and a flutter that speeds up as he spins up
    const whip = (sec, f0, f1, air) => { const b = band(1500, .7), b2 = band(3300, .9); let ph = 0, fl = 0; return make(sec, s => { const u = s / sec, f = f0 * Math.pow(f1 / f0, 1 - (1 - u) ** 2.2), e = Math.min(1, s / .006) * exp(-u * 3.1); ph += f / RATE; fl += (22 + 50 * u) / RATE; const am = .62 + .38 * sin(TAU * fl), n = noise(); return e * am * (.62 * sin(TAU * ph) + .26 * sin(TAU * 2 * ph) + .13 * sin(TAU * 3 * ph)) + air * (b(n) * (1 - u) + b2(n) * u) * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 1.5; }); };
    v.whip = whip(.26, hz(62), hz(74), .75); v.whip2 = whip(.24, hz(69), hz(81), .95);
    { const b = band(900, 1.4); v.land = make(.12, s => .7 * modes(1, [[420, .8, .022], [1130, .4, .012], [170, .7, .035]])(s) + .5 * b(noise()) * exp(-s / .018)); }
    { const m = modes(1, [[523, .34, .3], [1443, .26, .24], [2824, .18, .15], [4670, .1, .08]]), h = high(.7); v.clang = make(.6, s => m(s) + .35 * h(noise()) * exp(-s / .008)); }
    { const l = band(260, .6), b = band(1500, .7); v.bump = make(.42, s => .9 * sin(TAU * (62 * s + 3.2 * (1 - exp(-s * 24)))) * exp(-s / .1) + 1.3 * l(noise()) * exp(-s / .07) + .7 * b(noise()) * exp(-s / .02)); }
    { const b1 = band(700, .6), b2 = band(2600, .7); v.splash = make(.75, s => { const n = noise(); return 1.5 * b1(n) * exp(-s / .13) + 1.2 * b2(n) * Math.min(1, s / .03) * exp(-s / .17); }); }
    v.noise = make(2, noise);
    // even them out, so that a volume below means the same for every instrument
    for (const k in v) { let p = 0; for (const x of v[k]) p = Math.max(p, Math.abs(x)); for (let i = 0; i < v[k].length; i++) v[k][i] /= p; }
    return raw = v;
  }
  const PITCH = { oud: 62, bass: 38, reed: 69, bar: 74, bell: 74 };

  function build(ctx) {
    ac = ctx; B = {}; spinV = null; const v = voices();
    for (const k in v) (B[k] = ac.createBuffer(1, v[k].length, RATE)).copyToChannel(v[k], 0);
    const node = (k, to, set) => { const n = ac['create' + k](); set && set(n); to && n.connect(to); return n; };
    const clip = node('WaveShaper', ac.destination, n => { const cu = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i - 512) / 512; cu[i] = Math.abs(x) < .7 ? x : Math.sign(x) * (.7 + .24 * Math.tanh((Math.abs(x) - .7) / .24)); } n.curve = cu; });
    const comp = node('DynamicsCompressor', clip, n => { n.threshold.value = -9; n.ratio.value = 4; n.knee.value = 8; n.attack.value = .003; n.release.value = .12; });
    out = node('Gain', comp, n => n.gain.value = muted ? 0 : LEVEL.master);
    sfxBus = node('Gain', out, n => n.gain.value = LEVEL.sfx);
    tone = node('BiquadFilter', out, n => { n.type = 'lowpass'; n.frequency.value = 15000; n.Q.value = .4; });
    duck = node('Gain', tone); musicBus = node('Gain', duck, n => n.gain.value = LEVEL.music);
    // one small room for everybody, and an echo in time with the band
    const room = node('Convolver', out); room.buffer = (() => { // an echo room has to be made at the device's own rate
      const n = Math.ceil(ac.sampleRate * .5), b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const s = i / ac.sampleRate; lp += (.75 - .9 * s) * (Math.random() * 2 - 1 - lp); d[i] = s < .006 ? 0 : lp * Math.exp(-s / .11) * Math.min(1, (.5 - s) / .02); } } return b; })(); roomIn = node('Gain', room, n => n.gain.value = .5);
    const back = node('Gain', null, n => n.gain.value = .32), soft = node('BiquadFilter', back, n => { n.type = 'lowpass'; n.frequency.value = 2400; }), wait = node('Delay', soft, n => n.delayTime.value = STEP * 3); soft.connect(out); back.connect(wait); echoIn = wait;
  }
  const now = at => at ?? ac.currentTime;
  // o: midi note, or rate; pan; echo and room = how much is sent there; len = cut it after this long; bus
  function hit(name, at, vol, o = {}) {
    const s = ac.createBufferSource(), g = ac.createGain(), r = o.rate || (o.midi != null ? Math.pow(2, (o.midi - PITCH[name]) / 12) : 1); s.buffer = B[name];
    s.playbackRate.setValueAtTime(r * (o.from || 1), at); if (o.from) s.playbackRate.setTargetAtTime(r, at + .02, .009);
    g.gain.setValueAtTime(vol, at); if (o.len) { g.gain.setValueAtTime(vol, at + o.len); g.gain.linearRampToValueAtTime(0, at + o.len + .03); }
    s.connect(g); let e = g; if (o.pan && ac.createStereoPanner) { e = ac.createStereoPanner(); e.pan.value = o.pan; g.connect(e); }
    const bus = o.bus || sfxBus, lv = o.bus ? LEVEL.music : LEVEL.sfx; e.connect(bus);
    for (const [k, to] of [['echo', echoIn], ['room', roomIn]]) if (o[k]) { const q = ac.createGain(); q.gain.value = o[k] * lv; e.connect(q); q.connect(to); }
    s.start(at); if (o.len) s.stop(at + o.len + .05);
  }

  // ---- the band. A 24-bar dabke: A A B B, then a turn where the oud and the claps answer each other.
  // A tune bar is a list of [step, note, length in steps]; a ' on the length means a grace note from above.
  const D = 62, Eb = 63, Fs = 66, G = 67, A = 69, Bb = 70, C = 72, D2 = 74, Eb2 = 75;
  const a1 = [[0, D2, 2, 1], [2, D2, 1], [3, Eb2, 1], [4, D2, 2], [6, C, 2], [8, Bb, 2, 1], [10, A, 2], [12, Bb, 1], [13, A, 1], [14, G, 2]], a2 = [[0, A, 4, 1], [4, Fs, 2], [6, G, 2], [8, A, 2, 1], [10, Bb, 1], [11, A, 1], [12, G, 1], [13, Fs, 1], [14, Eb, 2]], a3 = [[0, Fs, 2, 1], [2, G, 2], [4, A, 2], [6, Fs, 2], [8, G, 1], [9, A, 1], [10, G, 1], [11, Fs, 1], [12, Eb, 2], [14, Fs, 2]], a4 = [[0, D, 4], [6, D, 1], [7, Eb, 1], [8, Fs, 2], [10, G, 2], [12, A, 4, 1]], a5 = [[0, D, 3], [3, D, 1], [4, D, 3], [8, A, 1], [9, Bb, 1], [10, C, 2], [12, D2, 4, 1]];
  const b1 = [[0, Bb, 3, 1], [3, A, 1], [4, Bb, 2], [6, C, 2], [8, D2, 4, 1], [12, C, 2], [14, Bb, 2]], b2 = [[0, A, 3, 1], [3, G, 1], [4, A, 2], [6, Bb, 2], [8, A, 6]], b3 = [[0, G, 3], [3, Fs, 1], [4, G, 2], [6, A, 2], [8, Bb, 2, 1], [10, A, 2], [12, G, 2], [14, Fs, 2]], b4 = [[0, Eb, 2], [2, Fs, 2], [4, G, 2], [6, Fs, 2], [8, D, 6, 1]], b5 = [[0, Eb, 1], [1, Fs, 1], [2, G, 1], [3, A, 1], [4, Bb, 1], [5, C, 1], [6, D2, 1], [7, Eb2, 1], [8, D2, 6, 1]];
  const TUNE = [a1, a2, a3, a4, a1, a2, a3, a5, b1, b2, b3, b4, b1, b2, b3, b5];
  const ROOT = [38, 38, 38, 38, 38, 38, 38, 38, 43, 38, 43, 38, 43, 38, 43, 36, 38, 38, 36, 38, 38, 38, 36, 38];
  const RIFF = [[0, D], [2, D], [3, Eb], [4, Fs], [6, G], [7, Fs], [8, Eb], [10, D]], RIFF2 = [[0, A], [2, A], [3, Bb], [4, A], [6, G], [7, Fs], [8, G], [10, A]];
  const BASS = [[0, 0, .9], [3, 0, .45], [6, 7, .7], [8, 0, .85], [11, 12, .45], [14, 10, .55]];
  const M = { on: false, step: 0, next: 0, fix: 0, heat: 0, chain: 0, mode: 'rest' };
  const vary = i => .93 + .07 * Math.sin(i * 12.9898);   // no two strokes quite the same

  function play(i, t) {
    const s = i % 16, bar = Math.floor(i / 16) % 24, c = bar >= 16, rest = M.mode === 'rest', h = M.heat, m = (n, v, o) => hit(n, t, v * vary(i * 3 + n.length), Object.assign({ bus: musicBus }, o)), last = bar % 8 === 7;
    if (s === 0) M.heat = M.chain >= 8 ? 3 : M.chain >= 3 ? 2 : M.chain >= 1 ? 1 : Math.max(0, h - 1);   // cools one step a bar, so a new chain can catch it warm
    // derbake: dum tek . tek dum . tek, with ghost strokes that fill in as the chain grows
    if (last && s >= 12) m(s % 2 ? 'ka' : 'tek', .5 + .1 * (s - 12), { pan: .12 });
    else {
      if (s === 0 || s === 8) m('dum', .95); if (h > 1 && s === 11) m('dum', .5);
      if (s === 2 || s === 6 || s === 12) m('tek', .62, { pan: .12, room: .12 });
      if (s === 4 || s === 10 || s === 14 || (h > 0 && (s === 3 || s === 7 || s === 15))) m('ka', .3, { pan: -.12 });
    }
    if (!rest && (h > 0 || s % 4 === 2) && (h > 1 || s % 2 === 0)) m('riq', s % 4 === 2 ? .3 : .15, { pan: .3 });
    if (!rest && (h > 1 || c) && (s === 4 || s === 12 || (c && s === 14))) m('clap', h > 2 ? .6 : .46, { pan: -.18, room: .3 });
    for (const [q, n, v] of BASS) if (q === s) m('bass', v * .85, { midi: ROOT[bar] + n, len: STEP * (n ? 1.6 : 2.4) });
    if (c || rest) { if (bar % 2 === 0 || rest) for (const [q, n] of (bar % 8 === 2 || bar % 8 === 6 ? RIFF2 : RIFF)) if (q === s) m('oud', .62, { midi: n, echo: .18, room: .15, pan: -.15 }); }
    else if (s % 4 === 2) { const r = ROOT[bar] + 24; m('oud', .3, { midi: r + (s === 6 || s === 14 ? 7 : 12), pan: -.3 }); if (s === 14) m('oud', .2, { midi: r + 12, pan: -.3 }); }
    // the reed plays the tune during a run. With a long chain a second one joins, an octave up.
    if (!rest && !c) for (const [q, n, l, orn] of TUNE[bar]) if (q === s) { const len = STEP * l * .9; m('reed', .46, { midi: n, len, echo: .16, room: .2, pan: .05, from: orn ? 1.075 : 0 }); if (h > 2) m('reed', .15, { midi: n + 12, len, pan: .4 }); }
    if (c && !rest && bar % 2 === 1 && s === 0) m('reed', .34, { midi: D, len: STEP * 6, room: .3, echo: .2 });
  }
  // Called every frame (and by the tests with their own clock): write the next tenth of a second.
  function band(t) {
    if (!M.on) return;
    if (M.next < t - .25) M.next = t + .05;              // the phone was asleep
    while (M.next < t + .1) {
      play(M.step++, M.next); const f = Math.max(-.02, Math.min(.02, M.fix)); M.fix -= f; M.next += STEP + f; // lean towards the player's row, too little at a time to hear
    }
  }
  // The band follows the player: when a row starts between two beats, the beat slides over to it.
  const GRID = .012;
  function meet(t) { let e = (t + GRID - M.next) % STEP; if (e > STEP / 2) e -= STEP; if (e < -STEP / 2) e += STEP; M.fix = e; return M.on ? e : 9; }
  // The exact beat for a sound that came at t: a hair later if the beat is close, else at once.
  function onBeat(t) { if (!M.on) return t; let w = (M.next - t) % STEP; if (w < 0) w += STEP; return w < .03 ? t + w : t; }
  function dip(t, to, back) { duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(to, t, .008); duck.gain.setTargetAtTime(1, t + .07, back); }

  // ---- the player
  function pop(e, at) {
    const raw = now(at); meet(raw); const t = onBeat(raw), n = e.n - 1, tier = Math.floor(n / 8), note = 62 + SCALE[n % 8] + 12 * Math.min(1, tier);
    dip(t, .7, .1);
    hit('pop', t, .8, { rate: .97 + .02 * (n % 4), room: .1 });
    hit('bar', t + .006, .62, { midi: note, room: .22, echo: .08 }); hit('bar', t + .006, .2, { midi: note + 12 });
    if (tier > 1) hit('bell', t + .006, .16, { midi: note + 12, room: .3 });
    if (e.up) [74, 78, 81, 86].forEach((m, i) => { const q = t + STEP * (i + 1) * .5 + .05; hit('bell', q, .34, { midi: m, echo: .3, room: .3, pan: (i - 1.5) * .2 }); });
  }
  function jump(e, at) {
    const t = now(at);
    if (e.air) { hit('whip2', t, .78, { room: .2 }); [81, 86].forEach((m, i) => hit('bell', t + .03 + i * .055, .2, { midi: m, echo: .2 })); }
    else if (e.off) { dip(t, .7, .12); hit('whip', t, .85, { rate: 1.189, room: .2, echo: .1 }); }
    else hit('whip', t, .72, { room: .12 });
  }
  function land(at) { hit('land', now(at), .42, { room: .1 }); }
  function clang(at) { const t = now(at); dip(t, .55, .12); hit('clang', t, .6, { room: .25 }); }
  // the chain is over: two notes home, only if there was one worth hearing
  function bank(n, at) { const t = now(at); if (n < 3) return; hit('bar', t + .03, .4, { midi: 69, room: .25 }); hit('bar', t + .03 + STEP, .45, { midi: 62, room: .3 }); }
  function saved(at) { const t = now(at); hit('whip2', t, .8, { room: .2 }); [74, 78, 81].forEach((m, i) => hit('bell', t + .04 + i * .06, .3, { midi: m, echo: .2, room: .3 })); }
  function end(e, at) {
    const t = now(at); hit(e.why === 'sea' ? 'splash' : 'bump', t, .9, { room: .3 });
    [70, 69, 66, 63, 62].forEach((m, i) => hit('oud', t + .16 + i * STEP, .5 - i * .03, { midi: m, room: .3, echo: .1 }));
    if (e.nb) [74, 78, 81, 86].forEach((m, i) => hit('bell', t + 1.0 + i * STEP, .36, { midi: m, echo: .3, room: .3 }));
    // the band goes behind a door, and the oud keeps playing until the next run
    tone.frequency.cancelScheduledValues(t); tone.frequency.setTargetAtTime(520, t, .05); tone.frequency.setTargetAtTime(1700, t + 1.2, .6); dip(t, .3, .5); M.mode = 'rest'; M.chain = 0; M.heat = 0;
  }
  function go(at) {
    const t = now(at); tone.frequency.cancelScheduledValues(t); tone.frequency.setTargetAtTime(15000, t, .03); M.mode = 'run'; M.on = true; M.chain = M.heat = 0; M.fix = 0; M.next = t + .06; M.step = 0;
    hit('whip', t, .6, { room: .15 }); hit('dum', t, .5, {});
  }
  // The spin: a soft wooden hum, tuned to the band's own D, with a flutter at his turning speed. Far under everything else.
  function spin(g, at) {
    const t = now(at);
    if (!spinV) {
      const o = ac.createOscillator(), o2 = ac.createOscillator(), n = ac.createBufferSource(), nf = ac.createBiquadFilter(), am = ac.createGain(), l = ac.createOscillator(), ld = ac.createGain(), lp = ac.createBiquadFilter(), v = ac.createGain(), ng = ac.createGain();
      o.type = 'triangle'; o2.type = 'sine'; n.buffer = B.noise; n.loop = true; nf.type = 'bandpass'; nf.Q.value = 1.2; ng.gain.value = .8; am.gain.value = .6; ld.gain.value = .4; lp.type = 'lowpass'; lp.frequency.value = 2200; v.gain.value = 0;
      l.connect(ld); ld.connect(am.gain); o.connect(am); o2.connect(am); n.connect(nf); nf.connect(ng); ng.connect(am); am.connect(lp); lp.connect(v); v.connect(out); [o, o2, n, l].forEach(x => x.start(t)); spinV = { o, o2, nf, l, v, on: null };
    }
    const run = g.mode === 'run', air = run && !g.ground && !(g.chain && g.popT < .2), sp = air ? g.hv / g.v : 1, f = hz(50) * (air ? 1.5 * (.88 + .12 * sp) : 1), S = spinV;
    S.o.frequency.setTargetAtTime(f, t, .05); S.o2.frequency.setTargetAtTime(f * 2, t, .05); S.nf.frequency.setTargetAtTime(air ? 900 + 500 * sp : 620, t, .05); S.l.frequency.setTargetAtTime(Math.max(5, g.spin * 2.2), t, .05);
    S.v.gain.setTargetAtTime(!run ? 0 : air ? LEVEL.spin : g.ground ? LEVEL.spin * .7 : LEVEL.spin * .35, t, .04);
  }

  function unlock() {
    if (!ac) { const C = root.AudioContext || root.webkitAudioContext; if (!C) return; build(new C({ latencyHint: 'interactive' })); }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  }
  function event(e, at) {
    if (!ac) return; if (e.k === 'go') return go(at);
    if (at == null && ac.state !== 'running') return;
    if (e.k === 'pop') { M.chain = e.n; pop(e, at); } else if (e.k === 'jump') jump(e, at); else if (e.k === 'land') land(at); else if (e.k === 'clang') clang(at);
    else if (e.k === 'chain') { M.chain = 0; bank(e.n, at); } else if (e.k === 'saved') saved(at); else if (e.k === 'end') end(e, at);
  }
  function frame(g, at) { if (!ac || !g || (at == null && ac.state !== 'running')) return; spin(g, at); band(now(at)); }
  setTimeout(voices, 50);                                 // work the instruments out while the title is up, not on the first tap
  root.Sound = { STEP, LEVEL, M, unlock, event, frame, build, voices, setMuted(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : LEVEL.master, ac.currentTime, .02); }, sleep() { if (ac) ac.suspend(); } };
})(this);
