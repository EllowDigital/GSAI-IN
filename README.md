<div align="center">

# GSAI-IN

**Sports academy management, student portal, isolated CMS, and public web platform**

Full-stack web application built by [EllowDigital](https://github.com/EllowDigital) for [Ghatak Sports Academy India](https://ghataksportsacademy.com/), designed for academy admissions, student self-service, administrative operations, and SEO-prerendered public publishing.

[![Website](https://img.shields.io/badge/Website-GSAI-E06834?style=for-the-badge)](https://ghataksportsacademy.com/)

![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6?style=flat-square)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat-square)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square)

[Features](#features) · [Documentation](#documentation) · [Quick Start](#quick-start) · [Architecture](#architecture) · [Security](#security) · [Contributing](#contributing)

</div>

---

## Overview

GSAI-IN unifies four distinct web surfaces in a single React 18 + TypeScript + Vite + Supabase platform:

1. **Public Website (`/`)**: SEO-prerendered academy site with Charcoal & Ember design tokens, 9 training programmes, AI-powered Program Finder, online admissions, news, events, blogs, gallery, and competition listings.
2. **Student Portal (`/student`)**: Self-service dashboard with `GSAI-YY-NNN` logins, single-use 4-digit first-login PIN activation, belt/level progression tracking, fee history with private signed-URL receipts, competition registration, certificate downloads, and Web Push opt-in.
3. **Admin Dashboard (`/admin`)**: Full academy management across enrollments, student accounts, monthly fee registers & custom fee overrides, belt/level assessments & exam calendar, events, competitions, bilingual announcements, push notifications, and CMS access controls.
4. **Isolated Website CMS (`/cms`)**: Dedicated editor portal where authorized students manage assigned website sections (`blogs`, `news`, `gallery`, `testimonials`) inside session-isolated database boundaries without exposing student or fee records.

---

## Features

- **Public Academy Experience**: Prerendered static routes (`buildPublicPages.ts`), Netlify Edge SSR & JSON hydration for `/blog/:id`, `/event/:id`, and `/news/:id` (`netlify/edge-functions/academy-detail.ts`), dynamic `public/sitemap.xml`, `public/llms.txt`, and `/.well-known/ard.json` AI discovery catalog.
- **AI Program Finder (`/program-finder`)**: Validated age, interest, and experience recommendation flow backed by `supabase/functions/recommend-programs` using `@lovable.dev/ai-gateway` embeddings + structured JSON output and catalog parity testing against `src/constants/programsData.ts`.
- **Admissions & Onboarding**: Online `/enroll` workflow with 12-digit Aadhaar duplicate guardrails, atomic student account creation (`create-student-account`), `GSAI-YY-NNN` login reservation, single-use 4-digit first-login PINs (`admissions_private.login_pins`), and bilingual English/Hindi transactional emails via Resend.
- **Multi-Scope PWA & Push**: Independent web manifests (`manifest.webmanifest`, `manifest-admin.webmanifest`, `manifest-student.webmanifest`, `manifest-cms.webmanifest`), production service worker (`public/sw.js`) that excludes private portal shells from caching, and VAPID Web Push delivery (`save-push-subscription`, `send-push-notification`).
- **Realtime Workspace Sync**: Role-filtered Supabase Realtime subscriptions (`src/hooks/useRealtime.ts`) with debounced React Query invalidation and polling fallback.

---

## Documentation

Full technical and operational documentation lives in [`docs/`](docs/README.md):

| Guide                                                                    | What it covers                                                                                              |
| :----------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------- |
| [Documentation Index](docs/README.md)                                    | Overview of all repository guides and audiences                                                             |
| [Architecture Guide](docs/ARCHITECTURE.md)                               | Multi-portal isolation, Charcoal & Ember design tokens, SEO prerendering, Edge SSR, PWA, and Realtime       |
| [Development & Configuration](docs/DEVELOPMENT.md)                       | Prerequisites, local HTTPS (`mkcert`), complete env var reference, scripts, and conventions                 |
| [Database & Backend](docs/DATABASE_AND_BACKEND.md)                       | Schema domains, `cms_private` & `admissions_private`, RPCs, storage signed URLs, migrations, and rollbacks  |
| [Edge Functions & Integrations](docs/EDGE_FUNCTIONS_AND_INTEGRATIONS.md) | All 10 Supabase Edge Functions, CORS, JWT verification, Resend bilingual mailer, AI Gateway, and FormSubmit |
| [Portals & Operations](docs/PORTALS_AND_OPERATIONS.md)                   | Admissions lifecycle, Admin Dashboard modules, isolated CMS role assignments, and discipline progression    |
| [Testing & Deployment](docs/TESTING_AND_DEPLOYMENT.md)                   | 23 Vitest test files, PostgreSQL SQL integration tests, `dev` branch workflow, Netlify CSP & redirects      |
| [Open-Source Release Checklist](docs/OPEN_SOURCE_RELEASE.md)             | Licensing clearance, restricted branding review, and deployed security verification gates                   |

---

## Quick Start

**Requirements**: Node.js `>= 22.12.0`, npm `>= 10.9.0`, and an isolated development Supabase project.

```bash
git clone https://github.com/EllowDigital/GSAI-IN.git
cd GSAI-IN
git switch dev
npm ci
cp .env.example .env.local
```

Configure `.env.local` with your development Supabase project values (`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` or `VITE_SUPABASE_ANON_KEY`), then start the local HTTPS dev server (`https://localhost:8080`):

```bash
npm run dev
```

> [!CAUTION]
> Never connect a local setup or fork to the official academy production database. Always use synthetic student data and review database migrations before applying them to a new project. See [Database & Backend](docs/DATABASE_AND_BACKEND.md) before using `supabase/full_schema.sql`.

### Common Commands

| Script              | Purpose                                                                           |
| :------------------ | :-------------------------------------------------------------------------------- |
| `npm run dev`       | Start Vite dev server with local `mkcert` HTTPS on port `8080`                    |
| `npm run typecheck` | Run TypeScript checks across app and node configs                                 |
| `npm run lint`      | Run ESLint across the repository                                                  |
| `npm test`          | Run all 23 Vitest suites (`vitest run`)                                           |
| `npm run sitemap`   | Regenerate `public/sitemap.xml` from routes and public records                    |
| `npm run build`     | Clean `dist/`, typecheck, update sitemap, and run production build + prerendering |
| `npm run preview`   | Preview the `dist/` production build locally                                      |

---

## Architecture

- **Portal & Layout Separation**: Public pages nest under `src/components/public/PublicLayout.tsx`. Admin (`/admin`), CMS (`/cms`), and Student (`/student`) portals live outside it and instantiate separate Supabase clients via `src/services/supabase/portalClient.ts` (`gsai-admin-session`, `gsai-cms-session`, `gsai-student-session`) with isolated React Query caches.
- **Database Types**: Import types from `src/services/supabase/types.ts` and regenerate them after schema changes (`src/integrations/supabase/*` are compatibility exports only).
- **Project Layout**:
  - `src/pages/public/`: Public website routes and landing experience
  - `src/pages/admin/`: Administration dashboard (`dashboard/*`) and isolated `CmsPortal`
  - `src/pages/student/`: Student login, first-login password setup, and dashboard
  - `src/components/`: UI primitives (`ui/`), `public/`, `admin/`, `student/`, `home/`, `icons/`
  - `src/services/supabase/`: Portal clients, config validation, CMS/dashboard/account APIs
  - `src/seo/`: Route metadata, JSON-LD graph, HTML templates, and public brand normalization
  - `netlify/edge-functions/`: Dynamic `/blog/:id`, `/news/:id`, `/event/:id` metadata injection
  - `supabase/`: Ordered SQL `migrations/`, manual `rollback/` scripts, and Deno `functions/`
  - `__tests__/`: Edge/SEO/PWA/route Vitest tests and PostgreSQL `integration/*.sql` fixtures
  - `public/`: Static assets, icons, manifests, `sw.js`, `llms.txt`, `.well-known/`, and `_redirects`

---

## Security

This repository is publicly visible, while production security certification and storage hardening verification remain tracked in [roadmap.md](roadmap.md) and [docs/OPEN_SOURCE_RELEASE.md](docs/OPEN_SOURCE_RELEASE.md).

- Treat all `VITE_*` variables as public; `vite.config.ts` blocks production builds containing secret-like `VITE_*` variable names.
- Keep `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `STUDENT_PIN_PEPPER`, and `WEB_PUSH_PRIVATE_KEY` strictly in server-side Supabase secrets.
- Report vulnerabilities privately per [SECURITY.md](SECURITY.md). Never publish credentials, student records, Aadhaar numbers, private receipts, or production database exports.

---

## Contributing

Develop and open pull requests against **`dev`** (`main` is reserved for reviewed production releases). Please read [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before submitting changes.

---

## License

EllowDigital-authored source code and documentation are intended for release under the [MIT License](LICENSE), subject to rights confirmation described in [NOTICE.md](NOTICE.md). Official Ghatak Sports Academy India names, marks, affiliation badges, photography, and editorial materials retain their respective rights and are not covered by the MIT software license.

<div align="center">
<sub>Developed by <a href="https://github.com/EllowDigital">EllowDigital</a></sub>
</div>
