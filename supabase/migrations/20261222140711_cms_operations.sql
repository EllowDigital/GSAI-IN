-- Fixed scope. A delivery record and a general activity entry are disposable.
-- Sensitive-data audit, enrollment deduplication, subscriptions, promotion
-- history and all application records are outside this operation.
create function public.clear_cms_logs() returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  removed bigint;
  total bigint := 0;
begin
  if auth.uid() is null or public.has_role('admin'::text) is not true then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  delete from public.announcement_delivery_logs where true;
  get diagnostics total = row_count;
  delete from public.push_notification_delivery_logs where true;
  get diagnostics removed = row_count;
  total := total + removed;
  delete from public.audit_logs where true;
  get diagnostics removed = row_count;
  return total + removed;
end;
$$;
revoke all on function public.clear_cms_logs() from public, anon;
grant execute on function public.clear_cms_logs() to authenticated;

create function public.cms_log_counts() returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  if auth.uid() is null or public.has_role('admin'::text) is not true then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'announcements', (select count(*) from public.announcement_delivery_logs),
    'push', (select count(*) from public.push_notification_delivery_logs),
    'activity', (select count(*) from public.audit_logs)
  );
end;
$$;
revoke all on function public.cms_log_counts() from public, anon;
grant execute on function public.cms_log_counts() to authenticated;

-- The browser only needs ordinary operations covered by RLS.
revoke truncate, references, trigger on all tables in schema public from public, anon, authenticated;
alter view public.vw_duplicate_active_enrollment_aadhar set (security_invoker = true);
revoke all on public.vw_duplicate_active_enrollment_aadhar from public, anon;
revoke all on function public.increment_push_failures(uuid[]),
  public.encrypt_sensitive_data(text), public.decrypt_sensitive_data(bytea),
  public.log_sensitive_data_access(text,uuid,text)
  from public, anon, authenticated;
grant execute on function public.increment_push_failures(uuid[]),
  public.encrypt_sensitive_data(text), public.decrypt_sensitive_data(bytea),
  public.log_sensitive_data_access(text,uuid,text)
  to service_role;

-- Public student profile edits must never change billing, programs or identities.
create function public.guard_student_profile_update() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  profile_fields constant text[] := array['name','parent_name','parent_contact','profile_image_url'];
begin
  if current_user in ('anon', 'authenticated')
    and public.has_role('admin'::text) is not true
    and not exists (select from public.admin_users where email = auth.email())
    and (to_jsonb(new) - profile_fields) is distinct from (to_jsonb(old) - profile_fields) then
    raise exception 'Only profile fields may be edited' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.guard_student_profile_update() from public, anon, authenticated;
create trigger guard_student_profile_update before update on public.students
  for each row execute function public.guard_student_profile_update();

-- Keep table-level refresh subscriptions in sync with the exposed publication.
do $$
declare
  t text;
begin
  if exists (select from pg_publication where pubname = 'supabase_realtime' and not puballtables) then
    foreach t in array array['enrollment_requests','program_testimonials','competitions',
      'competition_registrations','competition_certificates','disciplines','discipline_levels',
      'coaches','student_portal_accounts','student_program_fee_overrides'] loop
      if not exists (select from pg_publication_tables where pubname='supabase_realtime'
                     and schemaname='public' and tablename=t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end;
$$;
notify pgrst, 'reload schema';
