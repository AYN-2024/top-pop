// Packs the upload for CrazyGames from the released page at the root. The public page is only read, never changed.
//   node store/crazygames/pack.mjs [out folder, default store/crazygames/out]
// The rules, controls, sound and timing stay byte for byte the same. What changes is listed in EDITS and wide.css.
import { appendFileSync, cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '../..'), out = resolve(process.argv[2] || join(HERE, 'out')), zip = out + '.zip';
const EDITS = {
  'index.html': [
    ['link previews and search notes that point at the public page', /<meta (name="claude:search"|property="og:[^>]*|name="twitter:card")[^>]*>\n?/g, '', 7],
    ['the public address', /"url":"https:[^"]*",/, '', 1],
  ],
  'game/coast.js': [   // where a see-through layer repeats, its two ends lay over each other for half a unit, and that showed as an upright hairline in the sky
    ['the hairline in the sky', "while (x < W + 20) { const w = Math.min(P - u, W + 20 - x); c.drawImage(b, l.sx + D.pad + u * D.px, l.sy, (w + .5) * D.px, l.h, x, hy + l.y, w + .5, h); x += w; u = 0; }",
      "const T = c.getTransform(); while (x < W + 20) { const w0 = Math.min(P - u, W + 20 - x), w = (Math.round((x + w0) * T.a + T.e) - T.e) / T.a - x; if (w <= 0) break; c.drawImage(b, l.sx + D.pad + u * D.px, l.sy, w * D.px, l.h, x, hy + l.y, w, h); x += w; u = Math.max(0, w - w0); }", 1],
  ],
  'ayn/shell.css': [   // asked for by CrazyGames' technical page, for tablets
    ['no text selection in older browsers', 'user-select:none;-webkit-user-select:none;', '-webkit-user-select:none;-moz-user-select:none;-ms-user-select:none;user-select:none;', 1],
  ],
  'ayn/shell.js': [   // inside another site's frame the browser refuses both ways of sharing, so the words are copied the old way
    ['copying inside a frame', "let ok = true; try { await navigator.clipboard.writeText(text + (url ? ' ' + url : '')); } catch (e) { ok = false; }",
      "let ok = false; { const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0;user-select:text;-webkit-user-select:text'; (button.closest('dialog') || document.body).append(a); a.select(); try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); }", 1],
  ],
};
if (existsSync(out)) { if (!existsSync(join(out, '..', 'pack.mjs')) && !process.argv[2]) throw new Error('odd folder'); rmSync(out, { recursive: true }); }
mkdirSync(out, { recursive: true }); rmSync(zip, { force: true });
for (const f of ['index.html', 'game', 'coast', 'ayn']) cpSync(join(ROOT, f), join(out, f), { recursive: true });
rmSync(join(out, 'ayn/preview.jpg'), { force: true });
for (const f in EDITS) { let t = readFileSync(join(out, f), 'utf8'); for (const [what, find, put, times] of EDITS[f]) { const n = typeof find === 'string' ? t.split(find).length - 1 : (t.match(find) || []).length; if (n !== times) { console.error(`STOPPED. ${f}: ${what} found ${n} times, not ${times}.`); process.exit(1); } t = t.replace(find, () => put); } writeFileSync(join(out, f), t); }
appendFileSync(join(out, 'ayn/shell.css'), readFileSync(join(HERE, 'wide.css')));   // the layout for wide frames
execFileSync('zip', ['-qrX9', zip, '.'], { cwd: out });
const all = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? all(join(d, e.name)) : [join(d, e.name)]), files = all(out);
console.log(`${files.length} files, ${(files.reduce((a, f) => a + statSync(f).size, 0) / 1e6).toFixed(2)} MB, zip ${(statSync(zip).size / 1e6).toFixed(2)} MB\n${out}\n${zip}`);
