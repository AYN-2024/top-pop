// Paints the five moods and saves them as ../coast/<mood>.webp. Run: node paint/bake.js [mood ...]. Needs Playwright with Chromium.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { MOODS } = require('./moods.js');
(async () => { const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); await p.goto('file://' + path.join(__dirname, 'index.html')); const want = process.argv.slice(2);
  for (const [i, m] of MOODS.entries()) { if (want.length && !want.includes(m.id)) continue; const [u, w, h] = await p.evaluate(i => { const c = Painter.sheet(MOODS[i]); return [c.toDataURL('image/webp', .86), c.width, c.height]; }, i); const d = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(path.join(__dirname, '../coast', m.id + '.webp'), d); console.log(m.id, w, h, Math.round(d.length / 1024) + ' KB'); }
  await b.close(); })();
