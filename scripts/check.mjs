// Quality gate: SEO, accessibility basics, links, source maps. Usage: node scripts/check.mjs
import fs from 'node:fs';
import path from 'node:path';
const SITE = (process.env.SITE_URL || 'https://chess-royale-sf4.pages.dev').replace(/\/+$/, '');
const bad = [];
const fail = (m) => bad.push(m);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => x.isDirectory() ? walk(path.join(d, x.name)) : [path.join(d, x.name)]);
const files = walk('dist');
const exists = (u) => { const p = u.split('#')[0].split('?')[0]; if (!p) return true; const f = path.join('dist', p); return fs.existsSync(f) && fs.statSync(f).isFile() || fs.existsSync(path.join(f, 'index.html')); };
const titles = new Map(), descs = new Map();
for (const f of files.filter((x) => x.endsWith('.html'))) {
  const h = fs.readFileSync(f, 'utf8'), rel = path.relative('dist', f);
  const is404 = rel === '404.html';
  const n1 = (h.match(/<h1[\s>]/g) || []).length; if (n1 !== 1) fail(`${rel}: ${n1} h1 tags`);
  const t = (h.match(/<title>(.*?)<\/title>/s) || [])[1]; if (!t) fail(`${rel}: no title`); else { if (titles.has(t)) fail(`${rel}: duplicate title with ${titles.get(t)}`); titles.set(t, rel); if (t.length > 70) fail(`${rel}: title too long (${t.length})`); }
  const d = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1]; if (!d || d.length < 50 || d.length > 165) fail(`${rel}: description length ${d ? d.length : 0}`); else { if (descs.has(d)) fail(`${rel}: duplicate description`); descs.set(d, rel); }
  const can = (h.match(/<link rel="canonical" href="([^"]*)"/) || [])[1];
  if (!is404) { const want = SITE + '/' + rel.replace(/index\.html$/, ''); if (can !== want) fail(`${rel}: canonical ${can} != ${want}`); } else if (can) fail('404 must not have canonical');
  if (!/<html lang="en"/.test(h)) fail(`${rel}: html lang`);
  for (const m of h.matchAll(/<img\b[^>]*>/g)) if (!/\balt="[^"]+"/.test(m[0])) fail(`${rel}: img without alt`);
  for (const m of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) { try { JSON.parse(m[1]); } catch { fail(`${rel}: invalid JSON-LD`); } }
  if (/<script(?![^>]*\bsrc=)(?![^>]*ld\+json)[^>]*>/.test(h)) fail(`${rel}: inline script (blocked by CSP)`);
  if (/\son[a-z]+="/.test(h)) fail(`${rel}: inline event handler`);
  if (/lorem ipsum|TODO|FIXME|coming soon|your text here|<title>(React|Vite|Document)/i.test(h)) fail(`${rel}: placeholder text`);
  for (const m of h.matchAll(/(?:href|src)="([^"]+)"/g)) { const u = m[1]; if (/^(https?:|mailto:|tel:|data:|#)/.test(u)) continue; if (!u.startsWith('/')) fail(`${rel}: relative url ${u}`); else if (!exists(u)) fail(`${rel}: broken link ${u}`); }
  if (!is404 && rel !== 'index.html' && !/aria-label="Breadcrumb"/.test(h)) fail(`${rel}: no breadcrumbs`);
  if (!/og:image"/.test(h) || !/twitter:card/.test(h)) fail(`${rel}: social tags`);
}
for (const f of files.filter((x) => /\.(js|css)$/.test(x))) if (/sourceMappingURL/.test(fs.readFileSync(f, 'utf8'))) fail(`${f}: source map reference`);
if (files.some((x) => x.endsWith('.map'))) fail('.map file shipped');
const sm = fs.readFileSync('dist/sitemap.xml', 'utf8');
for (const m of sm.matchAll(/<loc>(.*?)<\/loc>/g)) { if (!m[1].startsWith(SITE)) fail('sitemap host ' + m[1]); if (!exists(m[1].slice(SITE.length) || '/')) fail('sitemap 404 ' + m[1]); }
if (!fs.readFileSync('dist/robots.txt', 'utf8').includes(SITE + '/sitemap.xml')) fail('robots sitemap line');
for (const need of ['favicon.ico', 'og-image.png', 'llms.txt', 'apple-touch-icon.png', 'manifest.json', '_headers', '404.html']) if (!fs.existsSync('dist/' + need)) fail('missing ' + need);
if (bad.length) { console.error('CHECK FAILED\n- ' + bad.join('\n- ')); process.exit(1); }
console.log(`CHECK OK: ${files.filter((x) => x.endsWith('.html')).length} pages, ${titles.size} unique titles`);
