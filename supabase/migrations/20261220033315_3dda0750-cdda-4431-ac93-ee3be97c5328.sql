-- blogs: only posts whose publish date has arrived are public
DROP POLICY IF EXISTS public_read_blogs ON public.blogs;
CREATE POLICY public_read_published_blogs ON public.blogs
  FOR SELECT TO anon, authenticated
  USING (published_at IS NOT NULL AND published_at <= now());

-- news: only published items are public (drafts stay admin-only)
DROP POLICY IF EXISTS public_read_news ON public.news;
CREATE POLICY public_read_published_news ON public.news
  FOR SELECT TO anon, authenticated
  USING (lower(status) = 'published');

-- competitions: only competitions in a public-facing status
DROP POLICY IF EXISTS public_read_competitions ON public.competitions;
CREATE POLICY public_read_listed_competitions ON public.competitions
  FOR SELECT TO anon, authenticated
  USING (lower(status) IN ('upcoming', 'ongoing', 'completed', 'cancelled'));

-- academy_settings: fee settings are read by academy staff only
DROP POLICY IF EXISTS public_read_settings ON public.academy_settings;
CREATE POLICY staff_read_settings ON public.academy_settings
  FOR SELECT TO authenticated
  USING (public.is_academy_admin());

-- enrollment_requests: public may only submit a fresh, pending application
DROP POLICY IF EXISTS public_submit_enrollment ON public.enrollment_requests;
CREATE POLICY public_submit_pending_enrollment ON public.enrollment_requests
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'pending'
    AND admin_notes IS NULL
    AND reviewed_at IS NULL
    AND reviewed_by IS NULL
    AND linked_student_id IS NULL
    AND contacted_email_sent = false
    AND approved_email_sent = false
    AND rejected_email_sent = false
    AND contacted_email_sent_at IS NULL
    AND approved_email_sent_at IS NULL
    AND rejected_email_sent_at IS NULL
    AND char_length(btrim(student_name)) BETWEEN 1 AND 120
    AND char_length(btrim(parent_name)) BETWEEN 1 AND 120
    AND char_length(program) BETWEEN 1 AND 120
    AND age BETWEEN 1 AND 100
    AND parent_phone ~ '^\+?[0-9 \-]{10,16}$'
    AND (aadhar_number IS NULL OR aadhar_number ~ '^[0-9]{12}$')
    AND (message IS NULL OR char_length(message) <= 2000)
    AND (student_email IS NULL OR char_length(student_email) <= 255)
    AND (parent_email IS NULL OR char_length(parent_email) <= 255)
    AND (student_phone IS NULL OR char_length(student_phone) <= 20)
  );