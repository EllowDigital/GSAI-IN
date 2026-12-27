-- One request per panel. Preserve all RLS checks on each source table.
set local lock_timeout = '3s';
create function public.admin_queue_counts()
returns table (pending_enrollments bigint, unpaid_fees bigint)
language sql stable security invoker set search_path = ''
as $$
  select
    (select count(*) from public.enrollment_requests where status = 'pending'),
    (select count(*) from public.fees where status = 'unpaid')
  where (select auth.uid()) is not null and (
    (select public.has_role('admin'::text)) or
    exists (select 1 from public.admin_users where email = (select auth.email()))
  );
$$;
revoke all on function public.admin_queue_counts() from public, anon;
grant execute on function public.admin_queue_counts() to authenticated;

create function public.admin_content_counts()
returns table (blogs bigint, news bigint, events bigint, gallery bigint, announcements bigint)
language sql stable security invoker set search_path = ''
as $$
  select
    (select count(*) from public.blogs),
    (select count(*) from public.news),
    (select count(*) from public.events),
    (select count(*) from public.gallery_images),
    (select count(*) from public.announcements where is_active)
  where (select auth.uid()) is not null and (
    (select public.has_role('admin'::text)) or
    exists (select 1 from public.admin_users where email = (select auth.email()))
  );
$$;
revoke all on function public.admin_content_counts() from public, anon;
grant execute on function public.admin_content_counts() to authenticated;
