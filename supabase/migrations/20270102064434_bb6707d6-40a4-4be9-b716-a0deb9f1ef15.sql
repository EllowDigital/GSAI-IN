-- 1. Students register only with the default, unscored state.
DROP POLICY IF EXISTS student_register ON public.competition_registrations;
CREATE POLICY student_register ON public.competition_registrations
  FOR INSERT TO authenticated
  WITH CHECK (
    status = 'registered'
    AND "position" IS NULL
    AND position_notes IS NULL
    AND EXISTS (
      SELECT 1 FROM public.student_portal_accounts spa
      WHERE spa.auth_user_id = (SELECT auth.uid())
        AND spa.student_id = competition_registrations.student_id
    )
  );

-- 2. Students may only mark their own notice as read.
CREATE OR REPLACE FUNCTION public.guard_belt_exam_notification_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
begin
  if current_user in ('anon', 'authenticated')
    and public.has_role('admin'::text) is not true
    and not exists (select from public.admin_users where email = auth.email())
    and (to_jsonb(new) - 'is_read') is distinct from (to_jsonb(old) - 'is_read') then
    raise exception 'Only the read state may be changed' using errcode = '42501';
  end if;
  return new;
end;
$$;
REVOKE EXECUTE ON FUNCTION public.guard_belt_exam_notification_update() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS guard_belt_exam_notification_update ON public.belt_exam_notifications;
CREATE TRIGGER guard_belt_exam_notification_update
  BEFORE UPDATE ON public.belt_exam_notifications
  FOR EACH ROW EXECUTE FUNCTION public.guard_belt_exam_notification_update();

-- 3. The status helper answers only for instructors and admins.
CREATE OR REPLACE FUNCTION public.is_progress_status_unchanged(row_id uuid, new_status text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  current_status text;
BEGIN
  IF NOT (public.has_role('instructor'::text) OR public.is_academy_admin()) THEN
    RETURN false;
  END IF;
  SELECT status INTO current_status FROM public.student_progress WHERE id = row_id;
  RETURN current_status IS NULL OR current_status = new_status;
END;
$$;

-- 4. A student can always read the batch they are placed in.
DROP POLICY IF EXISTS "Active batches are publicly readable" ON public.academy_batches;
CREATE POLICY "Active batches are publicly readable" ON public.academy_batches
  FOR SELECT TO anon, authenticated
  USING (
    is_active
    OR (SELECT public.is_academy_admin())
    OR EXISTS (
      SELECT 1
      FROM public.student_programs sp
      JOIN public.student_portal_accounts spa ON spa.student_id = sp.student_id
      WHERE sp.academy_batch_id = academy_batches.id
        AND spa.auth_user_id = (SELECT auth.uid())
    )
  );