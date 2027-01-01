# Testing & Deployment Guide

## 1. Automated Test Suite (Vitest)

Run the full test suite once with:

```bash
npm test
```

Or watch interactively during development:

```bash
npm run test:watch
```

Vitest (`v4`) covers **23 test files** split across root integration/edge unit tests (`__tests__/`) and colocated component/utility tests (`src/`):

### Root Tests (`__tests__/`)

| File                                | Coverage                                                                                                                                                                                                                  |
| :---------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `__tests__/ard.test.js`             | Validates `index.html` discovery `<link>` tags, `public/.well-known/ard.json` schema, unique identifiers, and alignment with `public/sitemap.xml`.                                                                        |
| `__tests__/edgeCors.test.js`        | Tests `_shared/cors.ts` allowlisting, `OPTIONS` preflight, method restrictions, untrusted origin rejection (`403`), and safe `500` error handling.                                                                        |
| `__tests__/emailTriggers.test.js`   | Executes `send-enrollment-received-email`, `send-email`, `send-bulk-announcement`, and `send-email-smoke-test` with mocked DB/fetch to verify inbox restriction, admin checks, deduplication, and batching.               |
| `__tests__/enrollmentMail.test.js`  | Verifies `enrollSchema` contact rules, `recipients()` deduplication, bilingual EN/HI letter escaping, Resend retry/idempotency, and 100-message batch splitting.                                                          |
| `__tests__/publicRoutes.test.js`    | Verifies `public/sitemap.xml` matches routes in `src/App.tsx`, excludes `/admin`, `/cms`, `/student`, `/pages/*`, and covers all 9 `/programs/:slug` pages.                                                               |
| `__tests__/publicSeo.test.ts`       | Tests prerendered metadata uniqueness (`src/seo/*`), JSON-LD `@graph`, `brandText` / `publicCopy` normalization, and `netlify/edge-functions/academy-detail.ts` (200/404/503, XSS escaping, Event date/venue guardrails). |
| `__tests__/pwa.test.js`             | Verifies all 4 `manifest*.webmanifest` scopes/icon PNG dimensions and simulates `public/sw.js` caching isolation (`/.well-known/`, portals, query strings) and notification origin clamping.                              |
| `__tests__/studentAccounts.test.js` | Tests `create-student-account`, `reset-student-password`, and `_shared/studentPin.ts` (admin enforcement, yearly login allocation, atomic PIN consume, cooldowns, compensation on failed links).                          |

### Source Tests (`src/`)

- `src/utils/programFinderRules.test.ts`: Enforces catalog parity between `src/constants/programsData.ts` and `supabase/functions/_shared/programCatalog.ts`, age/experience eligibility, selection validation, and cosine similarity.
- `src/services/supabase/config.test.ts`: Tests `readPublicConfig` URL/key/project-ID validation.
- `src/pages/admin/adminAccess.test.tsx`: Verifies admin vs. CMS navigation filtering (`allowedNavigation`) and `AdminAuthProvider` session isolation.
- `src/pages/student/StudentPortal.test.tsx`: Tests PIN/legacy activation login, forced password setup redirect, cache clearing on sign-out, and CMS isolation inside the student portal.
- `src/pages/public/homePerformance.test.tsx` & `src/pages/public/publicExperience.test.tsx`: Tests homepage deferred sections/query reuse and public form accessibility/focus management.
- `src/hooks/useRealtime.test.tsx`: Verifies admin/editor Realtime table subscriptions, debounced query invalidation, and polling fallback.
- `src/components/layout/Navigation.test.tsx`, `src/components/common/InstallApp.test.tsx`, `src/components/admin/CreatedLoginDetails.test.tsx`.
- `src/utils/adminDates.test.ts`, `src/utils/beltTestSchedule.test.ts`, `src/utils/portalServices.test.ts`, `src/utils/studentMedia.test.ts`, `src/utils/supabaseImage.test.ts`.

---

## 2. PostgreSQL Integration Tests (`__tests__/integration/`)

Three SQL test suites verify RLS policies, privilege boundaries, and database functions inside rolled-back transactions (`ROLLBACK` at end — no test data persists and no emails are sent):

| SQL Fixture                                     | Target Environment                                                                                                          | What it tests                                                                                                                                                                                                                           |
| :---------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `__tests__/integration/student_cms_access.sql`  | Isolated Supabase project containing an admin and an active student session                                                 | Verifies `cms_open_workspace()`, restrictive `separate_editor_session` policies, read-only vs. write blog/news grants, role deletion, and revocation.                                                                                   |
| `__tests__/integration/enrollment_workflow.sql` | Disposable Supabase project with an admin (`admissions_private` clean)                                                      | Verifies anonymous `enrollment_requests` contact checks, advisory-locked `reserve_student_login`, atomic `link_student_login`, immutable `login_id`, and `issue_student_pin` / `consume_student_pin` rate limits and 5-attempt lockout. |
| `__tests__/integration/admin_workflows.sql`     | Empty, disposable local PostgreSQL database (`psql -X -d empty_test_database -f __tests__/integration/admin_workflows.sql`) | Creates mock `anon`/`authenticated`/`service_role` and `auth` schema, applies delivery/dashboard migrations, and tests `clear_delivery_logs()` and `admin_dashboard_summary()` privilege and row-limit checks.                          |

---

## 3. Pre-Commit / Pre-PR Verification

Run all four checks before opening a pull request against `dev`:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

---

## 4. Branching & Deployment Pipeline

### Branch Strategy

- **`dev`**: Default working branch for all development, documentation updates, and reviewed pull requests.
- **`main`**: Production deployment branch. **Never commit, push, or merge directly into `main`** unless a maintainer explicitly initiates a production release.

### Production Build Sequence (`npm run build`)

1. `npm run clean`: Deletes `dist/`.
2. `npm run typecheck`: Type-checks `tsconfig.app.json` and `tsconfig.node.json`.
3. `npm run sitemap`: Queries public Supabase content (with cached-detail fallback if offline) and writes `public/sitemap.xml`.
4. `vite build`:
   - Rejects production builds if `readPublicConfig` fails or any `VITE_*` key looks like a privileged secret.
   - Emits `.well-known/ai-catalog.json` alongside `.well-known/ard.json`.
   - Runs `publicPages` (`buildPublicPages.ts`) to prerender all static + programme pages, `404.html`, `portal.html`, and `detail.html`.

### Netlify Hosting (`netlify.toml` & `public/_redirects`)

- **Build command**: `npm run build` publishing `dist/` on Node `22.12.0`.
- **Canonicalization & Routing (`public/_redirects`)**:
  - `301!` redirects from `http://`, `www.`, and legacy `ghatakgsai.netlify.app` to `https://ghataksportsacademy.com`.
  - `301` redirects from `/pages/privacy*`, `/pages/terms*`, `/favicon_io/*`, `/event`, and `/index.html`.
  - `200` rewrites for `/blog/:id`, `/news/:id`, `/event/:id` → `/detail.html` (intercepted by `netlify/edge-functions/academy-detail.ts`).
  - `200` rewrites for `/admin*`, `/student*`, `/cms*` → `/portal.html` (`noindex`).
- **Headers & CSP (`netlify.toml`)**:
  - Enforces `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, strict `Permissions-Policy`, and Content Security Policy (allowing Supabase, GTM/GA4, Microsoft Clarity, Google Fonts, and FormSubmit).
  - Applies `X-Robots-Tag: noindex, nofollow` and `Cache-Control: private, no-store` on `/admin*`, `/cms*`, `/student*`, `/api*`, `/auth*`, `/portal*`, `/.netlify/functions*`, and `/pages/success*`.
  - Sets `Access-Control-Allow-Origin: *` and 5-minute cache headers on `/.well-known/ard.json` and `/.well-known/ai-catalog.json`.

### Supabase Deployment Order

When rolling out full-stack updates:

1. Apply new SQL migrations to Supabase (`supabase db push` or reviewed SQL execution).
2. Deploy updated Edge Functions (`supabase functions deploy <name>`) and verify secrets (`supabase secrets list`).
3. Deploy the frontend build (Netlify).
4. If rolling back, **revert the compatible frontend first**, verify downstream dependencies, and then execute matching `supabase/rollback/*.sql` scripts in reverse chronological order.
