// Top Pop's sound: the band, the pops, the jump and the spin. All of it is made here in code; nothing is sampled.
// Everything shares one key (D major) and one clock: a pop is a sixteenth note, so the player plays along with the band.
(function (root) {
  const STEP = 13 / 120;   // the band has one tempo and one pitch, whatever the speed of the game
  //                // seconds: the time between two pops of a row, at every running speed. 138.5 beats a minute
  const LEVEL = { master: 0.9, music: 0.33, sfx: 0.42, spin: 0.020, wind: 0.09 };
  const RATE = 32000, TAU = Math.PI * 2, hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const SCALE = [0, 2, 4, 5, 7, 9, 11, 12]; // eight steps, D to D: a full row of eight climbs exactly one octave
  let ac, out, musicBus, sfxBus, duck, tone, echoIn, roomIn, spinV = null, windV = null, muted = false, B = null, raw = null;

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
    { const h = high(.5), b = drum(54, 2.6, .10), c = drum(150, 1.4, .035); v.kick = make(.34, s => .9 * b(s) + .5 * c(s) + .4 * h(noise()) * exp(-s / .003)); }
    { const b1 = band(1700, .8), h = high(.6), d = drum(205, .5, .05); v.snare = make(.2, s => { const n = noise(); return .6 * d(s) + 1.0 * b1(n) * exp(-s / .035) + .5 * h(n) * exp(-s / .055); }); }
    { const h = high(.85); v.hat = make(.07, s => h(noise()) * exp(-s / .013)); }
    { const h = high(.7); v.shake = make(.1, s => h(noise()) * Math.min(1, s / .014) * exp(-s / .024)); }
    { const m = drum(410, .5, .05), h = high(.5); v.bongo = make(.2, s => m(s) + .25 * sin(TAU * 1010 * s) * exp(-s / .016) + .4 * h(noise()) * exp(-s / .003)); }
    { const b1 = band(1350, 1.1), b2 = band(2600, 1.4); v.clap = make(.2, s => { const n = noise(), e = [0, .011, .021].reduce((a, t) => a + (s >= t ? exp(-(s - t) / .005) : 0), 0) + (s > .026 ? 1.1 * exp(-(s - .026) / .045) : 0); return (b1(n) + .7 * b2(n)) * e; }); }
    // a slapped bass: the thumb on the low string, and the finger snapping the high one off the frets
    { const f = hz(38), h = high(.5), m = modes(f, [[1, .7, .26], [2, .5, .20], [3, .36, .13], [4, .24, .09], [5, .16, .07], [6, .12, .05], [8, .08, .03]]); v.bass = make(.6, s => m(s) + .3 * h(noise()) * exp(-s / .003) + .2 * sin(TAU * f * 14 * s) * exp(-s / .010)); }
    { const f = hz(50), h = high(.5), p = []; for (let n = 1; n < 16; n++) p.push([n, .75 / Math.pow(n, .75), .16 / Math.pow(n, .55)]); const m = modes(f, p); v.snap = make(.3, s => m(s) + .55 * h(noise()) * exp(-s / .004)); }
    // a clean, short funk guitar string
    { const f = hz(62), n = RATE / f - .5, len = Math.floor(n), frac = n - len, buf = new Float32Array(len + 1); let lp = 0, k = 0, last = 0; for (let i = 0; i <= len; i++) { lp += .8 * (noise() - lp); buf[i] = lp; } const thin = high(.12); v.gtr = make(.4, () => { const N = len + 1, a = buf[k], b = buf[(k + 1) % N], y = a * (1 - (1 - frac)) + b * (1 - frac); buf[k] = .992 * (.5 * y + .5 * last); last = y; k = (k + 1) % N; return thin(y); }); }
    // the lead: a round, whistling synth with a slow wobble
    { const f = hz(74), h = high(.6); v.lead = make(1.1, s => { const w = s + .00012 * sin(TAU * 5.4 * s) * Math.min(1, s / .22), a = TAU * f * w, b = TAU * f * 1.004 * w; let y = 0; for (const [n, g] of [[1, 1], [2, .22], [3, .34], [5, .14], [7, .06]]) y += g * (sin(a * n) + .6 * sin(b * n)); return .4 * y + .1 * h(noise()) * exp(-s / .02); }); }
    // a wooden mallet bar, for the pops' notes
    v.bar = make(.55, modes(hz(74), [[1, .75, .15], [2, .1, .07], [3.98, .26, .04], [9.1, .1, .013]]));
    v.bell = make(1.1, modes(hz(74), [[1, .45, .34], [2.01, .26, .24], [3, .13, .15], [5.02, .08, .07]]));
    // the same bar, much longer: a bass marimba for the start of a chain. A phone can't play its lowest partial, so the ones above it are strong; the ear fills in the rest
    v.low = make(.7, modes(hz(50), [[1, .55, .24], [2, .62, .20], [3, .5, .15], [4, .34, .11], [6, .16, .05], [9.1, .1, .014]]));
    // the rocket landing: the dive whistles down, the ground answers. Its body sits at 90 to 400 Hz, where a phone still has a voice
    { const b = band(1900, 1.1); let ph = 0; v.dive = make(.42, s => { const u = s / .42; ph += 1500 * Math.pow(.2, u) / RATE; return .55 * sin(TAU * ph) * Math.min(1, s / .03) + .5 * b(noise()) * u; }); }
    { const l = band(190, .5), b = band(620, .6), h = high(.5); v.boom = make(1.3, s => { const n = noise(); return .6 * sin(TAU * (58 * s + 5 * (1 - exp(-s * 16)))) * exp(-s / .26) + .5 * sin(TAU * (116 * s + 7 * (1 - exp(-s * 20)))) * exp(-s / .16) + 1.5 * l(n) * exp(-s / .3) * (.7 + .3 * sin(TAU * 17 * s)) + 7 * b(n) * exp(-s / .22) * (.7 + .3 * sin(TAU * 17 * s)) + 1.1 * sin(TAU * (235 * s + 11 * (1 - exp(-s * 22)))) * exp(-s / .12) + .5 * h(n) * exp(-s / .008); }); }
    // the pop itself: a knock, a bubble that jumps up, a puff of air
    { const h = high(.5), b = band(1700, .8); let ph = 0; v.pop = make(.13, s => { const f = 340 + 1500 * Math.min(1, s / .036) ** 1.6; ph += f / RATE; return .75 * sin(TAU * ph) * exp(-s / .019) + .5 * h(noise()) * exp(-s / .0035) + .95 * b(noise()) * exp(-(((s - .022) / .026) ** 2)) + .55 * sin(TAU * (150 * s + 1.1 * (1 - exp(-s * 45)))) * exp(-s / .03); }); }
    // the jump: a string whipped off the top. Air, a rising wooden hum, and a flutter that speeds up as he spins up
    const whip = (sec, f0, f1, air) => { const b = band(1500, .7), b2 = band(3300, .9); let ph = 0, fl = 0; return make(sec, s => { const u = s / sec, f = f0 * Math.pow(f1 / f0, 1 - (1 - u) ** 2.2), e = Math.min(1, s / .006) * exp(-u * 3.1); ph += f / RATE; fl += (22 + 50 * u) / RATE; const am = .62 + .38 * sin(TAU * fl), n = noise(); return e * am * (.62 * sin(TAU * ph) + .26 * sin(TAU * 2 * ph) + .13 * sin(TAU * 3 * ph)) + air * (b(n) * (1 - u) + b2(n) * u) * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 1.5; }); };
    v.whip = whip(.26, hz(62), hz(74), .75); v.whip2 = whip(.24, hz(69), hz(81), .95);
    { const b = band(900, 1.4); v.land = make(.12, s => .7 * modes(1, [[420, .8, .022], [1130, .4, .012], [170, .7, .035]])(s) + .5 * b(noise()) * exp(-s / .018)); }
    { const m = modes(1, [[523, .34, .3], [1443, .26, .24], [2824, .18, .15], [4670, .1, .08]]), h = high(.7); v.clang = make(.6, s => m(s) + .35 * h(noise()) * exp(-s / .008)); }
    { const l = band(260, .6), b = band(1500, .7); v.bump = make(.42, s => .9 * sin(TAU * (62 * s + 3.2 * (1 - exp(-s * 24)))) * exp(-s / .1) + 1.3 * l(noise()) * exp(-s / .07) + .7 * b(noise()) * exp(-s / .02)); }
    { const b1 = band(700, .6), b2 = band(2600, .7); v.splash = make(.75, s => { const n = noise(); return 1.5 * b1(n) * exp(-s / .13) + 1.2 * b2(n) * Math.min(1, s / .03) * exp(-s / .17); }); }
    { const h = high(.55), b = band(5200, .5); v.crash = make(1.6, s => (h(noise()) + .6 * b(noise())) * (.6 * exp(-s / .06) + .5 * exp(-s / .5))); }
    v.noise = make(2, noise);
    // even them out, so that a volume below means the same for every instrument
    for (const k in v) { let p = 0; for (const x of v[k]) p = Math.max(p, Math.abs(x)); for (let i = 0; i < v[k].length; i++) v[k][i] /= p; }
    return raw = v;
  }
  const PITCH = { low: 50, gtr: 62, bass: 38, snap: 50, lead: 74, bar: 74, bell: 74, bongo: 60 };

  function build(ctx) {
    ac = ctx; B = {}; spinV = windV = null; const v = voices();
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

  // ---- the band. A bouncy 32-bar platform-game tune: hook, chorus, hook, then a breakdown for the bass and the bongos.
  // Chords are a bass root and three notes above it, two to a bar. Tunes are lists of [step, note, length in steps].
  const CH = { D: [38, 62, 66, 69], G: [43, 62, 67, 71], A: [45, 61, 64, 69], b: [47, 62, 66, 71], f: [42, 61, 66, 69], e: [40, 64, 67, 71] };
  const HOOK_CH = 'DDDDGGAADDbbGADD', CHORUS_CH = 'GGAAffbbGGAADDAA', BREAK_CH = 'DDDDeeGGDDDDeeGA', CHORDS = HOOK_CH + CHORUS_CH + HOOK_CH + BREAK_CH;
  const HOOK = [
    [[0, 81], [3, 78], [6, 81], [8, 83], [10, 81], [11, 78], [14, 74]], [[0, 76], [3, 78], [6, 76], [8, 74], [12, 69], [14, 71]],
    [[0, 74], [3, 71], [6, 74], [8, 79], [10, 78], [11, 76], [14, 74]], [[0, 76], [3, 73], [6, 76], [8, 81], [12, 79], [13, 78], [14, 76]],
    [[0, 81], [3, 78], [6, 81], [8, 83], [10, 81], [11, 78], [14, 74]], [[0, 78], [3, 74], [6, 78], [8, 83], [11, 81], [14, 78]],
    [[0, 79], [2, 78], [4, 76], [6, 74], [8, 73], [10, 76], [12, 79], [14, 76]], [[0, 74], [3, 78], [6, 81], [8, 86]]];
  const CHORUS = [
    [[0, 83, 3], [3, 81, 1], [4, 79, 4], [8, 78, 2], [10, 79, 2], [12, 81, 4]], [[0, 81, 3], [3, 79, 1], [4, 78, 2], [6, 76, 7]],
    [[0, 78, 3], [3, 76, 1], [4, 73, 4], [8, 76, 2], [10, 78, 2], [12, 81, 4]], [[0, 78, 6], [8, 74, 2], [10, 76, 2], [12, 78, 2], [14, 81, 2]],
    [[0, 83, 3], [3, 81, 1], [4, 79, 4], [8, 78, 2], [10, 79, 2], [12, 81, 4]], [[0, 81, 3], [3, 83, 1], [4, 85, 4], [8, 83, 2], [10, 81, 2], [12, 79, 2], [14, 76, 2]],
    [[0, 78, 2], [2, 81, 2], [4, 86, 7], [12, 83, 2], [14, 81, 2]], [[0, 81, 6], [8, 73, 1], [9, 74, 1], [10, 76, 1], [11, 78, 1], [12, 79, 1], [13, 81, 1], [14, 83, 1], [15, 85, 1]]];
  const ANSWER = [[8, 81], [10, 79], [11, 78], [14, 74]];
  // slap bass: [step, distance from the root, volume, snapped?]
  const BASS = [[0, 0, 1], [3, 0, .5], [5, 12, .6, 1], [8, 0, .9], [10, 7, .65], [11, 12, .7, 1], [14, 12, .55, 1]], BASS2 = [[0, 0, 1], [2, 12, .7, 1], [3, 0, .6], [5, 12, .7, 1], [6, 7, .7], [8, 0, .95], [10, 12, .75, 1], [11, 9, .6], [12, 7, .75], [14, 12, .75, 1], [15, 0, .45]];
  const M = { on: false, step: 0, next: 0, heat: 0, chain: 0, mode: 'rest' };
  const vary = i => .93 + .07 * Math.sin(i * 12.9898);   // no two strokes quite the same

  function play(i, t) { drums(i, t); tune(i, t); }
  function drums(i, t) {
    const s = i % 16, bar = Math.floor(i / 16) % 32, part = bar >> 3, rest = M.mode === 'rest', h = M.heat, m = (n, v, o) => hit(n, t, v * vary(i * 3 + n.length), Object.assign({ bus: musicBus }, o)), last = bar % 8 === 7, brk = part === 3 && !rest;
    if (s === 0) M.heat = M.chain >= 8 ? 3 : M.chain >= 3 ? 2 : M.chain >= 1 ? 1 : Math.max(0, h - 1);   // cools one step a bar, so a new chain can catch it warm
    // drums: kick and snare always; the last bar of eight ends in a roll
    if (s === 0 || s === 8 || (h > 1 && s === 10) || (part === 1 && s === 6)) m('kick', .9);
    if (s === 4 || s === 12) m('snare', .55, { room: .15 }); if (last && (s === 13 || s === 14 || s === 15)) m('snare', .22 + .1 * (s - 13), { room: .1 });
    if (s % 2 === 0) m('hat', s % 4 === 2 ? .26 : .13, { pan: .22 });
    // bongos come in with the first pop, claps with the third, a shaker with the eighth
    if (h > 0 || brk) { const b = { 2: 67, 3: 67, 6: 60, 7: 67, 10: 67, 11: 60, 14: 60, 15: 67 }[s]; if (b) m('bongo', s % 4 === 3 ? .42 : .58, { midi: b, pan: b > 60 ? -.35 : -.2, room: .1 }); }
    if (!rest && (h > 1 || brk) && (s === 4 || s === 12 || (brk && s === 14 && bar % 2))) m('clap', .5, { pan: .15, room: .3 });
    if (!rest && h > 2) m('shake', s % 4 === 2 ? .3 : .17, { pan: -.3 });
  }
  function tune(i, t) {
    const s = i % 16, bar = Math.floor(i / 16) % 32, part = bar >> 3, rest = M.mode === 'rest', h = M.heat, m = (n, v, o) => hit(n, t, v * vary(i * 3 + n.length), Object.assign({ bus: musicBus }, o)), last = bar % 8 === 7, brk = part === 3 && !rest;
    const ch = CH[CHORDS[bar * 2 + (s >> 3)]];
    for (const [q, n, v, up] of brk ? BASS2 : BASS) if (q === s) m(up ? 'snap' : 'bass', v * (up ? .5 : .85), { midi: ch[0] + n, len: STEP * (up ? .8 : 1.7) });
    // guitar: short chords between the beats
    if (s % 4 === 2 && !rest) for (let k = 1; k < 4; k++) m('gtr', part === 1 ? .2 : .24, { midi: ch[k], len: STEP * (s === 14 ? 1.3 : .7), pan: -.4 });
    // the marimba plays the hook, the synth sings the chorus. With a long chain the synth joins the hook too, below it.
    if (rest || part === 0 || part === 2) for (const [q, n] of HOOK[bar % 8]) if (q === s) { m('bar', .62, { midi: n, room: .2, echo: .14, pan: .1 }); m('bar', .2, { midi: n - 12, pan: .1 }); if (h > 2) m('lead', .16, { midi: n - 12, len: STEP * 1.6, pan: -.15 }); }
    if (brk && bar % 2) for (const [q, n] of ANSWER) if (q === s) m('bar', .6, { midi: n, room: .2, echo: .25, pan: .1 });
    if (part === 1 && !rest) { for (const [q, n, l] of CHORUS[bar % 8]) if (q === s) m('lead', .36, { midi: n, len: STEP * l * .9, room: .2, echo: .16, pan: .05 }); if (s % 4 === 0 || s % 4 === 3) m('bar', .2, { midi: ch[1 + (s >> 1) % 3] + 12, pan: .35 }); }
  }
  // Called every frame (and by the tests with their own clock): write the next tenth of a second.
  function band(t) {
    if (!M.on) return;
    if (M.next < t - .25) M.next = t + .05;              // the phone was asleep
    while (M.next < t + .1) {
      play(M.step++, M.next); M.next += STEP;
    }
  }
  // The exact beat for a sound that came at t: a hair later if the beat is close, else at once.
  function onBeat(t) { if (!M.on) return t; let w = (M.next - t) % STEP; if (w < 0) w += STEP; return w < .03 ? t + w : t; }
  function dip(t, to, back) { duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(to, t, .008); duck.gain.setTargetAtTime(1, t + .07, back); }

  // The giant row: one long climb. Up three steps and back one, a step higher every fourth pop, over three octaves; the engine doubles its speed on the beat.
  function giant(e, at) {
    const raw = now(at); const t = e.big === 1 ? onBeat(raw) : raw, i = e.big - 1, u = i / (e.of - 1), last = e.big === e.of, deg = Math.floor(i / 4) + [0, 1, 2, 1][i % 4], midi = 62 + 12 * Math.floor(deg / 7) + SCALE[deg % 7];
    dip(t, .7 - .25 * u, .1); hit('pop', t, .7 + .15 * u, { rate: .95 + .4 * u, room: .1 });
    hit('bar', t + .004, .56, { midi, room: .2, echo: .05 }); hit('bar', t + .004, .16 + .1 * u, { midi: midi + 12 }); if (u > .25) hit('lead', t, .05 + .13 * u, { midi, len: STEP * .5, pan: i % 2 ? .25 : -.25 });
    if (i % 4 === 0) hit('snare', t, .1 + .3 * u, { room: .15 }); if (e.big === 17 || e.big === 41) { hit('crash', t, .26, { room: .3 }); hit('clap', t, .4, { room: .3 }); }
    if (last && !e.boss) { const q = t + STEP * .5; hit('crash', q, .6, { room: .35 }); hit('kick', q, .95); hit('clap', q, .6, { room: .4 }); [74, 78, 81, 86, 90].forEach((m, k) => { hit('lead', q, .17, { midi: m, len: STEP * 5, room: .35, pan: (k - 2) * .25 }); hit('bell', q + k * STEP / 2, .36, { midi: m, echo: .3, room: .35 }); }); }
  }
  // Full speed: a riser that ends in a snap, then a drone under everything until he hits.
  function charge(at) { const t = now(at); hit('whip2', t, .8, { rate: .55, room: .2 }); hit('crash', t, .42, { room: .3 }); hit('kick', t, .9); [62, 69, 74, 81].forEach((m, i) => hit('lead', t + i * STEP / 4, .16, { midi: m, len: STEP * 3, room: .3, pan: (i - 1.5) * .3 })); }
  // Every step of the boss: a low thud that comes closer. Two notes under the band's own D.
  let left = 0; function stomp(e, at) { const t = onBeat(now(at)), v = e.v; left ^= 1; hit('bump', t, .22 + .5 * v, { rate: left ? .62 : .54, room: .2 }); hit('kick', t, .3 + .45 * v, { rate: .7 }); if (v > .4) hit('clang', t, .05 + .05 * v, { rate: .4 }); }
  // Through the boss: the tip bites, thirty-seconds climbing for as long as it lasts, the band held down underneath.
  function drill(at) { const t = now(at); dip(t, .3, .35); hit('clang', t, .3, { rate: 1.3 }); for (let i = 0; i < 12; i++) { const q = t + i * STEP / 4.2; hit('snare', q, .18 + .03 * i, { rate: .8 + i * .07 }); hit('bar', q, .26 + .02 * i, { midi: 62 + SCALE[i % 7] + 12 * Math.floor(i / 7) }); } hit('whip', t, .8, { rate: .7 }); hit('whip2', t + .14, .8, { rate: .9 }); }
  // And on into the ground: a breath on the hop, then stone, lower and lower, and the last blow opens it.
  function bore(at) { const t = now(at); hit('whip', t, .7, { rate: .8 }); for (let i = 0; i < 10; i++) { const q = t + .2 + i * STEP / 4.2; hit('snare', q, .2 + .025 * i, { rate: 1.1 - i * .06 }); hit('land', q, .3, { rate: .9 - i * .04, pan: i % 2 ? .25 : -.25 }); hit('bar', q, .26, { midi: 74 - SCALE[i % 7] - 12 * Math.floor(i / 7) }); } }
  // Bubbles that carry him up: a rush that climbs, with bubbles bursting in it, and the band coming up for air.
  function lift(e, at) { const t = now(at), big = e.how === 'drill'; hit('splash', t, big ? .8 : .45, { rate: .5, room: .4 }); hit('whip', t, big ? .7 : .4, { rate: .7 }); for (let i = 0; i < (big ? 14 : 8); i++) hit('pop', t + .03 + i * .042, .16 + .02 * i, { rate: .45 + i * .09, pan: Math.sin(i * 2.3) * .5, room: .3 }); tone.frequency.cancelScheduledValues(t); tone.frequency.setTargetAtTime(6000, t + .1, .3); }
  function dig(at) { const t = now(at); hit('bump', t, .9, { rate: .6 }); hit('kick', t, 1); hit('pop', t, .8, { rate: .4, room: .3 }); }
  function burst(at) {
    const t = now(at); dip(t, .25, .3); hit('pop', t, 1, { rate: .42, room: .4 }); hit('pop', t + .015, .8, { rate: .7 }); hit('bump', t, .9, { rate: .7 }); hit('kick', t, 1); hit('crash', t, .7, { room: .4 }); hit('clap', t, .7, { room: .4 }); hit('splash', t, .35, { rate: 1.4 });
    for (let i = 0; i < 6; i++) hit('land', t + .1 + i * .06, .4 - i * .05, { rate: .8 + (i * 7 % 5) * .15, pan: Math.sin(i * 3) * .5, room: .2 });                // the doors, in pieces
    [74, 78, 81, 86, 90].forEach((m, k) => { hit('lead', t + STEP * .5, .17, { midi: m, len: STEP * 6, room: .35, pan: (k - 2) * .25 }); hit('bell', t + STEP * .5 + k * STEP / 2, .36, { midi: m, echo: .3, room: .35 }); });
  }
  // A landing on the gate boss: he cracks, one step higher each time.
  function hurt(e, at) { const t = now(at); dip(t, .25, .3); hit('pop', t, 1, { rate: .46, room: .35 }); hit('bump', t, .85, { rate: .8 }); hit('kick', t, 1); hit('clang', t, .32, { rate: .7 }); hit('clap', t, .5, { room: .3 }); hit('crash', t, .3, { room: .3 }); hit('whip2', t + .09, .8, { rate: .75 + .1 * e.hits, room: .25 }); [62, 69, 74].forEach((m, i) => { const q = m + [0, 5, 7][e.hits % 3]; hit('low', t + .09 + i * STEP / 3, .5, { midi: q - 12, room: .2 }); hit('lead', t + .09 + i * STEP / 3, .2, { midi: q, len: STEP * (i === 2 ? 3 : .5), room: .3 }); }); }
  // Too slow: a rubber belly. Down, up, and the wobble dying away.
  function bonk(at) { const t = now(at); hit('bump', t, .75, { rate: 1.1 }); hit('pop', t, .5, { rate: .5, from: 1.9 }); [50, 57, 53, 56, 54, 55].forEach((m, i) => hit('bongo', t + .05 + i * .062, .6 - i * .08, { midi: m, pan: i % 2 ? .3 : -.3, room: .15 })); hit('whip', t + .03, .5, { rate: .8 }); }
  // The dark has him: no crash. The splash he never got out of, far away, and four bells going down.
  function dark(at) { const t = now(at); tone.frequency.setTargetAtTime(500, t, .2); [69, 66, 64, 62].forEach((m, i) => hit('bell', t + i * STEP * 2, .3 - i * .04, { midi: m, echo: .35, room: .5 })); hit('bump', t + .05, .5, { rate: .5, room: .5 }); for (let i = 0; i < 6; i++) hit('pop', t + .15 + i * .13, .2 - i * .025, { rate: .75 - i * .07, room: .5, pan: Math.sin(i * 2) * .4 }); }
  // The fall: the same splash as the end of a run. But no tune going down: the band dives with him, and bells climb out of the dark.
  //   Down there the band plays on at the same speed, as if heard from under water (SEA). Pops, coins and jumps stay clear.
  function dive(at, full) {
    const t = now(at); hit('splash', t, .9, { room: .3 }); hit('splash', t + .09, .45, { rate: .55, room: .4 }); hit('kick', t, .7);
    tone.frequency.cancelScheduledValues(t); tone.frequency.setTargetAtTime(300, t, .03); tone.frequency.setTargetAtTime(SEA, t + .4, .3);
    [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => { const q = t + .2 + i * STEP; hit('bell', q, .2 + i * .035, { midi: m, echo: .3, room: .4, pan: i % 2 ? .3 : -.3 }); if (i > 2) hit('lead', q, .12, { midi: m, len: STEP * (i === 6 ? 2.5 : .9), room: .4 }); });
    for (let i = 0; i < 7; i++) hit('pop', t + .12 + i * .07, .22 - i * .02, { rate: .5 + i * .09, pan: Math.sin(i * 2) * .4, room: .3 });
  }
  // Out: the door flies open, and the band is there at full width again.
  function leave(at) {
    const t = now(at); tone.frequency.cancelScheduledValues(t); tone.frequency.setTargetAtTime(15000, t, .03); hit('splash', t, .8, { rate: 1.25, room: .3 }); hit('crash', t, .5, { room: .3 }); hit('kick', t, .9); hit('whip2', t, .8, { room: .2 });
    [74, 78, 81, 86, 90].forEach((m, i) => { const q = t + i * STEP / 2; hit('lead', q, .24, { midi: m, len: STEP * (i === 4 ? 4 : .45), room: .3 }); hit('bell', q, .34, { midi: m, echo: .25, room: .3 }); });
  }
  const SEA = 1500; let deep = false;                                        // under water a pop also leaves a bubble
  // ---- the player
  // On trial: the chain starts on a bassy D, an octave below the usual one, and never steps back down until it breaks. The first row climbs an octave,
  // after that one step for every two pops, so the top comes at the 35th pop, in the fifth row. From there it rings round the top chord.
  const LOW = { base: 50, slow: 2, top: 21 }, MAJOR = [0, 2, 4, 5, 7, 9, 11];
  function lowNote(n) { const d = n <= 8 ? n - 1 : 7 + Math.ceil((n - 8) / LOW.slow); return d > LOW.top ? LOW.base + 36 + [0, 4, 7, 4][(d - LOW.top) * 2 % 4 + n % 2] : LOW.base + 12 * Math.floor(d / 7) + MAJOR[d % 7]; }
  // At speed the fish come faster than notes can be told apart. Every fish still pops at once, but the notes come one for each step of the band, on the step. So the climb stays a tune. The last fish has his at once.
  const onStep = t => { let w = (M.next - t) % STEP; if (w < 0) w += STEP; return M.on ? t + w : t; }; let shockT = 0, quick = false, noteT = -9, popT = -9;
  function popLow(e, at) {
    const raw = now(at); let t; if (e.shock) { t = Math.max(raw, shockT + STEP / 2 - .004); if (t > raw + .1) t = raw; shockT = t; } else t = quick ? raw : onBeat(raw);
    const note = lowNote(e.n + Math.ceil(climb / 2)), k = Math.max(0, Math.min(1, (note - 56) / 12)), pair = e.n > 8 && (e.n - 8) % LOW.slow === 0;   // k: from the bass bar over to the usual one
    dip(t, .62, .1); const packed = quick && !e.edge && !e.last && !e.shock && Math.abs(t - popT) < .03; if (!packed) popT = t;   // closer together than this they would melt into a hum
    if (!packed) hit('pop', t, e.build == null || e.shock ? .8 : .7 + .75 * e.build, { rate: .9 + .1 * k + .02 * (e.n % 4), room: .1 });
    if (quick && !e.edge && !e.last && !e.shock) { t = onStep(t); if (Math.abs(t - noteT) < STEP / 2) return; } noteT = t;
    if (k < 1) hit('low', t + .004, .95 * (1 + .35 * Math.sin(Math.PI * Math.min(1, Math.max(0, note - 53) / 14)) - k * .5), { midi: note, room: .16 }); if (k > 0) hit('bar', t + .006, .62 * k, { midi: note, room: .22, echo: .08 });
    // Last fish: the row winds up. A drum comes in under the pops and grows, a synth climbs above them, and on the last fish the string is pulled tight.
    if (e.build != null && !e.shock) { const b = e.ripe && !e.edge ? .55 : e.build; hit('kick', t, .2 + .6 * b); hit('snare', t, .05 + .55 * b, { rate: .9 + .35 * b, room: .15 }); if (b > .2) hit('lead', t, .05 + .3 * b, { midi: 62 + SCALE[Math.round(b * 7)] + (b === 1 ? 12 : 0), len: STEP * .7, room: .15 }); if (e.edge) { hit('clap', t, .4, { room: .25 }); for (let i = 1; i < 5; i++) hit('snare', t + i * STEP / 2.6, .1 + .05 * i, { rate: 1.1 + i * .16 }); } }
    hit('bar', t + .006, .2, { midi: note + 12 }); if (pair) hit('bell', t + .006, .13, { midi: note + 12, room: .3 }); if (note >= 74) hit('bell', t + .006, .13, { midi: note + 12, room: .3 });
  }
  // The big leap is ready (69% of a wave): a drum, a hand clap and three quick steps up that stay open, as if a spring had clicked in. Short, because the next fish is a tenth of a second away.
  function ripe(at) { const t = now(at); dip(t, .5, .16); hit('kick', t, .8); hit('clap', t, .45, { room: .25 }); hit('whip2', t, .35, { rate: 1.35 }); [74, 81, 86].forEach((m, i) => { hit('bell', t + i * .04, .34, { midi: m, echo: .25, room: .3 }); hit('lead', t + i * .04, .24, { midi: m - 12, len: .09, room: .2 }); }); }
  // The rocket landing. Charged: two bells and a rising whip. The dive falls, the ground booms, and the band ducks under it for a moment.
  function charged(at) { const t = onBeat(now(at)); hit('whip2', t, .5, { room: .2 }); [74, 81, 86].forEach((m, i) => hit('bell', t + i * STEP / 2, .3, { midi: m, echo: .3, room: .3 })); }
  function slam(at) { const t = now(at); dip(t, .4, .25); hit('dive', t, .5, { room: .2 }); }
  function boom(at) { const t = now(at); shockT = t; dip(t, .12, .35); hit('boom', t, 1.7, { room: .25 }); hit('kick', t, .9); hit('crash', t, .42, { room: .3 }); }
  // A fall from high up that lands on a fish (u: 0 a big leap, 1 as good as from the clouds): the ground booms, and from a fall of about 500 brass answers with a chord that opens upwards.
  function smack(u, at) { const t = now(at); dip(t, .5 - .32 * u, .12 + .2 * u); hit('boom', t, .35 + 1.15 * u, { rate: 1.5 - .5 * u, room: .25 }); hit('kick', t, .6 + .4 * u); hit('whip2', t + .03, .2 + .5 * u, { rate: 1.05 + .4 * u, room: .2 }); if (u > .2) hit('crash', t, .15 + .4 * u, { room: .35 }); if (u > .6) [62, 69, 74, 78, 81].slice(0, u > .85 ? 5 : 3).forEach((m, i) => { hit('lead', t + .07 + i * .045, .16 + .16 * u, { midi: m, len: .12 + .12 * u, room: .3 }); hit('bell', t + .07 + i * .045, .2 + .1 * u, { midi: m + 12, room: .35, echo: .2 }); }); }
  function pop(e, at) {
    if (e.big) return giant(e, at); if (deep) hit('pop', now(at) + .05, .26, { rate: .5 + .05 * (e.n % 8), room: .4, echo: .15 });
    return popLow(e, at);
  }
  // The heroes. Frost: a run of thin glass bells. Chef: the pan rings. Bee: two notes of a low buzz. Comet: the rocket's boom, small and short.
  function power(e, at) {
    const t = now(at);
    if (e.k === 'freeze') [93, 90, 86, 88, 93].forEach((m, i) => hit('bell', t + i * .032, .2, { midi: m, len: .3, room: .35, pan: (i - 2) * .2 }));
    else if (e.k === 'toss') { hit('clang', t, .2, { rate: 1.9, len: .12 }); hit('whip2', t, .25, { rate: 1.5 }); }
    else if (e.k === 'hover') for (let i = 0; i < 9; i++) hit('lead', t + i * .05, .13, { midi: i % 2 ? 50 : 51, len: .035 });
    else if (e.k === 'crater') { hit('boom', t, .8, { rate: 1.7, len: .5 }); hit('kick', t, .8); }
  }
  // The mini boss: one fat pop. The same pop far lower and wider, a drum, and a chord that is thrown up after him.
  function fat(at) {
    const t = now(at); dip(t, .2, .3); hit('pop', t, 1, { rate: .5, room: .35 }); hit('pop', t + .012, .8, { rate: .78, room: .2 }); hit('bump', t, .7, { rate: .9 }); hit('kick', t, 1); hit('clap', t, .55, { room: .3 }); hit('crash', t, .34, { room: .3 });
    hit('whip2', t + .09, .8, { rate: .8, room: .25 }); [62, 69, 74, 78, 81].forEach((m, i) => { hit('low', t + .09 + i * STEP / 3, .5, { midi: m - 12, room: .2 }); hit('lead', t + .09 + i * STEP / 3, .2, { midi: m, len: STEP * (i === 4 ? 3 : .5), room: .3 }); });
  }
  // A clean wave at speed: a gust that starts higher each time, and the band goes up a step. Speed lost: the gust falls away and the band sinks for a moment.
  function surge(e, at) { const t = now(at); hit('whip2', t, .5 + .25 * e.pace, { rate: .7 + .3 * e.pace, room: .2 }); hit('splash', t, .16 + .1 * e.pace, { rate: 1.7 + .6 * e.pace, len: .3 }); hit('kick', t, .5); }
  function slow(e, at) { const t = now(at); hit('dive', t, .2 + .25 * e.was, { rate: .75, room: .2 }); hit('bump', t, .3 + .3 * e.was, { rate: .8 }); if (!deep) { tone.frequency.cancelScheduledValues(t); tone.frequency.setTargetAtTime(900, t, .02); tone.frequency.setTargetAtTime(15000, t + .3, .25); } }
  function jump(e, at) {
    const t = now(at);
    if (e.q === 'perfect' || e.q === 'ripe') { dip(t, .6, .14); hit('whip', t, .8, { rate: 1.05, room: .2, echo: .1 }); hit('kick', t, .6); const up = [74, 76, 78, 81, 83, 86][Math.min(5, e.lit || 0)]; hit('bell', t + .01, .36, { midi: up, echo: .25, room: .3 }); hit('bell', t + .07, .3, { midi: up + 7, echo: .25, room: .3 }); hit('lead', t + .01, .12, { midi: up - 12, len: STEP, room: .25 }); }   // a little higher with every perfect one
    else if (e.q === 'early') hit('whip', t, .7, { rate: 1.6, room: .1 });
    else if (e.q === 'late') { hit('dive', t, .2, { rate: 1.1 }); hit('land', t, .5, { rate: .75 }); }
    else if (e.air) { hit('whip2', t, .78, { room: .2 }); [81, 86].forEach((m, i) => hit('bell', t + .03 + i * .055, .2, { midi: m, echo: .2 })); }
    else if (e.edge) { // the launch from the last fish: a slam, a long whip up and a fanfare that shoots over the top. Nothing else in the game sounds like it
      dip(t, .2, .3); hit('boom', t, .75, { rate: 1.5, room: .25 }); hit('kick', t, 1); hit('crash', t, .6, { room: .35 }); hit('whip', t, .9, { rate: .75, room: .25 }); hit('whip2', t + .07, .95, { rate: 1.12, room: .3, echo: .2 });
      [62, 69, 74, 78, 81, 86].forEach((m, i) => { const q = t + .075 + i * STEP / 3, top = i === 5; hit('lead', q, top ? .34 : .24, { midi: m, len: top ? STEP * 4 : STEP * .4, room: .35, echo: .15, pan: (i - 2.5) * .12 }); hit('bell', q, top ? .4 : .2, { midi: m, echo: .25, room: .3 }); });
    }
    else if (e.build != null) { dip(t, .7, .12); hit('whip', t, .5 + .35 * e.build, { rate: 1.45 - .26 * e.build, room: .2, echo: .1 }); }
    else if (e.off) { dip(t, .7, .12); hit('whip', t, .85, { rate: 1.189, room: .2, echo: .1 }); }
    else hit('whip', t, .72, { room: .12 });
  }
  function land(at) { hit('land', now(at), .42, { room: .1 }); }
  function clang(at) { const t = now(at); dip(t, .55, .12); hit('clang', t, .6, { room: .25 }); }
  // the chain is over: two notes home, only if there was one worth hearing
  function bank(n, at) { const t = now(at); if (n < 3) return; hit('bar', t + .03, .4, { midi: 69, room: .25 }); hit('bar', t + .03 + STEP, .45, { midi: 62, room: .3 }); }
  function saved(at) { const t = now(at); hit('whip2', t, .8, { room: .2 }); [74, 78, 81].forEach((m, i) => hit('bell', t + .04 + i * .06, .3, { midi: m, echo: .2, room: .3 })); }
  function end(e, at) {
    const t = now(at); if (e.why === 'dark') dark(at); else hit(e.why === 'sea' ? 'splash' : 'bump', t, .9, { room: .3 });
    [69, 67, 66, 64, 62].forEach((m, i) => hit('bar', t + .16 + i * STEP, .5 - i * .03, { midi: m, room: .3, echo: .1 }));
    if (e.nb) [74, 78, 81, 86].forEach((m, i) => hit('bell', t + 1.0 + i * STEP, .36, { midi: m, echo: .3, room: .3 }));
    // the band goes behind a door, and the hook keeps playing until the next run
    tone.frequency.cancelScheduledValues(t); tone.frequency.setTargetAtTime(520, t, .05); tone.frequency.setTargetAtTime(1700, t + 1.2, .6); dip(t, .3, .5); M.mode = 'rest'; M.chain = 0; M.heat = 0;
  }
  // The points for a gate are in: two small bells, a question. Going through it is the answer: a crash and a climb to the top D, on the band's own beats.
  function near(at) { const t = onBeat(now(at)); [81, 85].forEach((m, i) => hit('bell', t + i * STEP * 2, .24, { midi: m, echo: .3, room: .3 })); }
  function gate(e, at) {
    const t = onBeat(now(at)); hit('kick', t, .7); if (e.hit) return; hit('crash', t, .5, { room: .3 });   // thrown through by the boss: no fanfare
    [[0, 74], [1, 78], [2, 81], [4, 78], [5, 81], [6, 86]].forEach(([s, m]) => { const q = t + s * STEP, long = s === 6; hit('bell', q, .4, { midi: m, echo: .3, room: .35, pan: (s - 3) * .1 }); hit('lead', q, .26, { midi: m, len: STEP * (long ? 5 : .9), room: .3 }); hit('lead', q, .15, { midi: m - 12, len: STEP * (long ? 5 : .9), pan: -.2 }); });
    [2, 4, 6].forEach((s, i) => hit('clap', t + s * STEP, .4, { room: .35, pan: i % 2 ? .3 : -.3 }));
  }
  // The rules on trial. A perfect landing: one bell, a step higher each time. Fever: a crash and a quick climb. Fever over: two steps down. A chain paid out: a run of bells, longer for a bigger prize.
  function perfect(n, at) { hit('bell', onBeat(now(at)) + STEP / 2, .3, { midi: [81, 83, 86][Math.min(2, n - 1)], echo: .2, room: .3 }); }
  function fever(at) { const t = onBeat(now(at)); hit('crash', t, .4, { room: .3 }); [74, 78, 81, 86].forEach((m, i) => { hit('lead', t + i * STEP / 2, .24, { midi: m, len: STEP * (i === 3 ? 3 : .45), room: .3 }); hit('bell', t + i * STEP / 2, .26, { midi: m, room: .3 }); }); }
  function cool(at) { const t = now(at); [69, 64].forEach((m, i) => hit('bar', t + i * STEP, .34, { midi: m, room: .3 })); }
  function prize(tier, at) { const t = now(at); [74, 78, 81, 86, 90, 93].slice(0, 2 + tier).forEach((m, i) => hit('bell', t + .05 + i * STEP, .36, { midi: m, echo: .3, room: .3 })); hit('clap', t + .05, .35, { room: .3 }); if (tier > 2) hit('crash', t + .05, .35, { room: .3 }); }
  // A coin: one short high bell, well under the pops. A mission done: a fifth, up. A new hero: the prize bells and a crash.
  // The chain's next notes, softly, on the way to the next row: the pops go on from where the coins stopped. Two coins climb as far as one pop.
  // The score at the end: a soft tick while the digits spin, a knock for each one that stops, and a small chord on the last.
  function reel(e, at) { const t = now(at); if (e.tick) { hit('bongo', t, .16, { midi: 76 + e.i % 3, pan: (e.i % 2 ? .2 : -.2) }); return; } hit('bump', t, .5, { rate: 1.5 }); hit('bar', t, .5, { midi: 62 + [0, 4, 7, 12, 16, 19, 24][Math.min(6, e.i)], room: .2 }); if (e.last) { [74, 78, 81, 86].forEach((m, i) => hit('bell', t + .04 + i * .05, .32, { midi: m, echo: .25, room: .3 })); hit('clap', t, .35, { room: .3 }); } }
  let climb = 0, coinT = -9; function coin(at) { climb++; const t = now(at), n = lowNote(M.chain + Math.ceil(climb / 2)); if (quick && Math.abs(t - coinT) < STEP * .9) return; coinT = t; hit('bar', t, .34, { midi: n, room: .25, echo: .1 }); hit('bell', t, .09, { midi: n + 12, len: .16, room: .2 }); }
  // Fallen back up: the splash again, lighter, and the band comes up for air.
  function back(at) { const t = now(at); tone.frequency.cancelScheduledValues(t); tone.frequency.setTargetAtTime(15000, t, .06); hit('splash', t, .7, { rate: 1.15, room: .3 }); hit('whip2', t, .7, { room: .2 }); hit('kick', t, .6); }
  function mission(at) { const t = onBeat(now(at)); [81, 88].forEach((m, i) => hit('bell', t + i * STEP, .3, { midi: m, echo: .25, room: .3 })); }
  // The wind: a soft breath that rises with the warning and is loudest while it pushes. It comes from the side it blows from.
  function wind(g, at) {
    const t = now(at), k = g.gust ? .4 * Math.min(1, g.gustT / .8) + .6 * Math.abs(g.wind) : 0, q = Math.max(g.curve ? Math.max(0, Math.min(1, (g.rate - 1.25) / 1.35)) : 0, g.on.sky && g.on.craft && !g.ground ? Math.max(0, Math.min(1, (g.vy - 480) / 900)) : 0);   // q = the air he runs into: the only thing that sounds like speed. Under water it is a low rush instead of a high one
    if (!windV) { if (!k && !q) return; const n = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); n.buffer = B.noise; n.loop = true; n.playbackRate.value = .6; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.value = 380; v.gain.value = 0; n.connect(f); f.connect(v); v.connect(p); p.connect(out); n.start(t); windV = { f, v, p }; }
    const run = g.mode === 'run', on = run ? k : 0, a = run ? q : 0; windV.v.gain.setTargetAtTime(LEVEL.wind * Math.max(on, 1.1 * a), t, .15); windV.f.frequency.setTargetAtTime((g.under ? 240 : 380) + 420 * on + (g.under ? 260 : 700) * a + 90 * Math.sin(t * 5), t, .12); if (windV.p.pan) windV.p.pan.setTargetAtTime(-.45 * (g.gust || 0), t, .1);
  }
  function go(at) {
    const t = now(at); deep = false; tone.frequency.cancelScheduledValues(t); tone.frequency.setTargetAtTime(15000, t, .03); M.mode = 'run'; M.on = true; M.chain = M.heat = climb = 0; M.next = t + .06; M.step = 0;
    hit('whip', t, .6, { room: .15 }); hit('kick', t, .5, {});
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
    S.o.frequency.setTargetAtTime(f, t, .05); S.o2.frequency.setTargetAtTime(f * 2, t, .05); S.nf.frequency.setTargetAtTime(air ? 900 + 500 * sp : 620, t, .05); S.l.frequency.setTargetAtTime(Math.max(5, g.spin / (1 + .5 * (g.pace || 0)) * 2.2), t, .05);
    S.v.gain.setTargetAtTime(!run ? 0 : air ? LEVEL.spin : g.ground ? LEVEL.spin * .7 : LEVEL.spin * .35, t, .04);
  }

  function unlock() {
    if (!ac) { const C = root.AudioContext || root.webkitAudioContext; if (!C) return; build(new C({ latencyHint: 'interactive' })); }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  }
  function event(e, at) {
    if (e.k === 'dive') deep = true; if (e.k === 'out') deep = false;
    if (!ac) return; if (e.k === 'go') return go(at);
    if (at == null && ac.state !== 'running') return;
    if (e.k === 'bird') { const t = now(at), k = Math.min(5, e.i); dip(t, .7, .1); hit('land', t, .45, { rate: 1.3 }); hit('bar', t, .4, { midi: 74 + [0, 2, 4, 7, 9, 12][k], room: .25 }); hit('bar', t + .05, .3, { midi: 81 + [0, 2, 4, 7, 9, 12][k], room: .3 }); hit('whip2', t, .2, { rate: 1.7 }); } else if (e.k === 'freeze' || e.k === 'toss' || e.k === 'hover' || e.k === 'crater') power(e, at); else if (e.k === 'pop') { M.chain = e.n; pop(e, at); if (e.fell) smack(e.fell, at); } else if (e.k === 'jump') jump(e, at); else if (e.k === 'land') land(at); else if (e.k === 'dive') dive(at, e.how !== 'fall'); else if (e.k === 'bore') bore(at); else if (e.k === 'dig') e.water ? hit('splash', now(at), .8, { rate: .8, room: .3 }) : dig(at); else if (e.k === 'lift') lift(e, at); else if (e.k === 'out') e.fell ? back(at) : leave(at);
    else if (e.k === 'ripe') ripe(at); else if (e.k === 'eight') fever(at); else if (e.k === 'called') near(at); else if (e.k === 'fill') prize(3, at); else if (e.k === 'reel') reel(e, at);
    else if (e.k === 'charge') charge(at); else if (e.k === 'stomp') stomp(e, at); else if (e.k === 'drill') drill(at); else if (e.k === 'burst') { M.chain = e.n; burst(at); } else if (e.k === 'bonk' || e.k === 'ram') bonk(at); else if (e.k === 'surge') surge(e, at); else if (e.k === 'slow') slow(e, at); else if (e.k === 'fat') { M.chain = e.n; fat(at); } else if (e.k === 'hurt') { M.chain = e.n; hurt(e, at); } else if (e.k === 'clang' || e.k === 'crack') clang(at); else if (e.k === 'charged') charged(at); else if (e.k === 'slam') slam(at); else if (e.k === 'boom') boom(at);
    else if (e.k === 'chain') { M.chain = climb = 0; bank(e.n, at); } else if (e.k === 'saved') saved(at); else if (e.k === 'end') end(e, at); else if (e.k === 'near') near(at); else if (e.k === 'gate') gate(e, at);
    else if (e.k === 'perfect') { if (e.n < 4) perfect(e.n, at); } else if (e.k === 'fever') fever(at); else if (e.k === 'cool') cool(at); else if (e.k === 'prize') prize(e.tier, at); else if (e.k === 'coin') coin(at); else if (e.k === 'mission') mission(at); else if (e.k === 'hero') { if (e.fresh) prize(3, at); else cool(at); }
  }
  function frame(g, at) { if (ac && g && g.mode === 'run' && g.under && !deep) { deep = true; tone.frequency.cancelScheduledValues(now(at)); tone.frequency.setTargetAtTime(SEA, now(at), .05); } quick = !!g && g.mode === 'run' && g.rate > 1.05; if (!ac || !g || (at == null && ac.state !== 'running')) return; spin(g, at); wind(g, at); band(now(at)); }
  setTimeout(voices, 50);                                 // work the instruments out while the title is up, not on the first tap
  root.Sound = { LOW, lowNote, STEP, LEVEL, M, unlock, event, frame, build, voices, mix: (() => { const L = { ...LEVEL }; return (music, sfx) => { LEVEL.music = L.music * music; LEVEL.sfx = L.sfx * sfx; LEVEL.spin = L.spin * sfx; LEVEL.wind = L.wind * sfx; if (ac) { musicBus.gain.value = LEVEL.music; sfxBus.gain.value = LEVEL.sfx; } }; })(),
    // home: the band plays its quiet part, the doors open
    home() { if (!ac) return; const t = ac.currentTime; deep = false; M.mode = 'rest'; M.on = true; M.chain = M.heat = 0; tone.frequency.cancelScheduledValues(t); tone.frequency.setTargetAtTime(6000, t, .3); }, setMuted(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : LEVEL.master, ac.currentTime, .02); }, sleep() { if (ac) ac.suspend(); } };
})(this);
