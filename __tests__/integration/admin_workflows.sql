-- Run only on an empty, disposable local PostgreSQL database:
-- psql -X -d empty_test_database -f __tests__/integration/admin_workflows.sql
-- The fixture intentionally requires new roles and a new auth schema.
\
set ON_ERROR_STOP on BEGIN;
SET LOCAL plpgsql.check_asserts = on;
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role;
CREATE SCHEMA auth;
GRANT USAGE ON SCHEMA auth TO authenticated;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
SELECT nullif(
    current_setting('request.jwt.claim.sub', true),
    ''
  )::uuid $$;
CREATE FUNCTION auth.email() RETURNS text LANGUAGE sql STABLE AS $$
SELECT current_setting('request.jwt.claim.email', true) $$;
CREATE FUNCTION public.has_role(required_role text) RETURNS boolean LANGUAGE sql STABLE AS $$
SELECT required_role = 'admin'
  AND auth.uid() = '00000000-0000-4000-8000-000000000001' $$;
CREATE TABLE public.admin_users (email text);
CREATE TABLE public.students (program text, created_at timestamptz);
CREATE TABLE public.fees (
  id int,
  year int,
  month int,
  paid_amount int,
  monthly_fee int,
  status text,
  created_at timestamptz,
  updated_at timestamptz
);
CREATE TABLE public.gallery_images (id int, created_at timestamptz);
CREATE TABLE public.enrollment_requests (created_at timestamptz);
CREATE TABLE public.audit_logs (id int);
GRANT SELECT ON public.admin_users,
  public.students,
  public.fees TO authenticated;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fees ENABLE ROW LEVEL SECURITY;
CREATE POLICY visible_students ON public.students FOR
SELECT USING (program <> 'Hidden');
CREATE POLICY visible_fees ON public.fees FOR
SELECT USING (id <> 0);
\ ir../../ supabase / migrations / 20260404142000_create_announcement_delivery_logs.sql \ ir../../ supabase / migrations / 20260409143000_push_notifications_pipeline.sql \ ir../../ supabase / migrations / 20261221180000_clear_delivery_logs.sql \ ir../../ supabase / migrations / 20261221183000_admin_dashboard_summary.sql
INSERT INTO public.admin_users
VALUES ('legacy@example.org');
INSERT INTO public.audit_logs
VALUES (1);
INSERT INTO public.push_subscriptions (portal_scope, endpoint, p256dh, auth)
VALUES ('admin', 'https://example.org', 'test', 'test');
INSERT INTO public.announcement_delivery_logs (announcement_type, announcement_title)
VALUES ('event', 'Event'),
  ('competition', 'Competition');
INSERT INTO public.push_notification_delivery_logs (portal_scope, title, body)
VALUES ('admin', 'Admin', 'Test'),
  ('student', 'Student', 'Test'),
  (NULL, 'All', 'Test');
GRANT SELECT ON public.announcement_delivery_logs,
  public.push_notification_delivery_logs,
  public.push_subscriptions,
  public.audit_logs TO authenticated;
DO $$ BEGIN ASSERT NOT has_function_privilege(
  'anon',
  'public.clear_delivery_logs(text)',
  'EXECUTE'
);
ASSERT NOT has_function_privilege(
  'anon',
  'public.admin_dashboard_summary()',
  'EXECUTE'
);
END;
$$;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
DO $$ BEGIN BEGIN PERFORM public.clear_delivery_logs('event');
RAISE EXCEPTION 'Non-admin cleared logs';
EXCEPTION
WHEN insufficient_privilege THEN NULL;
END;
BEGIN PERFORM public.admin_dashboard_summary();
RAISE EXCEPTION 'Non-admin read totals';
EXCEPTION
WHEN insufficient_privilege THEN NULL;
END;
END;
$$;
SET LOCAL request.jwt.claim.email = 'legacy@example.org';
DO $$ BEGIN ASSERT public.admin_dashboard_summary() = '{"programs":[],"fees":[]}'::jsonb;
END;
$$;
RESET ROLE;
INSERT INTO public.students (program)
SELECT 'Karate'
FROM generate_series(1, 1001);
INSERT INTO public.students (program)
VALUES ('Hidden');
INSERT INTO public.fees (
    id,
    year,
    month,
    paid_amount,
    monthly_fee,
    status
  )
VALUES (0, 2026, 12, 999, 999, 'paid'),
  (1, 2026, 12, 100, 100, 'paid'),
  (2, 2026, 12, 50, 100, 'partial'),
  (3, 2027, 1, 0, 200, 'unpaid');
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.email = 'admin@example.org';
SET LOCAL request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
DO $$
DECLARE totals jsonb := public.admin_dashboard_summary();
BEGIN ASSERT totals = '{
    "programs":[{"name":"Karate","count":1001}],
    "fees":[{"year":2026,"month":12,"paid_amount":150,"monthly_fee":200},
            {"year":2027,"month":1,"paid_amount":0,"monthly_fee":200}]
  }'::jsonb;
BEGIN PERFORM public.clear_delivery_logs('fees');
RAISE EXCEPTION 'Unexpected cleanup scope allowed';
EXCEPTION
WHEN invalid_parameter_value THEN NULL;
END;
ASSERT public.clear_delivery_logs('competition') = 1;
ASSERT public.clear_delivery_logs('competition') = 0;
ASSERT (
  SELECT count(*)
  FROM public.announcement_delivery_logs
  WHERE announcement_type = 'event'
) = 1;
ASSERT public.clear_delivery_logs('push') = 3;
ASSERT NOT EXISTS (
  SELECT 1
  FROM public.push_notification_delivery_logs
);
ASSERT public.clear_delivery_logs('event') = 1;
ASSERT NOT EXISTS (
  SELECT 1
  FROM public.announcement_delivery_logs
);
ASSERT (
  SELECT count(*)
  FROM public.push_subscriptions
  WHERE is_active
) = 1;
ASSERT (
  SELECT count(*)
  FROM public.audit_logs
) = 1;
ASSERT public.admin_dashboard_summary() = totals;
END;
$$;
ROLLBACK;