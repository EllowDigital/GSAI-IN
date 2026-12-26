-- The existing fee uniqueness index starts with student_id. The monthly
-- register is for all students, while history is paged by creation time.
CREATE INDEX IF NOT EXISTS idx_fees_month_register
  ON public.fees (year DESC, month DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_fees_history
  ON public.fees (created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_gallery_images_recent
  ON public.gallery_images (created_at DESC, id DESC);

-- The dashboard requests only the latest five rows in each activity feed.
CREATE INDEX IF NOT EXISTS idx_fees_recent_paid
  ON public.fees (updated_at DESC) WHERE status = 'paid';
CREATE INDEX IF NOT EXISTS idx_students_recent
  ON public.students (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_enrollment_requests_recent
  ON public.enrollment_requests (created_at DESC);

-- Return one row per program and billing month, even if the underlying
-- tables exceed the API row limit. Read both totals in the caller's snapshot
-- and under the caller's row-level security policies.
CREATE OR REPLACE FUNCTION public.admin_dashboard_summary()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR (
    public.has_role('admin'::text) IS NOT TRUE
    AND NOT EXISTS (
      SELECT 1 FROM public.admin_users WHERE email = NULLIF(auth.email(), '')
    )
  ) THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = '42501';
  END IF;

  RETURN jsonb_build_object(
    'programs', COALESCE((
      SELECT jsonb_agg(p ORDER BY p.count DESC, p.name)
      FROM (
        SELECT program AS name, count(*) AS count
        FROM public.students
        GROUP BY program
      ) AS p
    ), '[]'::jsonb),
    'fees', COALESCE((
      SELECT jsonb_agg(f ORDER BY f.year, f.month)
      FROM (
        SELECT year, month, sum(paid_amount) AS paid_amount,
               sum(monthly_fee) AS monthly_fee
        FROM public.fees
        GROUP BY year, month
      ) AS f
    ), '[]'::jsonb)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_dashboard_summary() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_dashboard_summary() TO authenticated;
