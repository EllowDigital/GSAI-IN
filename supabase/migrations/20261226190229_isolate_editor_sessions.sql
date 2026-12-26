-- CMS permissions belong to a separate editor sign-in. A normal student
-- session for the same account has no draft access or publishing privileges.
create table cms_private.editor_sessions (
  session_id uuid primary key references auth.sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade
);
create index editor_sessions_user on cms_private.editor_sessions(user_id);
alter table cms_private.editor_sessions enable row level security;
revoke all on cms_private.editor_sessions from public, anon, authenticated;

create function cms_private.in_workspace() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from cms_private.editor_sessions
    where session_id = nullif(auth.jwt()->>'session_id','')::uuid and user_id=auth.uid()
  )
$$;

-- Existing policies depend on the original function's OID. Replace its body
-- so all row policies and image uploads enforce the same session boundary.
create function cms_private.assigned_permissions() returns text[]
language sql stable security definer set search_path = '' as $$
  select array(
    select unnest(a.permissions) from cms_private.assignments a where a.user_id = auth.uid()
    union
    select unnest(r.permissions) from cms_private.memberships m
      join cms_private.roles r on r.id = m.role_id where m.user_id = auth.uid()
    order by 1
  )
$$;

create or replace function cms_private.permissions() returns text[]
language sql stable security definer set search_path = '' as $$
  select case when cms_private.in_workspace() then cms_private.assigned_permissions()
    else '{}'::text[] end
$$;

create function cms_private.open_workspace() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  viewer uuid := auth.uid();
  sid uuid := nullif(auth.jwt()->>'session_id','')::uuid;
  grants text[] := '{}'::text[];
begin
  if viewer is not null and sid is not null and
     exists (select from auth.sessions s where s.id=sid and s.user_id=viewer) and
     not exists (select from public.user_roles where user_id=viewer and role<>'student') and
     not exists (select from public.admin_users au join auth.users u on au.email=u.email where u.id=viewer)
  then
    grants := cms_private.assigned_permissions();
    if cardinality(grants)>0 and not cms_private.in_workspace() then
      insert into cms_private.editor_sessions(session_id,user_id) values(sid,viewer)
        on conflict do nothing;
    end if;
  end if;
  return jsonb_build_object('is_admin',false,'permissions',grants);
end
$$;
create function public.cms_open_workspace() returns jsonb
language sql security invoker set search_path = '' as $$ select cms_private.open_workspace() $$;

revoke all on function cms_private.assigned_permissions(), cms_private.in_workspace(),
  cms_private.open_workspace(), public.cms_open_workspace() from public, anon, authenticated;
grant execute on function cms_private.in_workspace(), cms_private.open_workspace(),
  public.cms_open_workspace() to authenticated;

-- Do not mix the editor session and private student records, including
-- after an admin revokes an assignment while the editor is still signed in.
do $$
declare t text;
begin
  foreach t in array array['student_portal_accounts','students','fees','student_program_fee_overrides',
    'enrollment_requests','student_programs','student_progress','student_discipline_progress',
    'promotion_history','belt_exam_notifications','competition_registrations','competition_certificates'] loop
    execute format('create policy separate_editor_session on public.%I as restrictive
      for all to authenticated using (not (select cms_private.in_workspace()))
      with check (not (select cms_private.in_workspace()))',t);
  end loop;
end
$$;

-- Existing profile uploads create a fresh file. Never allow replacing another
-- student's image or writing outside the caller's own folder.
create policy student_upload_own_avatar on storage.objects for insert to authenticated
with check (
  bucket_id='student-avatars'
  and name ~ '^[0-9a-f-]{36}/[0-9]+[.](jpg|png|webp)$'
  and exists(select from public.student_portal_accounts p
    where p.auth_user_id=auth.uid() and p.student_id::text=split_part(name,'/',1))
);
notify pgrst, 'reload schema';
