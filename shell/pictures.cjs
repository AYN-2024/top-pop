// Makes icon.png (512) and preview.jpg (1200x630, for shared links) from the packed game. node shell/pictures.cjs, then build again. Needs Playwright.
const path = require('path'), fs = require('fs'), http = require('http'), { chromium } = require('playwright'), OUT = path.join(__dirname, 'out');
const srv = http.createServer((q, r) => { const f = path.join(OUT, q.url.split('?')[0].replace(/\/$/, '/index.html')); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
srv.listen(0, async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.goto('http://localhost:' + srv.address().port); await p.waitForSelector('#splash', { state: 'detached' });
  const shot = (w, h, icon) => p.evaluate(async ([w, h, icon, N]) => {
    const v = document.createElement('canvas'); v.width = w; v.height = h; const c = v.getContext('2d'), A = Art, H = 232, k = h / H, W = w / k, Pal = Coast.WORLDS[0].pal, y = icon ? 196 : 200; c.scale(k, k);
    if (icon) { const g = c.createRadialGradient(W / 2, 90, 10, W / 2, 90, 170); g.addColorStop(0, '#3fb0b5'); g.addColorStop(1, '#0a4553'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#04222b'; c.fillRect(0, y, W, 60); c.fillStyle = '#c9781a'; c.fillRect(0, y, W, 9); c.fillStyle = '#ffc53d'; c.fillRect(0, y, W, 6); }
    else { A.world(0, c, W, H, y - 104, 0, 0, 1, Pal, 0, 0); A.terrace(c, -30, W + 30, y, H + 20, 0, Pal, k, null, false, false, 'slab', 0); for (let i = 0; i < 6; i++) A.walker(c, W * .67 + i * 25, y, 12.5, { t: i * .35, dir: -1, c: 0, lx: 100, ly: 100, scared: 0 }); }
    c.save(); c.translate(icon ? W / 2 : W * .565, icon ? y : y - 46); if (!icon) c.rotate(.12); c.scale(icon ? 2.15 : 1.15, icon ? 2.15 : 1.15); A.hero(c, 0, 0, { phi: 0, spin: icon ? 0 : 2, sx: 1, sy: 1, lean: 0, t: 1, look: 0 }); c.restore();
    if (!icon) { await document.fonts.load('60px Lalezar'); c.textAlign = 'center'; c.lineJoin = 'round'; N.forEach((s, i) => { c.font = (i ? 74 : 62) + 'px Lalezar'; c.strokeStyle = '#2b2138'; c.lineWidth = 11; c.strokeText(s, W * .235, 82 + i * 62); c.fillStyle = i ? '#ffc53d' : '#fff4dc'; c.fillText(s, W * .235, 82 + i * 62); }); }
    return v.toDataURL(icon ? 'image/png' : 'image/jpeg', .86);
  }, [w, h, icon, require('./name.json').title]);
  const save = (f, d) => fs.writeFileSync(path.join(__dirname, f), Buffer.from(d.split(',')[1], 'base64')); save('icon.png', await shot(512, 512, true)); save('preview.jpg', await shot(1200, 630, false)); await b.close(); srv.close();
});
