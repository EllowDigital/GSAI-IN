# Security Policy — GSAI-IN

## Reporting a Security Issue

Please do **not** publish exploitable vulnerabilities, production credentials, or private personal data in a public issue or pull request.

Report security concerns privately to the project maintainer at **ellowdigitalindia@gmail.com** (also referenced in `public/.well-known/security.txt` for academy inquiries). Include:

- Affected component, route, database object, or Edge Function
- Potential impact and reproduction steps
- Suggested mitigation (if known)

Redact all credentials, personal information, student/guardian/fee data, Aadhaar numbers, and raw server logs from your report.

## Security Boundaries & Precautions

- **No secrets in repo or `VITE_*`**: Never commit passwords, API keys, service-role keys, database connection strings, production exports, or private logs. Treat client bundles and all `VITE_*` variables as public (`vite.config.ts` rejects secret-named `VITE_*` keys in production builds).
- **Server-side privilege enforcement**: Keep account provisioning, deletion, password resets, email dispatch, and Web Push delivery behind verified Supabase Edge Functions (`_shared/adminAuth.ts`, `_shared/requestAuth.ts`) and database RLS/private schemas (`cms_private`, `admissions_private`).
- **Isolated development environments**: Always use a separate Supabase development project and synthetic student records for testing.
- **Immediate secret rotation**: Revoke and rotate any exposed credential immediately; removing a value from a later commit does not erase it from Git history.
- **Licensing & assets**: Review [NOTICE.md](NOTICE.md) and third-party licenses before redistributing code or assets.

## Scope & Release Status

This policy covers code and documented configurations in this repository and does not authorize testing production systems or services without permission.

This public repository has outstanding security and storage review items tracked in [roadmap.md](roadmap.md) and [docs/OPEN_SOURCE_RELEASE.md](docs/OPEN_SOURCE_RELEASE.md). Perform security verification exclusively against authorized, isolated test environments.
