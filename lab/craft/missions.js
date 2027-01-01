// Three missions at a time, picked at random and worth one to three stars. A finished one is replaced when the run is over.
// Stars fill the rank, and a new rank opens a spin trail. No drawing here: it listens to the engine's events, so it can be tested alone.
(function (root) {
  const RANK = { stars: 6 };
  // What a new rank opens, one after another, starting with rank 2: a ribbon behind him, for whichever top he wears. This list is all there is to change for another prize.
  const TRAILS = [{ id: 'sun', name: 'Sun', c: ['#ffd23e', '#ff8a1f'] }, { id: 'sea', name: 'Sea', c: ['#7ff0e0', '#1d8fd0'] }, { id: 'rose', name: 'Rose', c: ['#ffc1dc', '#ff4f8b'] }, { id: 'leaf', name: 'Leaf', c: ['#d6f28a', '#3fae4c'] }, { id: 'night', name: 'Night', c: ['#b9a2ff', '#4a2fb8'] }, { id: 'kite', name: 'Kite', c: ['#ff5a4d', '#ffd23e', '#4fd1b0'] }];
  // g = the part of the game it is about, n = how many, run = counted in one run (else in total), s = stars
  const POOL = [
    { id: 'road1', g: 'road', k: 'high', n: 1, run: 1, s: 1, t: 'Reach the high road' },
    { id: 'road2', g: 'road', k: 'high', n: 2, run: 1, s: 2, t: 'Reach the high road twice in one run' },
    { id: 'road5', g: 'road', k: 'high', n: 5, s: 2, t: 'Reach the high road 5 times' },
    { id: 'roadp', g: 'road', k: 'highpop', n: 12, run: 1, s: 2, t: 'Pop 12 fish on the high road in one run' },
    { id: 'roadq', g: 'road', k: 'highpop', n: 24, run: 1, s: 3, t: 'Pop 24 fish on the high road in one run' },
    { id: 'land8', g: 'chain', k: 'land8', n: 1, run: 1, s: 1, t: 'Land a chain of 8' },
    { id: 'land15', g: 'chain', k: 'land15', n: 1, run: 1, s: 2, t: 'Land a chain of 15' },
    { id: 'land25', g: 'chain', k: 'land25', n: 1, run: 1, s: 3, t: 'Land a chain of 25' },
    { id: 'land2', g: 'chain', k: 'land8', n: 2, run: 1, s: 2, t: 'Land two chains of 8 in one run' },
    { id: 'land5', g: 'chain', k: 'land8', n: 5, s: 2, t: 'Land 5 chains of 8' },
    { id: 'perf5', g: 'fever', k: 'perfect', n: 5, s: 1, t: 'Make 5 perfect landings' },
    { id: 'perf3', g: 'fever', k: 'perfect', n: 3, run: 1, s: 1, t: 'Make 3 perfect landings in one run' },
    { id: 'fever1', g: 'fever', k: 'fever', n: 1, run: 1, s: 2, t: 'Start a fever' },
    { id: 'fever2', g: 'fever', k: 'fever', n: 2, run: 1, s: 3, t: 'Start two fevers in one run' },
    { id: 'hot10', g: 'fever', k: 'hot', n: 10, run: 1, s: 3, t: 'Stay in fever for 10 seconds in one run' },
    { id: 'pop100', g: 'other', k: 'pop', n: 100, s: 1, t: 'Pop 100 fish' },
    { id: 'pop50', g: 'other', k: 'pop', n: 50, run: 1, s: 2, t: 'Pop 50 fish in one run' },
    { id: 'pts100', g: 'other', k: 'pts', n: 100000, run: 1, s: 1, t: 'Score 100,000 in one run' },
    { id: 'pts400', g: 'other', k: 'pts', n: 400000, run: 1, s: 3, t: 'Score 400,000 in one run' },
    { id: 'gate1', g: 'other', k: 'gate', n: 1, run: 1, s: 1, t: 'Run through a gate' },
    { id: 'gate2', g: 'other', k: 'gate', n: 2, run: 1, s: 2, t: 'Run through two gates in one run' },
    // new rules only
    { id: 'hop5', g: 'perfect', c: 1, k: 'hop', n: 5, run: 1, s: 1, t: 'Make 5 perfect leaps in one run' },
    { id: 'hop40', g: 'perfect', c: 1, k: 'hop', n: 40, s: 2, t: 'Make 40 perfect leaps' },
    { id: 'hop20', g: 'perfect', c: 1, k: 'hop', n: 20, run: 1, s: 3, t: 'Make 20 perfect leaps in one run' },
    { id: 'row10', g: 'chain', c: 1, k: 'row10', n: 1, run: 1, s: 1, t: 'Pop 10 in a row' },
    { id: 'row20', g: 'chain', c: 1, k: 'row20', n: 1, run: 1, s: 2, t: 'Pop 20 in a row' },
    { id: 'row40', g: 'chain', c: 1, k: 'row40', n: 1, run: 1, s: 3, t: 'Pop 40 in a row' },
    { id: 'eight1', g: 'eight', c: 1, k: 'eight', n: 1, run: 1, s: 1, t: 'Make a perfect eight' },
    { id: 'eight10', g: 'eight', c: 1, k: 'eight', n: 10, s: 2, t: 'Make 10 perfect eights' },
    { id: 'eight3', g: 'eight', c: 1, k: 'eight', n: 3, run: 1, s: 3, t: 'Make 3 perfect eights in one run' },
    { id: 'runs5', g: 'other', k: 'runs', n: 5, s: 1, t: 'Play 5 runs' },
  ];
  const BY = Object.fromEntries(POOL.map(m => [m.id, m])), FIRST = ['road1', 'land8', 'perf5'], FIRST2 = ['row10', 'hop5', 'eight1'];
  // with the new rules (M.craft) the missions about points, fever, the high road and landed chains give way to those marked c
  const fits = (M, m) => M.craft ? !!m.c || (m.g === 'other' && m.k !== 'pts') : !m.c;
  // save = { list: [{ id, n }], rank, stars, last: [ids], done }. Anything broken in it is put right.
  function make(save, rnd) {
    const s = Object.assign({ list: [], rank: 1, stars: 0, last: [], done: 0 }, save); s.list = s.list.filter(m => m && BY[m.id] && Number.isFinite(m.n)).slice(0, 3);
    return { rnd: rnd || Math.random, s, run: {}, got: [] };
  }
  // The three always come from three different parts of the game, and one that was just done does not come straight back.
  // Unless nothing else is left: the new rules have only three in most parts, and the last six done can be all of them. Then one of those comes back, rather than none.
  function pick(M) {
    const has = M.s.list.filter(Boolean).map(m => BY[m.id].g), all = POOL.filter(m => fits(M, m) && !has.includes(m.g) && m.s <= M.s.rank + 1), fresh = all.filter(m => !M.s.last.includes(m.id)), ok = fresh.length ? fresh : all;
    return { id: ok[Math.floor(M.rnd() * ok.length)].id, n: 0 };
  }
  function fill(M) {
    const s = M.s; s.list = s.list.filter(m => fits(M, BY[m.id]));
    if (!s.list.length && !s.done) s.list = (M.craft ? FIRST2 : FIRST).map(id => ({ id, n: 0 })); while (s.list.length < 3) s.list.push(pick(M)); return s.list;
  }
  const start = M => { M.run = {}; M.got = []; };
  // Count something. Returns the missions it finished.
  function count(M, k, by = 1) {
    M.run[k] = (M.run[k] || 0) + by; const out = [];
    for (const m of M.s.list) { const d = BY[m.id]; if (d.k !== k || M.got.includes(m.id)) continue; m.n = Math.min(d.n, d.run ? M.run[k] : m.n + by); if (m.n >= d.n) { M.got.push(m.id); out.push(d); } }
    return out;
  }
  function event(M, e, base) {
    const add = (...a) => count(M, ...a); if (e.k === 'go') { start(M); return []; }
    if (e.k === 'pop') return [...add('pop'), ...[10, 20, 40].flatMap(n => e.n >= n && !M.run['row' + n] ? add('row' + n) : []), ...(e.high ? add('highpop') : []), ...add('pts', e.pts)];
    if (e.k === 'high') return add('high'); if (e.k === 'gate') return add('gate'); if (e.k === 'perfect') return add('perfect'); if (e.k === 'fever') return [...add('perfect'), ...add('fever')];
    if (e.k === 'prize') return [...add('pts', e.pts), ...add('land8'), ...(e.tier > 1 ? add('land15') : []), ...(e.tier > 2 ? add('land25') : [])];
    if (e.k === 'jump' && e.q === 'perfect') return add('hop'); if (e.k === 'eight') return add('eight');
    return e.k === 'end' ? add('runs') : [];
  }
  // The run is over: pay the stars, bring in new missions. rows = what the card shows, old and new side by side.
  function settle(M) {
    const s = M.s, rows = []; let up = 0, stars = 0; const was = s.list.map(m => ({ ...m }));
    s.list = s.list.filter(m => !M.got.includes(m.id));
    for (const id of M.got) { stars += BY[id].s; s.done++; s.last = [id, ...s.last].slice(0, 6); }
    s.stars += stars; while (s.stars >= RANK.stars) { s.stars -= RANK.stars; s.rank++; up++; }
    for (const m of s.list) if (BY[m.id].run) m.n = 0;
    const kept = s.list, next = was.map(m => kept.find(q => q.id === m.id) || null); next.forEach((m, i) => { if (!m) { s.list = next.filter(Boolean); next[i] = pick(M); } }); s.list = next;
    was.forEach((m, i) => rows.push({ old: m, done: M.got.includes(m.id), now: next[i] })); M.got = []; M.run = {}; return { rows, stars, up };
  }
  const api = { TRAILS, POOL, BY, RANK, make, fill, event, count, settle }; if (typeof module !== 'undefined') module.exports = api; else root.Missions = api;
})(this);
