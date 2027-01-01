// Ink on paper: a second skin over the same game. Nothing here knows the rules; it only changes how things are painted.
// Two things happen while it is on. The drawn pieces (ink/*.webp) stand in for the fish, the bosses, the hero, the hills and the ledge.
// And every colour the rest of the game asks for goes through map(): ink, paper, or the one red. Red is the hero and what is good for him (his hat, the coins, where to land, a record). Danger is black.
(function (root) {
  const A = root.Art, TAU = Math.PI * 2, INK = [23, 20, 18], PAPER = [253, 246, 232], RED = [222, 38, 28], KEY = 'bolbol.look', P2 = root.CanvasRenderingContext2D.prototype, calm = root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rgb = (q, a = 1) => a < 1 ? `rgba(${q[0]},${q[1]},${q[2]},${a})` : `rgb(${q[0]},${q[1]},${q[2]})`, mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const ink = rgb(INK), paper = rgb(PAPER), red = rgb(RED);

  // ---- colours. tone 0: things keep their light and dark. 1: marks in the air, white on the coast, so ink here. 2: letters, white with a dark edge there, ink with a paper edge here.
  const HURT = { '#e0142a': INK, '#ff2d2d00': INK, '#ff4a3d': INK, '#ff2a1f': INK }, seen = [new Map(), new Map(), new Map()]; let tone = 0, on = false;
  function parse(s) { if (s[0] === '#') { const h = s.length < 6 ? [...s.slice(1)].map(q => q + q).join('') : s.slice(1); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)).concat(h.length > 6 ? parseInt(h.substr(6, 2), 16) / 255 : 1); } const m = s.match(/^rgba?\(([^)]+)\)/); if (!m) return null; const q = m[1].split(',').map(Number); return [q[0], q[1], q[2], q[3] ?? 1]; }
  function work(s) {
    const q = parse(s); if (!q || q.some(Number.isNaN)) return s; const [r, g, b, a] = q; if (HURT[s]) return rgb(HURT[s], a); const hi = Math.max(r, g, b), lo = Math.min(r, g, b), l = (r * .3 + g * .59 + b * .11) / 255, sat = hi ? (hi - lo) / hi : 0;
    const warm = sat > .45 && hi > 120 && r === hi && (g - b) / (hi - lo || 1) < 1.02 && (r - g > -1) && (b < 150 || g < 120);   // gold, orange and red
    if (warm) return rgb(l > .9 ? mix(RED, PAPER, .5) : mix(INK, RED, Math.min(1, .35 + hi / 255 * .7)), a);
    if (tone) return rgb(l > .62 ? INK : PAPER, tone === 1 && l > .62 ? a * .8 : a);
    return rgb(mix(INK, PAPER, l < .22 ? 0 : Math.min(1, (l - .1) / .85)), a);
  }
  const map = s => { const m = seen[tone]; let v = m.get(s); if (v === undefined) { v = work(s); if (m.size > 900) m.clear(); m.set(s, v); } return v; };
  const real = {}; for (const k of ['fillStyle', 'strokeStyle']) real[k] = Object.getOwnPropertyDescriptor(P2, k);
  const stop = root.CanvasGradient.prototype.addColorStop, raw = f => { const was = on; on = false; try { f(); } finally { on = was; } };
  for (const k of ['fillStyle', 'strokeStyle']) Object.defineProperty(P2, k, { configurable: true, enumerable: true, get() { return real[k].get.call(this); }, set(v) { real[k].set.call(this, on && typeof v === 'string' ? map(v) : v); } });
  root.CanvasGradient.prototype.addColorStop = function (o, v) { stop.call(this, o, on ? map(v) : v); };

  // ---- the drawn pieces
  const NAMES = ['fish', 'alarm', 'boss', 'mini', 'body', 'cap', 'captain', 'chef', 'bee', 'frost', 'queen', 'comet', 'splat', 'drip', 'ledge', 'land1', 'land2', 'land3', 'land4', 'land5'], pic = {}; let got = 0, asked = false;
  function load() { if (asked) return; asked = true; for (const n of NAMES) { const go = () => { const im = new Image(); im.onload = () => { got++; pic[n] = im; if (root.createImageBitmap) createImageBitmap(im).then(b => { pic[n] = b; }, () => {}); }; im.onerror = () => setTimeout(go, 1500); im.src = 'ink/' + n + '.webp'; }; go(); } }
  const ready = () => got === NAMES.length;
  // k = units per pixel, and the pixel (cx, cy) goes to the origin
  const put = (c, n, k, cx, cy) => { const b = pic[n]; if (b) c.drawImage(b, -cx * k, -cy * k, b.width * k, b.height * k); };

  // ---- the paper and the far land. Five lands for the five moods; the sheet stays white, and only one thing tells them apart at a glance: what stands on the horizon.
  const TINT = [[253, 246, 232], [251, 247, 236], [252, 243, 224], [246, 246, 243], [253, 243, 234]], SPAN = 470, FOOT = [30, 4, 30, 34, 30], grain = document.createElement('canvas'); let fibre = null;
  function sheet() { grain.width = grain.height = 220; const x = grain.getContext('2d'); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; raw(() => { for (let i = 0; i < 900; i++) { x.strokeStyle = r() < .5 ? 'rgba(120,90,50,.05)' : 'rgba(255,255,255,.28)'; x.lineWidth = .5 + r(); const a = r() * 220, b = r() * 220, l = 3 + r() * 9, w = (r() - .5) * .7; x.beginPath(); x.moveTo(a, b); x.lineTo(a + l, b + l * w); x.stroke(); } }); }
  function world(i, c, W, H, hz, cam, cy) {
    raw(() => { c.fillStyle = rgb(TINT[i]); c.fillRect(-20, -20, W + 40, H + 40); if (!fibre) { sheet(); fibre = c.createPattern(grain, 'repeat'); } c.save(); c.scale(.5, .5); c.fillStyle = fibre; c.fillRect(-40, -40, W * 2 + 80, H * 2 + 80); c.restore();
      const hy = hz + cy * .09, sx = W * .7 - 30 * Math.sin(cam * .0006), sy = hy - 92; c.fillStyle = 'rgba(23,20,18,.13)'; A.el(c, sx, sy, 15, 15); c.fill(); if (i === 3) { c.fillStyle = rgb(TINT[i]); A.el(c, sx - 6, sy - 3, 13, 13); c.fill(); }   // winter has a moon
      const b = pic['land' + (i + 1)]; if (b) for (const [s, v, y, a] of [[.62, .035, -6, .5], [1, .1, FOOT[i], .95]]) { const w = SPAN * s, h = w * b.height / b.width, step = w * .98; c.globalAlpha = a; for (let x = -((cam * v + (s < 1 ? 150 : 40)) % step + step) % step; x < W + 20; x += step) c.drawImage(b, x, hy + y - h, w, h); } c.globalAlpha = 1; });
  }

  // ---- the ledge: one stroke of the brush. Under it the paper stays nearly empty, a shade darker, so a step up is seen as a wall.
  const LP = 400;
  function stroke(c, x0, x1, y, cam) { const b = pic.ledge; if (!b) { c.fillStyle = ink; c.fillRect(x0, y, x1 - x0, 7); return; } const k = (b.width - 8) / LP, h = b.height / k; let x = x0, u = ((x0 + cam) % LP + LP) % LP; while (x < x1 - .01) { const w = Math.min(LP - u, x1 - x); c.drawImage(b, u * k, 0, w * k + 2, b.height, x, y - 1, w + 2 / k, h); x += w; u = 0; } }
  function terrace(c, x0, x1, y, H, cam, Pal, k, pat, leftOpen, rightOpen) {
    if (x1 - x0 < .5) return; raw(() => { c.fillStyle = 'rgb(240,231,214)'; c.fillRect(x0, y, x1 - x0, H - y + 10); c.fillStyle = ink;
      for (const [f, x, d] of [[leftOpen, x0, 1], [rightOpen, x1, -1]]) if (f) { c.beginPath(); c.moveTo(x - d * .6, y - 1); c.lineTo(x + d * 4.4, y - 1); for (let i = 1; i < 12; i++) c.lineTo(x + d * (3.6 - i * .2 + Math.sin(i * 7.3 + x0 + cam) * .5), y + i * (H - y) / 11); c.lineTo(x - d * .6, H); c.closePath(); c.fill(); }
      stroke(c, x0, x1, y, cam); });
  }
  function deck(c, x0, x1, y, W, cam) { raw(() => stroke(c, Math.max(-30, x0), Math.min(W + 30, x1), y, cam)); }

  // ---- the fish. Same place, size, squash and fear as on the coast
  function fish(c, x, y, r, o) {
    const sq = o.sq || 0, sc = o.scared || 0, k = .45 + .55 * (o.in ?? 1), br = Math.sin(o.t * 3 + x * .05) * .015; c.save(); c.translate(x, y + r * .62 * sq); c.scale((1 + .52 * sq + br) * k * (o.dir > 0 ? -1 : 1) * (1 + sc * .06), (1 - .62 * sq - br) * k * (1 + sc * .06)); if (sc > .3) c.translate(Math.sin(o.t * 62 + x) * .9 * sc, 0); c.rotate(Math.sin(o.t * 9 + x) * .03); put(c, sc > .3 ? 'alarm' : 'fish', r / 108, 140, 138); c.restore();
  }
  function walker(c, x, y, r, o) {
    const p = o.step ?? o.t * 11, bob = Math.abs(Math.sin(p)) * 1.1, d = o.dir > 0 ? -1 : 1; c.save(); c.strokeStyle = c.fillStyle = '#000000'; c.lineWidth = 1.5; c.lineCap = 'round';
    [0, Math.PI].forEach((q, i) => { const s = Math.sin(p + q), hx = x + (i ? 2.8 : -2.8), X = hx - s * 2.8 * d, Y = y - Math.max(0, Math.cos(p + q)) * 2.4; c.beginPath(); c.moveTo(hx, y - 5.4); c.lineTo(X + .6 * d, Y - 1.1); c.stroke(); A.el(c, X - .9 * d, Y - .9, 2.3, 1.15); c.fill(); }); c.restore();
    c.save(); c.translate(x, y - 3.4 - r - bob); c.scale(r / 25, r / 25); fish(c, 0, 0, 25, o); c.restore();
  }
  const ring = (c, x, y, w, h, n, t) => { if (!n) return; c.save(); raw(() => { c.globalAlpha = .75 * n * (.6 + .4 * Math.sin(t * 16)); c.strokeStyle = red; c.lineWidth = 2.4; A.el(c, x, y, w * (1.1 + .12 * n), h * (1.2 + .2 * n)); c.stroke(); }); c.restore(); };
  // The gate's keeper. The bullseye on his drum is where to land; each landing tears a white crack through the ink.
  const CRACK = [[[.16, -1], [.3, -.72], [.2, -.5], [.46, -.26], [.38, .02], [.62, .22]], [[.2, -.5], [.02, -.36]], [[.46, -.26], [.7, -.34]], [[-.1, -1], [-.24, -.74], [-.1, -.5], [-.3, -.24], [-.1, .06], [-.3, .3]], [[.38, .02], [.2, .3], [.34, .56], [.12, .8]], [[.62, .22], [.9, .3]]];
  function boss(c, x, y, r, o) {
    const t = o.t, u = o.drill, hits = o.hits || 0, rg = o.rage || 0, wb = o.wob * Math.sin(t * 38) * .1, br = Math.sin(t * 2.4) * .012 + rg * (.035 + Math.sin(t * 13) * .02), up = o.up * 5, sq = (1 - o.up) * .05, k = r / 152; c.save(); c.translate(x + (u ? Math.sin(t * 90) * 2.4 * u : 0), y - up); if (o.sea) { c.translate(0, r * 2.1); c.scale(1, -1); } c.rotate(wb); c.scale(1 + sq + br + wb * .6 + .2 * u * u, 1 - sq - br - wb * .6 + .14 * u * u); put(c, 'boss', k, 185, 371); c.translate(0, -165 * k);
    if (hits) { c.save(); A.el(c, 0, 0, r * .95, r * .95); c.clip(); raw(() => { c.strokeStyle = paper; c.lineJoin = 'round'; c.lineWidth = 2.6; for (const l of CRACK.slice(0, hits > 1 ? 6 : 3)) { c.beginPath(); l.forEach(([a, b]) => c.lineTo(a * r, b * r)); c.stroke(); } }); c.restore(); }
    if (u > .1) raw(() => { c.fillStyle = paper; for (let i = 0; i < 9 && i / 9 <= u * 1.3; i++) { const a = i * 2.4 + 2.6, l = r * (.25 + u) * (.7 + .3 * Math.sin(i * 5)); c.save(); c.rotate(a); c.beginPath(); c.moveTo(r * .1, 0); c.lineTo(l + r * .35, -4 - 6 * u); c.lineTo(l + r * .35, 4 + 6 * u); c.closePath(); c.fill(); c.restore(); } });
    else ring(c, -2 * k, -176 * k, 84 * k, 24 * k, o.near || 0, t); c.restore();
  }
  function mini(c, x, y, r, o) { const t = o.t, n = o.near, b = Math.abs(Math.sin(t * 4)) * (2.5 + 2 * n), k = r / 24, q = k * 52 / 309, sq = (2.5 - b) * .012; c.save(); c.translate(x, y - b * k); c.scale(1 + sq, 1 - sq); put(c, 'mini', q, 147, 310); ring(c, 5 * q, -286 * q, 80 * q, 24 * q, n, t); c.restore(); }
  // A coin is one red dot of the brush, turning
  function coin(c, x, y, r, t) { const w = Math.max(.3, Math.abs(Math.cos(t * 4 + x * .02))); c.save(); raw(() => { c.translate(x, y + Math.sin(t * 3 + x * .05) * 1.2); c.scale(w, 1); c.fillStyle = red; A.el(c, 0, 0, r * .86, r * .86); c.fill(); c.fillStyle = paper; c.globalAlpha = .85; A.el(c, -r * .24, -r * .3, r * .2, r * .15, -.6); c.fill(); }); c.restore(); }
  // what is left of a popped fish: two flying drops
  function skin(c, x, y, r, col, a) { c.save(); c.translate(x, y); c.rotate(r); c.globalAlpha = a; c.fillStyle = '#000000'; c.beginPath(); c.moveTo(-9, 0); c.quadraticCurveTo(2, -6, 8, -3); c.quadraticCurveTo(12, 0, 8, 3); c.quadraticCurveTo(2, 6, -9, 0); c.fill(); c.restore(); }

  // ---- the hero. The drawn wood never turns, the painted bands and his face go round it: that is the spin
  const BK = 50 / 294, HAT = { captain: 34, chef: 31, bee: 34, frost: 32, queen: 31, comet: 33 };
  const PROF = [[2, 2], [9, 5], [16, 11.5], [22, 18], [28, 22.6], [34, 24.4], [40, 23.6], [46, 19.4], [51, 12]], rad = h => { for (let i = 1; i < PROF.length; i++) if (h <= PROF[i][0]) { const [a, p] = PROF[i - 1], [b, q] = PROF[i]; return p + (q - p) * (h - a) / (b - a); } return 11; };
  function hero(c, x, y, o) {
    const SK = o.skin || A.HEROES[0], spin = o.spin, fast = Math.max(0, Math.min(1, (spin - 3) / 6)), t = o.t; c.save(); c.translate(x, y); c.rotate(o.lean || 0); c.scale(o.sx * 1.14, o.sy * 1.14);
    raw(() => {
      c.lineCap = c.lineJoin = 'round'; const bob = SK.id === 'bolbol', ta = o.phi + .7, out = 9 + Math.min(1, spin / 7) * 16, tz = Math.cos(ta), tx = Math.sin(ta) * out, ty = -72 + (1 - Math.min(1, spin / 6)) * 11 + tz * 3;
      const tassel = () => { c.strokeStyle = ink; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -71); c.quadraticCurveTo(tx * .6, -77, tx, ty); c.stroke(); c.lineWidth = 1.5; const e = Math.min(1, spin / 5); for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + Math.sin(ta) * 8 * e + i * 1.2, ty + 8 - 5 * e + Math.abs(i) * -.6 + i * e); c.stroke(); } };
      if (fast > .05 && !o.bare) { c.strokeStyle = ink; for (let i = 0; i < 2; i++) { const a = -o.phi * .9 + i * 2.6; c.globalAlpha = .7 * fast; c.lineWidth = 2 - i * .6; c.beginPath(); c.ellipse(0, -20 - i * 18, 31 + i * 2, 6.5, 0, a, a + 1.7); c.stroke(); } c.globalAlpha = 1; }
      if (bob && tz < 0) tassel();
      put(c, 'body', BK, 148, 321);
      // two bands of ink on the lower half, going round
      for (let i = 0; i < 4; i++) { const a = o.phi + i * TAU / 4 + .6, z = Math.cos(a); if (z < .08) continue; c.fillStyle = ink; c.globalAlpha = .82; const edge = (w, up) => { const s = Math.sin(a + w); for (let j = 0; j <= 6; j++) { const h = up ? 11 + j * 2.2 : 24.2 - j * 2.2; c.lineTo(s * rad(h) * .97, -h + z * rad(h) * .09); } }; c.beginPath(); edge(-.16, true); edge(.16, false); c.closePath(); c.fill(); } c.globalAlpha = 1;
      // the face
      const phi = ((o.phi + Math.PI) % TAU + TAU) % TAU - Math.PI, f = Math.cos(phi); if (f > .05) { c.globalAlpha = 1 - .3 * fast;
        [-1, 1].forEach(s => { const an = phi + s * .36, z = Math.cos(an); if (z < .1) return; const ex = Math.sin(an) * rad(37), ey = -37 + z * 1.6; c.fillStyle = paper; c.strokeStyle = ink; c.lineWidth = 1.8; A.el(c, ex, ey, 6 * z, 7.6); c.fill(); c.stroke();
          if (o.dizzy) { c.lineWidth = 1.5; c.beginPath(); for (let q = 0; q < 12; q++) { const w = q * .85 + t * 6 * s, m = q * .4; c.lineTo(ex + Math.cos(w) * m * z, ey + Math.sin(w) * m); } c.stroke(); } else { const dy = o.drop ? 2.6 : o.look || 0; c.fillStyle = ink; A.el(c, ex + .9 * z, ey + dy, 3.1 * z, 4.1); c.fill(); c.fillStyle = paper; A.el(c, ex, ey + dy - 1.7, 1.1 * z, 1.3); c.fill();
            c.lineWidth = 2.2; c.beginPath(); c.moveTo(ex - 4.6 * z, ey - 9.6 + (o.drop ? (s < 0 ? -1.5 : 3) : 1)); c.quadraticCurveTo(ex, ey - 11.4 + (o.drop ? 2 : 0), ex + 4.6 * z, ey - 9.6 + (o.drop ? (s < 0 ? 3 : -1.5) : 1)); c.stroke(); } });
        const mx = Math.sin(phi) * rad(27); c.fillStyle = ink; c.lineWidth = 2; if (o.drop) { c.fillStyle = paper; c.beginPath(); c.rect(mx - 5 * f, -28, 10 * f, 3.6); c.fill(); c.stroke(); } else if (o.dizzy) { A.el(c, mx, -25.5, 2.8 * f, 3); c.fill(); } else { c.beginPath(); c.moveTo(mx - 6 * f, -28.4); c.quadraticCurveTo(mx, -26.6, mx + 6 * f, -28.4); c.quadraticCurveTo(mx + 4 * f, -20.5, mx, -20.6); c.quadraticCurveTo(mx - 4 * f, -20.5, mx - 6 * f, -28.4); c.fill(); }
        c.globalAlpha = 1; }
      if (bob) { put(c, 'cap', 31 / 226, 114, 511); if (tz >= 0) tassel(); } else { const b = pic[SK.id]; if (b) { const w = HAT[SK.id]; c.drawImage(b, -w / 2, -45 - w * b.height / b.width, w, w * b.height / b.width); } }
    }); c.restore();
  }

  // ---- a pop: one splash where the fish was. It opens in three pictures' time, hangs, and dries away, never wider than the fish and its spines, so the next one stays clear
  function splat(c, p, x, y) { const u = p.t / p.life, b = pic[p.fine ? 'drip' : 'splat']; if (!b) return; const s = p.r * 2 * (.45 + .55 * Math.min(1, u * 7)), h = s * b.height / b.width; c.save(); c.translate(x, y); c.rotate(p.rot); c.globalAlpha = Math.min(1, (1 - u) * 2.2); c.drawImage(b, -s / 2, -h / 2, s, h); c.restore(); c.globalAlpha = 1; }

  // A boss is a bag of ink: when he goes, he goes as one big splash, with the hero white in front of it. A landing that only hurts him is a paper star with an ink edge. The little stars are left out, the red ring says perfect by itself
  function mark(c, p, x, y) {
    if (p.k === 'star') return true; if (p.k === 'puff' && p.r > 7) return true; if (p.k !== 'burst') return false; if (p.r >= 60) { splat(c, p, x, y); return true; } const u = p.t / p.life;
    c.save(); raw(() => { c.translate(x, y); c.fillStyle = paper; c.strokeStyle = ink; c.lineJoin = 'round'; c.lineWidth = 1.8; c.globalAlpha = Math.min(1, (1 - u) * 2.4); c.rotate(p.rot); c.beginPath(); for (let i = 0; i < 22; i++) { const a = i * TAU / 22, r = p.r * (i % 2 ? .66 : .92 + .2 * Math.sin(i * 5.1)); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); }); c.restore(); return true;
  }

  // ---- on and off. The two looks live side by side; what the coast paints with is kept and given back
  const mine = { world, terrace, deck, fish, walker, boss, mini, coin, skin, hero }, coast = {}; for (const k in mine) { coast[k] = A[k]; A[k] = (...q) => (on && ready() ? mine : coast)[k](...q); }
  const near = root.Coast.near, there = root.Coast.ready; root.Coast.near = l => { if (!on) near(l); }; root.Coast.ready = i => on ? ready() : there(i);
  const api = root.Ink = { splat, mark, get on() { return on; }, tone(v, f) { if (!on) return f(); const was = tone; tone = v; try { return f(); } finally { tone = was; } }, turn(v) { on = !!v; if (on) load(); document.documentElement.classList.toggle('ink', on); const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = on ? paper : '#07313d'; try { localStorage.setItem(KEY, on ? 'ink' : 'coast'); } catch (e) {} } };
  let look = 'ink'; try { look = localStorage.getItem(KEY) || 'ink'; } catch (e) {} api.turn(look === 'ink');
})(window);
