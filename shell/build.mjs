// Packs the game inside the AYN Beirut shell. No libraries.
//   node shell/build.mjs <game folder> <folder with the coast pictures> [out folder, default shell/out]
// The game's files are taken as they are, from whichever folder holds the newest version. The few places
// where the shell has to hold on to the game are listed in HOOKS. If a new version of the game has moved
// one of them, the build stops and names it, so nothing is lost in silence.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
//   --test: with a small test corner on the home page, for the switches that are being compared. A release is built without it.
const HERE = dirname(fileURLToPath(import.meta.url)), TEST = process.argv.includes('--test'), [game, art, out = join(HERE, 'out')] = process.argv.slice(2).filter(a => a !== '--test');
if (!game || !art) { console.error('node shell/build.mjs <game folder> <pictures folder> [out folder]'); process.exit(1); }
const NAME = JSON.parse(readFileSync(join(HERE, 'name.json'), 'utf8'));

const HOOKS = {
  'game.js': [
    ['the save', /'bolbol\.(layers|deep|open|land)'/g, () => "'bolbol.v1'", 2],
    ['the clock', "function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0) * SLOW; last = now;",
      "function frame(now) { requestAnimationFrame(frame); let dt = Math.min(.05, (now - last) / 1000 || 0) * SLOW; last = now; const SH = window.Shell; if (SH) { dt = SH.pace(dt, { c, cv, W, H, K, dpr }); if (dt === null) { S.frame(g); drawShop(performance.now() / 1000); return; } }"],
    ['the test links', 'new URLSearchParams(location.search)', "new URLSearchParams('')"],   // ?level=, ?slow=, ?now= and the like are for the test pages
    // Sharp where he stands still: the home page and the end of a run are drawn at the phone's full density. The run itself stays at 2, for speed.
    ['the density', 'dpr = Math.min(2, devicePixelRatio || 1)', 'dpr = Math.min(window.Shell && window.Shell.sharp ? 4 : 2, devicePixelRatio || 1)'],
    ['the hero cards', 'v.width = 184; v.height = 208;', 'v.width = 368; v.height = 416;'],
    ['the hero cards drawn', 'x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 184, 208);', 'x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 184, 208);'],
    ['the powers in words', "b.lastChild.textContent = has ? h.name : h.at + ' in a row';", "b.lastChild.textContent = has ? h.name : h.at + ' in a row'; if (has) b.lastChild.append(el('small', window.GAME.powers[h.id] || ''));"],
    ['the missions', /on\.speed = true; on\.missions = false;/g, () => 'on.speed = true;', [0, 1]],   // off on the test pages since lab/speed, on in the packed game
    ['the handles', "window.__game = {", `window.__game = {
    size,
    // for the shell: begin a run ('daily', 'open' for the open speed run, or a free one), leave one, and where his feet are on the screen
    begin(kind) { on.daily = kind === 'daily'; if ('open' in on) on.open = kind === 'open'; g.from = 1; ready(); g.restT = 9; Engine.press(g); Engine.release(g); flush(); },
    // the test corner: what can be switched, what it is set to, and starting right before the first boss
    trial: { get look() { return window.Look && window.Look.on ? 'New' : 'Live'; }, get free() { return on.free ? 'Harder' : 'Live'; }, get sky() { return on.sky ? 'New' : 'Live'; }, get craft() { return on.craft ? 'New' : "Today's"; }, get pace() { return speed === 'gentle' ? 'Slower' : "Today's"; }, get moment() { return on.moment ? 'On' : 'Off'; }, get march() { return on.march ? 'Old' : 'Live'; }, get share() { return on.share ? '69%' : 'Last fish'; }, get speed() { return speed === 'steady' ? 'Balanced' : 'Before'; }, get mini() { return { target: 'craft' in on ? 'On' : 'Target', block: 'Blocker', mixed: 'Mixed', '': 'Off' }[mini]; }, get heroes() { return mem.owned.length === HEROES.length ? 'All open' : mem.owned.length + ' open'; },
      turn(k) { if (k === 'look') { window.Look.turn(!window.Look.on); shopText(); return; } if (k === 'free') on.free = !on.free; else if (k === 'sky') on.sky = !on.sky; else if (k === 'craft') { on.craft = !on.craft; nb = false; } else if (k === 'moment') on.moment = !on.moment; else if (k === 'march') on.march = !on.march; else if (k === 'pace') speed = speed === 'gentle' ? 'steady' : 'gentle'; else if (k === 'share') on.share = !on.share; else if (k === 'speed') speed = speed === 'steady' ? 'fast' : 'steady'; else if (k === 'mini') { const O = ['', 'target', 'block', 'mixed']; mini = 'craft' in on ? (mini ? '' : 'target') : O[(O.indexOf(mini) + 1) % 4]; } else if (k === 'heroes') { mem.owned = HEROES.map(h => h.id); shopText(); keep(); } ready(); shopText(); card(); } },
    beginHigh() { on.daily = false; if ('open' in on) on.open = false; g.from = 1; ready(); g.near = 'streak'; g.restT = 9; if (!g.runs) Engine.reset(g); Engine.press(g); Engine.release(g); g.near = ''; flush(); },
    beginBoss() { on.daily = false; if ('open' in on) on.open = false; g.from = 1; ready(); g.near = 'boss'; g.restT = 9; if (!g.runs) Engine.reset(g); Engine.press(g); Engine.release(g); g.near = ''; flush(); },
    leave() { if (g.mode === 'run') { const nb = !(g.from > 1 || g.nearRun || g.ready) && Engine.result(g) > g.best; practice = g.from > 1 || g.nearRun || g.ready; g.mode = 'rest'; g.last = g.score; g.lastChain = g.top; told({ k: 'end', x: g.x, y: g.y, why: 'left', nb, n: g.score, top: g.top }); } g.restT = 9; g.under = false; g.held = false; words.length = P.length = 0; pid = null; on.daily = false; if ('open' in on) on.open = false; ready(); shopText(); clearTimeout(flip); card(); },
    today: () => ({ id: today, label: dayName(), chain: mem.day.id === today ? mem.day.chain : 0, days: mem.day.days }), skin, next: () => HEROES.find(h => !mem.owned.includes(h.id)), heroes: HEROES.length, looks: shopText, get kind() { return on.open ? 'open' : on.daily ? 'daily' : ''; }, hasOpen: 'open' in on, get daily() { return on.daily; },`],
  ],
  'sound.js': [
    ['the volumes', "setMuted(m) {", `mix: (() => { const L = { ...LEVEL }; return (music, sfx) => { LEVEL.music = L.music * music; LEVEL.sfx = L.sfx * sfx; LEVEL.spin = L.spin * sfx; LEVEL.wind = L.wind * sfx; if (ac) { musicBus.gain.value = LEVEL.music; sfxBus.gain.value = LEVEL.sfx; } }; })(),
    // home: the band plays its quiet part, the doors open
    home() { if (!ac) return; const t = ac.currentTime; deep = false; M.mode = 'rest'; M.on = true; M.chain = M.heat = 0; tone.frequency.cancelScheduledValues(t); tone.frequency.setTargetAtTime(6000, t, .3); }, setMuted(m) {`],
  ],
};
const LOOK = existsSync(join(game, 'grown.js')),   // a second look: the game's grown.js and grown.css, its pieces from <pictures>/grown
  SEA = existsSync(join(game, 'sea.js')), SCRIPTS = ['engine.js', 'sound.js', 'art.js', 'moods.js', 'coast.js', ...(LOOK ? ['grown.js'] : []), ...(SEA ? ['sea.js'] : []), 'missions.js', 'game.js'], PICTURES = ['spring', 'summer', 'autumn', 'winter', 'first-bloom', 'stone'];

if (resolve(out) === resolve(game) || resolve(out) === resolve(art)) throw new Error('out must be a folder of its own');
if (existsSync(out)) { if (!existsSync(join(out, '.packed'))) throw new Error(out + ' was not made by this build, so it is left alone'); rmSync(out, { recursive: true }); }
for (const d of ['', 'game', 'coast', 'ayn']) mkdirSync(join(out, d), { recursive: true });
writeFileSync(join(out, '.packed'), '');
for (const f of SCRIPTS) {
  let s = readFileSync(join(game, f), 'utf8');
  for (const [what, find, put, times = 1] of HOOKS[f] || []) {
    const n = typeof find === 'string' ? s.split(find).length - 1 : (s.match(find) || []).length;
    if (![].concat(times).includes(n)) { console.error(`STOPPED. ${f}: ${what} found ${n} times, not ${times}. The game changed there; fix the hook in shell/build.mjs.`); process.exit(1); }
    s = s.replace(find, typeof put === 'string' ? () => put : put);
  }
  writeFileSync(join(out, 'game', f), s);
}
for (const p of PICTURES) copyFileSync(join(art, p + '.webp'), join(out, 'coast', p + '.webp'));
if (LOOK) { mkdirSync(join(out, 'grown')); for (const f of readdirSync(join(art, 'grown'))) if (f.endsWith('.webp')) copyFileSync(join(art, 'grown', f), join(out, 'grown', f)); for (const f of ['grown.css', 'Barlow.woff2', 'Barlow-LICENSE.txt']) copyFileSync(join(game, f), join(out, 'grown', f)); }
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const fill = s => s.replace(/\{\{(\w+)\}\}/g, (_, k) => k === 'look' ? (LOOK ? '<link rel="stylesheet" href="grown/grown.css">' : '') : k === 'lookJs' ? (LOOK ? '<script src="game/grown.js"></script>' : '') : k === 'sea' ? (SEA ? '<script src="game/sea.js"></script>' : '') : k === 'test' ? (TEST ? readFileSync(join(existsSync(join(game, 'corner.html')) ? game : HERE, 'corner.html'), 'utf8') : '') : k === 'testOpen' ? (TEST ? '<button id="corner" class="btn icon" type="button" aria-haspopup="dialog" aria-label="Test corner"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 15h9"/></svg></button>' : '<span></span>') : k === 'json' ? JSON.stringify(NAME).replace(/</g, '\\u003c') : k === 'title0' ? esc(NAME.title[0]) : k === 'title1' ? esc(NAME.title[1]) : k === 'social' ? (NAME.url ? `<meta property="og:url" content="${esc(NAME.url)}"><meta property="og:image" content="${esc(NAME.url)}ayn/preview.jpg"><meta name="twitter:card" content="summary_large_image">` : '') : esc(NAME[k]));
writeFileSync(join(out, 'index.html'), fill(readFileSync(join(HERE, 'index.html'), 'utf8')));
for (const f of ['shell.css', 'shell.js', 'fonts/Lalezar.woff2', 'fonts/LICENSE.txt']) copyFileSync(join(HERE, f), join(out, 'ayn', f.replace('fonts/', '')));
for (const f of ['icon.png', 'preview.jpg']) if (existsSync(join(HERE, f))) copyFileSync(join(HERE, f), join(out, 'ayn', f));
console.log('packed ' + NAME.name + ' into ' + out);
