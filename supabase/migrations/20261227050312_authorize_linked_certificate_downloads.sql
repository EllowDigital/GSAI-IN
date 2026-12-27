-- The student app asks Storage for a signed URL. RLS on competition_certificates
-- already limits this lookup to the student's records outside an editor session.
set local lock_timeout = '3s';
create policy student_read_linked_certificate on storage.objects
for select to authenticated using (
  bucket_id = 'certificates'
  and not (select cms_private.in_workspace())
  and exists (
    select from public.competition_certificates c
    join public.student_portal_accounts p on p.student_id = c.student_id
    where p.auth_user_id = (select auth.uid())
      and objects.name = regexp_replace(split_part(c.certificate_url, '?', 1),
        '^(.*/storage/v1/object/(public|sign)/)?certificates/', '')
  )
);
