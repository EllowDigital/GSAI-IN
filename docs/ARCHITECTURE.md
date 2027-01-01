# System Architecture

GSAI-IN is a single React 18 + TypeScript + Vite codebase backed by Supabase (Auth, PostgreSQL, Storage, Realtime, Edge Functions) and hosted on Netlify (static build output + Edge Functions). It serves **four distinct surfaces** from one repository while keeping public styling, portal sessions, and privilege boundaries strictly separated.

---

## 1. Multi-Surface Routing & Isolation

Routing is orchestrated in [`src/App.tsx`](../src/App.tsx):

| Surface               | Route prefix                                           | Layout / Auth boundary                    | Supabase client scope (`storageKey`)               | PWA manifest                    |
| :-------------------- | :----------------------------------------------------- | :---------------------------------------- | :------------------------------------------------- | :------------------------------ |
| **Public website**    | `/`, `/programs/*`, `/enroll`, `/program-finder`, etc. | `PublicLayout` (navbar, `<main>`, footer) | Default (`admin` anon reads)                       | `/manifest.webmanifest`         |
| **Admin portal**      | `/admin/*`                                             | `AdminArea` → `AdminAuthProvider`         | `portalClient('admin')` (`gsai-admin-session`)     | `/manifest-admin.webmanifest`   |
| **CMS editor portal** | `/cms/*`                                               | `CmsPortal` → `AdminArea(editorClient)`   | `portalClient('cms')` (`gsai-cms-session`)         | `/manifest-cms.webmanifest`     |
| **Student portal**    | `/student/*`                                           | `StudentPortal` → `StudentAuthProvider`   | `portalClient('student')` (`gsai-student-session`) | `/manifest-student.webmanifest` |

### Why session & layout isolation matter

1. **Isolated Supabase clients (`src/services/supabase/portalClient.ts`)**: Each portal instantiates its own `createClient<Database>` singleton with a distinct `storageKey`, custom `X-Client-Info` header (`supabase-js-web`, `supabase-js-web-student`, `supabase-js-web-cms`), and `detectSessionInUrl: false`. Signing in or out of `/student`, `/cms`, or `/admin` in the same browser never overwrites or leaks another portal's session.
2. **Isolated React Query caches**:
   - The root `QueryClient` in `src/App.tsx` handles public and admin queries (`staleTime: 10m`, `gcTime: 60m`, `networkMode: 'offlineFirst'`, no retry on `400/401/403/404/422` or invalid refresh token errors).
   - `StudentAuthProvider` creates a fresh per-session `QueryClient` inside `StudentSession` (`key={session?.user.id ?? 'guest'}`) and clears it on unmount (`client.clear()`), ensuring student records leave memory immediately on sign-out or account switch.
3. **Separate visual shells**: Public routes nest inside `PublicLayout` (`src/components/public/PublicLayout.tsx`), while `/admin/*`, `/cms/*`, and `/student/*` render outside it so admin/student styles (`src/styles/admin.css`, `src/styles/student.css`) never mix with public Charcoal & Ember CSS (`src/styles/public.css`, `src/styles/story.css`).
4. **Database-enforced CMS session isolation**: Even if a student has CMS editing rights, signing in at `/student/login` does not activate CMS privileges, and signing in at `/cms/login` inserts the session into `cms_private.editor_sessions`, which triggers restrictive RLS policies blocking private student/fee tables for that session.

---

## 2. Public Website & Design System

### Visual Hierarchy ("Charcoal & Ember")

Public CSS variables are defined in `src/styles/index.css` and scoped in `src/styles/public.css` via `.public-site` / `body:has(.public-site)`:

- **Surface tokens**: `--ink` (`220 6% 9%`), `--ink-deep` (`220 8% 5%`), `--ink-elevated` (`220 5% 13%`), `--ink-line` (`220 4% 30%`)
- **Accent & typography tokens**: `--ember` (`19 100% 64%`), `--ember-strong` (`22 100% 72%`), `--ember-foreground` (`0 0% 8%`), `--bone` (`36 24% 97%`)
- **Medals**: `--medal-gold`, `--medal-silver`, `--medal-bronze`

Shared public components enforce consistency across standalone routes:

- **`PublicLayout`** (`src/components/public/PublicLayout.tsx`): Skip-to-content link, `Navbar`, focus-managed `<main id="public-content">`, route-level `<Suspense>` skeletons (`PublicSkeleton`), and `FooterSection` (CTA suppressed on `/`, `/enroll`, `/contact`).
- **`PublicPageIntro`** (`src/components/public/PublicPageIntro.tsx`): Shared breadcrumb (`Home > Eyebrow`), H1 title + ember accent, description, CTA link, and optional `AcademyPhoto` hero visual.
- **`ProgramIcons`** (`src/components/icons/ProgramIcons.tsx`): Custom stroke SVGs (`KarateIcon`, `TaekwondoIcon`, `BoxingIcon`, `KickboxingIcon`, `GrapplingIcon`, `MmaIcon`, `KalaripayattuIcon`, `SelfDefenseIcon`, `FatLossIcon`) resolved by slug via `<ProgramIcon slug={...} />`.
- **Program catalog (`src/constants/programsData.ts`)**: Single frontend source of truth for the 9 academy programmes (`karate`, `taekwondo`, `boxing`, `kickboxing`, `grappling`, `mma`, `kalaripayattu`, `self-defense`, `fat-loss`), kept in strict parity with `supabase/functions/_shared/programCatalog.ts` via `src/utils/programFinderRules.test.ts`.

### Homepage Performance Strategy

`src/pages/public/HomePage.tsx` renders above-the-fold and early narrative sections eagerly (`HeroSection`, `ProgramsSection`, `AcademyStory`) and defers lower sections (`AcademyUpdates`, `ContactSection`) behind an `IntersectionObserver` (`rootMargin: '650px 0px'`) combined with `React.lazy` and `SectionSkeleton` placeholders to avoid layout shifts and reduce initial JS/network overhead.

---

## 3. SEO Prerendering, Dynamic Edge SSR & AI Discovery

GSAI-IN eliminates typical SPA metadata blind spots using a two-tier HTML metadata architecture:

### Tier 1: Build-time static route prerendering (`buildPublicPages.ts`)

1. During `vite build`, the `publicPages` Vite plugin reads `dist/index.html` and emits individual `.html` files for every static route in `src/seo/pages.ts` (22 routes) and every programme detail route `/programs/:slug` (9 routes).
2. Each generated file embeds route-specific `<title>`, `<link rel="canonical">`, Open Graph, Twitter Card, Schema.org `@graph` JSON-LD (`Organization`/`SportsOrganization`, `SportsActivityLocation`, `WebSite`, `WebPage`, `BreadcrumbList`, plus `Course` on programme pages), `<link rel="modulepreload">` for that route's JS chunk, and a semantic `<noscript>` fallback.
3. Non-public entry shells (`404.html`, `portal.html`) are generated via `excludedHtml()` with `<meta name="robots" content="noindex, follow">` and no canonical tag. `detail.html` serves as the template shell for dynamic detail pages.

### Tier 2: Dynamic detail SSR & hydration (`netlify/edge-functions/academy-detail.ts`)

1. `public/_redirects` rewrites `/blog/:id`, `/news/:id`, and `/event/:id` to `/detail.html` (`200`).
2. Netlify's Edge Function intercepts `GET`/`HEAD` requests matching `/blog/:id`, `/news/:id`, or `/event/:id` (UUID v4 paths validated by `detailPath` in `src/seo/publicRecords.ts`).
3. It queries Supabase REST anonymously with the same public fields and visibility filters (`status=ilike.published` for `news`, `published_at <= now()` for `blog`), returning:
   - `404` + `X-Robots-Tag: noindex` if the UUID format is invalid or no matching published record exists.
   - `503` + `Retry-After: 120` on upstream failure so temporary outages never look like permanent deletions to crawlers.
   - `200` with full server-injected SEO metadata (`Article`, `NewsArticle`, or validated `Event` JSON-LD), normalized brand copy via `publicCopy`/`brandText`, and an inline `<script id="academy-record" type="application/json">` payload.
4. On boot (`src/App.tsx`), the client reads `#academy-record`, pre-seeds `queryClient.setQueryData([table, 'public', 'detail', row.id], publicCopy(row))`, and removes the script tag to avoid duplicate fetching.

### Sitemap & AI Discovery

- **Sitemap (`generate-sitemap.js`)**: Combines static routes, `/programs/:slug`, and published Supabase `blogs`/`news`/`events` rows into `public/sitemap.xml` with image tags and Git-derived `lastmod` dates. If Supabase is unreachable during a local/offline build, it preserves previously cached detail URLs from `public/sitemap.xml` while still regenerating static routes.
- **AI Discovery**:
  - `public/llms.txt`: Markdown summary of academy identity and public pages.
  - `public/.well-known/ard.json`: Machine-readable ARD `1.0` catalog validated by `__tests__/ard.test.js`. Vite's `academy-discovery` plugin also exposes the identical file at `/.well-known/ai-catalog.json` in dev and production bundles.

---

## 4. Progressive Web App (PWA) & Service Worker

- **Dynamic Manifest Switching**: `index.html` runs an early inline script that switches `<link rel="manifest">` to `manifest-admin.webmanifest`, `manifest-student.webmanifest`, or `manifest-cms.webmanifest` based on the first path segment; `src/App.tsx` keeps it synced on SPA navigation via `syncManifestForPath(pathname)`.
- **Install Lifecycle**: `index.html` captures `beforeinstallprompt` and `appinstalled` before React mounts (`window.gsaiInstall`), allowing `InstallProvider` / `<InstallApp />` (`src/components/common/InstallApp.tsx`) to offer scope-aware app installation.
- **Service Worker (`public/sw.js`, `SW_VERSION = '2.7.0'`)**:
  - Registered only in production (`import.meta.env.PROD` in `src/main.tsx`); automatically unregistered in `dev`.
  - **Cache boundaries**:
    - Never caches `/.well-known/*`, `/rest/*`, `/auth/*`, `/functions/*`, `/api/*`, `/storage/*`, or requests with `Authorization` / `Range` headers.
    - Navigation requests use network-first; only cacheable, query-free public HTML documents (explicitly excluding `/admin`, `/student`, `/cms`, `/blog/`, `/event/`, `/news/`, and `no-store`/`private` responses) are stored in `gsai-runtime-*`. Offline portal hits return `503`.
    - Content-hashed Vite build assets (`/assets/*-[hash].{js,css,woff,woff2}`) use cache-first in `gsai-static-*`.
  - **Web Push handling**: Listens for `push` and `notificationclick`, restricting notification target URLs to `self.location.origin` (`__tests__/pwa.test.js`).

---

## 5. Realtime Synchronization, Analytics & Diagnostics

- **Admin/CMS Realtime (`src/hooks/useRealtime.ts`)**: Subscribes to `postgres_changes` across authorized tables (`rt-admin-workspace` or `rt-editor-workspace`), debounces invalidations (`350ms`), triggers a toast on new `enrollment_requests` inserts (rate-limited to 15s), and falls back to 60s foreground polling if Realtime fails to reach `SUBSCRIBED`.
- **Student Realtime (`src/pages/student/StudentDashboard.tsx`)**: `useStudentUpdates` subscribes to student-scoped tables (`student-dashboard-{studentId}`) and refreshes stale visible queries on reconnect or tab visibility changes.
- **Analytics**:
  - **Google Tag Manager (`GTM-5GCSP6H7`)**: Deferred in `index.html` until first interaction (`pointerdown`, `scroll`, `keydown`) or `requestIdleCallback` (`timeout: 3500`) to protect LCP. `PageTracker` pushes SPA `pageview` events after a 100ms title-sync delay; helpers live in `src/utils/gtm.ts`.
  - **Microsoft Clarity**: Deferred via `runWhenIdle` in `src/main.tsx` (`src/utils/clarity.ts`) and only initializes when `VITE_CLARITY_PROJECT_ID` is set (or a GTM Clarity tag is present).
- **Auth & Socket Telemetry (`src/utils/authTelemetry.ts`)**: Tracks GoTrue lock wait warnings and early-closed Realtime socket errors in `localStorage` (`gsai-auth-telemetry`) while suppressing noisy console spam unless debug flags are enabled.
- **Compatibility Shims**: `src/integrations/supabase/client.ts` and `src/integrations/supabase/types.ts` re-export `@/services/supabase/client` and `@/services/supabase/types`. New code should import directly from `@/services/supabase/*`.
