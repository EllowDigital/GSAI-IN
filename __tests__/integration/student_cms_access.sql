-- Run as the database owner on a fixture with an admin and a student with
-- an active authentication session. No account identifiers, student details or changes leave this test.
begin;
do $$
declare
  a uuid;
  s uuid;
  sid uuid;
begin
  select user_id into strict a from public.user_roles where role='admin' limit 1;
  select spa.auth_user_id, sess.id into strict s,sid from public.student_portal_accounts spa
    join auth.users u on u.id=spa.auth_user_id
    join auth.sessions sess on sess.user_id=u.id
    where not exists (select from cms_private.editor_sessions c where c.session_id=sess.id)
      and not exists (select from public.user_roles r where r.user_id=u.id and r.role<>'student')
    limit 1;
  perform set_config('test.sid',sid::text,true);
  perform set_config('test.admin', a::text, true);
  perform set_config('test.student', s::text, true);
end $$;
set local role authenticated;
do $$
declare
  a text := current_setting('test.admin');
  s uuid := current_setting('test.student')::uuid;
  r uuid;
  b uuid;
  grants text[] := array['blogs.read','blogs.create','blogs.update','blogs.delete'];
  others text[] := array['news.read','gallery.read','testimonials.read'];
begin
  perform set_config('request.jwt.claim.sub',a,true);
  assert public.cms_my_access()->>'is_admin'='true';
  perform public.admin_dashboard_summary();
  perform public.cms_log_counts();
  perform public.cms_find_users('');
  perform public.cms_find_users((select login_id from public.student_portal_accounts where auth_user_id=s));
  r := public.cms_save_role(null,'Test '||gen_random_uuid(),grants);
  perform public.cms_set_user_access(s,array[r],others);
  assert public.cms_list_roles() @> jsonb_build_array(jsonb_build_object('id',r,'member_count',1));
  begin
    perform public.cms_set_user_access(s,'{}',array['fees.read']);
    raise exception 'Unexpected permission accepted';
  exception when check_violation then null;
  end;
  perform set_config('request.jwt.claim.sub',s::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',s,'session_id',current_setting('test.sid'))::text,true);
  assert public.cms_my_access()->>'is_admin'='false';
  assert public.cms_my_access()->'permissions'='[]'::jsonb;
  assert exists(select from public.student_portal_accounts where auth_user_id=s);
  assert jsonb_array_length(public.cms_open_workspace()->'permissions')=7;
  assert not exists(select from public.student_portal_accounts);
  assert not exists(select from public.students);
  assert not exists(select from public.fees);
  assert jsonb_array_length(public.cms_my_access()->'permissions')=7;
  assert not public.is_academy_admin();
  assert not exists(select from public.enrollment_requests);
  assert not exists(select from public.academy_settings);
  assert not exists(select from public.fees f where not exists(
    select from public.student_portal_accounts p where p.auth_user_id=s and p.student_id=f.student_id));
  assert not exists(select from public.students st where not exists(
    select from public.student_portal_accounts p where p.auth_user_id=s and p.student_id=st.id));
  begin
    perform public.cms_set_user_access(s,'{}',grants);
    raise exception 'Self grant allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.cms_find_users('');
    raise exception 'Directory allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.admin_dashboard_summary();
    raise exception 'Academy summary allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.news(title,date) values ('CMS fixture',current_date);
    raise exception 'Read-only news insert allowed';
  exception when insufficient_privilege then null;
  end;
  insert into public.blogs(title,content,published_at) values('CMS fixture','Draft',null) returning id into b;
  update public.blogs set content='Updated' where id=b;
  assert found;
  delete from public.blogs where id=b;
  assert found;
  perform set_config('request.jwt.claim.sub',a,true);
  perform public.cms_delete_role(r);
  perform set_config('request.jwt.claim.sub',s::text,true);
  assert jsonb_array_length(public.cms_my_access()->'permissions')=3;
  begin
    insert into public.blogs(title,content) values ('CMS fixture','Draft');
    raise exception 'Revoked role still active';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub',a,true);
  perform public.cms_set_user_access(s,'{}','{}');
  perform set_config('request.jwt.claim.sub',s::text,true);
  assert public.cms_my_access()->'permissions'='[]'::jsonb;
  assert public.cms_open_workspace()->'permissions'='[]'::jsonb;
end $$;
select 'CMS authorization checks passed' as result;
rollback;
