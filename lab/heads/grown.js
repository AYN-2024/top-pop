// The big heads in the grown-up look: a second skin over the same game, for players of 18 to 35. Nothing here knows the rules, it only changes how things are painted.
// Carved wood and old iron in flat facets, tired eyes, no round white ones, no black outline. The coast behind stays as it is.
// The drawn pieces (grown/*.webp) stand in for the tops, the fish, the bosses, the gull and the gate. Code adds what moves: Bob's face and the inlays going round him, feet, rings, letters.
(function (root) {
  const A = root.Art, TAU = Math.PI * 2, KEY = 'bolbol.look', FACE = '"Barlow Condensed","Arial Narrow",Impact,sans-serif', BONE = '#fff1d6', AMBER = '#ffb638', DARK = '#0d2530';
  const IDS = A.HEROES.map(h => h.id), NAMES = ['head0', 'head1', 'head2', 'head3', 'panic0', 'panic1', 'panic2', 'panic3', 'gone0', 'gone1', 'gone2', 'gone3', 'gone4', 'sign0', 'sign1', 'sign2', 'sign3', 'plate', 'boss', 'boss-alarm', 'boss-rage', 'face', 'mini', 'gull-up', 'gull-down', 'leaf-l', 'leaf-r', 'sign', 'post', 'hat-cap', ...IDS.map(i => 'body-' + i), ...IDS.slice(1).map(i => 'hat-' + i)], pic = {}; let got = 0, asked = false, on = false;
  function load() { if (asked) return; asked = true; for (const n of NAMES) { const go = () => { const im = new Image(); im.onload = () => { got++; pic[n] = im; if (root.createImageBitmap) createImageBitmap(im).then(b => { pic[n] = b; }, () => {}); }; im.onerror = () => setTimeout(go, 1500); im.src = 'grown/' + n + '.webp'; }; go(); } }
  const ready = () => got === NAMES.length;
  // the pixel (cx, cy) goes to the origin, a pixel is k units, kx = the same sideways
  const put = (c, n, k, cx, cy, kx = k) => { const b = pic[n]; if (b) c.drawImage(b, -cx * kx, -cy * k, b.width * kx, b.height * k); };
  const poly = (c, q) => { c.beginPath(); for (let i = 0; i < q.length; i += 2) c.lineTo(q[i], q[i + 1]); c.closePath(); c.fill(); };

  // ---- the big heads. Everybody's group chat, puffed up with air: the show-off, the one with the voice notes, "on my way", the know-it-all. One huge sign each, because they are 30 pixels wide on a phone.
  //   Types of behaviour, never a person, never a joke about a body or where somebody is from. Nobody dies: the air goes out.
  //   Same place, size, squash and fear as the fish they stand in for
  function head(c, x, y, r, o) {
    const sq = o.sq || 0, sc = o.scared || 0, k = .45 + .55 * (o.in ?? 1), br = Math.sin(o.t * 2.2 + x * .05) * .014; c.save(); c.translate(x, y + r * .62 * sq); c.scale((1 + .52 * sq + br) * k * (o.dir > 0 ? -1 : 1) * (1 + sc * .06), (1 - .62 * sq - br) * k * (1 + sc * .06));
    if (sc > .3) c.translate(Math.sin(o.t * 62 + x) * .9 * sc, 0);
    else if (o.taunt) { // he sees Bob coming and is not impressed, each in his own way: nose in the air, louder, nodding off, wagging the finger. No words. It ends in panic just before the landing
      const m = o.taunt, w = Math.sin(o.t * [7, 24, 5, 17][o.c % 4]), i = o.c % 4; c.translate(0, r * .9); if (i === 0) c.rotate(m * (.24 + .05 * w)); else if (i === 1) { c.rotate(m * .1); c.scale(1 + .07 * m * w, 1 + .1 * m * (1 + w)); } else if (i === 2) c.rotate(m * (.16 + .2 * w)); else c.rotate(m * .2 * w); c.translate(0, -r * .9); } put(c, (sc > .3 ? 'panic' : 'head') + (o.c % 4), r / 60, 100, 97.5);
    if (o.flash) { c.fillStyle = BONE; c.globalAlpha *= o.flash; A.el(c, 0, 0, r * 1.06, r); c.fill(); } c.restore();
  }
  function walker(c, x, y, r, o) { // heavy boots of stone, the same step as before
    const p = o.step ?? o.t * 11, bob = Math.abs(Math.sin(p)) * 1, d = o.dir > 0 ? -1 : 1;
    [Math.PI, 0].forEach((q, i) => { const s = Math.sin(p + q), X = x + (i ? -3 : 3) - s * 2.2 * d, Y = y - Math.max(0, Math.cos(p + q)) * 2; c.save(); c.translate(X, Y); c.scale(d, 1); c.fillStyle = i ? '#7d6a58' : '#54463d'; poly(c, [-1.4, -5, 2, -5, 2.2, 0, -3.8, 0, -3.8, -1.7]); c.fillStyle = i ? '#b59b7a' : '#8a745c'; poly(c, [-1.4, -2.6, -3.8, -1.7, -3.8, -.7, .2, -1.7]); c.restore(); });
    head(c, x, y - 3.4 - r * .94 - bob, r, o);
  }
  const skin = () => {};   // no torn hide any more: the whole head flies off, see gone()
  // Popped: the air goes out, the empty head shoots up and away in a wobble, the sign comes off and falls. v = how fast the road runs, so it is left behind but not at once
  function gone(add, P, x, y, i, v, calm) {
    let n = 0; for (let j = P.length; j--;) if (P[j].k === 'gone' && ++n > 5) P.splice(j, 1);
    const big = i === 4; add({ k: 'gone', i, x, y: y + 2, vx: v * (big ? .62 : .3) - 20, vy: big ? 210 : 230 + Math.random() * 90, g: big ? 20 : 60, d: .5, life: big ? 1.5 : .95, r: big ? 42 : 10, rot: Math.random() * .5 - .25, ph: Math.random() * 6 });
    if (!calm || big) add({ k: 'sign', i, x: x - 4, y: y + 5, vx: v * .5 - 30, vy: 90 + Math.random() * 60, g: -520, d: .3, life: .8, r: big ? 20 : 8.5, rot: 0, vr: -7 - Math.random() * 5 });
  }
  function flying(c, p, x, y) {
    const u = p.t / p.life, o = 1 - u, b = pic[p.k + p.i] || (p.i === 4 && pic.plate); if (!b) return;
    if (p.k === 'sign') { const k = p.r * 2 / Math.max(b.width, b.height) * (p.i === 0 ? 1.5 : 1.15); c.save(); c.translate(x, y); c.rotate(p.rot); c.globalAlpha = Math.min(1, o * 4); c.drawImage(b, -b.width * k / 2, -b.height * k / 2, b.width * k, b.height * k); if (p.i === 4) letters(c, api.friend.name, 0, 1, b.height * k * .62, '#4a2708', { edge: 0 }); c.restore(); return; }
    // the blow itself: for a blink he is flat and white hot, then the air bursts out. All of it in the head, the picture stays still
    const hit = Math.max(0, 1 - p.t / (p.i === 4 ? .16 : .08)), w = Math.sin(p.t * 17 + p.ph) * (1 - hit), a = (1 - hit) * p.rot + w * .45 + .35 * (1 - hit), X = x + w * p.r * .6, R = p.r * (1.15 - .6 * u), k = R * 2 / 150 * (150 / b.height) * 1.05; c.save(); c.translate(X, y); c.rotate(a); c.scale(1 + .5 * hit, 1 - .45 * hit);
    c.fillStyle = '#f3e2c4'; for (let i = 0; i < 4; i++) { const q = (p.t * 5 + i / 4) % 1, l = R * (1.25 + q * 1.5), z = R * (.16 + .3 * q); c.globalAlpha = (1 - q) * .85 * Math.min(1, o * 3); c.save(); c.translate(l * .86, l * .62 + Math.sin(i * 9) * z); c.rotate(i * 2); poly(c, [-z, -.3 * z, 0, -z, z, -.4 * z, .8 * z, .7 * z, -.3 * z, z]); c.restore(); }
    c.globalAlpha = Math.min(1, o * 3.5); c.drawImage(b, -b.width * k * .48, -b.height * k / 2, b.width * k, b.height * k); if (hit) { c.globalAlpha = hit * .8; c.fillStyle = BONE; A.el(c, 0, 0, R * .95, R * .95); c.fill(); } c.restore();
  }

  // ---- the target: painted on iron. Bone, oxblood and amber, one sign for every boss: land here
  function target(c, w, h, d, n, t) {
    c.fillStyle = '#2a2328'; c.beginPath(); c.ellipse(0, d, w, h, 0, 0, Math.PI); c.lineTo(-w, 0); c.ellipse(0, 0, w, h, 0, Math.PI, 0, true); c.closePath(); c.fill();
    [[1, '#b5262f'], [.76, BONE], [.52, '#b5262f'], [.26, AMBER]].forEach(([k, q]) => { c.fillStyle = q; A.el(c, 0, 0, w * k, h * k); c.fill(); });
    c.fillStyle = 'rgba(20,10,20,.2)'; c.beginPath(); c.ellipse(0, 0, w, h, 0, -.5, Math.PI - .5); c.fill();
    if (n) { c.globalAlpha = .8 * n * (.6 + .4 * Math.sin(t * 16)); c.strokeStyle = BONE; c.lineWidth = 2; A.el(c, 0, 0, w * (1.06 + .1 * n), h * (1.1 + .16 * n)); c.stroke(); c.globalAlpha = 1; }
  }
  const CRACK = [[[.16, -1], [.3, -.72], [.2, -.5], [.46, -.26], [.38, .02], [.62, .22]], [[.2, -.5], [.02, -.36]], [[.46, -.26], [.7, -.34]], [[-.34, -1], [-.5, -.74], [-.4, -.56], [-.72, -.34], [-.62, -.06], [-.9, .16]], [[-.72, -.34], [-.92, -.42]], [[.38, .02], [.2, .3], [.34, .56], [.12, .8]]];
  function boss(c, x, y, r, o) {
    const t = o.t, u = o.drill, hits = o.hits || 0, rg = o.rage || 0, wb = o.wob * Math.sin(t * 38) * .1, br = Math.sin(t * 1.9) * .011 + rg * (.03 + Math.sin(t * 13) * .02), up = o.up * 5, sq = (1 - o.up) * .05, mood = u > .05 || o.mad > .4 ? 'boss-alarm' : rg > .15 || hits ? 'boss-rage' : 'boss', z = 420 / 492, k = r / 206 / z;
    c.save(); c.translate(x + (u ? Math.sin(t * 90) * 2.4 * u : 0), y - up); if (o.sea) { c.translate(0, r * 2.2); c.scale(1, -1); } c.rotate(wb); c.scale(1 + sq + br + wb * .6 + .2 * u * u, 1 - sq - br - wb * .6 + .14 * u * u);
    if (rg > .02) { const h = c.createRadialGradient(0, -r, r * .7, 0, -r, r * 1.9); h.addColorStop(0, '#ff3a1f'); h.addColorStop(1, '#ff3a1f00'); c.globalAlpha = rg * (.45 + .2 * Math.sin(t * 13)); c.fillStyle = h; A.el(c, 0, -r, r * 1.9, r * 1.9); c.fill(); c.globalAlpha = 1; }
    put(c, mood, k, 250 * z, 480 * z, k * .95); letters(c, api.friend.name, -r * .115, -r * .585, r * .36, '#5a300a', { edge: 0 });
    c.translate(0, -r);
    if (hits) { c.save(); A.el(c, r * .1, 0, r * 1.15, r * .95); c.clip(); c.lineJoin = 'miter'; for (const [w, q] of [[5, '#1b1030'], [2, '#ff7a2e']]) { c.lineWidth = w; c.strokeStyle = q; for (const l of CRACK.slice(0, hits > 1 ? 6 : 3)) { c.beginPath(); l.forEach(([a, b]) => c.lineTo(a * r + r * .12, b * r)); c.stroke(); } } c.restore(); }
    if (u < .5) { c.save(); c.translate(0, -r * 1.2); target(c, r * .74, r * .2, r * .07, o.near || 0, t); c.restore(); }
    if (u > .1) { c.fillStyle = '#ffe2ae'; for (let i = 0; i < 9; i++) { if (i / 9 > u * 1.3) break; const a = i * 2.4 + 2.6, l = r * (.25 + u) * (.7 + .3 * Math.sin(i * 5)); c.save(); c.rotate(a); c.globalAlpha = .85; poly(c, [r * .1, 0, l + r * .35, -4 - 6 * u, l + r * .35, 4 + 6 * u]); c.restore(); } c.globalAlpha = Math.max(0, u - .55) * 1.6; A.el(c, 0, 0, r, r); c.fill(); c.globalAlpha = 1; }
    c.restore();
  }
  function mini(c, x, y, r, o) { const t = o.t, n = o.near, k = r / 24, b = Math.abs(Math.sin(t * 3)) * (1.4 + 2 * n), sq = (2 - b) * .012; c.save(); c.translate(x, y - b * k); c.scale(k * (1 + sq), k * (1 - sq)); put(c, 'mini', .205, 210, 236, .145); c.translate(0, -43); target(c, 20, 5.6, 2.4, n, t); c.restore(); }

  // an old coin: brass, no shine, the top stamped in it
  function coin(c, x, y, r, t, still) { const w = Math.max(.16, Math.abs(Math.cos(t * 4 + x * .02))); c.save(); c.translate(x, y + (still ? 0 : Math.sin(t * 3 + x * .05) * 1.2)); c.scale(w, 1); c.fillStyle = '#5b3211'; A.el(c, 0, 0, r + .7 / w, r + .7); c.fill(); c.fillStyle = '#d98f25'; A.el(c, 0, 0, r, r); c.fill(); c.fillStyle = '#f7c253'; c.beginPath(); c.arc(0, 0, r, Math.PI * .75, Math.PI * 1.75); c.fill(); c.fillStyle = '#e6a337'; A.el(c, 0, 0, r * .74, r * .74); c.fill();
    if (w > .4) { c.fillStyle = '#7a430f'; poly(c, [0, r * .56, -r * .46, -r * .1, -r * .3, -r * .34, -r * .2, -r * .56, r * .2, -r * .56, r * .3, -r * .34, r * .46, -r * .1]); } c.restore(); }

  // ---- the hero. The drawn wood never turns; the inlays and the face go round it: that is the spin. Heights from the tip, in units
  const BK = .178, PROF = [[0, 0], [9, 5.9], [14, 10.5], [20, 16], [25, 20], [30, 22.6], [35, 23.4], [40, 21.6], [44, 16.5]], rad = h => { for (let i = 1; i < PROF.length; i++) if (h <= PROF[i][0]) { const [a, p] = PROF[i - 1], [b, q] = PROF[i]; return p + (q - p) * (h - a) / (b - a); } return 11; };
  // how wide each hat is, how high its brim sits
  const HAT = { cap: [29, 46.5], captain: [37, 42.5], chef: [32, 46], bee: [31, 38], frost: [32, 42.5], queen: [34, 46], comet: [32, 41] };
  const INLAY = { bolbol: '#8d1f2c', captain: '#1f3c6b', chef: '#a63a24', bee: '#3c2c22', frost: '#2c5f86', queen: '#7a2f78', comet: '#a8602a' };
  function hero(c, x, y, o) {
    const SK = o.skin || A.HEROES[0], spin = o.spin, fast = Math.max(0, Math.min(1, (spin - 3) / 6)), t = o.t, bob = SK.id === 'bolbol'; c.save(); c.translate(x, y); c.rotate(o.lean || 0); c.scale(o.sx * 1.14, o.sy * 1.14); c.lineJoin = 'miter'; c.lineCap = 'butt';
    if (fast > .05 && !o.bare) { c.strokeStyle = BONE; for (let i = 0; i < 2; i++) { const a = -o.phi * .9 + i * 2.6; c.globalAlpha = .6 * fast; c.lineWidth = 2.2 - i * .7; c.beginPath(); c.ellipse(0, -20 - i * 17, 31 + i * 2, 6.5, 0, a, a + 1.7); c.stroke(); } c.globalAlpha = 1; }
    // the silk tassel, thrown outwards by the spin
    const ta = o.phi + .7, sp = Math.min(1, spin / 7), out = 11 + sp * 15, tz = Math.cos(ta), tx = Math.sin(ta) * out, ty = -73 + (1 - sp) * 13 + tz * 3, tassel = () => { c.strokeStyle = '#171019'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -72); c.quadraticCurveTo(tx * .7, -76, tx, ty); c.stroke(); c.fillStyle = '#171019'; c.save(); c.translate(tx, ty); c.rotate(-Math.sin(ta) * 1.2 * sp); poly(c, [-1.6, -1, 1.6, -1, 2.8, 10, -2.8, 10]); c.restore(); };
    if (bob && tz < 0) tassel();
    put(c, 'body-' + SK.id, BK, 150, 303);
    // inlays on the pale band and the belt below it
    const patch = (an, w, h0, h1, tip) => { const z = Math.cos(an); if (z < .06) return; const a = Math.max(-1.5, an - w), b = Math.min(1.5, an + w), m = (h0 + h1) / 2; c.beginPath(); c.moveTo(Math.sin(a) * rad(h1), -h1); c.lineTo(Math.sin(b) * rad(h1), -h1); c.lineTo(Math.sin(tip ? an : b) * rad(h0), -h0); c.lineTo(Math.sin(tip ? an : a) * rad(h0), -h0); c.closePath(); c.fill(); };
    const turn = (phi, a) => { c.globalAlpha = a; for (let i = 0; i < 6; i++) { const an = ((phi + Math.PI + (i + .5) * TAU / 6 + Math.PI) % TAU + TAU) % TAU - Math.PI, off = Math.abs(((an - phi) % TAU + TAU + Math.PI) % TAU - Math.PI); c.fillStyle = INLAY[SK.id]; if (off > .9) patch(an, .3, 24.4, 33, true); } c.globalAlpha = 1; };
    turn(o.phi, .95); if (fast > .2) { turn(o.phi - .3, .4 * fast); turn(o.phi - .6, .22 * fast); }
    // the face: half-shut eyes, one brow higher than the other, a mouth that gives nothing away
    const phi = ((o.phi + Math.PI) % TAU + TAU) % TAU - Math.PI, f = Math.cos(phi); if (f > .05) { c.globalAlpha = 1 - .3 * fast; const E = '#2a1414';
      [-1, 1].forEach(s => { const an = phi + s * .4, z = Math.cos(an); if (z < .1) return; c.save(); c.translate(Math.sin(an) * rad(33), -32.5 + z * 1.4); c.scale(z, 1); const d = o.drop ? 1 : 0;
        c.fillStyle = '#a8743f'; poly(c, [-6.2, -1, 6.2, -1, 5.4, 4.4, 2.2, 6.4, -2.2, 6.4, -5.4, 4.4]); c.fillStyle = '#fff3d4'; poly(c, [-5.6, -1, 5.6, -1, 4.7, 3.7, 1.9, 5.2, -1.9, 5.2, -4.7, 3.7]); c.fillStyle = E; poly(c, [-6.4, -2.6, 6.4, -2.6, 6.4, -.7, -6.4, -.7]);
        if (o.dizzy) { c.strokeStyle = E; c.lineWidth = 1.7; c.beginPath(); c.moveTo(-3, 0); c.lineTo(3, 5); c.moveTo(3, 0); c.lineTo(-3, 5); c.stroke(); }
        else { const px = 1.6, py = Math.max(-.4, Math.min(1.6, (o.look || 0) * .6)) + d * 1.4; c.fillStyle = E; poly(c, [px - 2.2, -.7 + py, px + 2.2, -.7 + py, px + 2.2, 2.4 + py, px + .9, 3.8 + py, px - .9, 3.8 + py, px - 2.2, 2.4 + py]); }
        const tilt = d ? -s * 2.6 : s > 0 ? -1.2 : .4, lift = d ? 0 : s > 0 ? -1.3 : 0; c.fillStyle = '#4a2117'; poly(c, [-8, -6.4 - tilt + lift, 8, -6.4 + tilt + lift, 8, -2.2 + tilt + lift, -8, -2.2 - tilt + lift]); c.fillStyle = '#7d3e26'; poly(c, [-8, -6.4 - tilt + lift, 8, -6.4 + tilt + lift, 8, -5 + tilt + lift, -8, -5 - tilt + lift]); c.restore(); });
      const mx = Math.sin(phi) * rad(23); c.save(); c.translate(mx, -23.2); c.scale(f, 1); c.fillStyle = E; if (o.drop) { poly(c, [-6.4, -2.6, 6.4, -2.6, 5.4, 2.6, -5.4, 2.6]); c.fillStyle = '#fbe7bd'; poly(c, [-5, -1.4, 5, -1.4, 4.4, 1.3, -4.4, 1.3]); } else if (o.dizzy) poly(c, [-3, -2, 3, -2, 2.4, 2.4, -2.4, 2.4]); else poly(c, [-4.6, -.7, 2.6, -.7, 5.6, -2.4, 5.6, -.6, 3, 1.1, -4.6, 1.1]); c.restore(); c.globalAlpha = 1; }
    const n = bob ? 'cap' : SK.id, b = pic['hat-' + n], [w, at] = HAT[n]; if (b) c.drawImage(b, -w / 2, -at - w * b.height / b.width, w, w * b.height / b.width); if (bob && tz >= 0) tassel(); c.restore();
  }

  // ---- the gull: his back is at the height it always was
  function bird(c, x, y, o) { const f = o.load ? -1 : Math.sin(o.t * (o.fast ? 26 : 10)), k = .121 / .658; c.save(); c.translate(x, y - 11 - (o.load ? -1 : f * .8)); if (f > 0) { c.transform(1, 0, 0, 1, 0, 0); put(c, 'gull-up', k, 184 * .658, 241 * .658); } else put(c, 'gull-down', k, 184 * .657, 67 * .657); c.restore(); }

  // ---- the gate: harbour doors between two posts
  const GX = A.GX, GH = A.GH, post = (c, x, y) => { const b = pic.post, w = 17, h = GH + 4, cap = 60, k = w / b.width; c.drawImage(b, 0, 0, b.width, cap, x - w / 2, y - h, w, cap * k); c.drawImage(b, 0, cap, b.width, 90, x - w / 2, y - h + cap * k, w, h - (420 - 60) * k - 0); const y2 = y - (420 - 60) * k + 0; c.drawImage(b, 0, 130, b.width, 290, x - w / 2, y - 290 * k, w, 290 * k); void y2; };
  function gateBack(c, x, y, o) { post(c, x + GX, y); const y0 = y - GH - 6; c.save(); put2(c, 'sign', x - GX - 15, y0, GX * 2 + 30, 31); c.restore(); letters(c, 'LEVEL ' + o.n, x, y0 + 16.5, 18, o.done ? AMBER : BONE, { edge: 0 }); }
  const put2 = (c, n, x, y, w, h) => c.drawImage(pic[n], x, y, w, h);
  function gateFront(c, x, y) { c.save(); c.beginPath(); c.rect(x - GX - 14, y - GH + 25, 28, GH); c.clip(); post(c, x - GX, y + 2); c.restore(); }
  function doors(c, x, y, open) { const w = GX * Math.max(.1, 1 - open * .9), top = y - GH + 22; put2(c, 'leaf-l', x - GX, top, w, y - top); put2(c, 'leaf-r', x + GX - w, top, w, y - top); if (open) { c.fillStyle = 'rgba(10,5,15,' + .45 * open + ')'; c.fillRect(x - GX, top, w, y - top); c.fillRect(x + GX - w, top, w, y - top); } }

  // ---- letters: heavy, narrow, leaning forward the way he runs. A thin dark edge and a hard drop below instead of the fat bubble line
  const MAP = { '#fff': BONE, '#ffffff': BONE, '#ffd23e': AMBER, '#ffe95c': AMBER, '#ff7fae': '#ff8a5c', '#ff5a4d': '#ff6a4a' }, col = q => MAP[q] || q, SIZE = 1.1, font = px => `italic 900 ${px * SIZE}px ${FACE}`;
  function letters(c, s, x, y, px, q, o = {}) { s = s.toUpperCase(); c.save(); c.translate(x, y); if (o.k) c.scale(o.k, o.k); c.globalAlpha = o.a ?? 1; c.font = font(px); c.textAlign = o.al || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'miter'; c.miterLimit = 3; if (o.edge !== 0) { const e = o.ec && o.ec.length > 7 ? '#0d253066' : DARK; c.strokeStyle = c.fillStyle = e; c.lineWidth = Math.max(1.5, px * .1); c.strokeText(s, 0, 0); if (e === DARK) { c.fillText(s, 0, px * .07); c.strokeText(s, 0, px * .07); } } c.fillStyle = col(q); c.fillText(s, 0, 0); c.restore(); }
  function digit(x, s, px, q) { x.font = font(px); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'miter'; x.miterLimit = 3; x.strokeStyle = x.fillStyle = DARK; x.lineWidth = px * .1; x.strokeText(s, 0, 0); x.strokeText(s, 0, px * .07); x.fillStyle = col(q); x.fillText(s, 0, 0); }

  // ---- the small things in the air. Stars become embers, round puffs become chips of dust, the white star of a blow becomes a jagged break
  function mark(c, p, x, y) {
    if (p.k === 'gone' || p.k === 'sign') { flying(c, p, x, y); c.globalAlpha = 1; return true; }
    const u = (p.t - (p.wait || 0)) / (p.life - (p.wait || 0)), o = 1 - u;
    if (p.k === 'star') { const r = p.r * (.35 + .65 * Math.min(1, o * 2.2)); c.save(); c.translate(x, y); c.rotate(p.rot); c.fillStyle = o > .6 ? '#ffdf9a' : AMBER; poly(c, [-r * 1.1, 0, 0, -r * .42, r * 1.1, 0, 0, r * .42]); c.restore(); return true; }
    if (p.k === 'puff') { const r = p.r * (u < .2 ? .7 + u * 1.6 : 1.02) * (.45 + .55 * Math.min(1, o * 1.6)); c.save(); c.translate(x, y); c.rotate(p.r * 9 + u); c.globalAlpha = Math.min(.8, o * 1.7); c.fillStyle = col(p.c) === BONE ? '#f3e2c4' : p.c; poly(c, [-r, -.3 * r, -.3 * r, -r, .7 * r, -.75 * r, r, .2 * r, .35 * r, r, -.6 * r, .8 * r]); c.fillStyle = 'rgba(70,40,40,.16)'; poly(c, [r, .2 * r, .35 * r, r, -.6 * r, .8 * r, .1 * r, .1 * r]); c.restore(); c.globalAlpha = 1; return true; }
    if (p.k === 'burst') { c.save(); c.translate(x, y); c.rotate(p.rot); c.fillStyle = BONE; c.beginPath(); for (let i = 0; i < 18; i++) { const a = i * TAU / 18, r = p.r * (i % 2 ? .5 : .85 + .3 * Math.sin(i * 5.1)); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.restore(); return true; }
    if (p.k === 'paper') { c.save(); c.translate(x, y); c.rotate(p.rot); c.scale(1, Math.cos(p.t * 9 + p.rot)); c.globalAlpha = Math.min(1, o * 3); c.fillStyle = [BONE, AMBER, '#b5262f'][Math.floor(p.r * 97) % 3]; c.fillRect(-p.r, -p.r * .7, p.r * 2, p.r * 1.4); c.restore(); return true; }
    if (p.k === 'ring' && p.c === '#ff4a5c') p.c = '#c9303a';
    return false;
  }
  function crown(c, x, y, k) { const b = pic['hat-queen'], w = 21 * k; if (b) c.drawImage(b, x - w / 2, y + 7 * k - w * b.height / b.width, w, w * b.height / b.width); }

  // ---- on and off. Both looks live side by side. Until the pieces are here the opening stays up, so nobody sees one look turn into the other
  const mine = { fish: head, walker, skin, boss, mini, coin, hero, bird, gateBack, gateFront, doors }, live = {}; for (const k in mine) { live[k] = A[k]; A[k] = (...q) => { if (!on) return live[k](...q); if (ready()) return mine[k](...q); }; }
  const PAINT = [['#c83d30', '#86221f', '#f5b921', '#4a161b'], ['#e2a01c', '#97610f', '#f1e2c2', '#5a3c12'], ['#1f9a86', '#115a52', '#f1e2c2', '#103f3c'], ['#a13a62', '#611f3d', '#e6cf9f', '#472640'], ['#4a3a72', '#2e2450', '#cdb092', '#1b1030']], OLD = A.FISH.map(f => [...f]);
  const there = root.Coast.ready; root.Coast.ready = i => there(i) && (!on || ready());
  // The friend to beat. Made up for this test: no link, nothing is asked, kept or sent
  const api = root.Look = { friend: { name: 'Sam', score: 4800 }, gone,
    // the end of the bar: the friend's head, name and score, from the first second. Once he is beaten the air is out of him
    rival(c, x, y, near, beat, t) { const b = pic[beat ? 'gone4' : 'face'], h = 19 * (1 + (near && !beat ? .1 * Math.sin(t * 12) : 0)), F = api.friend; if (b) c.drawImage(b, x - 2, y - h / 2, h * b.width / b.height, h); letters(c, F.name, x + 20, y - 4.6, 8.5, beat ? '#ffffff99' : '#fff', { al: 'left' }); letters(c, String(F.score).replace(/\B(?=(\d{3})+$)/g, ','), x + 20, y + 4.8, 11, beat ? '#ffffff99' : '#ffd23e', { al: 'left' }); },
    mark, crown, poly, letters, digit, font, get on() { return on; }, turn(v) { on = !!v; if (on) { load(); try { document.fonts.load(font(40), 'BO POP 0123').catch(() => {}); } catch (e) {} } A.FISH.forEach((f, i) => f.splice(0, 4, ...(on ? PAINT : OLD)[i])); document.documentElement.classList.toggle('grown', on); try { localStorage.setItem(KEY, on ? 'new' : 'old'); } catch (e) {} } };
  let look = 'new'; try { look = localStorage.getItem(KEY) || 'new'; } catch (e) {} api.turn(look !== 'old');
})(window);
