# Development & Configuration Guide

## Prerequisites

- **Node.js**: `>= 22.12.0` (required by `package.json` `engines` and `node --experimental-strip-types` in `generate-sitemap.js`)
- **npm**: `>= 10.9.0`
- **Git**: Work from the `dev` branch (`AGENTS.md` convention; never merge or push directly to `main` unless explicitly authorized for a production release).
- **Supabase project**: Use an isolated **development/staging Supabase project** with synthetic records. Never point a local setup or fork at the academy's production database.

---

## Quick Start

```bash
git clone https://github.com/EllowDigital/GSAI-IN.git
cd GSAI-IN
git switch dev
npm ci
```

Copy the environment template and fill in your development Supabase credentials:

```bash
cp .env.example .env.local
```

Start the local development server:

```bash
npm run dev
```

### Local HTTPS & Ports

- **Vite dev server (`npm run dev`)**: Listens on `http(s)://[::]:8080` (`strictPort: true`). In `development` mode, `vite-plugin-mkcert` automatically provisions locally trusted HTTPS certificates so browser features like Web Push (`window.isSecureContext`) and clipboard APIs work locally.
- **Netlify Dev (`netlify dev`)**: Configured in `netlify.toml` to proxy Vite (`targetPort = 5173` by default in Netlify config; pass `--port 8888` or align target port if testing Netlify Edge Functions locally).

---

## Environment Variables

### 1. Frontend Variables (`VITE_*`)

> [!WARNING]
> All `VITE_*` variables are bundled into public client assets and visible to anyone inspecting the browser bundle. `vite.config.ts` explicitly **fails production builds** if any `VITE_*` variable matches `SERVICE_ROLE`, `PRIVATE_KEY`, `SECRET`, `DATABASE_URL`, or `DB_PASSWORD`.

| Variable                                                    | Required?             | Where used                                                           | Behavior & notes                                                                                                                                                |
| :---------------------------------------------------------- | :-------------------- | :------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_SUPABASE_URL`                                         | **Required**          | `src/services/supabase/config.ts`, `generate-sitemap.js`, Edge SSR   | Must be HTTPS (or HTTP only for `localhost` / `127.0.0.1` / `[::1]`) with no credentials, query, hash, or placeholder hostname (`your-project.*`, `example.*`). |
| `VITE_SUPABASE_PUBLISHABLE_KEY` or `VITE_SUPABASE_ANON_KEY` | **Required** (either) | `src/services/supabase/config.ts`                                    | Must be a valid `sb_publishable_*` key or an `anon`-role JWT whose `ref` matches the project URL.                                                               |
| `VITE_SUPABASE_PROJECT_ID`                                  | Optional              | `src/services/supabase/config.ts`                                    | If provided, must match the `<ref>` subdomain of `VITE_SUPABASE_URL`.                                                                                           |
| `VITE_ACADEMY_CONTACT_EMAIL`                                | Recommended           | `src/config/contact.ts`, `EnvCheckBanner.tsx`, `buildPublicPages.ts` | Fallback is `ghatakgsai@gmail.com`. Missing value displays a dismissible dev-only `EnvCheckBanner`.                                                             |
| `VITE_ADMIN_CC_EMAIL`                                       | Recommended           | `src/config/contact.ts`, `EnvCheckBanner.tsx`                        | Used by `ContactSection` FormSubmit `_cc` field and dev `EnvCheckBanner` check.                                                                                 |
| `VITE_WEB_PUSH_PUBLIC_KEY`                                  | Optional              | `src/utils/pushNotifications.ts`                                     | Base64 URL-safe VAPID public key. Required to enable Web Push subscription prompts in production.                                                               |
| `VITE_CLARITY_PROJECT_ID`                                   | Optional              | `src/utils/clarity.ts`                                               | Microsoft Clarity project ID; Clarity remains disabled when unset.                                                                                              |
| `VITE_APP_VERSION`                                          | Optional              | `src/constants/appVersion.ts`                                        | Normalized to `v<version>` (defaults to `vdev`).                                                                                                                |
| `VITE_SUPABASE_IMAGE_TRANSFORMS`                            | Optional              | `src/utils/supabaseImage.ts`                                         | Set `'true'` only if the Supabase project plan supports `/storage/v1/render/image/public/*`; defaults off to prevent 403 broken images.                         |
| `VITE_GOOGLE_MAPS_API_KEY`                                  | Optional              | `src/vite-env.d.ts`                                                  | Reserved for optional Google Maps integrations.                                                                                                                 |
| `VITE_ENABLE_GTM_DEBUG`                                     | Optional              | `src/utils/gtm.ts`                                                   | Set `'true'` in `DEV` to log `dataLayer.push` events to the console.                                                                                            |
| `VITE_ENABLE_PERF_DEBUG`                                    | Optional              | `src/utils/performance.ts`                                           | Set `'true'` in `DEV` to log FCP/LCP/CLS/FID/TTFB and timing metrics.                                                                                           |
| `VITE_SUPABASE_LOCK_WARN_CONSOLE`                           | Optional              | `src/utils/authTelemetry.ts`                                         | Set `'true'` to surface GoTrue 5000ms lock warnings instead of only counting them in `gsai-auth-telemetry`.                                                     |
| `VITE_SUPABASE_SOCKET_ERROR_CONSOLE`                        | Optional              | `src/utils/authTelemetry.ts`                                         | Set `'true'` to surface early WebSocket close errors in the console.                                                                                            |

### 2. Backend / Supabase Edge Function Secrets

Set these in Supabase (`supabase secrets set KEY=value`) or your local Edge Function `.env` — **never** prefix them with `VITE_` or commit them.

| Secret                                                 | Used by                                                                                                                                               | Purpose                                                                                                                                                                                |
| :----------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SUPABASE_URL`                                         | All Edge Functions (auto-injected in hosted Supabase)                                                                                                 | Project API base URL and JWT issuer (`${SUPABASE_URL}/auth/v1`).                                                                                                                       |
| `SUPABASE_ANON_KEY`                                    | `reset-student-password` (`verify-pin`)                                                                                                               | Used to exchange magiclink `hashed_token` via `auth.verifyOtp`.                                                                                                                        |
| `SUPABASE_SERVICE_ROLE_KEY`                            | Admin & account Edge Functions                                                                                                                        | Privileged database & `auth.admin` operations. Also fallback HMAC key if `STUDENT_PIN_PEPPER` is unset.                                                                                |
| `STUDENT_PIN_PEPPER`                                   | `_shared/studentPin.ts`                                                                                                                               | Dedicated secret for HMAC-SHA256 hashing of 4-digit single-use first-login PINs (falls back to `SUPABASE_SERVICE_ROLE_KEY`).                                                           |
| `RESEND_API_KEY`                                       | `send-email`, `send-enrollment-received-email`, `send-bulk-announcement`, `send-email-smoke-test`, `create-student-account`, `reset-student-password` | Resend API bearer token for sending `@ghataksportsacademy.com` emails.                                                                                                                 |
| `ACADEMY_CONTACT_EMAIL`                                | `_shared/emailConfig.ts`, `send-enrollment-received-email`, `send-push-notification`                                                                  | Primary academy inbox, `reply_to` address, and fallback `WEB_PUSH_SUBJECT`.                                                                                                            |
| `ADMIN_CC_EMAIL`                                       | `send-enrollment-received-email`                                                                                                                      | BCC recipient for new enrollment notification emails.                                                                                                                                  |
| `ACADEMY_PHONE`                                        | `_shared/mailer.ts`                                                                                                                                   | Overrides the footer phone string in transactional emails (default `+91 63941 35988`).                                                                                                 |
| `ACADEMY_EMAIL_LANGUAGE`                               | `_shared/mailer.ts`                                                                                                                                   | Default email language (`both`, `en`, or `hi`; defaults to `both`).                                                                                                                    |
| `SMOKE_TEST_RECIPIENT`                                 | `send-email-smoke-test`                                                                                                                               | Destination inbox for sender identity verification (`automated`, `onboarding`, `updates`).                                                                                             |
| `EMAIL_SMOKE_TEST_KEY`                                 | `send-email-smoke-test`                                                                                                                               | Shared secret checked against the `x-test-key` header.                                                                                                                                 |
| `WEB_PUSH_PUBLIC_KEY`                                  | `send-push-notification`                                                                                                                              | Server-side VAPID public key.                                                                                                                                                          |
| `WEB_PUSH_PRIVATE_KEY`                                 | `send-push-notification`                                                                                                                              | Server-side VAPID private key.                                                                                                                                                         |
| `WEB_PUSH_SUBJECT`                                     | `send-push-notification`                                                                                                                              | VAPID subject (`mailto:...`); defaults to `mailto:${ACADEMY_CONTACT_EMAIL}`.                                                                                                           |
| `ALLOWED_ORIGINS`, `ALLOWED_EMAIL_ORIGINS`, `SITE_URL` | `_shared/cors.ts`                                                                                                                                     | Comma-separated additional allowed origins for Edge Function CORS beyond `https://ghataksportsacademy.com`, `https://www.ghataksportsacademy.com`, and localhost/loopback dev origins. |
| `SUPABASE_JWT_ALGORITHMS`                              | `_shared/requestAuth.ts`                                                                                                                              | Comma-separated allowed JWKS signing algorithms (defaults to `ES256`).                                                                                                                 |

> [!NOTE]
> The AI Program Finder (`supabase/functions/recommend-programs`) uses `@lovable.dev/ai-gateway@0.3.8` (`google/gemini-embedding-2` and `openai/gpt-6-astra`), which expects the Lovable Cloud / Gateway runtime credentials provided in deployed Supabase environments.

---

## npm Scripts Reference

| Command               | Description                                                                                                                                        |
| :-------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`         | Starts Vite dev server with HTTPS (`mkcert`) on port `8080`.                                                                                       |
| `npm run typecheck`   | Runs `tsc --noEmit` on both `tsconfig.app.json` and `tsconfig.node.json`.                                                                          |
| `npm run lint`        | Runs ESLint (`eslint.config.js`) across the repo.                                                                                                  |
| `npm run lint:fix`    | Runs ESLint with `--fix`.                                                                                                                          |
| `npm run format`      | Formats `src/**/*.{js,jsx,ts,tsx,json,css,scss,md}` with Prettier (`.prettierrc`: single quotes, 2-space indent, semicolons, ES5 trailing commas). |
| `npm test`            | Runs Vitest (`vitest run --passWithNoTests`) once across all 23 test files.                                                                        |
| `npm run test:watch`  | Runs Vitest in interactive watch mode.                                                                                                             |
| `npm run sitemap`     | Runs `generate-sitemap.js` using Node's native TypeScript stripping (`--experimental-strip-types`) to update `public/sitemap.xml`.                 |
| `npm run build`       | Production pipeline: `clean` (`rimraf dist`) → `typecheck` → `sitemap` → `vite build` (including static HTML prerendering).                        |
| `npm run build:fast`  | Skips clean/typecheck/sitemap and runs `vite build --mode production --emptyOutDir=false`.                                                         |
| `npm run build:dev`   | Runs `vite build --mode development`.                                                                                                              |
| `npm run preview`     | Previews the built `dist/` bundle locally.                                                                                                         |
| `npm run clean`       | Removes `dist/`.                                                                                                                                   |
| `npm run update`      | Removes `node_modules` and `dist`, then runs `npm install`.                                                                                        |
| `npm run deploy`      | Stages all changes, commits with `"🚀 Auto-deploy: Updates pushed to dev"`, and pushes to `origin dev`.                                            |
| `npm run deploy:prod` | Merges `dev` into `main`, pushes `origin main`, and switches back to `dev`. **Do not run unless explicitly releasing production.**                 |

### Utility Scripts

- **`test-images.js`**: Standalone diagnostic script (`dotenv` + `@supabase/supabase-js`) that reads the 5 most recent `gallery_images` URLs from `.env` credentials to verify storage URL structure.

---

## Code Conventions

1. **Path alias**: `@/*` maps to `./src/*` (`tsconfig.json`, `vite.config.ts`).
2. **Icons**: Reusable programme SVGs belong in `src/components/icons/ProgramIcons.tsx` and are looked up by `slug` so homepage cards, program listings, details, and comparison drawers share identical artwork.
3. **Program catalog parity**: Whenever updating `src/constants/programsData.ts`, update `supabase/functions/_shared/programCatalog.ts` to match and verify with `npm test` (`src/utils/programFinderRules.test.ts`).
4. **Public editorial headers**: Standalone public pages use `src/components/public/PublicPageIntro.tsx` and Charcoal & Ember CSS classes (`gs-title`, `gs-card`, `gs-link`, `gs-btn-ghost`).
5. **No hardcoded secrets in test/build fixtures**: Use `.env.local` (gitignored) for local overrides and synthetic data in tests.
