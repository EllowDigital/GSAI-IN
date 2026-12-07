# Open-source release review

**Status: proposed licensing; rights and security verification outstanding.**

## Rights and privacy

- [ ] Confirm EllowDigital's licensing rights or obtain written authorization from Ghatak Sports Academy India for affected code and documentation.
- [ ] Review existing agreements, contributor rights, third-party dependencies and asset licenses.
- [ ] Replace or separately license restricted photographs, affiliation marks, logos and academy content intended for redistribution.
- [ ] Scan all branches, tags, history, releases and artifacts for credentials and personal data. Rotate exposed credentials and review access logs.
- [ ] Review schema bootstrap statements for deployment-specific administrator identities, and use synthetic records in development.

## Security

- [ ] Verify the existing storage and sensitive-data audit findings in the roadmap against the latest migrations and deployed database; remediate any remaining unauthorized writes.
- [ ] Review row-level security for student, fee, enrollment and administration records.
- [ ] Verify each Edge Function's authentication, roles and ownership checks with unauthenticated, student and administrator test accounts.
- [ ] Verify storage buckets, private media, signed URL lifetimes and access controls.
- [ ] Review analytics, privacy disclosures, exports and notification data for student privacy.
- [ ] Use a separate Supabase project and test data; never use production keys for CI.

## Publication

- [ ] Verify typecheck, lint, tests, build and isolated backend setup.
- [ ] Confirm the license scope and notice, remove rights or security blockers, and approve the exact release candidate.
- [ ] Merge reviewed changes to main and verify GitHub identifies the intended license.

This checklist is not a certification or evidence that a security audit has been completed.
