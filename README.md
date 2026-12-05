<div align="center">

# Ghatak Sports Academy India

**Academy website & digital administration platform**

A responsive platform for academy information, student workflows and administrative tools.

![React](https://img.shields.io/badge/React-2563EB?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square)
![Vite](https://img.shields.io/badge/Vite-475569?style=flat-square)
![Supabase](https://img.shields.io/badge/Supabase-0D9488?style=flat-square)
![Netlify](https://img.shields.io/badge/Netlify-64748B?style=flat-square)

[Overview](#overview) · [Quick start](#quick-start) · [Configuration](#configuration) · [Deployment](#deployment)

</div>

---

## Overview

- Student registration, profiles and belt progression
- Examination workflows and administrative dashboards
- Training, fitness and academy information
- Authentication and configured database-backed features

## Quick start

**Requirements:** Node.js 22.12+ · npm 10.9+ · development Supabase project.

```bash
git clone https://github.com/EllowDigital/GSAI-IN.git
cd GSAI-IN
git switch dev
npm ci
npm run dev
```

Open the local development URL printed in the terminal.

## Developer commands

| Command | Purpose |
| :--- | :--- |
| `npm run typecheck` | TypeScript validation |
| `npm run lint` | Lint source |
| `npm test` | Run tests |
| `npm run build` | Build for production |
| `npm run sitemap` | Generate sitemap |
| `npm run preview` | Preview build |

See [package.json](package.json) for all scripts and dependencies. Work on `dev` and open a pull request into `main`.

## Configuration

Copy `.env.example` to a local environment file and configure a separate development Supabase project. Treat all `VITE_*` values as public. Use only intended public/publishable Supabase keys with appropriate database policies; keep service-role keys, database passwords and email provider secrets (including `RESEND_API_KEY`) server-side. Require authentication and authorization for privileged operations. Use synthetic test data.

## Deployment

Netlify configuration is included. Verify build settings, environment variables, configured services and security policies before deploying. Confirm academy branding, certifications, affiliations and third-party assets with the rights holder.

## Contributing & license

Keep changes focused and include validation results. Follow [Contributing](CONTRIBUTING.md) and [Security](SECURITY.md); report vulnerabilities privately rather than exposing credentials or personal data.

See [LICENSE](LICENSE). Project-specific code, branding, copy and assets are not granted for open-source reuse unless expressly authorized by the rights holder. Third-party dependencies retain their own licenses.

---

<div align="center">
<sub>Developed by <a href="https://github.com/EllowDigital">EllowDigital</a> · <a href="https://github.com/EllowDigital/GSAI-IN/issues">Project issues</a></sub>
</div>
