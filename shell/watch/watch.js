// Counts how a tester plays, and asks a few questions at the end. It is loaded only when the page is opened with a tester's letter at the end of the address, such as …/#a, or …/#a-form to go straight to the questions. Nobody else ever downloads it.
// It listens to the events the game already sends to its sound, and never touches the game: no file of the game is changed for it.
// It keeps nothing on the phone, and everything is wrapped so that a failure, a blocked address or no connection is never noticed.
(function () {
  const TO = 'https://script.google.com/macros/s/AKfycbyvI4Pfc-u8hOk7a_jKKl_GFMXVuePHJMjMdvAD8fwywcaDWY8336e9gs2rHBLRwPBE/exec';   // where the counts go: the address of collect.gs. Empty = nothing is sent.
  const who = (/^#([a-hz])(?:-form)?$/i.exec(location.hash) || [])[1], S = window.Sound, to = window.WATCH_TO || TO; if (!who || !S || !to || window.Watch) return;
  const now = () => performance.now() / 1000, r1 = n => Math.round(n * 10) / 10, ua = navigator.userAgent, runs = [], t0 = now();
  const visit = { v: 1, t: who.toLowerCase(), s: [...crypto.getRandomValues(new Uint8Array(8))].map(n => (n % 36).toString(36)).join(''), q: 0, d: /android/i.test(ua) ? 'android' : /iphone|ipad|ipod/i.test(ua) || (/mac/i.test(ua) && navigator.maxTouchPoints > 1) ? 'iphone' : 'computer', b: 0, o: 0, p: null, n: 0, runs, f: {} };
  //   t = letter, s = a number for this one visit, made up each time and not kept (not with Math.random, which the game draws its roads from), q = report number, d = kind of device, b = 1 if this phone had played before, o = seconds on the page, p = seconds to the first run, n = runs, f = answers: { question: [picked, own words] }, and sent: 1 after the last one
  let run = null, from = 0, stopped = 0, held = 0, endedAt = 0, away = 0, hid = document.hidden ? t0 : 0, asked = false;
  const G = () => window.__game, played = () => now() - from - stopped - (held ? now() - held : 0);
  function note() { const g = G().g; run.c = Math.max(run.c, g.top); run.s = Math.floor(g.score); run.l = g.level; run.d = r1(played()); }
  function done(why) { if (!run) return; run.d = r1(played()); run.e = ['bump', 'iron', 'boss', 'mini', 'ground', 'sea', 'left'].includes(why) ? why : 'other'; run = null; held = 0; endedAt = now(); send(); }
  function event(e) {
    if (!asked && G() && G().mem) { asked = true; visit.b = G().mem.chain > 0 ? 1 : 0; }
    if (e.k === 'go') {
      if (run) done('left'); from = now(); stopped = held = 0; if (visit.p === null) visit.p = r1(from - t0);
      // m = way to play, h = hero, w = seconds since the last run ended, a = seconds to the first jump, f = to the first pop, x = to the first lost chain, d = length, c = best chain, s = score, l = level, k = chains lost, r = lives used, e = what ended it
      // j = jumps: perfect, early, late, from the ground, in the air, other
      run = { m: G().kind || 'play', h: ['bolbol', 'bob', 'captain', 'chef', 'bee', 'frost', 'queen', 'comet'].includes(G().g.hero || 'bolbol') ? G().g.hero || 'bolbol' : 'other', w: visit.n ? r1(from - endedAt) : null, a: null, f: null, x: null, d: 0, c: 0, s: 0, l: 1, k: 0, r: 0, j: [0, 0, 0, 0, 0, 0], e: 'open' };
      visit.n++; runs.push(run); if (runs.length > 60) runs.splice(1, 1); send(); return;      // the first run always stays
    }
    if (!run) return;
    if (e.k === 'jump') { if (run.a === null) run.a = r1(played()); const q = ['perfect', 'early', 'late'].indexOf(e.q); run.j[q >= 0 ? q : e.air ? 4 : e.off ? 5 : 3]++; }
    else if (e.k === 'pop' && run.f === null) run.f = r1(played());
    else if (e.k === 'chain') { run.k++; if (run.x === null) run.x = r1(played()); }
    else if (e.k === 'saved' || (e.k === 'bonk' && e.life)) run.r++;
    if (e.k === 'end') { run.c = Math.max(run.c, e.top); run.s = Math.floor(e.n); run.l = G().g.level; done(e.why); } else if (e.k !== 'coin') note();
  }
  // The whole visit goes along every time, so a report that gets lost on the way is made up for by the next one.
  function send() {
    try { visit.q++; visit.o = r1(now() - t0 - away - (hid ? now() - hid : 0)); if (run) run.d = r1(played());
      fetch(to, { method: 'POST', mode: 'no-cors', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', body: JSON.stringify(visit) }).catch(() => {}); } catch (e) {}
  }
  const quiet = f => (...a) => { try { f(...a); } catch (e) {} };
  const before = (name, f) => { const was = S[name]; if (typeof was === 'function') S[name] = function (...a) { f(...a); return was.apply(this, a); }; };
  before('event', quiet(event)); before('home', quiet(() => done('left'))); before('sleep', quiet(() => { if (run && !held) held = now(); }));       // home = a run was left for the home page, sleep = pause
  const sheet = document.getElementById('settings'); if (sheet) sheet.addEventListener('close', quiet(() => { if (held) { stopped += now() - held; held = 0; } }));
  document.addEventListener('visibilitychange', quiet(() => { if (document.hidden) { if (!hid) hid = now(); send(); } else if (hid) { away += now() - hid; hid = 0; } }));
  addEventListener('pagehide', quiet(send));
  
  // ---- the questions. One at a time, a tap is enough, and there is always room for their own words. The same list is in collect.gs.
  //   The first has no choices, because they would give the answer away. one = only one can be picked; the first choice of `not` questions means "none of these".
  const FORM = [
    { k: 'try', q: 'What were you trying to do in this game?', hint: 'In your own words, any language' },
    { k: 'stop', q: 'Why did you stop?', o: ['I kept losing', "I didn't know what to do", 'It got boring', 'Too hard', 'Too easy', 'I had something else to do', "Something didn't work", "I didn't want to stop", 'Something else'] },
    { k: 'lost', q: 'Was anything confusing?', not: 1, o: ['Nothing', 'What to do', 'When to jump', 'Where I would land', 'Why I lost', 'The numbers', 'The boss', 'The heroes', 'The buttons and menus', 'Something else'] },
    { k: 'good', q: 'What did you like?', not: 1, o: ['Nothing', 'Popping the fish', 'The jumps', 'The speed', 'Beating my best', 'How it looks', 'The music', 'The sounds', 'The hero', 'Something else'] },
    { k: 'bad', q: "What didn't you like?", not: 1, o: ['Nothing', 'The jumps', 'Too fast', 'Too slow', 'Always the same', 'How it looks', 'The music', 'The sounds', 'My phone was slow', 'Something else'] },
    { k: 'again', q: 'Would you play it again tomorrow?', one: 1, o: ['Yes', 'Maybe', 'Probably not', 'No'], hint: 'What would bring you back?' }];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const css = el('style', '', `#ask{max-height:calc(100% - 2rem);overflow:auto;touch-action:pan-y;padding:1.6rem}#ask[open]{display:grid;gap:1.1rem}#ask h2{font-size:2.5rem;line-height:1.05}#ask p{margin:0;text-align:center;font-size:1.4rem;color:var(--soft)}
#ask .opts{display:grid;grid-template-columns:1fr 1fr;gap:.8rem}#ask .opts button{min-height:44px;padding:.5rem .6rem .3rem;border:.2rem solid var(--line);border-radius:1.2rem;background:#02131866;color:var(--cream);font:1.55rem/1.05 Lalezar,"Arial Black",Impact,sans-serif;touch-action:manipulation}#ask .opts button[aria-pressed=true]{background:var(--gold);border-color:#fff1b8;color:var(--ink)}
#ask textarea{width:100%;height:6.4rem;padding:.8rem 1rem;border:.2rem solid var(--line);border-radius:1.2rem;background:#021318;color:var(--cream);font:max(16px,1.6rem)/1.3 system-ui,sans-serif;resize:none;user-select:text;-webkit-user-select:text;touch-action:pan-y}#ask textarea::placeholder{color:#a9d5d4cc}#ask textarea:focus-visible{outline:.2rem solid var(--gold)}
#ask .way{display:grid;grid-template-columns:1fr 1.6fr;gap:1rem}#ask .way .btn{min-height:5rem;font-size:2.2rem}#tell{min-height:4.6rem;font-size:1.7rem}`);
  const ask = el('dialog', 'sheet'), tell = el('button', 'btn', 'TELL US WHAT YOU THINK'); ask.id = 'ask'; tell.id = 'tell'; tell.type = 'button'; tell.hidden = true; let at = 0, later = 0, since = 0;
  const say = (k, pick, words) => { if (pick.length || words) visit.f[k] = [pick, words]; else delete visit.f[k]; clearTimeout(later); later = setTimeout(send, 1200); };       // half a form counts too
  function page() {
    const Q = FORM[at]; ask.replaceChildren(); ask.scrollTop = 0;
    if (!Q) { const b = el('button', 'btn go', 'DONE'); b.type = 'button'; b.onclick = () => ask.close(); ask.append(el('h2', '', 'Thank you!'), b); return; }
    const had = visit.f[Q.k] || [[], ''], pick = [...had[0]], h = el('h2', '', Q.q), box = el('textarea'); h.id = 'askTitle'; ask.append(el('p', '', at + 1 + ' of ' + FORM.length), h);
    if (Q.o) { const g = el('div', 'opts'), B = Q.o.map((o, i) => { const b = el('button', '', o); b.type = 'button'; b.onclick = () => { const on = pick.includes(i); if (on) pick.splice(pick.indexOf(i), 1); else { if (Q.one || (Q.not && i === 0)) pick.length = 0; else if (Q.not && pick.includes(0)) pick.splice(pick.indexOf(0), 1); pick.push(i); } show(); say(Q.k, [...pick].sort((a, b) => a - b), box.value.trim()); }; g.append(b); return b; }), show = () => B.forEach((b, i) => b.setAttribute('aria-pressed', pick.includes(i))); show(); ask.append(g); }
    box.maxLength = 500; box.dir = 'auto'; box.value = had[1]; box.placeholder = Q.hint || 'In your own words, any language'; box.setAttribute('aria-label', 'In your own words'); box.oninput = () => say(Q.k, [...pick].sort((a, b) => a - b), box.value.trim());
    const way = el('div', 'way'), back = el('button', 'btn', at ? 'BACK' : 'CLOSE'), next = el('button', 'btn go', at < FORM.length - 1 ? 'NEXT' : 'SEND'); back.type = next.type = 'button';
    back.onclick = () => { if (at) { at--; page(); } else ask.close(); }; next.onclick = () => { at++; if (at === FORM.length) { visit.f.sent = 1; tell.hidden = true; clearTimeout(later); send(); } page(); }; way.append(back, next); ask.append(box, way); ask.setAttribute('aria-labelledby', 'askTitle');
  }
  function openForm() { if (ask.open) return; at = 0; page(); window.Asking = true; since = now(); ask.showModal(); if (document.activeElement) document.activeElement.blur(); }      // window.Asking: the page keeps the keys away from the game
  ask.addEventListener('close', quiet(() => { window.Asking = false; away += now() - since; send(); })); tell.onclick = quiet(openForm);
  // Offered on the end screen after the third run, never before: whether they start a second one by themselves is what the test is about.
  const offer = () => { if (!visit.f.sent && visit.n >= 3) tell.hidden = false; }; before('event', quiet(e => { if (e.k === 'end') offer(); }));
  document.head.append(css); document.body.append(ask); const three = document.querySelector('#foot .three'); if (three) three.after(tell);
  if (/-form$/i.test(location.hash)) { const wait = setInterval(() => { if (!document.getElementById('splash')) { clearInterval(wait); openForm(); } }, 200); }
  window.Watch = visit; send();
})();
