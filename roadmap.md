# Roadmap

## Offline admission

- Added the academy's own two-page A4 application, with local generation source and download / open-to-print links on the admission page.
- Verified both PDF pages visually with no clipping or overlap; downloads, PDF contents and open-to-print links passed at 320, 390, 768 and 1280px. Existing admission test passed.

## Completed Milestones

### Public Layout, Navigation & Academy Members

- Unified all public routes under `PublicLayout` (Charcoal & Ember design tokens) and shared `PublicPageIntro` headers (`src/components/public/`).
- Separated academy leadership onto `/members` (`src/pages/public/MembersPage.tsx`) with cross-links to `/coaches` and navigation discovery.
- Verified 20+ public routes across desktop and mobile viewports, including detail and error boundaries.
- Additional member profiles await the academy owner's confirmed names, roles, biographies, and photographs.

### Homepage & Visual Refresh

- Refined the academy-life gallery invitation and animated academy preloader; verified five screen sizes and reduced-motion behaviour.
- Deferred distant story and film chapters until near the viewport, reducing initial rendered content without preloading videos.

- Refreshed hero presentation with video playback controls and responsive WebP image fallbacks (`src/components/home/HeroSection.tsx`).
- Replaced programme emoji with custom slug-indexed martial arts SVG icons (`src/components/icons/ProgramIcons.tsx`) across homepage, programme listings, detail views, and comparison drawers.
- Disabled unconfigured Supabase `/render/image` transformation URLs by default (`VITE_SUPABASE_IMAGE_TRANSFORMS`) to prevent 403 broken images.

### SEO Prerendering, Dynamic Edge SSR & AI Discovery

- Added build-time HTML prerendering for static and programme pages (`buildPublicPages.ts`, `src/seo/*`) and Netlify Edge SSR/hydration (`netlify/edge-functions/academy-detail.ts`) for `/blog/:id`, `/event/:id`, and `/news/:id`.
- Added AI discovery artifacts (`public/llms.txt`, `public/.well-known/ard.json`, and `/.well-known/ai-catalog.json` route).

### AI Program Finder & Admissions Reliability

- Added `/program-finder` backed by `supabase/functions/recommend-programs` (`@lovable.dev/ai-gateway` embeddings + structured JSON recommendations) with age/experience eligibility rules and catalog parity tests (`src/utils/programFinderRules.test.ts`).
- Hardened `/enroll` submissions (`enrollment_requests` Aadhaar guardrails, contact validation, idempotent Resend emails) and atomic student portal onboarding (`GSAI-YY-NNN` IDs + single-use 4-digit first-login PINs).

### Isolated CMS & Portal Security

- Separated `/admin`, `/cms`, and `/student` sessions (`portalClient.ts`, `cms_private.editor_sessions`), locked down private `fees` receipts and `certificates` behind signed URLs, and added SQL integration fixtures in `__tests__/integration/`.

---

### Hero Pose Visuals

- Added three theme-matched AI martial-arts poses to the six-second slideshow with responsive compressed images and verified framing across five widths.
- Added the approved silent six-second motion background as an optional mode (358 KB), with pause, image fallback and reduced-motion support.

### Motion-Graphics Explainer

- Rendered the approved 30-second narrated explainer and placed it after the short film on the homepage and before the forms on the program finder and enrolment pages.

## Active & Planned Work

### Homepage fitting and controls

- Complete: academy explainer has consistent side spacing, compact phone typography and an uncropped video; verified at eight widths (320–1785px) and play/pause checked on a phone.
- Complete: one top-right icon-only pause/resume control, headline retained, automatic rotation continues on hover; full homepage checked at seven widths (320–2560px), with 13 related tests passing.
- Complete: full white-and-ember headline retained with compact tablet/phone typography and a shorter artwork area; verified at eight widths (320–2560px), with 13 related tests passing.

### Whole-site review

- Complete: all 24 public pages pass the fit check at 320, 390, 768 and 1280px, no missing media; smallest labels raised to 12px on phones.

### Walking Presenter Explainers

Separate walk-and-talk videos, made one at a time with the owner's approval of each plan before filming.

- "Your first class": complete; placed in the homepage "Your first step" section, verified at seven widths (320–1920px). Owner feedback on voice and look still welcome.
- "Best start for beginners": complete; filmed at 720p (24s) and placed above the list on the programs page. Owner feedback still welcome.
- "When children can start": complete; filmed at 720p (21s) and placed at the top of the FAQ page. Owner feedback still welcome.
- "How to enrol": complete; 24s, scenes 2 and 3 show the real admission form with her voice, placed on the admission page. Owner feedback still welcome.
- Complete: admission form accepts age 4 (owner confirmed Taekwondo starts at 4).

### Security & Storage Hardening

- Audit legacy public object links for student photos, certificates, and progress media; complete migration to private delivery with signed URLs, compatibility verification, and rollback procedures.
- Review legacy student credentials, password policies, OTP expiry, and legacy encryption keys (`encrypt_sensitive_data` / `decrypt_sensitive_data`) with the academy owner after verifying backups and recovery steps.

### Admin Content & Portal Enhancements

- **Programs table & editor**: Migrate programme catalog management from hardcoded `src/constants/programsData.ts` (keeping finder parity intact) into a managed admin workflow.
- **Competitions polish**: Expand competition registration, results publishing, and certificate workflows.
- **Student portal data editing**: Expand admin editing controls for student portal records.

### Parent Admissions Portal

- Parent login, document upload, and child application/progress tracking linked from `/enroll`.

### Business Operations

- Google Business Profile claim & NAP verification (owner action).

### Open-Source Readiness

- Confirm MIT software licensing rights and third-party asset permissions ([NOTICE.md](NOTICE.md)).
- Complete the [Open-Source Release Checklist](docs/OPEN_SOURCE_RELEASE.md) and verify storage findings against deployed policies.
- Validate isolated setup, contribution workflow, and automated test checks across clean environments (see [docs/TESTING_AND_DEPLOYMENT.md](docs/TESTING_AND_DEPLOYMENT.md)).

### Student portal

- Complete: dark student theme with animated artwork on the welcome, login, password setup and dashboard screens. Not yet seen with a real signed-in student record (fee rows, profile card, certificates).

### Batch timings

- Complete: admins set a batch (morning, evening or both) per programme in the student form; the student list and the student dashboard show it.
- Complete: personal batch email to the family when an admin sets or changes a batch (tick box in the student form).
- Complete: "Announce batch timings" button on the Students page sends one notice to every family. Not yet sent; the owner sends it once.
- Not checked with a real admin sign-in or a real delivered email.

### Whole-site check

- Complete: 27 pages opened on phone and desktop from a built copy with no errors, failed requests or sideways scrolling; review found two batch-feature issues, both fixed.
- Open (owner decision): database advisor notes about duplicate access rules and sign-in settings (password leak protection, code expiry).

## Batch manager
- [x] Admin Batches page: academy batches for all programmes or one, with age range, days and times
- [x] Student form: choose a website batch, an academy batch, or type a custom timing per programme
- [x] Student portal, student list, programme pages and the family email show the chosen timing

## Security scan fixes (2 Jan 2027)

- [x] Selected scan findings fixed: activity log reads, inactive disciplines, push sign-ups, competition sign-up time, delivery history, instructor progress edits, enrolment reopening and dates, staff notice once per application, announcement and fee email recipients, admin password reset now a one-time PIN, random temporary passwords, 60-second certificate links, safe CSV export, promotion replay.
