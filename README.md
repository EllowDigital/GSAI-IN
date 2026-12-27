<div align="center">

# GSAI-IN

**Sports academy management and digital administration**

A full-stack platform for academy websites, student portals and administrative workflows.

[![Website](https://img.shields.io/badge/Website-GSAI-2563EB?style=for-the-badge)](https://ghataksportsacademy.com/)

![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square)

[Features](#features) · [Development](#development) · [Architecture](#architecture) · [Security](#security) · [Contributing](#contributing)

</div>

## Overview

GSAI-IN brings academy information, enrollment, student self-service and administration together in a single web platform. It is developed by EllowDigital for Ghatak Sports Academy India, with potential for reuse by other sports and martial arts institutions.

## Features

- Public academy website, training information, news, events and blogs.
- Student enrollment, profiles, progression and belt examination workflows.
- Administrative dashboards, fee records, announcements and competition management.
- Student portal, notifications and configured email services.
- Supabase authentication, PostgreSQL migrations and Edge Functions.

## Development

Requirements: Node.js 22.12 or later, npm 10.9 or later, and a separate development Supabase project.

```bash
git clone https://github.com/EllowDigital/GSAI-IN.git
cd GSAI-IN
git switch dev
npm ci
```

Copy `.env.example` to `.env.local`, configure your own development project, and run:

```bash
npm run dev
```

Do not connect a fork to the official academy's production database. Use synthetic student records. Review migrations and any seed or bootstrap statements before applying them to a new project; do not use the historical consolidated schema as a production-ready bootstrap without review.

- `npm run typecheck`: TypeScript validation
- `npm run lint`: ESLint
- `npm test`: Vitest
- `npm run build`: production build and sitemap
- `npm run preview`: preview the local build

## Architecture

Public pages share `PublicLayout`. Admin, CMS and student routes use separate authentication and query caches. Each portal uses the shared factory in `src/services/supabase/portalClient.ts`. Import database types from `src/services/supabase/types.ts` and regenerate them after schema changes. The older integration paths are compatibility exports.

The public build requires `VITE_SUPABASE_URL` and either `VITE_SUPABASE_PUBLISHABLE_KEY` or `VITE_SUPABASE_ANON_KEY`. If supplied, `VITE_SUPABASE_PROJECT_ID` must match the hosted URL. Keep privileged credentials in the server environment. Sitemap generation uses anonymous read permissions and retains the last generated file on a connection failure. Run `npm run sitemap` again with connectivity before releasing new pages.

- `src/pages/public/`: public website
- `src/pages/admin/`: administration
- `src/pages/student/`: student portal
- `src/components/`: reusable interface components
- `src/services/` and `src/integrations/`: service and database integration
- `supabase/migrations/`: database changes
- `supabase/functions/`: server-side functions
- `public/`: static assets and metadata

Netlify configuration is included. Configure your own branding, domains, storage, policies, and server-side environment before deploying a fork.

## Portal operations

Administrators assign publishing permissions under **Managers**. Editors sign in at `/cms/login`. Regular student sessions at `/student/login` do not activate publishing permissions. New accounts receive a unique temporary password by default. Share it privately and have the student complete password setup before opening the dashboard. Use the reset action for an existing linked student. A conflicting login ID cannot be reassigned by account creation.

Admin Realtime subscriptions live in `src/hooks/useRealtime.ts`. When adding a source, check publication membership, row-level access and the affected query keys. The dashboard needs the queue and content count functions in migration `20261227045702`. Deploy database changes before the frontend. For reversal, restore the compatible client first, check for later dependencies and review the corresponding files in `supabase/rollback` in reverse version order. Those files are manual recovery scripts.

Run `__tests__/integration/student_cms_access.sql` with a synthetic admin and an active student test session in an isolated project. It rolls back its fixtures. The separate `admin_workflows.sql` test creates roles and requires an empty disposable PostgreSQL database. Vitest mocks the service client for account operations and sends no email or push notifications.

## Security

This code is publicly visible; production security has not been certified. The [roadmap](roadmap.md) records outstanding storage and access-control findings. Treat all `VITE_*` variables as public; keep service-role keys, passwords and email secrets server-side. Verify database row-level security, storage authorization and Edge Function access controls against an isolated test project.

See [SECURITY.md](SECURITY.md) and [release checklist](docs/OPEN_SOURCE_RELEASE.md). Never publish student records, photographs without permission, credentials, or production exports.

## Contributing

Use `dev` for development and reviewed pull requests; `main` is the stable deployment branch. See [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) and [roadmap](roadmap.md).

## License

EllowDigital-owned source code and documentation are intended for release under the [MIT License](LICENSE), subject to confirmation of the applicable rights. Third-party materials and official academy branding retain their respective rights. See [NOTICE.md](NOTICE.md) for scope and release review requirements. The software license does not grant access to the academy's infrastructure or private data.

<div align="center">
<sub>Developed by <a href="https://github.com/EllowDigital">EllowDigital</a></sub>
</div>
