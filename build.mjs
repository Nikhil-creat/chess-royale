// Builds the static site into dist/: minified hashed assets, pages, SEO files, service worker.
// SITE_URL (env) sets the canonical origin, e.g. SITE_URL=https://chessroyale.in
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const SITE = (process.env.SITE_URL || 'https://chess-royale-sf4.pages.dev').replace(/\/+$/, '');
const TODAY = new Date().toISOString().slice(0, 10);
const NAME = 'Chess Royale', AUTHOR = 'Nikhil Chary Sriramoju';
const GH = 'https://github.com/Nikhil-creat', LI = 'https://in.linkedin.com/in/nikhil-chary-sriramoju-95041b38a', REPO = GH + '/chess-royale';
const OGALT = 'Chess Royale: a chessboard with gold title text reading Chess Royale, free chess with an AI coach';
let esbuild = null;
try { esbuild = await import('esbuild'); } catch { console.warn('! esbuild not installed: assets are shipped unminified'); }

const R = (p) => fs.readFileSync(p, 'utf8');
const W = (p, c) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, c); };
const e = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const kb = JSON.parse(R('data/openings.json'));

fs.rmSync('dist', { recursive: true, force: true });
fs.cpSync('public', 'dist', { recursive: true });
fs.cpSync('data', 'dist/data', { recursive: true });

const sizes = [];
async function asset(src, loader, ext) {
  let code = R(src);
  const raw = Buffer.byteLength(code);
  if (esbuild) code = (await esbuild.transform(code, { loader, minify: true, target: 'es2020', legalComments: 'none' })).code;
  const h = crypto.createHash('sha256').update(code).digest('hex').slice(0, 10);
  const name = `/assets/${path.basename(src, '.' + ext)}.${h}.${ext}`;
  W('dist' + name, code);
  sizes.push([name, raw, Buffer.byteLength(code), zlib.gzipSync(code).length]);
  return name;
}
const CSS = await asset('src/site.css', 'css', 'css');
const APPJS = await asset('src/app.js', 'js', 'js');
const AIJS = await asset('src/ai.js', 'js', 'js');

const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const crumbLd = (c) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: c.map(([n, p], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + p })) });

const head = ({ title, desc, path: p, robots = 'index,follow,max-image-preview:large', jsonld = [] }) => `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(title)}</title>
<meta name="description" content="${e(desc)}">
${p ? `<link rel="canonical" href="${SITE + p}">` : ''}
<meta name="robots" content="${robots}">
<meta name="theme-color" content="#0b1210">
<meta name="author" content="${AUTHOR}">
<link rel="manifest" href="/manifest.json">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/icon.svg" type="image/svg+xml" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="website"><meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}">
<meta property="og:url" content="${SITE}${p || '/'}"><meta property="og:locale" content="en">
<meta property="og:image" content="${SITE}/og-image.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${e(OGALT)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${e(title)}"><meta name="twitter:description" content="${e(desc)}">
<meta name="twitter:image" content="${SITE}/og-image.png"><meta name="twitter:image:alt" content="${e(OGALT)}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;700&family=Manrope:wght@400;600&display=swap">
<link rel="stylesheet" href="${CSS}">
${jsonld.map(ld).join('\n')}`;

const NAV = [['Play', '/'], ['AI Coach', '/#coach'], ['Arena', '/#arena'], ['Training', '/#train'], ['Openings', '/openings/'], ['How it works', '/how-it-works/'], ['About', '/about/']];
const header = (cur, home) => `<a class="skip" href="#main">Skip to content</a>
<header class="top"><a class="brand" href="/"><img src="/icon.svg" width="26" height="26" alt="Chess Royale crown logo"><span>Chess Royale</span></a>${home ? '<span id="api" class="badge" role="status">Checking…</span>' : ''}
<nav aria-label="Primary">${NAV.map(([n, h]) => `<a href="${h}"${h === cur ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav></header>`;
const footer = `<footer class="foot"><div class="cols">
<div><strong>Chess Royale</strong><p>Free chess with an AI coach, puzzles and offline pass-and-play. Built by ${AUTHOR}.</p></div>
<nav aria-label="Explore"><p class="fh">Explore</p><a href="/">Play chess</a><a href="/openings/">Openings guide</a><a href="/how-it-works/">How it works</a></nav>
<nav aria-label="Project"><p class="fh">Project</p><a href="/about/">About the creator</a><a href="/privacy/">Privacy</a><a href="${REPO}" rel="noopener">Source on GitHub</a></nav>
<nav aria-label="Machine readable"><p class="fh">For crawlers</p><a href="/sitemap.xml">Sitemap</a><a href="/llms.txt">llms.txt</a><a href="/robots.txt">robots.txt</a></nav></div>
<p class="copy">© ${TODAY.slice(0, 4)} ${AUTHOR} · MIT licence</p></footer>`;

const crumbsHtml = (c) => `<nav class="crumbs" aria-label="Breadcrumb"><ol>${c.map(([n, p], i) => i === c.length - 1 ? `<li aria-current="page">${e(n)}</li>` : `<li><a href="${p}">${e(n)}</a></li>`).join('')}</ol></nav>`;

const doc = ({ meta, cur, home = false, body, scripts = '', cls = '' }) => `<!DOCTYPE html>
<html lang="en"><head>
${head(meta)}
</head><body>
${header(cur, home)}
<main id="main"${cls ? ` class="${cls}"` : ''}>
${body}
</main>
${footer}
${scripts}
</body></html>
`;

const pages = []; // [path, html, priority]
const person = { '@type': 'Person', '@id': SITE + '/#author', name: AUTHOR, url: SITE + '/about/', sameAs: [GH, LI] };

// ---- Home ----
pages.push(['/', doc({
  meta: {
    title: 'Chess Royale – Free Chess with AI Coach, Puzzles & Offline Play',
    desc: 'Play free chess online against a built-in engine. Get hints from an AI coach, solve mate-in-1 puzzles and run an offline tournament with friends.',
    path: '/',
    jsonld: [{ '@context': 'https://schema.org', '@graph': [
      { '@type': 'WebSite', '@id': SITE + '/#website', url: SITE + '/', name: NAME, inLanguage: 'en', publisher: { '@id': SITE + '/#author' } },
      { '@type': 'WebApplication', '@id': SITE + '/#app', name: NAME, url: SITE + '/', applicationCategory: 'GameApplication', operatingSystem: 'Any (web browser)', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, author: { '@id': SITE + '/#author' }, featureList: ['Full chess rules', 'Three engine levels', 'AI coach', 'Mate-in-1 puzzles', 'Offline pass-and-play tournament', 'Installable web app'] },
      person,
    ] }],
  },
  cur: '/', home: true,
  body: R('src/home.html'),
  scripts: `<script src="${APPJS}" defer></script>\n<script src="${AIJS}" defer></script>`,
}), 1.0]);

// ---- Openings ----
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
{
  const c = [['Home', '/'], ['Openings', '/openings/']];
  const items = kb.map((k) => `<article class="op" id="${slug(k.name)}"><h2>${e(k.name)}<span class="tag">${e(k.eco)} · ${e(k.style)}</span></h2><p><code>${e(k.moves)}</code></p><p>${e(k.text)}</p></article>`).join('\n');
  pages.push(['/openings/', doc({
    meta: { title: `Chess Openings Guide: ${kb.length} Openings Explained | Chess Royale`, desc: `Learn ${kb.length} popular chess openings, from the Italian Game to the King's Indian, with move orders, ECO codes and the main idea behind each.`, path: '/openings/',
      jsonld: [crumbLd(c), { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Chess openings', itemListElement: kb.map((k, i) => ({ '@type': 'ListItem', position: i + 1, name: k.name, url: `${SITE}/openings/#${slug(k.name)}` })) }] },
    cur: '/openings/', cls: 'page',
    body: `${crumbsHtml(c)}<h1>Chess openings guide</h1><p class="lead">${kb.length} openings with their ECO code, move order and main idea. Each one is also searchable by the opening library on the <a href="/#library">home page</a>, which detects your opening as you play.</p>
${items}
<p><a href="/">Back to the board</a> or read <a href="/how-it-works/">how the opening library works</a>.</p>`,
  }), 0.8]);
}

// ---- How it works ----
{
  const c = [['Home', '/'], ['How it works', '/how-it-works/']];
  const faq = [
    ['Is Chess Royale free?', 'Yes. It is free to play, has no account or ads, and the source code is open under the MIT licence.'],
    ['Does it work offline?', 'Yes. After your first visit the board, engine, puzzles and Offline Arena work without internet. Only the cloud AI explanation needs a connection.'],
    ['How strong is the engine?', 'It searches up to three plies with alpha-beta pruning. That suits learners and casual players but is far weaker than a dedicated engine such as Stockfish.'],
    ['Is the CNN trained?', 'No. The influence map uses hand-set 3x3 convolution kernels, then ReLU and tanh. It visualises piece influence and is not a learned model.'],
    ['Are my API keys safe?', 'Keys for Anthropic, Groq and Gemini are stored as server-side secrets on Cloudflare and never reach your browser. A Groq key you paste yourself stays in this tab only.'],
  ];
  pages.push(['/how-it-works/', doc({
    meta: { title: 'How Chess Royale Works: Engine, AI Coach, RAG and Offline Play', desc: 'See how the Chess Royale engine, agentic AI coach, opening retrieval, convolution map, serverless API and offline mode fit together.', path: '/how-it-works/',
      jsonld: [crumbLd(c), { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] },
    cur: '/how-it-works/', cls: 'page',
    body: `${crumbsHtml(c)}<h1>How Chess Royale works</h1><p class="lead">A small, dependency-free web app with a rules engine, a tool-using coach and a serverless backend.</p>
<h2>The engine</h2><p>Moves are generated for every piece, including castling, en passant and promotion, and illegal moves that leave your king in check are removed. The computer opponent uses negamax search with alpha-beta pruning and captures-first move ordering. The three levels search one, two or three plies. Move generation is verified with perft counts of 20, 400, 8,902 and 197,281 positions.</p>
<h2>The agentic AI coach</h2><p>When you press Coach me, an agent loop observes the position, calls tools, plans and advises. The tools scan for hanging pieces, retrieve the matching opening, build the influence map and search for candidate moves. If an AI provider is configured, the server adds a short written explanation.</p>
<h2>Opening retrieval (RAG)</h2><p>The <a href="/openings/">opening library</a> is searched with TF-IDF cosine similarity plus move-prefix matching. The top passages are shown directly and also grounded into the coach's trace.</p>
<h2>Convolution influence map</h2><p>Piece values are placed on an 8 by 8 grid, blurred with a 3x3 kernel, passed through ReLU and combined with tanh. The heatmap shows which side's pieces influence each square. The kernels are fixed, not trained.</p>
<h2>Serverless backend</h2><p>Cloudflare Pages Functions provide <code>/api/health</code>, <code>/api/openings/search</code> and <code>/api/coach</code>. The coach tries Anthropic, Groq and Gemini in order, then Workers AI, using secrets kept on the server.</p>
<h2>Offline-first design</h2><p>A service worker caches the pages and scripts. The Offline Arena runs a round-robin tournament for two to eight players on one device and saves standings locally.</p>
<h2>Frequently asked questions</h2>
${faq.map(([q, a]) => `<h3>${e(q)}</h3><p>${e(a)}</p>`).join('\n')}
<p><a href="/">Play a game</a> or read the <a href="/privacy/">privacy policy</a>.</p>`,
  }), 0.7]);
}

// ---- About ----
{
  const c = [['Home', '/'], ['About', '/about/']];
  pages.push(['/about/', doc({
    meta: { title: `About ${AUTHOR}, Creator of Chess Royale`, desc: `${AUTHOR} is a final-year B.Tech computer science student building AI, data and web projects. See his education, internships and certifications.`, path: '/about/',
      jsonld: [crumbLd(c), { '@context': 'https://schema.org', '@type': 'ProfilePage', mainEntity: { ...person, knowsAbout: ['Machine learning', 'Data analytics', 'Web development', 'Agentic AI'] } }] },
    cur: '/about/', cls: 'page',
    body: `${crumbsHtml(c)}<h1>About the creator</h1><p class="lead">${AUTHOR} built Chess Royale as a full-stack showcase of web, AI and data engineering skills.</p>
<h2>Education</h2><p>B.Tech in Computer Science and Engineering, Vaagdevi College of Engineering, 2023 to 2027 (final year).</p>
<h2>Internships</h2><ul><li>Machine Learning Engineer Intern, Yuva Intern (NSDC), August to September 2026</li><li>Data Analytics Intern, Thiranex, July to August 2026</li></ul>
<h2>Certifications</h2><ul><li>NASSCOM / Skill India Digital Hub: AI-Data Engineering and Cloud Infrastructure Analyst</li><li>IBM SkillsBuild: AI Fundamentals</li><li>Reliance Foundation: AI/ML Engineer Foundation</li></ul>
<h2>Projects</h2><p>More than 150 public repositories on <a href="${GH}" rel="noopener">GitHub</a> cover AI, backend, security and data work. This game's source is at <a href="${REPO}" rel="noopener">Nikhil-creat/chess-royale</a>.</p>
<h2>Get in touch</h2><p><a href="${LI}" rel="noopener">LinkedIn</a> · <a href="${GH}" rel="noopener">GitHub</a> · <a href="mailto:sriramojunikhil66@gmail.com">Email</a></p>
<p><a href="/">Play Chess Royale</a> or see <a href="/how-it-works/">how it is built</a>.</p>`,
  }), 0.6]);
}

// ---- Privacy ----
{
  const c = [['Home', '/'], ['Privacy', '/privacy/']];
  pages.push(['/privacy/', doc({
    meta: { title: 'Privacy Policy | Chess Royale', desc: 'What Chess Royale stores on your device, what the AI coach sends to the server, and how to clear your data.', path: '/privacy/', jsonld: [crumbLd(c)] },
    cur: '/privacy/', cls: 'page',
    body: `${crumbsHtml(c)}<h1>Privacy policy</h1><p class="lead">Chess Royale has no accounts, no ads and no tracking cookies. Last updated ${TODAY}.</p>
<h2>Stored on your device</h2><p>Your current game, theme, results record, puzzle progress and Offline Arena standings are saved in your browser's local storage. They never leave your device. Clear them by deleting this site's data in your browser settings.</p>
<h2>Sent to the server</h2><p>When you press Coach me, a short text summary of the position (piece threats, opening name and candidate moves) is sent to this site's API. If an AI provider is configured, that text is forwarded to it to produce an explanation. No names, emails or personal identifiers are included. Opening searches send your search words to the same API.</p>
<h2>Your own API key</h2><p>If you paste a Groq key into the coach panel, it is kept in this tab's session storage only and is sent directly to Groq. Closing the tab removes it.</p>
<h2>Analytics and fonts</h2><p>The site does not run its own analytics. Fonts load from Google Fonts, which receives your IP address as any font request does. Cloudflare may process standard request logs to serve the site.</p>
<h2>Contact</h2><p>Questions: <a href="mailto:sriramojunikhil66@gmail.com">sriramojunikhil66@gmail.com</a>. See also <a href="/about/">about the creator</a>.</p>`,
  }), 0.3]);
}

// ---- 404 ----
pages.push(['/404.html', doc({
  meta: { title: 'Page not found | Chess Royale', desc: 'The page you are looking for does not exist. Return to the board and keep playing.', robots: 'noindex,follow' },
  cur: '', cls: 'page',
  body: `<h1>404: that square is empty</h1><p class="lead">The page you wanted is not here. Try one of these instead.</p>
<p><a href="/">Play chess</a> · <a href="/openings/">Openings guide</a> · <a href="/how-it-works/">How it works</a> · <a href="/about/">About</a></p>`,
}), 0]);

for (const [p, html] of pages) W('dist' + (p.endsWith('/') ? p + 'index.html' : p), html);

// ---- SEO files ----
const live = pages.filter((x) => x[2] > 0);
W('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${live.map(([p, , pr]) => `  <url><loc>${SITE}${p}</loc><lastmod>${TODAY}</lastmod><changefreq>monthly</changefreq><priority>${pr.toFixed(1)}</priority></url>`).join('\n')}\n</urlset>\n`);
W('dist/robots.txt', `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
W('dist/llms.txt', `# ${NAME}

> Free browser chess game with a built-in engine, an agentic AI coach, opening retrieval, mate-in-1 puzzles and an offline pass-and-play tournament. Built by ${AUTHOR}. Open source under the MIT licence.

## Pages
- [Play](${SITE}/): the game, AI coach, Offline Arena, training and opening search
- [Openings guide](${SITE}/openings/): ${kb.length} chess openings with ECO codes, move orders and ideas
- [How it works](${SITE}/how-it-works/): engine, coach, retrieval, convolution map, backend and FAQ
- [About the creator](${SITE}/about/): ${AUTHOR}, education, internships and certifications
- [Privacy](${SITE}/privacy/): what is stored locally and what is sent to the server

## Optional
- [Source code](${REPO}): GitHub repository
- [Sitemap](${SITE}/sitemap.xml)
`);

// ---- Service worker ----
const precache = ['/', ...live.map((x) => x[0]).filter((p) => p !== '/'), '/404.html', CSS, APPJS, AIJS, '/data/openings.json', '/manifest.json', '/icon.svg', '/favicon.ico'];
const ver = crypto.createHash('sha256').update(precache.join('|') + CSS + APPJS + AIJS).digest('hex').slice(0, 8);
W('dist/sw.js', R('src/sw.js').replace('__V__', ver).replace('__ASSETS__', JSON.stringify(precache)));

console.log(`Site: ${SITE}`);
for (const [n, raw, min, gz] of sizes) console.log(`${n}  ${raw} B -> ${min} B (gzip ${gz} B)`);
console.log(`Pages: ${pages.length}  sw cache: cr-${ver}`);
