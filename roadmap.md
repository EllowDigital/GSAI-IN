# Roadmap

## Current request
- Revamp the public homepage sections while preserving navbar and hero.
- Replace emoji programme icons with martial arts SVGs.
- Fix disabled image transformation URLs and check gallery, blog and event photos on desktop and mobile.

## Done
- Printable directory submission pack + press kit (`/mnt/documents/GSAI-Directory-Submission-Pack.pdf`)
- Verified `/enroll` already saves to `enrollment_requests` and notifies the academy via `send-enrollment-received-email`
- Publish to Lovable URL (custom domain DNS pending, user action)

## Open
- Fix 7 critical storage security findings (anon write on gallery/events/fees/blog-images/news-images buckets; unscoped certificates + progress-media writes; public insert on sensitive_data_audit)
- Admin content dashboard: Programs table + editor (currently hardcoded in `src/constants/programsData.ts`)
- Admin content dashboard: Competitions polish
- Admin content dashboard: student portal data editing
- Parent admissions portal: parent login, document upload, application + child progress tracking, linked from `/enroll`
- Google Business Profile claim (user action, NAP in the pack)

## Open-source readiness

- Confirm software licensing rights and third-party asset permissions.
- Complete the [release review](docs/OPEN_SOURCE_RELEASE.md) and verify the existing storage findings against deployed policies.
- Validate isolated setup, contribution workflow and automated checks.
