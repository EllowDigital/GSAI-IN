-- Deploy previous functions first. Preserve every assigned ID and counter.
-- Any pending PIN accounts would require an administrator password reset.
begin;
set local lock_timeout='5s';
CREATE OR REPLACE FUNCTION public.link_student_login(p_auth uuid, p_admin uuid, p_login text, p_student uuid, p_request uuid, p_join_date date, p_aadhaar text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  e public.enrollment_requests%rowtype;
  s public.students%rowtype;
begin
  if not exists (select from public.user_roles where user_id=p_admin and role='admin') then
    raise insufficient_privilege;
  end if;
  if (p_student is null) = (p_request is null)
    or p_join_date is null or p_login is null
    or p_login !~ ('^GSAI-'||extract(year from p_join_date)::int||'-[0-9]{4,}$')
    or not exists(select from auth.users where id=p_auth and email=lower(p_login)||'@student.gsai.app'
      and raw_app_meta_data->>'gsai_setup'='true') then
    raise exception 'Invalid account identity' using errcode='22023';
  end if;
  if p_request is not null then
    select * into e from public.enrollment_requests where id=p_request for update;
    if not found or e.linked_student_id is not null or e.status not in ('pending','contacted') then
      raise exception 'Enrollment already processed' using errcode='23505';
    end if;
    if p_aadhaar is null or p_aadhaar !~ '^[0-9]{12}$' or
       coalesce(nullif(e.parent_email,''),nullif(e.student_email,'')) is null then
      raise exception 'Check enrollment details' using errcode='23514';
    end if;
    insert into public.students(name,program,join_date,aadhar_number,parent_name,parent_contact,parent_email)
      values(e.student_name,e.program,p_join_date,p_aadhaar,e.parent_name,coalesce(nullif(e.parent_phone,''),e.student_phone),e.parent_email)
      returning * into s;
    update public.enrollment_requests set status='approved',reviewed_at=now(),
      reviewed_by=p_admin::text, linked_student_id=s.id,aadhar_number=p_aadhaar
      where id=e.id;
  else
    select * into s from public.students where id=p_student for update;
    if not found or s.join_date is distinct from p_join_date then
      raise exception 'Refresh this student record' using errcode='22023';
    end if;
  end if;
  insert into public.student_portal_accounts(student_id,login_id,auth_user_id)
    values(s.id,lower(p_login),p_auth);
  insert into public.user_roles(user_id,role) values(p_auth,'student') on conflict do nothing;
  return s.id;
end $function$;
CREATE OR REPLACE FUNCTION public.reserve_student_login(p_join_date date)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  y integer := extract(year from p_join_date);
  seq text := 'admissions_private.student_' || y;
  prefix text := 'GSAI-' || y || '-';
  initial bigint;
  serial_no text;
begin
  if y is null or y not between 1900 and 9999 then
    raise exception 'Invalid admission year' using errcode='22023';
  end if;
  if to_regclass(seq) is null then
    perform pg_advisory_xact_lock(778531, y);
    if to_regclass(seq) is null then
      select coalesce(max(split_part(login_id,'-',3)::bigint),0)+1 into initial
      from public.student_portal_accounts where login_id ~* ('^'||prefix||'[0-9]{4,18}$');
      execute format('create sequence admissions_private.%I as bigint start with %s no cycle',
        'student_' || y,initial);
    end if;
  end if;
  loop
    serial_no := nextval(seq::regclass)::text;
    serial_no := lpad(serial_no,greatest(4,length(serial_no)),'0');
    exit when not exists(select from public.student_portal_accounts
      where lower(login_id)=lower(prefix||serial_no))
      and not exists(select from auth.users where lower(email)=lower(prefix||serial_no)||'@student.gsai.app');
  end loop;
  return prefix || serial_no;
end $function$;
drop trigger immutable_student_login on public.student_portal_accounts;
drop function admissions_private.protect_student_login();
drop index public.student_login_case_unique;
drop function public.issue_student_pin(uuid,text,text),public.consume_student_pin(text,text);
drop table admissions_private.login_pins;
commit;
