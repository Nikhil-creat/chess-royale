# Chess Royale

Free browser chess with a built-in engine, an agentic AI coach, opening retrieval (RAG), a convolution influence map, mate-in-1 puzzles and an offline pass-and-play tournament. Installable PWA. MIT licence. Built by Nikhil Chary Sriramoju.

## Screenshots
| Mobile home | Agentic coach trace |
|---|---|
| ![Chess Royale on a phone: header, hero and board mid-game](docs/screenshots/01-home-mobile.png) | ![Coach panel listing observe, tool calls, plan and advice steps](docs/screenshots/02-agentic-coach-trace.png) |

| Heatmap and move tips | Offline Arena |
|---|---|
| ![Convolution heatmap on the board with three suggested move chips](docs/screenshots/03-heatmap-and-tips.png) | ![Offline Arena round-robin matches and standings table](docs/screenshots/04-offline-arena.png) |

![Chess Royale on desktop with the board, controls and heatmap](docs/screenshots/05-desktop.png)
![Emerald, Midnight and Ivory themes side by side](docs/screenshots/07-three-themes.png)

## What makes it stand out
- **Verified rules engine:** move generation matches the standard perft counts (20, 400, 8,902, 197,281), so castling, en passant, promotion and pins behave correctly.
- **A coach that shows its work:** the agent lists every tool call (threat scan, opening retrieval, convolution map, search) before it advises, instead of giving a black-box answer.
- **Truly offline multiplayer:** the Offline Arena runs a 2 to 8 player round-robin with standings on one device, with no internet.
- **AI keys stay server-side:** Anthropic, Groq and Gemini keys are Cloudflare secrets, and the coach falls back to Workers AI, then to local tools.
- **Production hygiene:** strict Content-Security-Policy, minified hashed assets (about 5 KB gzip each), a build that fails on SEO or accessibility regressions, and no source maps shipped.

## Structure
```
src/            home.html, app.js (engine + UI), ai.js (coach, RAG, arena, training), site.css, sw.js
public/         favicon, PWA icons, og-image.png, manifest.json, _headers
data/           openings.json (shared by the site and the API)
functions/      Cloudflare Pages Functions: /api/health, /api/openings/search, /api/coach
build.mjs       builds dist/: minified hashed assets, pages, sitemap.xml, robots.txt, llms.txt, sw.js
scripts/        check.mjs (SEO/accessibility gate), serve.mjs (local server), make-images.py
backend/        optional FastAPI service for Docker
```

## Build and run
`npm install && npm run dev` then open http://localhost:8788 (uses `scripts/serve.mjs`).
`sh build.sh` builds `dist/` and runs the quality gate (one h1 per page, unique titles, canonicals, alt text, JSON-LD, links, no source maps).

## Deploy to Cloudflare Pages
Build command `sh build.sh`, output directory `dist`.
Set the canonical domain with a build variable: `SITE_URL=https://your-domain.com` (Settings > Variables and Secrets > Build), then redeploy.
Secrets for the AI coach: `ANTHROPIC_API_KEY`, `GROQ_API_KEY`, `GEMINI_API_KEY` (any subset). Optional Workers AI binding named `AI`.

## Docker
`docker compose up --build` then open http://localhost:8080.

## Notes
The convolution map uses fixed hand-set kernels, not a trained model. The engine searches up to 3 plies.
