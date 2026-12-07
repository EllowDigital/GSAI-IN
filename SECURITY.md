# Security Policy — GSAI Platform

## Reporting a security issue

Please do not publish exploitable vulnerabilities, production credentials, or private data in a public issue.

Report security concerns privately to the project maintainer at **ellowdigitalindia@gmail.com**. Include the affected component, impact, reproduction steps, and suggested mitigation. Remove credentials, personal information, student, guardian and fee data, and unredacted logs from the report.

## Important precautions

- Never commit passwords, access tokens, private API keys, database connection strings, production exports, or private logs.
- Treat client-side bundles and `VITE_*` / `EXPO_PUBLIC_*` variables as public.
- Put privileged database, email, payment, deletion, and administrative operations behind a trusted server-side service.
- Use separate development credentials and synthetic test data.
- Revoke or rotate exposed credentials immediately. Deleting a value from the latest commit does not remove it from Git history.
- Review the applicable project agreement and third-party asset licenses before redistributing code or artifacts.

## Scope

This policy covers security concerns in this repository and its documented configuration. It does not authorize testing systems or services without permission.

## Release status

The public repository has outstanding security review requirements. See [roadmap](roadmap.md) and [release review](docs/OPEN_SOURCE_RELEASE.md). Use only authorized isolated environments for security testing. Report suspected exposure privately and rotate affected credentials; do not post raw evidence in a public issue.
