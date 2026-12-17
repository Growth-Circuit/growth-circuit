# Growth Circuit Engineering & Performance Rules

All rules below are enforced automatically in CI via `tests/unit/perf-guardrails.test.ts`. Keep them green on every PR.

## Build & Worker Hygiene
- **Never put test files under `src/pages/`.** Astro treats every file under `src/pages/` as a route, which bundles Vitest into the production Cloudflare Worker and exposes live `.test` endpoints. Put API/route unit tests in `tests/unit/`.
- **Keep `font: { loadSystemFonts: false }` in `src/lib/og-render.ts`.** Satori converts text to SVG paths, so scanning OS fonts slows OG builds by ~25–40× with zero visual change.
- **Keep `npm run typecheck` (`astro check`) separate from `npm run build`.** CI runs `typecheck`, `test`, and `build` once (never duplicate builds inside Playwright).

## Cloudflare Edge & Caching
- **Prerender static routes.** Keep `export const prerender = true` on `src/pages/index.astro`, `src/pages/robots.txt.ts`, and any content route that doesn't require per-request SSR.
- **Bypass the Worker for static assets.** Never set `run_worker_first: true` in `wrangler.jsonc`; keep static asset exclusions (`!/_astro/*`, `!/fonts/*`, `!/blog/*/img/*`, `!/og/*`, etc.) and `isStaticAssetPath()` in `src/lib/profound-agent-analytics.ts`.
- **Maintain `public/_headers`.** Keep immutable 1-year caching on `/fonts/*`, 7-day + SWR caching on static images and `/og/*`, and Cloudflare-valid path rules (at most one `*` wildcard per rule—use `:slug` for middle segments like `/blog/:slug/img/*`).
- **Cache upstream API fetches.** Any SSR page calling third-party APIs (like `/events` calling Luma) must use edge/isolate caching and response `Cache-Control`.

## Assets, Fonts & Core Web Vitals
- **Run `npm run optimize:images` whenever adding new avatars or blog images.**
  - Member/host avatars (`public/community/members/`, `public/hosts/`): `<= 45 KB` (resized to `160×160` max).
  - Blog images (`public/blog/**/img/`): `<= 450 KB`.
  - Delete unreferenced images from `public/` instead of leaving old drafts behind.
- **Fonts:** Serve webfonts as `.woff2` (never raw `.ttf` in `public/fonts/`), preload the primary font in `src/components/SiteHead.astro`, and declare `@font-face` once in `src/styles/site-theme.css`.
- **No forced synchronous layout reflows in animation/scroll/load loops:**
  - Cache DOM measurements in `measure()` in `src/scripts/homepage-scene.js`; never call `getBoundingClientRect()` inside `drawBg()` or interleave DOM reads/writes in `readScroll()`.
  - Position hover popovers lazily on interaction (`MemberPreview.astro`), never across all elements on page load/resize.
- **CSS budget:** Keep `src/styles/global.css` under `90 KB` (prefer scoped component styles or `site-theme.css` over adding to `global.css`).
