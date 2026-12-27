-- Restore compatible application code first. Never reset the annual sequences.
begin;
set local lock_timeout='4s';
drop function public.cms_notice_recipients(uuid,uuid);
CREATE OR REPLACE FUNCTION cms_private.assigned_permissions()
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select array(
    select unnest(a.permissions) from cms_private.assignments a where a.user_id = auth.uid()
    union
    select unnest(r.permissions) from cms_private.memberships m
      join cms_private.roles r on r.id = m.role_id where m.user_id = auth.uid()
    order by 1
  )
$function$
;
alter policy student_read_own_account on public.student_portal_accounts using (auth_user_id=(select auth.uid()));
drop function public.link_student_login(uuid,uuid,text,uuid,uuid,date,text);
drop function public.reserve_student_login(date);
drop trigger check_enrollment_contacts on public.enrollment_requests;
drop function admissions_private.check_contacts();
-- Keep the nullable parent phone to preserve student-only contact records.
alter policy public_submit_pending_enrollment on public.enrollment_requests with check ((status = 'pending'::text) AND (admin_notes IS NULL) AND (reviewed_at IS NULL) AND (reviewed_by IS NULL) AND (linked_student_id IS NULL) AND (contacted_email_sent = false) AND (approved_email_sent = false) AND (rejected_email_sent = false) AND (contacted_email_sent_at IS NULL) AND (approved_email_sent_at IS NULL) AND (rejected_email_sent_at IS NULL) AND ((char_length(btrim(student_name)) >= 1) AND (char_length(btrim(student_name)) <= 120)) AND ((char_length(btrim(parent_name)) >= 1) AND (char_length(btrim(parent_name)) <= 120)) AND ((char_length(program) >= 1) AND (char_length(program) <= 120)) AND ((age >= 1) AND (age <= 100)) AND (parent_phone ~ '^\+?[0-9 \-]{10,16}$'::text) AND ((aadhar_number IS NULL) OR (aadhar_number ~ '^[0-9]{12}$'::text)) AND ((message IS NULL) OR (char_length(message) <= 2000)) AND ((student_email IS NULL) OR (char_length(student_email) <= 255)) AND ((parent_email IS NULL) OR (char_length(parent_email) <= 255)) AND ((student_phone IS NULL) OR (char_length(student_phone) <= 20)));
commit;
