// Plays a run by script and writes its sound to WAV files, whole and in parts, to measure or listen to.
// Needs Playwright. Run: node tools/listen.js [folder] [seconds]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || '/tmp', sec = +process.argv[3] || 40;
(async () => {
  const b = await chromium.launch(), parts = { full: {}, music: { sfx: 0, spin: 0, wind: 0 }, effects: { music: 0, spin: 0, wind: 0 }, spin: { music: 0, sfx: 0, wind: 0 }, wind: { music: 0, sfx: 0, spin: 0 } };
  await Promise.all(Object.entries(parts).map(async ([name, lv]) => {
  const p = await b.newPage(); p.on('pageerror', e => console.log('ERROR', e.message));
  await p.goto('file://' + path.resolve(__dirname, '../index.html') + '?hold=1');
  // 1. a scripted player: looks ahead with the rules, presses and steers. Frames of uneven length, like a phone.
  const info = await p.evaluate(sec => {
    let sd = 5; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const copy = g => ({ ...g, rnd: () => .5, events: [], nextX: 1e9, wait: { x: 1e9 }, calm: 1e9, segs: g.segs.map(s => ({ ...s })), rows: g.rows.map(r => ({ ...r, w: r.w.map(w => ({ ...w })) })) });
    const g = Engine.make(rnd), log = []; let t = .1, acc = 0, f = 0, plan = 0; g.restT = 9;
    while (t < sec) {
      const dt = 1 / 60 + (rnd() - .5) * .006; t += dt; f++;
      if (g.mode === 'rest') { if (g.restT > 4 || !g.runs) { Engine.press(g); Engine.release(g); } }
      else if (f % 3 === 0) {
        let best = -1, act = null; const rowOn = g.popT < .2 && g.rows.some(r => r.w.some(w => w.x > g.x + 4 && w.x < g.x + 40));
        const C = [[0, g.s]]; if (g.held && g.popT > .16) C.push([0, -1], [0, 1]); if (!rowOn && (g.ground || g.popT < .1)) for (const a of [null, [60, 0], [42, -42], [0, -60], [-60, 0]]) C.push([1, 0, a]); else if (!rowOn && g.air && g.vy > 0) C.push([1, g.s]);
        for (const c of C) {
          const q = copy(g); if (c[0]) { Engine.press(q); if (c[2]) Engine.slide(q, ...c[2]); }
          const c0 = q.popped; for (let i = 0; i < 260 && q.mode === 'run'; i++) { if (i > 32) q.shape = 0; if (!c[0] && q.popT > .16) q.s = c[1]; Engine.step(q, 1 / 120); }
          const v = (q.mode === 'run' ? 100 : 0) + (q.popped - c0) * 12 + q.chain * 4 + (q.x - g.x) / 15 - (c[0] ? 9 : 0) + q.air * 3; if (v > best) { best = v; act = c; }
        }
        if (act[0]) { Engine.press(g); if (act[2]) Engine.slide(g, ...act[2]); } else if (g.held && g.popT > .16) g.s = act[1];
      }
      acc += dt; const ev = []; while (acc >= 1 / 120) { Engine.step(g, 1 / 120); acc -= 1 / 120; ev.push(...g.events.splice(0)); }
      log.push([t, ev, { mode: g.mode, ground: g.ground, chain: g.chain, popT: g.popT, hv: g.hv, v: g.v, spin: g.spin, gust: g.gust, gustT: g.gustT, wind: g.wind }]);
    }
    window.LOG = log; const n = {}; for (const l of log) for (const e of l[1]) { const k = e.air ? 'air jump' : e.off ? 'leap' : e.k; n[k] = (n[k] || 0) + 1; } return n;
  }, sec);
  if (name === 'full') console.log(info); const base = await p.evaluate(() => ({ ...Sound.LEVEL }));
    const r = await p.evaluate(async ({ base, lv, sec }) => {
      Object.assign(Sound.LEVEL, base, lv); const ctx = new OfflineAudioContext(2, sec * 48000, 48000); Sound.build(ctx); Object.assign(Sound.M, { on: false, step: 0, next: 0, fix: 0, heat: 0, chain: 0, mode: 'rest' });
      const off = []; let n = 0; for (const [t, ev, g] of LOG) { for (const e of ev) { if (e.k === 'pop' && Sound.M.on) { let d = (t - Sound.M.next) % Sound.STEP; if (d < 0) d += Sound.STEP; off.push([e.n, Math.round((Sound.STEP - d) % Sound.STEP * 1000)]); } Sound.event(e, t); } Sound.frame(g, t); }
      const b = await ctx.startRendering(), L = b.getChannelData(0), R = b.getChannelData(1), i16 = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { i16[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; i16[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; }
      const u = new Uint8Array(i16.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return { wav: btoa(s), off };
    }, { base, lv, sec });
    const d = Buffer.from(r.wav, 'base64'), h = Buffer.alloc(44); h.write('RIFF'); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(48000, 24); h.writeUInt32LE(192000, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40);
    fs.writeFileSync(path.join(dir, name + '.wav'), Buffer.concat([h, d]));
    if (name === 'full') { const o = r.off, on = o.filter(x => x[1] < 30 || x[1] > 93).length; console.log('pops heard within 15 ms of the beat:', on + '/' + o.length, '| off it:', o.filter(x => x[1] >= 30 && x[1] <= 93).map(x => 'pop ' + x[0]).join(', ')); }
  if (name === 'full') fs.writeFileSync(path.join(dir, 'log.json'), JSON.stringify(await p.evaluate(() => LOG.flatMap(l => l[1].map(e => [l[0], e.k, e.air ? 'air' : e.off ? 'leap' : '', e.n || 0])))));
  }));
  await b.close();
})();
