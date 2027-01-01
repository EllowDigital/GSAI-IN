# Database & Backend Architecture

GSAI-IN runs on Supabase PostgreSQL with Row-Level Security (RLS), private schemas (`cms_private`, `admissions_private`), `SECURITY DEFINER` / `SECURITY INVOKER` RPCs, Storage buckets, and Realtime publications.

---

## 1. Schema Domains (`public`, `cms_private`, `admissions_private`)

### Public Schema Tables & Views (`src/services/supabase/types.ts`)

| Domain                        | Tables / Views                                                                                                                                                          | Purpose                                                                                                                                                                                 |
| :---------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Admissions & Students**     | `enrollment_requests`, `students`, `students_masked`, `student_programs`, `student_portal_accounts`, `vw_duplicate_active_enrollment_aadhar`, `enrollment_email_events` | Online applications, 12-digit Aadhaar deduplication & guardrails, roster profiles, multi-program enrollments, linked `GSAI-YY-NNN` portal logins, and idempotent enrollment email logs. |
| **Fees & Billing**            | `fees`, `student_program_fee_overrides`                                                                                                                                 | Monthly fee records (`student_id, month, year, program_name` with `citext` case-insensitive uniqueness), receipt file paths, and per-student/program fee overrides.                     |
| **Progression & Disciplines** | `disciplines`, `belt_levels`, `discipline_levels`, `student_progress`, `student_discipline_progress`, `promotion_history`, `belt_exam_notifications`                    | Belt-based and level-based disciplines, promotion tracking, exam notifications, and evidence uploads.                                                                                   |
| **Events & Competitions**     | `events`, `competitions`, `competition_registrations`, `competition_certificates`, `coaches`                                                                            | Academy calendar events (including belt test schedules stored in `events`), tournament entries, student registrations, downloadable certificates, and coaching records.                 |
| **Website Content (CMS)**     | `blogs`, `news`, `gallery_images`, `program_testimonials`, `programs`, `announcements`                                                                                  | Public articles, announcements, gallery items, and testimonials.                                                                                                                        |
| **Notifications & Settings**  | `academy_settings`, `push_subscriptions`, `push_notification_delivery_logs`, `announcement_delivery_logs`                                                               | Shared admin UI preferences (such as default fee chart period), Web Push endpoints, and bulk delivery logs.                                                                             |
| **Security & Auditing**       | `admin_users`, `user_roles`, `audit_logs`, `sensitive_data_audit`                                                                                                       | Role enum `app_role` (`admin`, `instructor`, `staff`, `student`), legacy admin compatibility list, activity logs, and sensitive access audits.                                          |

### Private Schemas (Not Exposed Directly via PostgREST)

- **`cms_private`** (migrations `20261226184258`, `20261226190229`, `20261227112631`):
  - `cms_private.roles`, `cms_private.assignments`, `cms_private.memberships`: Granular CMS role & permission storage restricted to `(blogs|news|gallery|testimonials).(read|create|update|delete)` with mandatory `.read` prerequisite.
  - `cms_private.editor_sessions`: Maps active `/cms/login` Auth `session_id` + `user_id` pairs so CMS privileges apply **only** inside an explicit CMS workspace session and never leak into `/student/login` sessions (and vice versa, via restrictive `separate_editor_session` policies on student/fee/progression tables).
- **`admissions_private`** (migrations `20261227112631`, `20261227164551`):
  - `admissions_private.login_YY` sequences (e.g., `login_27`): Advisory-locked per-year sequences for compact `GSAI-YY-NNN` student IDs (`reserve_student_login`).
  - `admissions_private.login_pins`: Stores HMAC-SHA256 digests (`pin_tag` + `digest`), 15-minute expiry, 60-second issuance cooldown, 2-second retry pacing, and 5-attempt lockout for 4-digit single-use first-login PINs.
  - Trigger helpers `admissions_private.check_contacts()` (contact validation/normalization on `enrollment_requests`) and `admissions_private.protect_student_login()` (immutability of `student_portal_accounts.login_id`).

---

## 2. Key RPCs & Security Boundaries

| Function                                                                                                | Caller privilege                         | Responsibility                                                                                                                                                               |
| :------------------------------------------------------------------------------------------------------ | :--------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `admin_dashboard_summary()`                                                                             | `authenticated` (admin checked)          | Returns aggregated `programs` counts and monthly `fees` sums under caller RLS (`20261222140510`).                                                                            |
| `admin_queue_counts()`                                                                                  | `authenticated` (admin checked)          | Batched counts of `pending_enrollments` and `unpaid_fees` (`20261227045702`).                                                                                                |
| `admin_content_counts()`                                                                                | `authenticated` (admin checked)          | Batched counts of `blogs`, `news`, `events`, `gallery`, and active `announcements` (`20261227045702`).                                                                       |
| `cms_my_access()` / `cms_open_workspace()`                                                              | `authenticated`                          | Resolves current CMS permissions; `cms_open_workspace()` registers the current session in `cms_private.editor_sessions` when opened from `/cms`.                             |
| `cms_list_roles()`, `cms_find_users()`, `cms_save_role()`, `cms_delete_role()`, `cms_set_user_access()` | `authenticated` (admin checked)          | Admin role/user CMS permission management (`cms_set_user_access` strictly requires a linked student portal account and rejects non-student roles or self-grants).            |
| `cms_notice_recipients(p_user, p_role)`                                                                 | `service_role` only                      | Resolves CMS role/user notice recipients for Edge email notifications (`20261227112631`).                                                                                    |
| `reserve_student_login(p_join_date)`                                                                    | `service_role` only                      | Generates unique `GSAI-YY-NNN` login IDs (`20261227164551`).                                                                                                                 |
| `link_student_login(...)`                                                                               | `service_role` only                      | Atomically creates `students` (if approving an enrollment), updates `enrollment_requests`, inserts `student_portal_accounts`, and assigns `student` role (`20261227164551`). |
| `issue_student_pin(...)` / `consume_student_pin(...)`                                                   | `service_role` only                      | Issues and atomically invalidates/verifies single-use 4-digit PINs (`20261227164551`).                                                                                       |
| `clear_delivery_logs(p_scope)` / `clear_cms_logs()` / `cms_log_counts()`                                | `authenticated` (admin checked)          | Clears or counts disposable `push_notification_delivery_logs`, `announcement_delivery_logs`, and `audit_logs` (`20261222140505`, `20261222140711`).                          |
| `clean_stale_push_subscriptions(...)` / `increment_push_failures(...)`                                  | Admin (`authenticated`) / `service_role` | Marks expired or repeatedly failing push subscriptions inactive (`20260409143000`).                                                                                          |
| `clean_duplicate_active_enrollment_aadhar(...)`                                                         | `authenticated` (admin checked)          | Rejects duplicate active Aadhaar requests while keeping the chosen record (`20260409124500`).                                                                                |

### Student Profile Update Guardrail

Trigger `guard_student_profile_update()` (`20261222140711`) prevents non-admin callers on `public.students` from modifying any column other than `name`, `parent_name`, `parent_contact`, and `profile_image_url`.

---

## 3. Storage Buckets & Media Access

| Bucket                                 | Access model                                                                  | Notes                                                                                                                                                                                                                               |
| :------------------------------------- | :---------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `events`, `blog-images`, `news-images` | Public read; admin/CMS write                                                  | CMS editors can insert timestamped images under constrained paths (`cms_upload_images` policy in `20261226184258`).                                                                                                                 |
| `gallery`                              | Public read excluding `students/%` prefix (`20261227050122`); admin/CMS write | `students/%` legacy paths require `is_academy_admin()`.                                                                                                                                                                             |
| `fees`                                 | **Private** (`20261226190852`)                                                | Accessed via short-lived `createSignedUrl` (`FeeReceiptLink.tsx` uses 60s signed download; `FeeReceiptUploader.tsx` uses 1800s preview). Student read policy `student_read_linked_receipt` verifies ownership outside CMS sessions. |
| `certificates`                         | Protected                                                                     | Student download policy `student_read_linked_certificate` (`20261227050312`) limits signed URL creation to certificates linked to the signed-in student outside CMS sessions.                                                       |
| `student-avatars`, `progress-media`    | Protected                                                                     | Students can insert their own avatars under `<student_id>/<timestamp>.(jpg                                                                                                                                                          | png | webp)` (`20261226190229`). |

> [!TIP]
> On-the-fly image transforms (`/storage/v1/render/image/public/*`) are **disabled by default** in `src/utils/supabaseImage.ts` unless `VITE_SUPABASE_IMAGE_TRANSFORMS=true`, preventing 403 broken images on Supabase plans without image transformations.

---

## 4. Migrations, Rollbacks & Type Generation

### Migration Workflow

- **Incremental migrations**: `supabase/migrations/` contains all ordered SQL migrations (`20250614...` through `20261227164551`).
- **Consolidated snapshot caution**: `supabase/full_schema.sql` is a historical snapshot generated on `2026-04-09`. Do **not** blindly run it on production or assume it includes migrations from late 2026 (`20260906*` – `20261227*`); always apply ordered migrations or review every statement first.
- **Deploy order**: Always apply database migrations **before** deploying frontend changes that depend on new RPCs (e.g., `admin_queue_counts` and `admin_content_counts` in `20261227045702`, or `admin_dashboard_summary` in `20261222140510`, although `dashboard.ts` includes a fallback if `admin_dashboard_summary` returns `PGRST202`/`42883`).

### Manual Rollback Scripts (`supabase/rollback/`)

Six late-2026 hardening migrations (`20261227045506` through `20261227164551`) have matching **manual recovery scripts** in `supabase/rollback/`:

1. Restore and deploy the compatible frontend/Edge Function code **first**.
2. Check for downstream migrations or dependencies before executing any rollback file.
3. Run the corresponding `supabase/rollback/*.sql` files in **reverse timestamp order** only in an emergency recovery window.

### Regenerating Database Types

After schema or RPC changes on your Supabase project, regenerate `src/services/supabase/types.ts` and format it:

```bash
npx supabase gen types typescript --project-id <your-dev-project-id> --schema public > src/services/supabase/types.ts
npm run format
```

> [!NOTE]
> `src/integrations/supabase/types.ts` is kept as a compatibility export; import types from `@/services/supabase/types`.
