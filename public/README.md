# Public Assets & Static Files (`public/`)

Files in `public/` are served verbatim from the site root (`/`) in development and copied into `dist/` during `npm run build`.

## Directory Structure

- **`assets/`**: Static site media organized by purpose:
  - `affiliations/`: Recognition and federation badges (`.webp` + `.png` variants).
  - `hero/`: Homepage hero video (`intro.mp4`) and responsive WebP hero/slider imagery.
  - `illustrations/`: Vector illustrations (`login.svg`, `logout.svg`, `security.svg`, `walking.svg`).
  - `images/`: Academy logo (`logo.webp`), crest (`crest.webp`), founder portraits, and Open Graph `social-preview.png` (`1200x630`).
  - `training/`: Responsive training floor photos (`450w` / `756w` WebP).
- **`icons/`**: Generated favicon and PWA app icons (`16x16`, `32x32`, `180x180` Apple touch icon, `192x192`, `512x512`, and maskable variants). Root `/favicon.ico` remains as the browser fallback.
- **`pages/`**: Minimal standalone HTML documents (`privacy.html`, `terms.html`, `success.html`):
  - `success.html` acts as the FormSubmit post-submission landing page, showing confirmation before redirecting to `https://ghataksportsacademy.com/?success=1`.
  - `/pages/privacy*` and `/pages/terms*` redirect via `public/_redirects` and `src/App.tsx` to the SPA routes `/privacy` and `/terms`.
- **`.well-known/`**:
  - `ard.json`: Machine-readable ARD `1.0` discovery catalog (also exposed at `/.well-known/ai-catalog.json` by `vite.config.ts`). Validated by `__tests__/ard.test.js`.
  - `security.txt`: Standard `security.txt` disclosure metadata.

## Root Files in `public/`

- **`manifest.webmanifest`, `manifest-admin.webmanifest`, `manifest-student.webmanifest`, `manifest-cms.webmanifest`**: Scope-isolated PWA manifests verified by `__tests__/pwa.test.js`.
- **`sw.js`**: Production service worker (`SW_VERSION = '2.7.0'`) handling Web Push notifications and public-only offline caching (excluding `/admin`, `/student`, `/cms`, API routes, and `/.well-known/`).
- **`llms.txt`**: Curated Markdown index of academy pages for LLM crawlers.
- **`robots.txt`**: Search crawler directives allowing public crawling while disallowing API/function paths.
- **`sitemap.xml`**: Auto-generated XML sitemap produced by `npm run sitemap` (`generate-sitemap.js`) and validated by `__tests__/publicRoutes.test.js`.
- **`last-updated.json`**: Metadata timestamp for public site freshness.
- **`_redirects`**: Netlify canonical domain enforcement (`301!`), legacy `/favicon_io/*` compatibility redirects, and `200` shell rewrites (`/detail.html` for `/blog/:id`, `/news/:id`, `/event/:id`; `/portal.html` for `/admin*`, `/student*`, `/cms*`).
- **`404.html`** & **`google7c06ba0fd23ccdce.html`**: Static 404 fallback and Google Search Console verification file.

## Maintenance Guidelines

1. **Preserve external callback paths**: Do not rename or move `/pages/success.html` without updating `ContactSection.tsx` and external FormSubmit `_next` targets.
2. **Legacy favicon redirects**: Keep `/favicon_io/*` rules in `_redirects` until legacy crawler/cache traffic subsides.
3. **Verify PWA & ARD changes**: Run `npm test` after modifying any manifest, `sw.js`, `.well-known/ard.json`, or `sitemap.xml` (`__tests__/pwa.test.js`, `__tests__/ard.test.js`, `__tests__/publicRoutes.test.js`).
