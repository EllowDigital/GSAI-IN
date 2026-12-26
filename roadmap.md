# Roadmap

## Public layout and academy members
- Unify all public routes under one Charcoal & Ember layout and consistent introductions.
- Move the founder profile off the homepage to `/members` and add discovery links.
- Verify public pages on desktop and phone, including detail and error views.
- Additional member profiles await the owner’s names, roles, biographies and photographs.

## Completed website refresh
- Refreshed the opening section with visible text, existing academy video, playback controls and photo fallback.
- Updated public page introductions, program browsing, admissions, gallery and updates using Charcoal & Ember; preserved navbar and business logic.
- Verified 20 public page paths at desktop and phone sizes, program search/comparison and video playback controls; 15 tests passed.

## AI program finder
- Added age, interests and experience form with AI Gateway recommendations and enrolment links.
- Deployed and checked a real recommendation; validated eligibility rules and desktop/mobile states.

## Completed homepage revamp
- Revamped all homepage sections and the footer; preserved navbar and hero.
- Replaced programme emoji with martial arts SVG icons on homepage, listings, details and comparison.
- Fixed disabled image transformation URLs; verified gallery, blog, event photos, gallery controls and FAQs at 1280px and 411px.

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
