-- Revert the dashboard client first.
begin;
drop function public.admin_queue_counts();
drop function public.admin_content_counts();
commit;
