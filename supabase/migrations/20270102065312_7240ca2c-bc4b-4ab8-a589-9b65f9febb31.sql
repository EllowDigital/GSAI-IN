-- 1. Activity log: totals only, no direct reads of stored rows
DROP POLICY IF EXISTS "Admin roles view audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Admins can view audit logs" ON public.audit_logs;

CREATE OR REPLACE FUNCTION public.cms_log_counts()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if auth.uid() is null or public.has_role('admin'::text) is not true then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'announcements', (select count(*) from public.announcement_delivery_logs),
    'push', (select count(*) from public.push_notification_delivery_logs),
    'activity', (select count(*) from public.audit_logs)
  );
end;
$function$;

-- 2. Disciplines: visitors read active rows only
DROP POLICY IF EXISTS public_read_disciplines ON public.disciplines;
CREATE POLICY public_read_disciplines ON public.disciplines
  FOR SELECT TO anon, authenticated USING (is_active);

-- 3. Push subscriptions are saved by the server function, which checks the role
DROP POLICY IF EXISTS push_subscriptions_owner_insert ON public.push_subscriptions;
DROP POLICY IF EXISTS push_subscriptions_owner_update ON public.push_subscriptions;

-- 4. Competition sign-up time is set by the system
CREATE OR REPLACE FUNCTION public.stamp_competition_registration()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if current_user in ('anon', 'authenticated')
    and public.has_role('admin'::text) is not true
    and not exists (select from public.admin_users where email = auth.email()) then
    new.registered_at := now();
  end if;
  return new;
end;
$function$;
DROP TRIGGER IF EXISTS stamp_competition_registration ON public.competition_registrations;
CREATE TRIGGER stamp_competition_registration BEFORE INSERT ON public.competition_registrations
  FOR EACH ROW EXECUTE FUNCTION public.stamp_competition_registration();

-- 5. Delivery history is written only by the server
DROP POLICY IF EXISTS admin_insert_delivery_logs ON public.announcement_delivery_logs;

-- 6. Student progress: instructors may change notes and evidence only
DROP POLICY IF EXISTS instructor_evidence_uploads ON public.student_progress;
CREATE POLICY instructor_evidence_uploads ON public.student_progress
  FOR UPDATE TO authenticated
  USING (public.has_role('instructor'::text))
  WITH CHECK (public.has_role('instructor'::text));
DROP FUNCTION IF EXISTS public.is_progress_status_unchanged(uuid, text);

CREATE OR REPLACE FUNCTION public.guard_student_progress_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  open_fields constant text[] := array['coach_notes','evidence_media_urls','updated_at'];
begin
  if current_user in ('anon', 'authenticated')
    and public.has_role('admin'::text) is not true
    and not exists (select from public.admin_users where email = auth.email())
    and (to_jsonb(new) - open_fields) is distinct from (to_jsonb(old) - open_fields) then
    raise exception 'Only coach notes and evidence may be edited' using errcode = '42501';
  end if;
  return new;
end;
$function$;
DROP TRIGGER IF EXISTS guard_student_progress_update ON public.student_progress;
CREATE TRIGGER guard_student_progress_update BEFORE UPDATE ON public.student_progress
  FOR EACH ROW EXECUTE FUNCTION public.guard_student_progress_update();

-- 7. Admission requests: system-set submission time, one staff notice, no reopening
ALTER TABLE public.enrollment_requests ADD COLUMN IF NOT EXISTS staff_notified_at timestamptz;

CREATE OR REPLACE FUNCTION public.guard_enrollment_request()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if tg_op = 'INSERT' then
    if current_user in ('anon', 'authenticated')
      and public.has_role('admin'::text) is not true
      and not exists (select from public.admin_users where email = auth.email()) then
      new.created_at := now();
      new.staff_notified_at := null;
    end if;
    return new;
  end if;
  if new.status is distinct from old.status and (
       old.status = 'rejected'
       or (old.status = 'approved' and new.status <> 'rejected')
     ) then
    raise exception 'This enrollment has already been reviewed. Refresh and try again.'
      using errcode = '23514';
  end if;
  return new;
end;
$function$;
DROP TRIGGER IF EXISTS guard_enrollment_request ON public.enrollment_requests;
CREATE TRIGGER guard_enrollment_request BEFORE INSERT OR UPDATE ON public.enrollment_requests
  FOR EACH ROW EXECUTE FUNCTION public.guard_enrollment_request();