// Films the game as it is online (the repo's root), one picture at a time on a clock of its own, so nothing is dropped. The same seed always gives the same run.
//   node trailer/film.cjs scout <seed> <seconds> [stop]          plays without filming, writes the events to $OUT/<seed>.json
//   node trailer/film.cjs shoot <seed> <first>-<last>,... [stop]  films those frames (60 a second) to $OUT/f<seed>/
// stop = the frame from which the thumb does nothing any more. The thumb is make-believe, but it presses through real pointer events.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), OUT = process.env.OUT || '/tmp/trailer', [, , what, SEED, span, stop] = process.argv, seed = +SEED, PICS = `${OUT}/f${seed}`; fs.mkdirSync(PICS, { recursive: true });
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { if (q.method === 'POST') { const d = []; q.on('data', x => d.push(x)); q.on('end', () => { fs.writeFileSync(`${PICS}/${path.basename(q.url)}`, Buffer.concat(d)); r.end(); }); return; }
  const f = path.join(ROOT, q.url.split('?')[0].replace(/\/$/, '/index.html')); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); });
const clock = seed => { // real time until hold(), then only step() moves it
  const rn = performance.now.bind(performance), raf = requestAnimationFrame.bind(window), st = setTimeout.bind(window), ct = clearTimeout.bind(window); let v = null, Q = [], T = [], id = 1e6, s = seed;
  performance.now = () => v ?? rn(); window.requestAnimationFrame = f => v === null ? raf(t => v === null ? f(t) : Q.push(f)) : Q.push(f);
  window.setTimeout = (f, ms = 0, ...a) => v === null ? st(f, ms, ...a) : (T.push({ id: ++id, at: v + ms, f: () => f(...a) }), id); window.clearTimeout = i => { T = T.filter(t => t.id !== i); ct(i); };
  const rand = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  Math.random = rand;
  window.__clock = { hold() { v = 1e5; s = seed; }, step(ms) { v += ms; const due = T.filter(t => t.at <= v).sort((a, b) => a.at - b.at); T = T.filter(t => t.at > v); due.forEach(t => t.f()); const q = Q; Q = []; q.forEach(f => f(v)); } };
  if (!localStorage.getItem('bolbol.v1')) localStorage.setItem('bolbol.v1', JSON.stringify({ owned: ['bolbol', 'captain', 'chef', 'bee', 'frost', 'queen', 'comet'], hero: 'bolbol', best: 1e6, score: 1e6, chain: 999 }));   // every hero already open, BolBol himself on the road: no banners about heroes
  window.AudioContext = window.webkitAudioContext = undefined;   // the sound is made afterwards from the same events
};
const thumb = () => { const cv = document.getElementById('c'), ev = t => new PointerEvent(t, { pointerId: 5, pointerType: 'touch', isPrimary: true, clientX: 200, clientY: 600, bubbles: true, cancelable: true }), B = window.__bot = { on: true }; let id = null, due = null, lock = 0;
  const tap = () => { cv.dispatchEvent(ev('pointerdown')); setTimeout(() => window.dispatchEvent(ev('pointerup')), 70); }, E = Engine;
  const on = now => { requestAnimationFrame(on); const g = __game.g; if (!B.on || g.mode !== 'run') return; if (due && now >= due) { due = null; tap(); return; }
    if (g.ground || g.wall) { id = null; const w = E.rowsOf(g).flatMap(r => Math.abs(r.y - g.y) < 30 ? r.w : []).find(w => w.x > g.x), s = g.segs.find(s => s.a > g.x && s.y > g.y + 5), m = g.minis.find(m => m.st === 'wait' && m.x > g.x), b = g.boss && g.boss.st === 'wait' && g.boss.x > g.x ? g.boss.x - g.boss.r : 1e9, d = Math.min(w ? w.x : 1e9, s ? s.a : 1e9, m ? m.x - m.r : 1e9, b) - g.x; if ((d < 62 * (1 + .25 * (g.rate - 1)) || g.wall) && now > lock) { lock = now + 260; tap(); } return; }
    const r = E.rowsOf(g).find(r => r.w.length && (g.met === r.id && g.popT < .16 || (g.vy > 0 && r.w[0].x - g.x < 34 && r.w[0].x > g.x - 9 && g.y > r.y + 21))); if (r && id !== r.id) { id = r.id; const n = r.w.length - 1, t0 = g.met === r.id ? E.beat(g) / 120 - g.popT : E.flight(g.y - r.y, g.vy, 1.1); due = now + 1000 * Math.max(0, (t0 + n * E.beat(g) / 120) / g.rate + .008); } }; requestAnimationFrame(on); };
(async () => {
  await new Promise(y => srv.listen(0, y)); const b = await chromium.launch(), p = await (await b.newContext({ viewport: what === 'scout' ? { width: 270, height: 480 } : { width: 540, height: 960 }, hasTouch: true, isMobile: true, deviceScaleFactor: what === 'scout' ? 1 : 2 })).newPage(); p.on('pageerror', e => console.log('ERROR', e.stack));
  await p.addInitScript(clock, seed); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForSelector('#splash', { state: 'detached' }); await p.waitForTimeout(600);
  await p.evaluate(() => __clock.hold()); await p.waitForTimeout(200);   // the game's own next picture is now waiting for our clock
  await p.evaluate(({ stop, thumb }) => { window.__n = 0; window.__log = []; window.__cues = [];
    const keep = ['mode', 'under', 'rate', 'curve', 'gust', 'gustT', 'wind', 'ground', 'chain', 'popT', 'hv', 'v', 'spin', 'pace'];
    Sound.event = e => { __log.push([__n, { ...e }]); }; Sound.frame = g => { const o = {}; for (const k of keep) o[k] = g[k]; __cues[__n] = o; };
    (0, eval)('(' + thumb + ')()'); __game.on.missions = false; document.getElementById('play').click();
    window.__run = async (n, shots) => { for (let i = 0; i < n; i++) { __n++; if (stop && __n >= stop) __bot.on = false; __clock.step(1000 / 60); if (__n % 30 === 0) await new Promise(y => { const c = new MessageChannel(); c.port1.onmessage = y; c.port2.postMessage(0); });
      if (shots.some(([a, b]) => __n >= a && __n <= b)) { const bl = await new Promise(y => document.getElementById('c').toBlob(y, 'image/jpeg', .96)); await fetch('/' + String(__n).padStart(5, '0') + '.jpg', { method: 'POST', body: bl }); } if (__game.g.mode !== 'run' && __game.g.restT > 4) break; } const g = __game.g; return [__n, g.mode, g.chain, g.top, g.level, +g.times.toFixed(2), g.hero]; }; }, { stop: +stop || 0, thumb: thumb.toString() });
  const shots = what === 'shoot' ? span.split(',').map(s => s.split('-').map(Number)) : [], total = shots.length ? Math.max(...shots.map(s => s[1])) : span * 60; let n = 0, s;
  while (n < total) { s = await p.evaluate(([k, sh]) => __run(k, sh), [Math.min(300, total - n), shots]); n = s[0]; if (s[1] !== 'run') break; await p.waitForTimeout(60); } console.log('seed', seed, 'frames, mode, chain, top, level, speed, hero:', s.join(' '));
  fs.writeFileSync(`${OUT}/${seed}${stop ? '-' + stop : ''}.json`, JSON.stringify(await p.evaluate(() => ({ log: __log, cues: __cues })))); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
