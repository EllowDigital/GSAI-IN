-- Receipts are private. Existing files remain in place and staff retain
-- their existing storage policies. Only a fee owner can download a linked file.
update storage.buckets set public=false where id='fees' and public;
create policy student_read_linked_receipt on storage.objects for select to authenticated
using (
  bucket_id='fees' and not (select cms_private.in_workspace())
  and exists (
    select 1 from public.fees f
    join public.student_portal_accounts p on p.student_id=f.student_id
    where p.auth_user_id=(select auth.uid())
      and f.receipt_url is not null
      and storage.objects.name=regexp_replace(split_part(f.receipt_url,'?',1),'^.*/','')
      and storage.objects.name like 'fee\_%' escape '\'
  )
);
