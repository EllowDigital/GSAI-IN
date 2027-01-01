# GSAI-IN Documentation

Welcome to the documentation for **Ghatak Sports Academy India (GSAI-IN)** — the full-stack web platform developed by [EllowDigital](https://github.com/EllowDigital) for academy information, admissions, student self-service, isolated website publishing, and operations management.

## Documentation index

| Document                                                            | Audience                        | Contents                                                                                                                                                                                   |
| :------------------------------------------------------------------ | :------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Architecture Guide](ARCHITECTURE.md)                               | Contributors & engineers        | Multi-portal isolation, Charcoal & Ember public design system, build-time SEO prerendering, Netlify Edge detail SSR, AI discovery (`llms.txt` / ARD), PWA manifests, and Realtime caching. |
| [Development & Configuration](DEVELOPMENT.md)                       | Contributors                    | Prerequisites, local HTTPS setup (`mkcert`), complete frontend & backend environment variable reference, npm scripts, and code quality conventions.                                        |
| [Database & Backend](DATABASE_AND_BACKEND.md)                       | Backend engineers & DBAs        | PostgreSQL schema domains, private schemas (`cms_private`, `admissions_private`), RLS & RPC inventory, storage buckets & signed downloads, migrations, and manual rollbacks.               |
| [Edge Functions & Integrations](EDGE_FUNCTIONS_AND_INTEGRATIONS.md) | Full-stack engineers            | All 10 Supabase Edge Functions, JWT/role auth, CORS allowlisting, AI Program Finder (`@lovable.dev/ai-gateway`), bilingual Resend mailers, Web Push, and external services.                |
| [Portals & Operations](PORTALS_AND_OPERATIONS.md)                   | Academy admins & maintainers    | End-to-end admission & student onboarding (`GSAI-YY-NNN` + 4-digit PIN), Admin Dashboard modules, isolated CMS role assignments, and discipline progression setup.                         |
| [Testing & Deployment](TESTING_AND_DEPLOYMENT.md)                   | Contributors & release managers | All 23 Vitest test suites, PostgreSQL integration SQL fixtures, `dev`-first branching workflow, Netlify deployment, CSP headers, and release ordering.                                     |
| [Open-Source Release Checklist](OPEN_SOURCE_RELEASE.md)             | Maintainers                     | Rights, third-party asset clearance, security verification, and publication gates required before public certification or redistribution.                                                  |

## Repository root references

- [Project README](../README.md) — Quick overview, setup, and repository map.
- [Roadmap](../roadmap.md) — Completed milestones and active engineering/operational priorities.
- [Contributing Guide](../CONTRIBUTING.md) — Branching (`dev`), validation checks, and PR rules.
- [Security Policy](../SECURITY.md) — Vulnerability disclosure contact and secret-handling rules.
- [Code of Conduct](../CODE_OF_CONDUCT.md) — Community participation standards.
- [Notice & Licensing Scope](../NOTICE.md) and [MIT License](../LICENSE) — Source license vs. restricted academy branding and media.
- [Public Assets Guide](../public/README.md) — Layout of static assets, icons, manifests, and crawler files in `public/`.
- [Agent Conventions](../AGENTS.md) — Repository conventions enforced across code and AI-assisted changes.
