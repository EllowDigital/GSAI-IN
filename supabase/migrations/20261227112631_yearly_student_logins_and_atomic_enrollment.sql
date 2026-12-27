-- Keep the four submitted contact fields on the linked enrollment. The
-- existing students.parent_contact field is the primary mobile for the roster.
set local lock_timeout = '4s';
alter table public.enrollment_requests alter column parent_phone drop not null;
alter policy public_submit_pending_enrollment on public.enrollment_requests
with check ((status = 'pending'::text)
  AND (admin_notes IS NULL)
  AND (reviewed_at IS NULL)
  AND (reviewed_by IS NULL)
  AND (linked_student_id IS NULL)
  AND (contacted_email_sent = false)
  AND (approved_email_sent = false)
  AND (rejected_email_sent = false)
  AND (contacted_email_sent_at IS NULL)
  AND (approved_email_sent_at IS NULL)
  AND (rejected_email_sent_at IS NULL)
  AND ((char_length(btrim(student_name)) >= 1)
  AND (char_length(btrim(student_name)) <= 120))
  AND ((char_length(btrim(parent_name)) >= 1)
  AND (char_length(btrim(parent_name)) <= 120))
  AND ((char_length(program) >= 1)
  AND (char_length(program) <= 120))
  AND ((age >= 1)
  AND (age <= 100))
  AND (parent_phone IS NOT NULL OR student_phone IS NOT NULL)
  AND ((aadhar_number IS NULL) OR (aadhar_number ~ '^[0-9]{12}$'::text))
  AND ((message IS NULL) OR (char_length(message) <= 2000))
  AND ((student_email IS NULL) OR (char_length(student_email) <= 255))
  AND ((parent_email IS NULL) OR (char_length(parent_email) <= 255))
  AND ((student_phone IS NULL) OR (char_length(student_phone) <= 20)));

create schema if not exists admissions_private;
revoke all on schema admissions_private from public, anon, authenticated;

create function admissions_private.check_contacts()
returns trigger language plpgsql set search_path='' as $$
declare
  email text;
  phone text;
begin
  new.parent_phone := nullif(btrim(new.parent_phone),'');
  new.student_phone := nullif(btrim(new.student_phone),'');
  new.parent_email := nullif(btrim(new.parent_email),'');
  new.student_email := nullif(btrim(new.student_email),'');
  if coalesce(new.parent_phone,new.student_phone) is null or
     coalesce(new.parent_email,new.student_email) is null then
    raise exception 'Enter at least one mobile number and one email address' using errcode='23514';
  end if;
  foreach phone in array array[new.parent_phone,new.student_phone] loop
    if phone is not null and phone !~ '^[6-9][0-9]{9}$' then
      raise exception 'Invalid mobile number' using errcode='23514';
    end if;
  end loop;
  foreach email in array array[new.parent_email,new.student_email] loop
    if email is not null and (length(email)>254 or length(split_part(email,'@',1))>64
      or email !~* '^[a-z0-9_+%''-]+([.][a-z0-9_+%''-]+)*@[a-z0-9]([a-z0-9-]*[a-z0-9])?([.][a-z0-9]([a-z0-9-]*[a-z0-9])?)*[.][a-z]{2,63}$'
      or lower(email) like '%@student.gsai.app') then
      raise exception 'Invalid contact email' using errcode='23514';
    end if;
  end loop;
  return new;
end $$;
create trigger check_enrollment_contacts before insert or update of
  student_phone, parent_phone, student_email, parent_email on public.enrollment_requests
  for each row execute function admissions_private.check_contacts();

-- nextval never recycles an issued number. Lock first-use initialization so
-- concurrent January admissions cannot both try to create a sequence.
create function public.reserve_student_login(p_join_date date)
returns text language plpgsql security definer set search_path='' as $$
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
end $$;
revoke all on function public.reserve_student_login(date) from public, anon, authenticated;
grant execute on function public.reserve_student_login(date) to service_role;

-- Auth identities are provisioned via the Auth API. All relational changes
-- commit together. A lost HTTP response can be reconciled by auth_user_id.
create function public.link_student_login(p_auth uuid,p_admin uuid,p_login text,
  p_student uuid,p_request uuid,p_join_date date,p_aadhaar text)
returns uuid language plpgsql security definer set search_path='' as $$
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
end $$;
revoke all on function public.link_student_login(uuid,uuid,text,uuid,uuid,date,text) from public, anon, authenticated;
grant execute on function public.link_student_login(uuid,uuid,text,uuid,uuid,date,text) to service_role;

-- The setup flag is in server-controlled Auth metadata, never user metadata.
alter policy student_read_own_account on public.student_portal_accounts using (
  auth_user_id=(select auth.uid()) and
  coalesce((select auth.jwt())->'app_metadata'->>'gsai_setup','false') <> 'true'
);
CREATE OR REPLACE FUNCTION cms_private.assigned_permissions()
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case when coalesce(auth.jwt()->'app_metadata'->>'gsai_setup','false')='true'
    or not exists(select from public.student_portal_accounts where auth_user_id=auth.uid())
    then '{}'::text[] else array(
    select unnest(a.permissions) from cms_private.assignments a where a.user_id = auth.uid()
    union
    select unnest(r.permissions) from cms_private.memberships m
      join cms_private.roles r on r.id = m.role_id where m.user_id = auth.uid()
    order by 1
  ) end
$function$
;

-- Only the server mailer can resolve grants to saved contact addresses.
create function public.cms_notice_recipients(p_user uuid,p_role uuid)
returns table(user_id uuid,login_id text,display_name text,student_email text,parent_email text,
  role_names text[],grants text[])
language sql stable security definer set search_path='' as $$
  select spa.auth_user_id,spa.login_id,s.name,e.student_email,coalesce(e.parent_email,s.parent_email),
    array(select r.name from cms_private.memberships m join cms_private.roles r on r.id=m.role_id
          where m.user_id=a.user_id order by r.name),
    array(select unnest(a.permissions) union
          select unnest(r.permissions) from cms_private.memberships m join cms_private.roles r on r.id=m.role_id
          where m.user_id=a.user_id order by 1)
  from cms_private.assignments a
  join public.student_portal_accounts spa on spa.auth_user_id=a.user_id
  join public.students s on s.id=spa.student_id
  left join lateral (select student_email,parent_email from public.enrollment_requests
    where linked_student_id=s.id and status='approved' order by reviewed_at desc nulls last limit 1) e on true
  where (p_role is null and a.user_id=p_user) or
    (p_user is null and exists(select from cms_private.memberships where user_id=a.user_id and role_id=p_role))
$$;
revoke all on function public.cms_notice_recipients(uuid,uuid) from public,anon,authenticated;
grant execute on function public.cms_notice_recipients(uuid,uuid) to service_role;
