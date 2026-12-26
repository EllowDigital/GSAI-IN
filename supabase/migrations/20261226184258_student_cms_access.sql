-- CMS assignments are separate from academy roles. Revoking a portal account
-- or deleting its auth identity also removes the associated grants.
create schema cms_private;
revoke all on schema cms_private from public, anon, authenticated;
grant usage on schema cms_private to authenticated;

create function cms_private.valid_permissions(items text[]) returns boolean
language sql immutable set search_path = '' as $$
  select cardinality(items) = (select count(distinct p) from unnest(items) p)
    and not exists (
      select 1 from unnest(items) p
      where p !~ '^(blogs|news|gallery|testimonials)[.](read|create|update|delete)$'
        or not (split_part(p,'.',1) || '.read' = any(items))
    )
$$;

create table cms_private.roles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 64),
  permissions text[] not null check (cardinality(permissions)>0 and cms_private.valid_permissions(permissions))
);
create unique index cms_role_name on cms_private.roles (lower(name));

create table cms_private.assignments (
  user_id uuid primary key references auth.users(id) on delete cascade
    references public.student_portal_accounts(auth_user_id) on delete cascade,
  permissions text[] not null check (cms_private.valid_permissions(permissions))
);
create table cms_private.memberships (
  user_id uuid references cms_private.assignments on delete cascade,
  role_id uuid references cms_private.roles on delete cascade,
  primary key (user_id, role_id)
);
create index cms_membership_role on cms_private.memberships(role_id);
alter table cms_private.roles enable row level security;
alter table cms_private.assignments enable row level security;
alter table cms_private.memberships enable row level security;
revoke all on all tables in schema cms_private from public, anon, authenticated;

-- Resolve grants on every statement so a cached session cannot retain revoked access.
create function cms_private.permissions() returns text[]
language sql stable security definer set search_path = '' as $$
  select array(
    select unnest(a.permissions) from cms_private.assignments a where a.user_id = auth.uid()
    union
    select unnest(r.permissions) from cms_private.memberships m
      join cms_private.roles r on r.id = m.role_id where m.user_id = auth.uid()
    order by 1
  )
$$;

create function public.cms_my_access() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'is_admin', auth.uid() is not null and public.has_role('admin'::text),
    'permissions', cms_private.permissions()
  )
$$;

create function cms_private.require_admin() returns void
language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null or public.has_role('admin'::text) is not true then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
end
$$;

create function cms_private.list_roles() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform cms_private.require_admin();
  return coalesce((
    select jsonb_agg(to_jsonb(t) order by lower(t.name), t.id) from (
      select r.id, r.name, r.permissions, count(m.user_id) as member_count
      from cms_private.roles r left join cms_private.memberships m on m.role_id = r.id
      group by r.id
    ) t
  ), '[]'::jsonb);
end
$$;

create function cms_private.find_users(p_search text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  term text := lower(btrim(coalesce(p_search,'')));
begin
  perform cms_private.require_admin();
  if length(term) = 1 or length(term) > 254 then
    raise exception 'Enter between 2 and 254 characters';
  end if;
  return coalesce((
    select jsonb_agg(to_jsonb(t) order by t.is_admin desc, t.name, t.id) from (
      select u.id, u.email, spa.login_id, s.name,
        (ar.user_id is not null or au.email is not null) as is_admin,
        array(select m.role_id from cms_private.memberships m where m.user_id=u.id order by 1) role_ids,
        coalesce(a.permissions,'{}'::text[]) permissions
      from auth.users u
      left join public.student_portal_accounts spa on spa.auth_user_id=u.id
      left join public.students s on s.id=spa.student_id
      left join cms_private.assignments a on a.user_id=u.id
      left join public.user_roles ar on ar.user_id=u.id and ar.role='admin'
      left join public.admin_users au on au.email=u.email
      where u.deleted_at is null and (
        (term='' and (ar.user_id is not null or au.email is not null or cardinality(a.permissions)>0
         or exists(select 1 from cms_private.memberships m where m.user_id=u.id)))
        or (term<>'' and (spa.id is not null or ar.user_id is not null or au.email is not null)
          and (strpos(lower(s.name),term)>0 or strpos(lower(spa.login_id),term)>0 or strpos(lower(u.email),term)>0))
      )
    ) t
  ), '[]'::jsonb);
end
$$;

create function cms_private.save_role(p_id uuid, p_name text, p_permissions text[]) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  perform cms_private.require_admin();
  if p_id is null then
    insert into cms_private.roles(name,permissions) values (btrim(p_name),p_permissions)
    returning id into p_id;
  else
    update cms_private.roles set name=btrim(p_name), permissions=p_permissions where id=p_id;
    if not found then raise exception 'Role no longer exists'; end if;
  end if;
  return p_id;
end
$$;

create function cms_private.delete_role(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform cms_private.require_admin();
  delete from cms_private.roles where id=p_id;
  if not found then raise exception 'Role no longer exists'; end if;
end
$$;

create function cms_private.set_user_access(p_user_id uuid, p_role_ids uuid[], p_permissions text[])
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform cms_private.require_admin();
  if p_role_ids is null or p_permissions is null then raise exception 'Missing access data'; end if;
  if p_user_id = auth.uid() or not exists (
    select 1 from public.student_portal_accounts spa join auth.users u on u.id=spa.auth_user_id
    where u.id=p_user_id and u.deleted_at is null
      and not exists (select 1 from public.admin_users au where au.email=u.email)
      and not exists (select 1 from public.user_roles r where r.user_id=u.id and r.role<>'student')
  ) then
    raise exception 'Choose a student portal account' using errcode='42501';
  end if;
  if cardinality(p_role_ids)=0 and cardinality(p_permissions)=0 then
    delete from cms_private.assignments where user_id=p_user_id;
    return;
  end if;
  insert into cms_private.assignments(user_id,permissions) values(p_user_id,p_permissions)
    on conflict (user_id) do update set permissions=excluded.permissions;
  delete from cms_private.memberships where user_id=p_user_id;
  insert into cms_private.memberships(user_id,role_id) select p_user_id,unnest(p_role_ids);
end
$$;

-- Expose only invoker wrappers through PostgREST.
create function public.cms_list_roles() returns jsonb
language sql stable security invoker set search_path = '' as $$ select cms_private.list_roles() $$;
create function public.cms_find_users(p_search text) returns jsonb
language sql stable security invoker set search_path = '' as $$ select cms_private.find_users(p_search) $$;
create function public.cms_save_role(p_id uuid, p_name text, p_permissions text[]) returns uuid
language sql security invoker set search_path = '' as $$ select cms_private.save_role(p_id,p_name,p_permissions) $$;
create function public.cms_delete_role(p_id uuid) returns void
language sql security invoker set search_path = '' as $$ select cms_private.delete_role(p_id) $$;
create function public.cms_set_user_access(p_user_id uuid, p_role_ids uuid[], p_permissions text[]) returns void
language sql security invoker set search_path = '' as $$ select cms_private.set_user_access(p_user_id,p_role_ids,p_permissions) $$;

revoke all on all functions in schema cms_private from public, anon, authenticated;
grant execute on function cms_private.permissions(), cms_private.list_roles(), cms_private.find_users(text),
  cms_private.save_role(uuid,text,text[]), cms_private.delete_role(uuid),
  cms_private.set_user_access(uuid,uuid[],text[]) to authenticated;
revoke all on function public.cms_my_access(), public.cms_list_roles(), public.cms_find_users(text),
  public.cms_save_role(uuid,text,text[]), public.cms_delete_role(uuid),
  public.cms_set_user_access(uuid,uuid[],text[]) from public, anon;
grant execute on function public.cms_my_access(), public.cms_list_roles(), public.cms_find_users(text),
  public.cms_save_role(uuid,text,text[]), public.cms_delete_role(uuid),
  public.cms_set_user_access(uuid,uuid[],text[]) to authenticated;

-- Keep public published reads and existing admin rules. Never add academy roles.
do $$
declare
  t text;
  section text;
begin
  for t,section in values ('blogs','blogs'),('news','news'),('gallery_images','gallery'),
                          ('program_testimonials','testimonials') loop
    execute format('create policy cms_read on public.%I for select to authenticated
      using ((select %L = any(cms_private.permissions())))', t,section||'.read');
    execute format('create policy cms_create on public.%I for insert to authenticated
      with check ((select %L = any(cms_private.permissions())))', t,section||'.create');
    execute format('create policy cms_update on public.%I for update to authenticated
      using ((select %L = any(cms_private.permissions())))
      with check ((select %L = any(cms_private.permissions())))', t,section||'.update',section||'.update');
    execute format('create policy cms_delete on public.%I for delete to authenticated
      using ((select %L = any(cms_private.permissions())))', t,section||'.delete');
  end loop;
end
$$;

-- Upload new images only. The gallery bucket also contains student avatars
-- and competition files, which are outside the CMS.
create policy cms_upload_images on storage.objects for insert to authenticated
with check (
  name ~ '(^|/)[0-9]+(-[0-9]+){3}[.](jpg|png|webp|avif|gif)$'
  and case
    when bucket_id='gallery' and name ~ '^gallery/[^/]+$'
      then (select 'gallery.create'=any(cms_private.permissions()))
    when bucket_id='blog-images' and name !~ '/'
      then (select cms_private.permissions() && array['blogs.create','blogs.update'])
    when bucket_id='news-images' and name ~ '^news-images/[^/]+$'
      then (select cms_private.permissions() && array['news.create','news.update'])
    else false
  end
);
notify pgrst, 'reload schema';
