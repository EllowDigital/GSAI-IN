-- Preserve existing policy predicates, commands and roles. Evaluate the
-- request identity once per statement instead of once per matching row.
set local lock_timeout = '3s';
create index if not exists competition_certificates_student_id_idx on public.competition_certificates(student_id);
create index if not exists student_discipline_progress_level_idx on public.student_discipline_progress(discipline_level_id);
create index if not exists events_from_date_id_idx on public.events(from_date desc, id desc);

-- Trigger execution does not require an API grant. Keep service access.
revoke execute on function public.audit_sensitive_data_changes(), public.log_sensitive_access(),
  public.enforce_enrollment_aadhar_guardrails(), public.has_role(uuid, public.app_role)
  from public, anon, authenticated;
revoke execute on function public.clean_duplicate_active_enrollment_aadhar(text, uuid, text),
  public.clean_stale_push_subscriptions(integer, integer),
  public.is_progress_status_unchanged(uuid, text), public.has_role(text)
  from public, anon;
grant execute on function public.clean_duplicate_active_enrollment_aadhar(text, uuid, text),
  public.clean_stale_push_subscriptions(integer, integer),
  public.is_progress_status_unchanged(uuid, text), public.has_role(text)
  to authenticated;

alter policy "Admin can read own admin record" on public."admin_users"
  using ((email = (select auth.email())));
alter policy "Admin users can delete fees" on public."fees"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "Admin users can insert fees" on public."fees"
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "Admin users can update fees" on public."fees"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "Admin users can view all fees" on public."fees"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "Admins can view audit logs" on public."audit_logs"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_manage_belt_exam_notifications" on public."belt_exam_notifications"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "push_subscriptions_owner_insert" on public."push_subscriptions"
  with check (((select auth.uid()) = auth_user_id));
alter policy "admin_manage_disciplines" on public."disciplines"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_manage_student_program_fee_overrides" on public."student_program_fee_overrides"
  using ((has_role('admin'::text) OR (EXISTS ( SELECT 1
   FROM admin_users au
  WHERE (au.email = (select auth.email()))))))
  with check ((has_role('admin'::text) OR (EXISTS ( SELECT 1
   FROM admin_users au
  WHERE (au.email = (select auth.email()))))));
alter policy "admin_users_manage_announcements" on public."announcements"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_belt_levels" on public."belt_levels"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_blogs" on public."blogs"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_comp_certificates" on public."competition_certificates"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_comp_registrations" on public."competition_registrations"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_competitions" on public."competitions"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_discipline_levels" on public."discipline_levels"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_discipline_progress" on public."student_discipline_progress"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_enrollment" on public."enrollment_requests"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "push_subscriptions_owner_select" on public."push_subscriptions"
  using (((select auth.uid()) = auth_user_id));
alter policy "admin_users_manage_enrollment_email_events" on public."enrollment_email_events"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_events" on public."events"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_fees" on public."fees"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_gallery" on public."gallery_images"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_news" on public."news"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "push_subscriptions_owner_update" on public."push_subscriptions"
  using (((select auth.uid()) = auth_user_id))
  with check (((select auth.uid()) = auth_user_id));
alter policy "admin_users_manage_portal_accounts" on public."student_portal_accounts"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_promotion_history" on public."promotion_history"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_settings" on public."academy_settings"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_student_programs" on public."student_programs"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_student_progress" on public."student_progress"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_students" on public."students"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "admin_users_manage_testimonials" on public."program_testimonials"
  using ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))))
  with check ((EXISTS ( SELECT 1
   FROM admin_users
  WHERE (admin_users.email = (select auth.email())))));
alter policy "push_delivery_logs_owner_read" on public."push_notification_delivery_logs"
  using ((((select auth.uid()) = triggered_by) OR ((select auth.uid()) = target_user_id)));
alter policy "push_subscriptions_owner_delete" on public."push_subscriptions"
  using (((select auth.uid()) = auth_user_id));
alter policy "student_read_belt_levels" on public."belt_levels"
  using ((EXISTS ( SELECT 1
   FROM student_portal_accounts spa
  WHERE (spa.auth_user_id = (select auth.uid())))));
alter policy "student_read_own_account" on public."student_portal_accounts"
  using ((auth_user_id = (select auth.uid())));
alter policy "student_read_own_belt_exam_notifications" on public."belt_exam_notifications"
  using ((EXISTS ( SELECT 1
   FROM student_portal_accounts spa
  WHERE ((spa.auth_user_id = (select auth.uid())) AND (spa.student_id = belt_exam_notifications.student_id)))));
alter policy "student_read_own_discipline_progress" on public."student_discipline_progress"
  using ((EXISTS ( SELECT 1
   FROM student_portal_accounts spa
  WHERE ((spa.auth_user_id = (select auth.uid())) AND (spa.student_id = student_discipline_progress.student_id)))));
alter policy "student_read_own_fees" on public."fees"
  using ((EXISTS ( SELECT 1
   FROM student_portal_accounts spa
  WHERE ((spa.auth_user_id = (select auth.uid())) AND (spa.student_id = fees.student_id)))));
alter policy "student_read_own_profile" on public."students"
  using ((EXISTS ( SELECT 1
   FROM student_portal_accounts spa
  WHERE ((spa.auth_user_id = (select auth.uid())) AND (spa.student_id = students.id)))));
alter policy "student_read_own_program_fee_overrides" on public."student_program_fee_overrides"
  using ((EXISTS ( SELECT 1
   FROM student_portal_accounts spa
  WHERE ((spa.auth_user_id = (select auth.uid())) AND (spa.student_id = student_program_fee_overrides.student_id)))));
alter policy "student_read_own_programs" on public."student_programs"
  using ((EXISTS ( SELECT 1
   FROM student_portal_accounts spa
  WHERE ((spa.auth_user_id = (select auth.uid())) AND (spa.student_id = student_programs.student_id)))));
alter policy "student_read_own_progress" on public."student_progress"
  using ((EXISTS ( SELECT 1
   FROM student_portal_accounts spa
  WHERE ((spa.auth_user_id = (select auth.uid())) AND (spa.student_id = student_progress.student_id)))));
alter policy "student_read_own_promotions" on public."promotion_history"
  using ((EXISTS ( SELECT 1
   FROM student_portal_accounts spa
  WHERE ((spa.auth_user_id = (select auth.uid())) AND (spa.student_id = promotion_history.student_id)))));
alter policy "student_register" on public."competition_registrations"
  with check ((EXISTS ( SELECT 1
   FROM student_portal_accounts spa
  WHERE ((spa.auth_user_id = (select auth.uid())) AND (spa.student_id = competition_registrations.student_id)))));
alter policy "student_update_own_belt_exam_notifications" on public."belt_exam_notifications"
  using ((EXISTS ( SELECT 1
   FROM student_portal_accounts spa
  WHERE ((spa.auth_user_id = (select auth.uid())) AND (spa.student_id = belt_exam_notifications.student_id)))))
  with check ((EXISTS ( SELECT 1
   FROM student_portal_accounts spa
  WHERE ((spa.auth_user_id = (select auth.uid())) AND (spa.student_id = belt_exam_notifications.student_id)))));
alter policy "student_update_own_profile" on public."students"
  using ((EXISTS ( SELECT 1
   FROM student_portal_accounts spa
  WHERE ((spa.auth_user_id = (select auth.uid())) AND (spa.student_id = students.id)))))
  with check ((EXISTS ( SELECT 1
   FROM student_portal_accounts spa
  WHERE ((spa.auth_user_id = (select auth.uid())) AND (spa.student_id = students.id)))));
alter policy "student_view_certificates" on public."competition_certificates"
  using ((EXISTS ( SELECT 1
   FROM student_portal_accounts spa
  WHERE ((spa.auth_user_id = (select auth.uid())) AND (spa.student_id = competition_certificates.student_id)))));
alter policy "student_view_registrations" on public."competition_registrations"
  using ((EXISTS ( SELECT 1
   FROM student_portal_accounts spa
  WHERE ((spa.auth_user_id = (select auth.uid())) AND (spa.student_id = competition_registrations.student_id)))));
alter policy "users_read_own_roles" on public."user_roles"
  using ((user_id = (select auth.uid())));
