CREATE TABLE public.academy_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
  program_name text CHECK (program_name IS NULL OR char_length(program_name) <= 80),
  min_age integer CHECK (min_age IS NULL OR min_age BETWEEN 3 AND 99),
  max_age integer CHECK (max_age IS NULL OR max_age BETWEEN 3 AND 99),
  days text NOT NULL CHECK (char_length(btrim(days)) BETWEEN 1 AND 60),
  start_time time NOT NULL,
  end_time time,
  note text CHECK (note IS NULL OR char_length(note) <= 200),
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (min_age IS NULL OR max_age IS NULL OR min_age <= max_age),
  CHECK (end_time IS NULL OR end_time > start_time)
);

GRANT SELECT ON public.academy_batches TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.academy_batches TO authenticated;
GRANT ALL ON public.academy_batches TO service_role;

ALTER TABLE public.academy_batches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active batches are publicly readable" ON public.academy_batches
  FOR SELECT TO anon, authenticated
  USING (is_active OR (SELECT public.is_academy_admin()));
CREATE POLICY "Admins add batches" ON public.academy_batches
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role('admin'::text)) OR EXISTS (SELECT 1 FROM public.admin_users au WHERE au.email = (SELECT auth.email())));
CREATE POLICY "Admins change batches" ON public.academy_batches
  FOR UPDATE TO authenticated
  USING ((SELECT public.has_role('admin'::text)) OR EXISTS (SELECT 1 FROM public.admin_users au WHERE au.email = (SELECT auth.email())))
  WITH CHECK ((SELECT public.has_role('admin'::text)) OR EXISTS (SELECT 1 FROM public.admin_users au WHERE au.email = (SELECT auth.email())));
CREATE POLICY "Admins remove batches" ON public.academy_batches
  FOR DELETE TO authenticated
  USING ((SELECT public.has_role('admin'::text)) OR EXISTS (SELECT 1 FROM public.admin_users au WHERE au.email = (SELECT auth.email())));

CREATE TRIGGER academy_batches_updated_at BEFORE UPDATE ON public.academy_batches
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.student_programs
  ADD COLUMN academy_batch_id uuid REFERENCES public.academy_batches(id) ON DELETE SET NULL,
  ADD COLUMN custom_timing text CHECK (custom_timing IS NULL OR char_length(custom_timing) <= 120);
CREATE INDEX student_programs_academy_batch_id_idx ON public.student_programs (academy_batch_id);