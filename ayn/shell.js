// The AYN Beirut shell around the game: opening, home, settings, pause, share. It never touches the rules.
// Home is drawn on the game's own canvas: the living coast, and whichever top the player wears, spinning on the gold edge.
(function () {
  const $ = id => document.getElementById(id), A = window.Art, S = window.Sound, KEY = 'bolbol.shell.v1', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let G, at = 'home', held = false, easeIn = 1, t = 0, phi = 0, mood = 0, kick = 0;
  const mix = { music: 100, sfx: 100, musicOn: true, sfxOn: true };
  try { const m = JSON.parse(localStorage.getItem(KEY)) || {}; for (const k in mix) if (typeof m[k] === typeof mix[k]) mix[k] = typeof m[k] === 'number' ? Math.max(0, Math.min(100, m[k])) : m[k]; } catch (e) {}
  const num = n => n.toLocaleString('en-US');

  // The game asks before every picture. A number = how much time passes; null = the shell has the screen.
  function pace(dt, v) {
    if (!G) return null;
    const still = at === 'home' || (G.g.mode === 'rest' && G.g.restT > .5); if (still !== api.sharp) { api.sharp = still; G.size(); }
    $('pause').hidden = !(at === 'game' && G.g.mode === 'run');
    if (at === 'home') { t += dt; paint(v, dt); return null; }
    if (held) return null;
    if (easeIn < 1) { easeIn = Math.min(1, easeIn + dt * 1.1); return dt * (.15 + .85 * easeIn * easeIn); }   // back from a pause: time picks up over a second
    return dt;
  }
  function paint({ c, cv, W, H, K, dpr }, dt) {
    if ($('shop').hidden === false) return;
    const k = K * dpr, tall = H > W, y = H * (tall ? .575 : .8), x = tall ? W / 2 : W * .33, Pal = Coast.WORLDS[mood].pal, cam = calm ? 0 : t * 26, z = tall ? Math.min(1.15, H / 420) : .95;
    c.setTransform(k, 0, 0, k, 0, 0); A.world(mood, c, W, H, y - 104, cam, 0, t, Pal, 0, 0);
    A.terrace(c, -30, W + 30, y, H + 20, cam, Pal, k, null, false, false, 'slab', 0);
    kick = Math.max(0, kick - dt * 2.2); phi += dt * (5 + 44 * kick); const up = Math.sin(kick * Math.PI) * 26;
    c.fillStyle = '#1b1028'; c.globalAlpha = .3; A.el(c, x, y + 1.4, 17 * z * (1 - up / 60), 3 * z); c.fill(); c.globalAlpha = 1;
    c.save(); c.translate(x, y - up); c.scale(z, z); A.hero(c, 0, 0, { skin: G.skin(), phi, spin: 2 + 7 * kick, sx: 1, sy: 1, lean: Math.sin(t * 1.3) * .05, t, look: 0 }); c.restore();
  }

  function home() {
    at = 'home'; held = false; G.leave(); S.home(); document.body.classList.add('at-home'); $('home').hidden = false; $('cardHome').append($('card')); facts();
  }
  function facts() {
    const m = G.mem, d = G.today(), day = Math.floor(new Date(d.id + 'T12:00').getTime() / 864e5), next = G.next();
    mood = m.chain || m.day.chain ? day % Coast.WORLDS.length : 0;                     // a new visitor sees the first level's coast; after that, another mood each day
    $('best').hidden = !m.chain; $('best').lastElementChild.textContent = num(m.chain); $('best').setAttribute('aria-label', 'Best chain ' + m.chain);
    $('daily').lastElementChild.textContent = d.chain ? "Today's best " + num(d.chain) : d.label;
    $('fast').hidden = !G.hasOpen; $('fast').lastElementChild.textContent = m.open && m.open.pops ? 'Best ' + num(m.open.pops) : '';
    const s = document.createElement('small'); s.textContent = next ? m.owned.length + ' of ' + G.heroes : 'All open'; $('open').replaceChildren('HEROES', s);
  }
  function play(kind) { S.unlock(); at = 'game'; held = false; easeIn = 1; $('cardAfter').hidden = kind === 'open'; document.body.classList.remove('at-home'); $('home').hidden = true; $('cardAfter').append($('card')); if (kind === 'boss') G.beginBoss(); else if (kind === 'high') G.beginHigh(); else G.begin(kind); }

  // ---- settings, and the pause: the same sheet, with the way home on it during a run
  const settings = $('settings');
  function sheet() {
    const run = at === 'game' && G.g.mode === 'run'; if (settings.open) return; held = at === 'game'; $('settingsTitle').textContent = run ? 'PAUSED' : 'SETTINGS'; $('setHome').hidden = !run; $('setShare').hidden = run; $('done').textContent = run ? 'KEEP GOING' : 'DONE'; if (run) S.sleep(); mixer(); settings.showModal(); $('done').focus({ preventScroll: true });
  }
  settings.addEventListener('close', () => { S.unlock(); if (held) { held = false; if (G.g.mode === 'run') easeIn = 0; } });
  settings.addEventListener('click', e => { if (e.target !== settings || !e.detail) return; const b = settings.getBoundingClientRect(); if (e.clientY < b.top || e.clientY > b.bottom || e.clientX < b.left || e.clientX > b.right) settings.close(); });
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mix)); } catch (e) {} };
  function mixer() { for (const k of ['music', 'sfx']) { $(k + 'Toggle').setAttribute('aria-checked', mix[k + 'On']); $(k + 'Volume').value = mix[k]; } S.mix(mix.musicOn ? (mix.music / 100) ** 2 : 0, mix.sfxOn ? (mix.sfx / 100) ** 2 : 0); }

  // ---- the test corner, only there in a test build
  const lab = $('lab'), picks = lab ? [...lab.querySelectorAll('[data-turn]')] : [], told = () => picks.forEach(b => { b.lastElementChild.textContent = G.trial[b.dataset.turn]; });
  if (lab) {
    $('corner').addEventListener('click', e => { e.currentTarget.blur(); S.unlock(); told(); lab.showModal(); $('labDone').focus({ preventScroll: true }); });
    picks.forEach(b => b.addEventListener('click', () => { G.trial.turn(b.dataset.turn); told(); facts(); }));
    $('labDone').addEventListener('click', () => lab.close()); $('labBoss').addEventListener('click', () => { lab.close(); play('boss'); }); if ($('labHigh')) $('labHigh').addEventListener('click', () => { lab.close(); play('high'); });
    lab.addEventListener('click', e => { if (e.target !== lab || !e.detail) return; const b = lab.getBoundingClientRect(); if (e.clientY < b.top || e.clientY > b.bottom || e.clientX < b.left || e.clientX > b.right) lab.close(); });
  }

  // ---- share. The link goes along only from the public page itself, so a private copy never sends people elsewhere.
  async function share(button) {
    const over = at === 'game' && G.g.mode === 'rest', d = G.today(), n = over ? G.g.lastChain : G.mem.chain, fast = over && G.kind === 'open', where = fast ? ' at x' + G.g.fastest.toFixed(1) + ' in ' : over && G.daily ? ' in the ' + d.label + ' daily run of ' : ' in ';
    const text = n > 1 ? 'I popped ' + num(n) + ' in a row' + where + GAME.name + '. Beat that.' : GAME.line + ' ' + GAME.name, url = GAME.url && location.href.startsWith(GAME.url) ? GAME.url : undefined;
    if (navigator.share) { try { await navigator.share({ title: GAME.name, text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    let ok = true; try { await navigator.clipboard.writeText(text + (url ? ' ' + url : '')); } catch (e) { ok = false; }
    button.textContent = ok ? 'COPIED' : 'NO LUCK'; setTimeout(() => { button.textContent = 'SHARE'; }, 1600);
  }

  // ---- the opening: eight fish in a row, popped one by one while the first pictures load
  function opening() {
    const cv = $('row'), c = cv.getContext('2d'), t0 = performance.now(), splash = $('splash'), least = 1500; let gone = false;
    const leave = () => { if (gone) return; gone = true; splash.classList.add('out'); setTimeout(() => splash.remove(), 350); };
    (function step() {
      if (gone) return; const e = (performance.now() - t0) / 1000, loaded = G && Coast.ready(mood); let n = (e - .35) / .13; if (!loaded) n = Math.min(n, 7);
      c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, 640, 100); for (let i = 0; i < 8; i++) { const a = n - i, x = 40 + i * 80; if (a < 0) A.fish(c, x, 54, 25, { t: calm ? 0 : e + i * .35, dir: -1, c: i % 4, lx: x - 50, ly: 50, scared: a > -1 ? 1 : 0 }); else if (a < 1.6) { c.globalAlpha = 1 - a / 1.6; c.strokeStyle = '#fff4dc'; c.lineWidth = 9 * (1 - a / 1.7); A.el(c, x, 54, 18 + a * 14, 18 + a * 14); c.stroke(); c.globalAlpha = 1; } }
      if (e * 1000 > least && loaded || G && e > 6) return leave(); requestAnimationFrame(step);
    })();
    splash.addEventListener('pointerdown', () => { S.unlock(); S.home(); if (G && Coast.ready(mood)) leave(); });
  }

  function open() { mixer(); opening(); begin(); }
  function begin() {
    if (!window.__game.mem) return setTimeout(begin, 30);                     // some hosts hand the saved game over a moment later
    G = window.__game; home();
    const click = (id, f) => $(id).addEventListener('click', e => { e.currentTarget.blur(); f(e); });
    click('play', () => play('')); click('fast', () => play('open')); click('daily', () => play('daily')); click('again', () => play(G.kind)); click('toHome', home); click('gear', sheet); click('pause', sheet); click('done', () => settings.close());
    click('setHome', () => { held = false; settings.close(); home(); }); click('toTops', () => $('open').click());
    for (const id of ['toShare', 'setShare']) $(id).addEventListener('click', e => share(e.currentTarget));
    for (const k of ['music', 'sfx']) { $(k + 'Toggle').addEventListener('click', () => { S.unlock(); mix[k + 'On'] = !mix[k + 'On']; keep(); mixer(); }); $(k + 'Volume').addEventListener('input', e => { mix[k] = +e.target.value; mix[k + 'On'] = mix[k] > 0; keep(); mixer(); }); }
    // the first touch on the home page wakes the band; a touch on him makes him hop
    $('home').addEventListener('pointerdown', e => { S.unlock(); S.home(); if (!e.target.closest('button,.card') && !kick) kick = 1; });
    document.addEventListener('visibilitychange', () => { if (document.hidden && at === 'game' && G.g.mode === 'run') sheet(); else if (!document.hidden && at === 'home') facts(); });
    addEventListener('resize', () => { if (held) requestAnimationFrame(G.draw); });
    // keys belong to the game only while it runs
    addEventListener('keydown', e => { if (e.key === 'Escape' && !settings.open) { if (!$('shop').hidden) $('shut').click(); else if (at === 'game' && G.g.mode === 'run') { e.preventDefault(); sheet(); } else if (at === 'game') home(); return; } if (at === 'home' || held || settings.open) { if (lab && lab.open) return; if (e.code !== 'Tab') e.stopImmediatePropagation(); if (at === 'home' && !settings.open && $('shop').hidden && (e.code === 'Space' || e.code === 'Enter') && e.target.tagName !== 'BUTTON') { e.preventDefault(); play(''); } } }, true);
  }
  const api = window.Shell = { open, pace, sharp: true, get at() { return at; } };
})();
