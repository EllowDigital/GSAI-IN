# Portals & Academy Operations

GSAI-IN provides three authenticated portals isolated from the public website: **Admin Dashboard** (`/admin`), **Website CMS Portal** (`/cms`), and **Student Portal** (`/student`).

---

## 1. Admissions & Student Account Lifecycle

### Step 1: Public Enrollment (`/enroll`)

1. Applicants (or parents) fill out the 3-step form in `src/pages/public/EnrollPage.tsx`, validated by `enrollSchema` (`src/utils/enrollment.ts`):
   - **Student details**: Name (`2–120` chars), age (`1–100`), gender.
   - **Identity & contacts**: 12-digit Aadhaar number, parent name, and **at least one valid 10-digit Indian mobile (`^[6-9]\d{9}$`) and one valid email address** (rejecting `@student.gsai.app` internal addresses).
   - **Programme**: Selected from active disciplines.
2. Database trigger `enforce_enrollment_aadhar_guardrails()` and unique partial index `idx_enrollment_unique_aadhar_active` block duplicate `pending`, `contacted`, or `approved` applications for the same Aadhaar while allowing re-submission if previously `rejected`.
3. Upon insert, the client invokes `send-enrollment-received-email` to notify `ACADEMY_CONTACT_EMAIL` / `ADMIN_CC_EMAIL`.

### Step 2: Admin Review & Approval (`/admin/dashboard/enrollments`)

Administrators can:

- Filter by status (`pending`, `contacted`, `approved`, `rejected`) and copy/share WhatsApp follow-up templates (`src/utils/enrollmentMessages.ts`, `src/utils/whatsapp.ts`).
- Mark as **Contacted** or **Rejected** and trigger `send-email` (`kind: 'enrollment'`), guarded against duplicate sends by `enrollment_email_events`.
- **Approve & Provision Login**: Invokes `create-student-account`:
  - Allocates a permanent sequential yearly ID (`GSAI-YY-NNN`, e.g., `GSAI-27-001`, via `reserve_student_login`).
  - Creates a Supabase Auth user with email `<login_id>@student.gsai.app`, `app_metadata.gsai_setup = true`, and `app_metadata.gsai_pin = true`.
  - Generates a **single-use 4-digit first-login PIN** (`issuePin`) paired with the year's temporary password (`GSAI-STUDENT-YYYY`) — valid for **15 minutes** and up to **5 attempts**.
  - Atomically links the `students` row, `enrollment_requests` (`status = 'approved'`, `linked_student_id`), `student_portal_accounts`, and `user_roles` (`student`).
  - Displays credentials once in `CreatedLoginDetails` (for private sharing if needed) and emails the welcome letter.

### Step 3: Student First Login & Password Setup (`/student/login` → `/student/set-password`)

1. The student enters their Student ID (`GSAI-YY-NNN`), temporary password (`GSAI-STUDENT-YYYY`), and 4-digit PIN (or legacy 24-hex activation code for pre-PIN accounts).
2. `StudentAuthProvider.signIn` calls `reset-student-password` (`action: 'verify-pin'`), which atomically consumes the PIN and returns a short-lived session.
3. Because `app_metadata.gsai_setup` is `true`, `StudentAuthProvider` locks navigation to `/student/set-password`.
4. The student sets a strong password (`>= 8` chars, upper + lower + digit + symbol, `<= 72` bytes, not starting with `GSAI-STUDENT-YYYY`). `reset-student-password` (`action: 'complete-setup'`) updates the password, clears `gsai_setup` and `gsai_pin`, and unlocks `/student/dashboard`.

### PIN Expiration / Reset

- If a 4-digit PIN expires or locks out after 5 bad tries, an admin can use **Reissue PIN** (`reissueStudentPin` in `src/services/supabase/studentAccounts.ts`, subject to a 60s per-account cooldown) while setup is still pending.
- For students who already completed setup, admins use **Reset Password** (`reset-student-password`).

---

## 2. Admin Dashboard (`/admin`)

Signed-in administrators (verified via `cms_my_access()` returning `is_admin: true` against `user_roles` / `admin_users`) get access to 16 routes organized in `src/pages/admin/navigation.ts`:

| Group          | Route (`/admin/dashboard/...`)                      | Capabilities                                                                                                                                                                                                             |
| :------------- | :-------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Overview**   | _(index)_                                           | `DashboardHome`: enrollment/fee KPIs, 12-month collection chart (configurable 3/6/12-month default via `academy_settings`), content counts, recent activity, quick shortcuts.                                            |
| **Academy**    | `enrollments`                                       | Review, contact, approve (with atomic portal provisioning), reject, delete, and clean duplicate Aadhaar requests.                                                                                                        |
|                | `students`                                          | Roster management, student multi-program assignments, portal account status & provisioning (`?tab=portal`), password resets / PIN reissues.                                                                              |
|                | `fees`                                              | Monthly fee register (`?tab=records`), analytics (`?tab=stats`), payment history & CSV export (`?tab=history`), per-program & per-student fee overrides (`?tab=settings`), private receipt uploads, and email reminders. |
|                | `progression`                                       | `Assessments` board (belt/level evaluations, stripe tracker, promotion history, evidence uploads) and `Belt exams` calendar (`?tab=calendar`).                                                                           |
|                | `disciplines`                                       | Manage `disciplines`, `belt_levels`, and `discipline_levels`.                                                                                                                                                            |
| **Activities** | `events`                                            | Academy events & workshops; belt exam schedules use `examDescription` / `examDetails` (`src/utils/beltTestSchedule.ts`) to embed time and discipline headers consistently.                                               |
|                | `competitions`                                      | Manage tournaments, student registrations, and uploaded competition certificates.                                                                                                                                        |
|                | `announcements`                                     | Publish portal notices, send bulk email announcements (`send-bulk-announcement`), send Web Push notifications (`send-push-notification`), and inspect delivery logs.                                                     |
| **Website**    | `blogs`, `news`, `gallery`, `testimonials`, `about` | Public content CRUD, image uploaders, and admin version/social info (`About`).                                                                                                                                           |
| **System**     | `managers`                                          | Manage CMS roles (`cms_save_role`, `cms_delete_role`), search student portal accounts, assign granular CMS permissions, and send CMS access emails.                                                                      |
|                | `settings`                                          | Configure default dashboard chart period, inspect/clear disposable delivery & activity logs (`clear_cms_logs`), and manage admin device Web Push preferences.                                                            |

### Keyboard & Navigation Shortcuts

- **`Ctrl/Cmd + K`**: Opens `AdminCommandPalette` across authorized pages, create actions, and shortcuts (`?status=pending`, `?status=unpaid`, `?tab=portal`, `?tab=calendar`, etc.).
- **`Ctrl/Cmd + B`**: Toggles collapsible desktop sidebar (`admin:sidebar-collapsed` persisted state).

---

## 3. Isolated Website CMS Portal (`/cms`)

GSAI-IN allows delegating specific website publishing tasks to selected students without exposing academy operations or private student data:

1. **Granting Access**: Under `/admin/dashboard/managers`, an admin assigns a student portal account (`GSAI-YY-NNN`) to one or more roles or direct permissions across four modules:
   - `blogs`, `news`, `gallery`, `testimonials` × `read`, `create`, `update`, `delete` (any write permission requires `.read`).
   - Admins can optionally notify the member via `send-email` (`kind: 'cms'`).
2. **Session Isolation**:
   - Regular login at `/student/login` calls `cms_my_access()`? No — the student portal never reads or activates CMS permissions.
   - Logging in at `/cms/login` uses `portalClient('cms')` (`gsai-cms-session`) and calls `cms_open_workspace()`, registering that specific Auth session in `cms_private.editor_sessions`.
   - Once registered as an editor session, restrictive RLS policies (`separate_editor_session`) block access to `students`, `fees`, `enrollment_requests`, `student_portal_accounts`, and other private student tables — even if an admin revokes permissions mid-session.
   - `allowedNavigation(false, can)` filters `/cms/dashboard/*` strictly to permitted `cmsSections` (`blogs`, `news`, `gallery`, `testimonials`).

---

## 4. Student Portal (`/student`)

Authenticated students access `/student/dashboard` across six URL-synced tabs (`?tab=...` in `src/pages/student/navigation.ts`):

1. **`updates`**: Academy announcements, belt exam notifications (`StudentBeltExamNotifications`), and published blogs/news/gallery updates.
2. **`events`**: Upcoming academy events.
3. **`competitions`**: Open competitions, self-registration (`competition_registrations`), and signed-URL certificate downloads (`competition_certificates`).
4. **`progression`**: Enrolled disciplines, current belt/level, IBJJF stripes (for Grappling/BJJ per `src/config/disciplineConfig.ts`), and `promotion_history`.
5. **`fees`**: Monthly fee history, payment status (`Paid`, `Partial`, `Unpaid` via `src/utils/feeStatusUtils.ts`), and private receipt downloads (`FeeReceiptLink`).
6. **`profile`**: Editable personal profile fields (`name`, `parent_name`, `parent_contact`, avatar upload to `student-avatars`), password change dialog, and device Web Push notification preferences.

---

## 5. Discipline Progression Rules (`src/config/disciplineConfig.ts`)

- **Belt-based (`type: 'belt'`)**: `Taekwondo`, `Karate`, `Kickboxing`, `Grappling` (`hasStripes: true`, IBJJF 0–4 stripes), `BJJ` (`hasStripes: true`).
- **Level-based (`type: 'level'`)**: `Boxing`, `MMA`, `Self-Defense`, `Fitness`, `Fat Loss`, `Kalaripayattu` (`Meythari`, `Kolthari`, `Ankathari`, `Verumkai`, `Gurukkal`).
