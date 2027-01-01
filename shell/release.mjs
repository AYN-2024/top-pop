// Lays the packed game out as the public page: the game at the root, the version that stood there in versions/, and a page that lists them.
//   node shell/release.mjs <folder with the coast pictures>
// Run it on a branch made for the release. After that nothing at the root is edited by hand: change the source and run this again.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, renameSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..'), at = f => join(ROOT, f), art = process.argv[2], out = join(HERE, 'out'), NAME = JSON.parse(readFileSync(join(HERE, 'name.json'), 'utf8')).name;
if (!art) { console.error('node shell/release.mjs <pictures folder>'); process.exit(1); }
if (existsSync(at('engine.js'))) { // the first time: the levels version moves out of the way
  mkdirSync(at('versions/v5-levels'), { recursive: true }); for (const f of ['index.html', 'engine.js', 'game.js', 'art.js', 'sound.js', 'tools']) renameSync(at(f), at('versions/v5-levels/' + f));
  const t = at('versions/v5-levels/tools/test.js'); writeFileSync(t, readFileSync(t, 'utf8').replace('../versions/v3-slide/', '../../v3-slide/'));
}
const V6 = at('versions/v6-heroes');
if (!existsSync(V6)) { // the first BolBol Pop moves to the earlier versions. It starts from the player's own progress once, then keeps to itself, because it would drop what it doesn't know from the newer save
  for (const f of ['index.html', 'game', 'coast', 'ayn']) cpSync(at(f), join(V6, f), { recursive: true });
  const g = join(V6, 'game/game.js'); let t = readFileSync(g, 'utf8'); for (const [a, b] of [["localStorage.getItem('bolbol.v1')", "localStorage.getItem('bolbol.v1.heroes') || localStorage.getItem('bolbol.v1')"], ["localStorage.setItem('bolbol.v1'", "localStorage.setItem('bolbol.v1.heroes'"]]) { if (t.split(a).length !== 2) throw new Error('the save moved: ' + a); t = t.replace(a, () => b); } writeFileSync(g, t);
}
execFileSync('node', [join(HERE, 'build.mjs'), at('lab/land'), art, out], { stdio: 'inherit' });
for (const f of ['index.html', 'game', 'coast', 'ayn']) { rmSync(at(f), { recursive: true, force: true }); cpSync(join(out, f), at(f), { recursive: true }); }
// Every file's address carries a mark of what is in it, so nobody gets a new page with an old file from the browser's memory.
const page = at('index.html'); writeFileSync(page, readFileSync(page, 'utf8').replace(/(src|href)="((?:game|ayn)\/[\w.]+\.(?:js|css))"/g, (_, k, f) => `${k}="${f}?v=${createHash('sha256').update(readFileSync(at(f))).digest('hex').slice(0, 8)}"`));
writeFileSync(at('.nojekyll'), '');
const LIST = [['v6-heroes', 'The last fish and the heroes'], ['v5-levels', 'Levels, gates and wind'], ['v4-air', 'Steering in the air, a second jump, music'], ['v3-slide', 'The slide aims the jump'], ['v2-row', 'The row'], ['v1-sea', 'The sea']];
writeFileSync(at('versions/index.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${NAME}: earlier versions</title>
<style>body{margin:0;padding:24px;background:#04222b;color:#fff4dc;font:18px/1.5 system-ui,sans-serif}a{color:#ffc53d;display:block;padding:12px 0}</style></head>
<body><h1>${NAME}: earlier versions</h1><a href="../">The game</a>${LIST.map(([f, t], i) => `<a href="${f}/">${LIST.length - i}. ${t}</a>`).join('')}</body></html>
`);
console.log('laid out at the root');
