-- Owner-only fixture, for a disposable Supabase test project with an admin.
-- These test sequences must be absent. Nothing is committed, no email is sent.
begin;
set local plpgsql.check_asserts=on;
do $$
begin
  assert to_regclass('admissions_private.student_8890') is null;
  assert to_regclass('admissions_private.student_8891') is null;
  assert not has_function_privilege('authenticated','public.reserve_student_login(date)','execute');
  assert not has_function_privilege('anon','public.cms_notice_recipients(uuid,uuid)','execute');
  perform set_config('test.request',gen_random_uuid()::text,true);
end $$;
set local role anon;
do $$
begin
  insert into public.enrollment_requests(id,student_name,parent_name,age,gender,program,student_email,student_phone)
    values(current_setting('test.request')::uuid,'Fixture Student','Fixture Parent',15,'male','Karate','student@example.invalid','9876543210');
  insert into public.enrollment_requests(student_name,parent_name,age,gender,program,parent_email,parent_phone)
    values('Fixture Student','Fixture Parent',15,'male','Karate','parent@example.invalid','9876543210');
  begin
    insert into public.enrollment_requests(student_name,parent_name,age,gender,program,parent_phone)
      values('Fixture Student','Fixture Parent',15,'male','Karate','9876543210');
    raise exception 'Missing email accepted';
  exception when check_violation then null; end;
  begin
    insert into public.enrollment_requests(student_name,parent_name,age,gender,program,parent_email)
      values('Fixture Student','Fixture Parent',15,'male','Karate','parent@example.invalid');
    raise exception 'Missing phone accepted';
  exception when check_violation then null; end;
  begin
    insert into public.enrollment_requests(student_name,parent_name,age,gender,program,parent_email,student_email,student_phone)
      values('Fixture Student','Fixture Parent',15,'male','Karate','parent@example.invalid','bad','9876543210');
    raise exception 'Invalid second email accepted';
  exception when check_violation then null; end;
end $$;
reset role;
do $$
declare a uuid; u uuid:=gen_random_uuid(); e uuid:=current_setting('test.request')::uuid;
  s uuid; first_id text; x text:=floor(200000000000+random()*700000000000)::bigint::text;
begin
  select user_id into strict a from public.user_roles where role='admin' limit 1;
  first_id:=public.reserve_student_login('8890-01-01');
  assert first_id='GSAI-8890-0001';
  assert public.reserve_student_login('8890-12-31')='GSAI-8890-0002';
  assert public.reserve_student_login('8891-01-01')='GSAI-8891-0001';
  insert into auth.users(id,email,raw_app_meta_data) values(u,lower(first_id)||'@student.gsai.app','{"gsai_setup":true}');
  s:=public.link_student_login(u,a,first_id,null,e,'8890-01-01',x);
  assert exists(select from public.students where id=s and parent_contact='9876543210');
  assert exists(select from public.enrollment_requests where id=e and linked_student_id=s and status='approved' and student_email='student@example.invalid' and parent_phone is null);
  assert exists(select from public.student_portal_accounts where student_id=s and auth_user_id=u and login_id=lower(first_id));
  assert exists(select from public.user_roles where user_id=u and role='student');
  begin
    perform public.link_student_login(u,a,first_id,null,e,'8890-01-01',x);
    raise exception 'Duplicate approval';
  exception when unique_violation then null; end;
  perform set_config('request.jwt.claim.sub',a::text,true);
  perform public.cms_set_user_access(u,'{}',array['blogs.read','blogs.create']);
  assert exists(select from public.cms_notice_recipients(u,null) where student_email='student@example.invalid' and grants @> array['blogs.read','blogs.create']);
  perform set_config('request.jwt.claim.sub',u::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',u,'app_metadata',jsonb_build_object('gsai_setup',true))::text,true);
  assert cardinality(cms_private.assigned_permissions())=0;
end $$;
set local role authenticated;
do $$ begin
  assert not exists(select from public.student_portal_accounts where auth_user_id=auth.uid());
  perform set_config('request.jwt.claims',jsonb_build_object('sub',auth.uid(),'app_metadata',jsonb_build_object('gsai_setup',false))::text,true);
  assert exists(select from public.student_portal_accounts where auth_user_id=auth.uid());
end $$;
reset role;
select 'enrollment checks passed' as result;
rollback;
