# Open-Source Release Review

**Status: proposed MIT licensing for EllowDigital-authored code/documentation; rights clearance and deployed security verification remain outstanding.**

This checklist tracks the requirements referenced in [README.md](../README.md), [SECURITY.md](../SECURITY.md), and [roadmap.md](../roadmap.md) before certifying an open-source release or redistributing a branded build.

---

## 1. Rights, Branding & Privacy

- [ ] Confirm EllowDigital's licensing authority or obtain written authorization from Ghatak Sports Academy India covering all open-sourced code and documentation (see [NOTICE.md](../NOTICE.md)).
- [ ] Audit third-party dependencies, fonts, and library notices (`package.json`, `deno.lock`) for license compatibility with MIT.
- [ ] Exclude or replace restricted academy branding, affiliation marks (`public/assets/affiliations/*`), founder/student photographs (`public/assets/images/*`, `public/assets/hero/*`, `public/assets/training/*`), and editorial copy before redistributing a non-official build.
- [ ] Scan all Git branches, tags, history, and build outputs for accidentally committed credentials, API keys, or personal data (`gitleaks` or equivalent). Rotate any exposed credentials immediately.
- [ ] Verify no real student names, phone numbers, email addresses, Aadhaar numbers, fee records, or production database exports appear in fixtures, migrations, or docs.

## 2. Database, Storage & Access-Control Verification

- [ ] Audit every public and private storage bucket (`gallery`, `events`, `blog-images`, `news-images`, `fees`, `certificates`, `student-avatars`, `progress-media`) against live Supabase policies to ensure student media, receipts, and progress files cannot be enumerated anonymously (see migration `20261227050122`, `20261226190852`, `20261227050312`, and open items in [roadmap.md](../roadmap.md)).
- [ ] Confirm migration of any legacy public student object links to private bucket delivery with short-lived signed URLs.
- [ ] Review legacy student credentials, password strength rules, OTP expiry, and legacy encryption keys (`encrypt_sensitive_data` / `decrypt_sensitive_data`) with the academy owner after verifying backups and recovery procedures.
- [ ] Run `__tests__/integration/student_cms_access.sql`, `__tests__/integration/enrollment_workflow.sql`, and `__tests__/integration/admin_workflows.sql` against an isolated disposable PostgreSQL / Supabase test project.
- [ ] Verify every Supabase Edge Function (`supabase/functions/*`) with unauthenticated, student-role, CMS-editor-session, and admin-role callers to confirm JWT verification, role enforcement, and origin checks.
- [ ] Confirm `VITE_*` variables contain no privileged secrets (enforced at build time by `vite.config.ts`).

## 3. Publication & Clean-Room Setup

- [ ] Validate clean-room setup on a brand-new Supabase project: `npm ci`, `.env.local` from `.env.example`, schema migration review (do not blindly run `supabase/full_schema.sql` in production without review), Edge Function deployment, and `npm run build`.
- [ ] Confirm all automated checks pass: `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
- [ ] Confirm the `LICENSE` and `NOTICE.md` scope match GitHub's detected license before tagging or merging a public release candidate to `main`.

> [!NOTE]
> Completing items in this document helps prepare a clean release candidate, but this checklist itself is not an external security certification or penetration-test report.
