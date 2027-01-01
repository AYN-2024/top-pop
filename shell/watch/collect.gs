/** @OnlyCurrentDoc */
// Receives the testers' counts and writes them into the Google Sheet this script belongs to. Extensions > Apps Script in the sheet, paste, deploy as a web app: run as me, anyone may call it.
// Google never tells this script who called or from which address, and it writes down nothing but the numbers below and what a tester writes in the form.
// Anyone can call the address, so only what looks exactly like a report gets in, as numbers and words from fixed lists. The testers' own words are the one exception: cut at 500 letters, and always shown inside quotation marks, on a line of their own so that Arabic reads well, so the sheet can never take them for a formula.
var LETTERS = 'abcdefghz', MOST = 400, WHY = { bump: 'ran into a fish', iron: 'ran into an urchin', boss: 'the boss', mini: 'a small boss', ground: 'touched the ground', other: 'something else', sea: 'fell into the sea', left: 'went home', open: 'closed it mid-run' };
// The first hero goes by either id, so a new name in the game never turns a report away. other = one this list doesn't know.
var HERO = ['bolbol', 'bob', 'captain', 'chef', 'bee', 'frost', 'queen', 'comet', 'other'], FIRST = 'Bob', MODE = ['play', 'daily', 'open'], DEVICE = { android: 'Android', iphone: 'iPhone', computer: 'computer' };

// The same questions as in watch.js.
var FORM = [
  { k: 'try', t: 'Was trying to', o: [] },
  { k: 'stop', t: 'Stopped because', o: ['I kept losing', "I didn't know what to do", 'It got boring', 'Too hard', 'Too easy', 'I had something else to do', "Something didn't work", "I didn't want to stop", 'Something else'] },
  { k: 'lost', t: 'Confusing', o: ['Nothing', 'What to do', 'When to jump', 'Where I would land', 'Why I lost', 'The numbers', 'The boss', 'The heroes', 'The buttons and menus', 'Something else'] },
  { k: 'good', t: 'Liked', o: ['Nothing', 'Popping the fish', 'The jumps', 'The speed', 'Beating my best', 'How it looks', 'The music', 'The sounds', 'The hero', 'Something else'] },
  { k: 'bad', t: "Didn't like", o: ['Nothing', 'The jumps', 'Too fast', 'Too slow', 'Always the same', 'How it looks', 'The music', 'The sounds', 'My phone was slow', 'Something else'] },
  { k: 'again', t: 'Again tomorrow', o: ['Yes', 'Maybe', 'Probably not', 'No'] }];

function doPost(e) {
  try {
    var v = check(e.postData.contents); if (!v) return answer();
    var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return answer();
    try { if (keep(v)) paint(); } finally { lock.releaseLock(); }
  } catch (x) {}
  return answer();
}
function doGet() { return answer(); }
function answer() { return ContentService.createTextOutput('ok'); }

function check(text) {
  if (!text || text.length > 30000) return null; var v = JSON.parse(text), ok = true;
  function n(x, most) { if (typeof x !== 'number' || !(x >= 0 && x <= most)) ok = false; return x; }
  function maybe(x, most) { return x === null ? null : n(x, most); }
  function one(x, list) { if (list.indexOf(x) < 0) ok = false; return x; }
  if (!v || v.v !== 1 || typeof v.t !== 'string' || v.t.length !== 1 || LETTERS.indexOf(v.t) < 0 || !/^[a-z0-9]{8}$/.test(v.s) || !Array.isArray(v.runs) || v.runs.length > 60) return null;
  var o = { t: v.t, s: v.s, q: n(v.q, 1e5), d: one(v.d, Object.keys(DEVICE)), b: one(v.b, [0, 1]), o: n(v.o, 1e6), p: maybe(v.p, 1e6), n: n(v.n, 1e4) };
  o.runs = v.runs.map(function (r) {
    if (!r || !Array.isArray(r.j) || r.j.length !== 6) { ok = false; return null; }
    return { m: one(r.m, MODE), h: one(r.h, HERO), w: maybe(r.w, 1e6), a: maybe(r.a, 1e6), f: maybe(r.f, 1e6), x: maybe(r.x, 1e6), d: n(r.d, 1e6), c: n(r.c, 1e5), s: n(r.s, 1e9), l: n(r.l, 1e3), k: n(r.k, 1e5), r: n(r.r, 1e4), j: r.j.map(function (q) { return n(q, 1e5); }), e: one(r.e, Object.keys(WHY)) };
  });
  o.f = {}; if (!v.f || typeof v.f !== 'object') return null; if (v.f.sent === 1) o.f.sent = 1;
  FORM.forEach(function (Q) { var a = v.f[Q.k]; if (a === undefined) return; if (!Array.isArray(a) || a.length !== 2 || !Array.isArray(a[0]) || a[0].length > Q.o.length || typeof a[1] !== 'string') { ok = false; return; }
    o.f[Q.k] = [a[0].map(function (i) { if (Math.floor(i) !== i) ok = false; return n(i, Q.o.length - 1); }), a[1].slice(0, 500).replace(/[\u0000-\u001f\u007f]+/g, ' ')]; });
  return ok ? o : null;
}

function tab(name) { var b = SpreadsheetApp.getActiveSpreadsheet(); return b.getSheetByName(name) || b.insertSheet(name); }
// One line for each visit. A later report of the same visit takes the place of the earlier one.
function keep(v) {
  var s = tab('Raw'), n = s.getLastRow(); if (!n) { s.appendRow(['First seen', 'Last seen', 'Tester', 'Visit', 'Report', 'Counts']); n = 1; }
  var rows = n > 1 ? s.getRange(2, 1, n - 1, 5).getValues() : [], now = new Date();
  for (var i = rows.length; i--;) if (rows[i][3] === 'v-' + v.s) { if (rows[i][2] !== v.t || rows[i][4] >= v.q) return false; s.getRange(i + 2, 2, 1, 5).setValues([[now, v.t, 'v-' + v.s, v.q, JSON.stringify(v)]]); return true; }
  if (rows.length >= MOST) return false; s.appendRow([now, now, v.t, 'v-' + v.s, v.q, JSON.stringify(v)]); return true;
}

// The two tabs to read: Results, one column made for a phone, and Runs, one line for each run.
function paint() {
  var s = tab('Raw'), n = s.getLastRow(), rows = n > 1 ? s.getRange(2, 1, n - 1, 6).getValues() : [], R = report(rows), a = tab('Results'), b = tab('Runs');
  a.clear(); a.getRange(1, 1, R.lines.length, 1).setValues(R.lines.map(function (l) { return [l[0]]; })).setWrap(true).setFontSize(12).setVerticalAlignment('top').setNumberFormat('@'); a.setColumnWidth(1, 340); a.setHiddenGridlines(true);
  R.lines.forEach(function (l, i) { if (l[1]) a.getRange(i + 1, 1).setFontWeight('bold').setFontSize(l[1] === 1 ? 18 : 15).setBackground(l[1] === 1 ? '#07313d' : '#ffe2a0').setFontColor(l[1] === 1 ? '#ffffff' : '#07313d'); });
  b.clear(); b.getRange(1, 1, R.table.length, R.table[0].length).setValues(R.table).setWrap(true); b.getRange(1, 1, 1, R.table[0].length).setFontWeight('bold').setBackground('#ffe2a0'); b.setFrozenRows(1);
}
function secs(x) { return x === null ? 'never' : x < 90 ? Math.round(x) + ' s' : Math.round(x / 60) + ' min'; }
function many(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
function report(rows) {
  var by = {}, L = [], T = [['Tester', 'Run', 'Best chain', 'Score', 'Length (s)', 'First jump (s)', 'First pop (s)', 'First chain lost (s)', 'Chains lost', 'Perfect', 'Early', 'Late', 'From the ground', 'In the air', 'Level', 'Lives used', 'Ended by', 'Waited before (s)', 'Hero', 'Way to play']];
  rows.forEach(function (r) { var v = JSON.parse(r[5]); (by[v.t] = by[v.t] || []).push(v); });
  var all = Object.keys(by).sort(), real = all.filter(function (t) { return t !== 'z'; }), again = 0, quick = 0, best = 0, body = [], count = {}, forms = 0;
  all.forEach(function (t) {
    var V = by[t], runs = [], total = 0, time = 0; V.forEach(function (v) { runs = runs.concat(v.runs); total += v.n; time += v.o; });
    runs.forEach(function (r, i) { var j = r.j; T.push([t.toUpperCase(), i + 1, r.c, r.s, r.d, blank(r.a), blank(r.f), blank(r.x), r.k, j[0], j[1], j[2], j[3], j[4], r.l, r.r, WHY[r.e], blank(r.w), r.h === 'bolbol' || r.h === 'bob' ? FIRST : r.h, r.m]); });
    var f = runs[0], top = runs.reduce(function (m, r) { return Math.max(m, r.c); }, 0), P = function (l) { body.push([l, 0]); };
    if (t !== 'z') { if (total > 1) again++; if (f && f.a !== null && f.a <= 10) quick++; best = Math.max(best, top); }
    function words() {   // the newest answer to each question, from whichever visit it came
      var A = {}, any = false; V.forEach(function (v) { for (var k in v.f) A[k] = v.f[k]; }); FORM.forEach(function (Q) { var a = A[Q.k]; if (!a) return; any = true; if (t !== 'z') a[0].forEach(function (i) { count[Q.k] = count[Q.k] || {}; count[Q.k][Q.o[i]] = (count[Q.k][Q.o[i]] || 0) + 1; });
        P(Q.t + ': ' + a[0].map(function (i) { return Q.o[i]; }).join(', ')); if (a[1]) P('\u201c' + a[1] + '\u201d'); });
      if (any && !A.sent) P('The form was not finished.'); if (!any) P('No form yet.'); if (any && t !== 'z') forms++;
    }
    body.push([t === 'z' ? 'TEST (not counted)' : 'TESTER ' + t.toUpperCase(), 2]);
    P(DEVICE[V[0].d] + ', ' + secs(time) + ' on the page' + (V.length > 1 ? ', opened it ' + V.length + ' times' : '') + (V[0].b ? '. This phone had played before.' : ''));
    if (!f) { P('Opened the page and never pressed Play.'); words(); return; }
    P(f.a === null ? 'First run: never jumped.' : 'First run: jumped after ' + secs(f.a) + ', first pop ' + (f.f === null ? 'never came' : 'after ' + secs(f.f)) + '.');
    P(total > 1 ? 'Played ' + total + ' runs. ' + (runs[1].w === null ? 'The second in a later visit.' : 'Started the second ' + secs(runs[1].w) + ' after the first.') : 'Played one run and did not start another.');
    P('Best chain: first run ' + f.c + ', best of all ' + top + '.'); P('Leaps, first run: ' + leaps(f) + '.'); if (runs.length > 1) P('Leaps, last run: ' + leaps(runs[runs.length - 1]) + '.');
    var ends = {}; runs.forEach(function (r) { ends[r.e] = (ends[r.e] || 0) + 1; }); P('Runs ended by: ' + Object.keys(ends).sort(function (x, y) { return ends[y] - ends[x]; }).map(function (k) { return WHY[k] + ' ' + ends[k]; }).join(', ') + '.'); words();
  });
  L.push(['HOW THEY PLAY', 1]); if (!real.length) L.push(['No tester yet.', 0]); else { L.push([quick + ' of ' + real.length + ' jumped within 10 seconds.', 0]); L.push([again + ' of ' + real.length + ' played again.', 0]); L.push(['Longest chain: ' + best + '.', 0]); }
  if (forms) { L.push(['WHAT THEY SAY', 1]); L.push([many(forms, 'form') + ' so far.', 0]); FORM.forEach(function (Q) { var C = count[Q.k]; if (C) L.push([Q.t + ': ' + Object.keys(C).sort(function (x, y) { return C[y] - C[x]; }).map(function (o) { return o + ' ' + C[o]; }).join(', ') + '.', 0]); }); }
  return { lines: L.concat(body), table: T };
}
function blank(x) { return x === null ? '' : x; }
function leaps(r) { var n = r.j[0] + r.j[1] + r.j[2]; return n ? r.j[0] + ' perfect, ' + r.j[1] + ' early, ' + r.j[2] + ' late' : 'none off a fish'; }
