// Local static server for dist/ with clean URLs, a real 404 and the same headers as Cloudflare. node scripts/serve.mjs [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const port = +process.argv[2] || 8788, root = path.resolve('dist');
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', xml: 'application/xml', txt: 'text/plain; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', ico: 'image/x-icon' };
const hdr = {};
let cur = null;
for (const l of fs.readFileSync(path.join(root, '_headers'), 'utf8').split('\n')) { if (!l.trim()) continue; if (!l.startsWith(' ')) cur = l.trim(); else if (cur === '/*') { const i = l.indexOf(':'); hdr[l.slice(0, i).trim()] = l.slice(i + 1).trim(); } }
const find = (p) => { for (const c of [p, p + '/index.html', p + '.html']) { try { if (fs.statSync(c).isFile()) return c; } catch {} } return null; };
http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const f = u.startsWith('/api/') ? null : find(path.join(root, path.normalize(u).replace(/^(\.\.[/\\])+/, '')));
  const ok = f && f.startsWith(root);
  const file = ok ? f : path.join(root, '404.html');
  res.writeHead(ok ? 200 : 404, { ...hdr, 'Content-Type': types[path.extname(file).slice(1)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(port, () => console.log('http://localhost:' + port));
