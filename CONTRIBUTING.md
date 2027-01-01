# Contributing to GSAI-IN

Contributions to software, accessibility, testing, and documentation are welcome.

## Workflow

1. Search existing issues and discuss substantial changes before starting.
2. Fork the repository and create a focused branch from **`dev`**.
3. Install dependencies with `npm ci` and configure `.env.local` against an isolated **development** Supabase project using synthetic test records.
4. Review the relevant guides in [`docs/`](docs/README.md) — especially [Architecture](docs/ARCHITECTURE.md), [Development](docs/DEVELOPMENT.md), and [Testing & Deployment](docs/TESTING_AND_DEPLOYMENT.md).
5. Run all required checks before opening your pull request:
   - `npm run typecheck`
   - `npm run lint`
   - `npm test`
   - `npm run build`
6. Open a pull request targeting **`dev`**, clearly describe your changes, and disclose any checks you could not run.

## Boundaries & Standards

- Maintainers promote reviewed changes from `dev` to `main`; never target `main` directly unless explicitly requested for a release.
- Submit only materials you have the right to contribute, preserve existing notices, and do not modify official academy branding or restricted assets without approval (see [NOTICE.md](NOTICE.md)).
- Keep reusable programme SVG icons in `src/components/icons/`, keep `src/constants/programsData.ts` in parity with `supabase/functions/_shared/programCatalog.ts`, and keep standalone public pages under `PublicLayout`.
- Never commit credentials, `.env*` secrets, student records, Aadhaar numbers, private images, or production exports.
- Report security vulnerabilities privately via [SECURITY.md](SECURITY.md).
