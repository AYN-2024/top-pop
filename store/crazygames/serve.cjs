// A small server for the scripts here.
const http = require('http'), fs = require('fs'), path = require('path'), OUT = path.join(__dirname, 'out');
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png' };
module.exports = () => new Promise(y => { const s = http.createServer((q, r) => { const f = path.join(OUT, q.url.split('?')[0].replace(/\/$/, '/index.html')); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0, () => y({ url: 'http://localhost:' + s.address().port + '/', close: () => s.close() })); });
