# Project conventions

- Always save changes, commit, and push to `dev` for GSAI-IN. Verify the current branch and push target before making changes. Never push or merge into `main` or deploy to production unless the user explicitly requests a production release.

- Keep reusable programme SVG icons in `src/components/icons`, looked up by programme slug, so public programme views share the same artwork.

- Keep AI program guidance in `supabase/functions/recommend-programs`, with fixed Gateway models and server-side validation; the public form sends only preferences, not arbitrary prompts.
- Keep the finder catalog aligned with `src/constants/programsData.ts` through its parity test, so AI recommends only the programs shown on the website.

- Keep shared editorial public-page introductions in `src/components/public`, using the existing Charcoal & Ember tokens so standalone public pages share one visual hierarchy.

- Nest public routes under `PublicLayout` with one navbar, main landmark and footer; keep admin and student portals outside it to isolate their designs.

- Serve public-site images and videos from `public/assets/` by plain path, never hosted asset pointers, and keep render sources in `media-source/`, so the app runs locally and on any host; keep each file under 10 MB.

- Keep student batch rules in `supabase/functions/_shared/batchTimings.ts`, re-exported by `src/utils/batchTimings.ts`, so the app and emails state the same timings; its parity test ties them to `programsData.ts`.
