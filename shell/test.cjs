// Plays the packed game with real touches at phone size. node shell/test.cjs [width height]. Needs Playwright. Pictures go to $SHOTS or /tmp/shots.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const [w = 390, h = 780] = process.argv.slice(2).map(Number), OUT = path.join(__dirname, 'out'), SHOTS = process.env.SHOTS || '/tmp/shots'; fs.mkdirSync(SHOTS, { recursive: true });
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(OUT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(OUT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); });
let bad = 0; const ok = (what, v, more = '') => { if (!v) bad++; console.log((v ? '  ok   ' : '  FAIL ') + what, more); };
(async () => {
  await new Promise(y => srv.listen(0, y)); const url = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await ctx.newPage(), wrong = []; p.setDefaultTimeout(4000);
  p.on('pageerror', e => wrong.push(String(e))); p.on('console', m => m.type() === 'error' && wrong.push(m.text())); p.on('response', r => r.status() >= 400 && wrong.push(r.status() + ' ' + r.url())); p.on('request', r => { if (!r.url().startsWith(url) && !r.url().startsWith('data:')) wrong.push('outside: ' + r.url()); });
  const shot = n => p.screenshot({ path: path.join(SHOTS, w + '-' + n + '.png') }), G = f => p.evaluate(f), seen = s => p.locator(s).isVisible();
  await p.goto(url); await p.waitForTimeout(700); await shot('1-opening'); await p.waitForSelector('#splash', { state: 'detached', timeout: 9000 }); await p.waitForTimeout(300); await shot('2-home');
  ok('home is up, nothing of the run on it', await seen('#home') && await seen('#cardHome .card') === !(w > h && h <= 520) && !await seen('#foot') && !await seen('#pause'));
  ok('no test switches, no "Start near", no level buttons', await G(() => !document.querySelector('[data-rule],[data-near]') && !document.querySelector('#levels button') && !/Start near|Start at/.test(document.body.innerText)));
  const box = await G(() => [...document.querySelectorAll('#home button')].map(e => { const r = e.getBoundingClientRect(); return [e.id, Math.round(r.width), Math.round(r.height), r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth]; })); ok('home buttons fit and are big enough for a thumb', box.every(q => q[1] >= 44 && q[2] >= 44 && q[3]), JSON.stringify(box));
  await p.tap('#gear'); await p.tap('#musicToggle'); await shot('3-settings'); ok('music switch is kept', await G(() => JSON.parse(localStorage.getItem('bolbol.shell.v1')).musicOn === false && Sound.LEVEL.music === 0)); await p.tap('#musicToggle'); await p.tap('#done');
  await p.tap('#play'); await p.waitForTimeout(700); ok('play starts a free run', await G(() => __game.g.mode === 'run' && !__game.g.seed && Shell.at === 'game') && await seen('#pause') && !await seen('#home')); await shot('4-run');
  await p.tap('#pause'); const x0 = await G(() => __game.g.t); await p.waitForTimeout(500); ok('pause holds the world', x0 === await G(() => __game.g.t)); await shot('5-pause'); await p.tap('#done'); await p.waitForTimeout(500); ok('and lets it go again', x0 < await G(() => __game.g.t));
  await G(() => { const g = __game.g; g.top = 12; g.chain = 0; g.lives = 0; }); await p.tap('#pause'); await p.tap('#setHome'); await p.waitForTimeout(200);
  ok('leaving a run keeps its chain, and opens the hero it earned', await G(() => __game.mem.chain === 12 && __game.mem.owned.includes('captain') && Shell.at === 'home') && (await p.innerText('#best')).includes('12')); await shot('6-home-again');
  await p.tap('#open'); await p.waitForTimeout(300); await shot('7-heroes'); await p.tap('#tops button:nth-child(1)'); await p.tap('#shut'); ok('a hero can be picked', await G(() => __game.mem.hero === 'bolbol'));
  await p.tap('#daily'); await p.waitForTimeout(300); ok('the daily run has the day\'s own course', await G(() => __game.g.mode === 'run' && __game.g.seed === Engine.seedOf(__game.today().id)));
  await G(() => { const g = __game.g; g.top = 5; g.lives = 0; }); // nobody touches the screen: end it the game's own way
  await G(() => { const g = __game.g; g.on.flip = false; g.dived = true; g.x = g.segs[g.segs.length - 1].b + 5; }); await p.waitForTimeout(300);
  if (await G(() => __game.g.mode) !== 'rest') { await G(() => { const g = __game.g; for (let i = 0; i < 40 && g.mode === 'run'; i++) { g.lives = 0; for (let k = 0; k < 600; k++) { Engine.step(g, 1 / 120); __game.flush(); if (g.mode !== 'run') break; } } }); }
  await p.waitForTimeout(1300); await shot('8-end'); ok('the end shows the way on', await G(() => __game.g.mode === 'rest') && await seen('#again') && await seen('#cardAfter .card') && !await seen('#pause'), await G(() => __game.g.why));
  ok('today\'s best is kept apart', await G(() => __game.mem.day.chain >= 5 && __game.mem.chain === 12));
  await p.touchscreen.tap(w / 2, h * .42); await p.waitForTimeout(250); ok('a tap anywhere plays the daily run again', await G(() => __game.g.mode === 'run' && __game.daily && __game.g.seed > 0));
  await G(() => Shell && document.getElementById('pause').click()); await p.tap('#setHome'); await p.tap('#play'); await p.waitForTimeout(200); ok('then a free run is free again', await G(() => !__game.daily && !__game.g.seed && __game.g.best === 12));
  await p.reload(); await p.waitForSelector('#splash', { state: 'detached', timeout: 9000 }); ok('everything is still there after closing', await G(() => __game.mem.chain === 12 && __game.mem.hero === 'bolbol'));
  ok('no errors, nothing fetched from elsewhere', !wrong.length, wrong.join(' | '));
  await b.close(); srv.close(); console.log(bad ? bad + ' failed' : 'all fine'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).split('\n')[0], e.stack.split('\n').pop()); process.exit(1); });
