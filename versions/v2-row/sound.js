// All sounds are made here in code. Nothing is sampled from any game.
(function (root) {
  let ac, out, noiseBuf, whirr, muted = false;
  const PENTA = [0, 2, 4, 7, 9];
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  // The note climbs one step per pop, so your ear counts the chain.
  function note(n) { const i = n % 15; return hz(60 + PENTA[i % 5] + 12 * Math.floor(i / 5) + (Math.floor(n / 15) % 3) * 2); }

  function build(ctx) {
    ac = ctx;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -10; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.09;
    out = ac.createGain(); out.gain.value = muted ? 0 : 0.5; out.connect(comp);
    const clip = ac.createWaveShaper(), cu = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i - 512) / 512; cu[i] = Math.tanh(x * 1.25) / Math.tanh(1.25) * 0.94; } clip.curve = cu; clip.oversample = '2x';
    comp.connect(clip); clip.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  function tone(t, type, f0, f1, dur, peak, a = 0.002, curve = dur) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + curve);
    env(g, t, a, peak, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + dur + 0.02);
  }
  function hiss(t, type, f0, f1, q, dur, peak, a = 0.001) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, a, peak, dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + a + dur + 0.02);
  }

  // The whirr of the spin: a soft flutter whose speed is his real turning speed.
  function startWhirr() {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), n = ac.createBufferSource(), nf = ac.createBiquadFilter(), ng = ac.createGain(),
      am = ac.createGain(), lfo = ac.createOscillator(), ld = ac.createGain(), lp = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'triangle'; o2.type = 'sine'; n.buffer = noiseBuf; n.loop = true; nf.type = 'bandpass'; nf.Q.value = 1.4; ng.gain.value = 0.9;
    am.gain.value = 0.55; ld.gain.value = 0.45; lfo.type = 'sine'; lp.type = 'lowpass'; lp.frequency.value = 2600; g.gain.value = 0;
    lfo.connect(ld); ld.connect(am.gain); o.connect(am); o2.connect(am); n.connect(nf); nf.connect(ng); ng.connect(am); am.connect(lp); lp.connect(g); g.connect(out);
    [o, o2, n, lfo].forEach(x => x.start());
    whirr = { o, o2, nf, lfo, g };
  }
  function spin(rate, vol) { // called every frame
    if (!ac || ac.state !== 'running') return;
    if (!whirr) startWhirr();
    const t = ac.currentTime, f = 150 + rate * 34;
    whirr.o.frequency.setTargetAtTime(f, t, 0.02); whirr.o2.frequency.setTargetAtTime(f * 2.01, t, 0.02);
    whirr.nf.frequency.setTargetAtTime(500 + rate * 170, t, 0.02); whirr.lfo.frequency.setTargetAtTime(Math.max(2, rate * 2), t, 0.02);
    whirr.g.gain.setTargetAtTime(vol, t, vol ? 0.03 : 0.004);
  }

  // 1. the tip goes in: a dry knock and a low thud. The whirr cuts out, so the freeze is quiet.
  function hit(e, at) {
    const t = at ?? ac.currentTime, s = e.soft ? 0.45 : 1;
    hiss(t, 'highpass', 2600, 1800, 0.7, 0.012, 0.5 * s);
    tone(t, 'sine', 190, 62, e.last ? 0.13 : 0.075, 0.85 * s, 0.001, 0.06);
    tone(t, 'triangle', 520, 190, 0.06, 0.5 * s, 0.001, 0.05);            // the part of the knock a phone speaker can play
    hiss(t + 0.004, 'bandpass', 900, 320, 2.2, 0.05, 0.4 * s, 0.004);
  }
  // 2. the pop: a rising blip (what makes the ear say "bubble"), a snap of air, then the chain's note.
  function pop(e, at) {
    const t = at ?? ac.currentTime, s = e.soft ? 0.55 : 1, f = note(e.n - 1), big = e.last && !e.soft;
    tone(t, 'sine', 330, 1500, 0.05, 0.75 * s, 0.001, 0.04);
    hiss(t, 'bandpass', 3800, 1100, 0.8, big ? 0.075 : 0.045, 0.75 * s);
    if (big) tone(t, 'sine', 120, 44, 0.16, 0.7, 0.002, 0.12);
    tone(t + 0.012, 'triangle', f, f, 0.2, 0.34 * s, 0.002); tone(t + 0.012, 'sine', f * 4, f * 4, 0.07, 0.12 * s, 0.001);
    if (e.bull) { tone(t + 0.06, 'triangle', f * 1.5, f * 1.5, 0.22, 0.26); tone(t + 0.11, 'triangle', f * 2, f * 2, 0.3, 0.24); }
  }
  // 3. the skin flies off. Quiet on purpose.
  function pfft(at) {
    const t = (at ?? ac.currentTime) + 0.09, o = ac.createOscillator(), g = ac.createGain(), am = ac.createOscillator(), ad = ac.createGain(), trem = ac.createGain(), lp = ac.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(300, t); o.frequency.linearRampToValueAtTime(480, t + 0.08); o.frequency.exponentialRampToValueAtTime(150, t + 0.3);
    lp.type = 'lowpass'; lp.frequency.value = 1300; trem.gain.value = 0.5; ad.gain.value = 0.45; am.type = 'triangle'; am.frequency.value = 40; am.connect(ad); ad.connect(trem.gain);
    env(g, t, 0.015, 0.07, 0.28); o.connect(lp); lp.connect(trem); trem.connect(g); g.connect(out); o.start(t); am.start(t); o.stop(t + 0.33); am.stop(t + 0.33);
  }
  function clang(at) {
    const t = at ?? ac.currentTime;
    [[1, .4, .34], [2.76, .3, .24], [5.4, .2, .16], [8.93, .12, .09]].forEach(([m, p, d]) => tone(t, 'sine', 410 * m, 405 * m, d, p, 0.001));
    hiss(t, 'highpass', 5000, 4000, 0.7, 0.03, 0.4); tone(t, 'sine', 170, 90, 0.07, 0.5, 0.001);
  }
  function drop(at) { const t = at ?? ac.currentTime; hiss(t, 'bandpass', 700, 2600, 1.1, 0.12, 0.16, 0.02); }
  function launch(at) { const t = at ?? ac.currentTime; tone(t, 'triangle', 190, 560, 0.2, 0.32, 0.004, 0.16); hiss(t, 'bandpass', 900, 2400, 0.8, 0.16, 0.2, 0.01); }
  function splash(e, at) {
    const t = at ?? ac.currentTime;
    hiss(t, 'lowpass', 3200, 380, 0.5, 0.42, 0.75, 0.004); tone(t, 'sine', 150, 50, 0.18, 0.7);
    [0.12, 0.2, 0.26].forEach((d, i) => tone(t + d, 'sine', 300 + i * 90, 700 + i * 160, 0.05, 0.14));
    if (e.nb) [0, 4, 7, 12].forEach((s, i) => tone(t + 0.42 + i * 0.085, 'triangle', hz(67 + s), hz(67 + s), 0.26, 0.26));
  }
  function mile(at) { const t = (at ?? ac.currentTime) + 0.1; [0, 4, 7, 11].forEach((s, i) => tone(t + i * 0.04, 'triangle', hz(72 + s), hz(72 + s), 0.5, 0.13)); }

  // --- the row (v2) ---
  // One pop of the row. Short, because the next one comes a tenth of a second later: knock, blip, puff, and one note up the ladder.
  function rowPop(e, at) {
    const t = at ?? ac.currentTime, f = note(e.n - 1);
    hiss(t, 'highpass', 3000, 2200, 0.7, 0.010, 0.4);
    tone(t, 'triangle', 480, 170, 0.045, 0.45, 0.001, 0.04); tone(t, 'sine', 170, 66, 0.06, 0.6, 0.001, 0.05);
    tone(t + 0.008, 'sine', 360, 1650, 0.042, 0.62, 0.001, 0.034);
    hiss(t + 0.012, 'bandpass', 2600, 700, 0.8, 0.085, 0.42, 0.003);
    tone(t + 0.012, 'triangle', f, f, 0.13, 0.36); tone(t + 0.012, 'square', f * 2, f * 2, 0.05, 0.05, 0.001);
    if (e.up) [67, 72, 76, 79, 84, 88].forEach((m, i) => { tone(t + 0.1 + i * 0.062, 'triangle', hz(m + 5), hz(m + 5), i === 5 ? 0.42 : 0.12, 0.3); tone(t + 0.1 + i * 0.062, 'sine', hz(m + 17), hz(m + 17), 0.1, 0.08); });
  }
  function hop(off, at) { const t = at ?? ac.currentTime, k = off ? 1.35 : 1; tone(t, 'triangle', 210 * k, 620 * k, 0.17, 0.26, 0.003, 0.14); hiss(t, 'bandpass', 800, 2800, 0.9, 0.16, 0.2, 0.01); }
  function bump(at) { const t = at ?? ac.currentTime; tone(t, 'sine', 230, 60, 0.16, 0.8, 0.001, 0.12); hiss(t, 'lowpass', 1800, 300, 0.7, 0.1, 0.5); [64, 60, 55].forEach((m, i) => tone(t + 0.16 + i * 0.11, 'triangle', hz(m), hz(m) * 0.94, 0.16, 0.26)); }
  function bank(n, at) { const t = at ?? ac.currentTime; if (n < 3) return; tone(t, 'triangle', hz(67), hz(67), 0.09, 0.2); tone(t + 0.08, 'triangle', hz(60), hz(60), 0.16, 0.2); }

  function unlock() {
    if (!ac) { const C = root.AudioContext || root.webkitAudioContext; if (!C) return; build(new C({ latencyHint: 'interactive' })); }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  }
  function event(e) {
    if (!ac || ac.state !== 'running') return;
    if (e.k === 'pop') rowPop(e); else if (e.k === 'jump') hop(e.off); else if (e.k === 'clang') clang(); else if (e.k === 'chain') bank(e.n);
    else if (e.k === 'saved') hop(true); else if (e.k === 'end') { if (e.why === 'sea') splash({ nb: false }); else bump(); }
  }
  root.Sound = { unlock, rowPop, hop, bump, event, spin, build, hit, pop, pfft, clang, launch, splash, drop, mile, setMuted(m) { muted = m; if (out) out.gain.value = m ? 0 : 0.5; }, sleep() { if (ac) ac.suspend(); } };
})(this);
