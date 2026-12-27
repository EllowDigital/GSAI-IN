-- Owner-only fixture, for a disposable Supabase test project with an admin.
-- These test sequences must be absent. Nothing is committed, no email is sent.
begin;
set local plpgsql.check_asserts=on;
do $$
begin
  assert to_regclass('admissions_private.login_90') is null;
  assert to_regclass('admissions_private.login_91') is null;
  assert not has_function_privilege('authenticated','public.reserve_student_login(date)','execute');
  assert not has_function_privilege('anon','public.cms_notice_recipients(uuid,uuid)','execute');
  assert not has_function_privilege('authenticated','public.consume_student_pin(text,text)','execute');
  assert not has_function_privilege('anon','public.issue_student_pin(uuid,text,text)','execute');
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
  assert first_id='GSAI-90-001';
  assert public.reserve_student_login('8890-12-31')='GSAI-90-002';
  assert public.reserve_student_login('8891-01-01')='GSAI-91-001';
  perform setval('admissions_private.login_90',99);
  assert public.reserve_student_login('8890-02-11')='GSAI-90-100';
  perform setval('admissions_private.login_90',999);
  assert public.reserve_student_login('8890-02-11')='GSAI-90-1000';
  insert into auth.users(id,email,raw_app_meta_data) values(u,lower(first_id)||'@student.gsai.app','{"gsai_setup":true,"gsai_pin":true}');
  s:=public.link_student_login(u,a,first_id,null,e,'8890-01-01',x);
  assert exists(select from public.students where id=s and parent_contact='9876543210');
  assert exists(select from public.enrollment_requests where id=e and linked_student_id=s and status='approved' and student_email='student@example.invalid' and parent_phone is null);
  assert exists(select from public.student_portal_accounts where student_id=s and auth_user_id=u and login_id=first_id);
  assert exists(select from public.user_roles where user_id=u and role='student');
  begin
    perform public.link_student_login(u,a,first_id,null,e,'8890-01-01',x);
    raise exception 'Duplicate approval';
  exception when unique_violation then null; end;
  begin
    update public.student_portal_accounts set login_id='GSAI-90-002' where auth_user_id=u;
    raise exception 'ID changed';
  exception when check_violation then null; end;
  assert public.issue_student_pin(u,repeat('a',64),repeat('b',64))='issued';
  assert public.issue_student_pin(u,repeat('c',64),repeat('d',64))='wait';
  assert public.consume_student_pin(first_id,repeat('f',64)) is null;
  assert public.consume_student_pin(first_id,repeat('a',64)) is null;
  assert (select attempts=1 from admissions_private.login_pins where auth_id=u);
  for i in 2..5 loop
    update admissions_private.login_pins set last_try=now()-interval '1 minute' where auth_id=u;
    assert public.consume_student_pin(first_id,repeat('f',64)) is null;
  end loop;
  assert (select attempts=5 and digest is null from admissions_private.login_pins where auth_id=u);
  update admissions_private.login_pins set issued_at=now()-interval '2 minutes' where auth_id=u;
  assert public.issue_student_pin(u,repeat('c',64),repeat('d',64))='issued';
  update admissions_private.login_pins set expires_at=now()-interval '1 second', issued_at=now()-interval '16 minutes' where auth_id=u;
  assert public.consume_student_pin(first_id,repeat('c',64)) is null;
  assert public.issue_student_pin(u,repeat('e',64),repeat('f',64))='issued';
  assert public.consume_student_pin(lower(first_id),repeat('e',64))=u;
  assert public.consume_student_pin(first_id,repeat('e',64)) is null;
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
