-- Keep previous assignments and sequences intact. A shared YY namespace
-- also prevents a century rollover or backdated admission recycling an ID.
set local lock_timeout='5s';
CREATE OR REPLACE FUNCTION public.reserve_student_login(p_join_date date)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  y integer := extract(year from p_join_date);
  yy text := right(y::text,2);
  seq text := 'admissions_private.login_' || yy;
  prefix text := 'GSAI-' || yy || '-';
  initial bigint;
  serial_no text;
begin
  if y is null or y not between 1900 and 9999 then
    raise exception 'Invalid admission year' using errcode='22023';
  end if;
  if to_regclass(seq) is null then
    perform pg_advisory_xact_lock(778532, yy::int);
    if to_regclass(seq) is null then
      select coalesce(max(split_part(login_id,'-',3)::bigint),0)+1 into initial
      from public.student_portal_accounts where login_id ~* ('^'||prefix||'[0-9]{3,18}$');
      execute format('create sequence admissions_private.%I as bigint start with %s no cycle',
        'login_' || yy,initial);
    end if;
  end if;
  loop
    serial_no := nextval(seq::regclass)::text;
    serial_no := lpad(serial_no,greatest(3,length(serial_no)),'0');
    exit when not exists(select from public.student_portal_accounts
      where lower(login_id)=lower(prefix||serial_no))
      and not exists(select from auth.users where lower(email)=lower(prefix||serial_no)||'@student.gsai.app');
  end loop;
  return prefix || serial_no;
end $function$;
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
    or p_login !~ ('^GSAI-'||to_char(p_join_date,'YY')||'-[0-9]{3,}$')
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
    values(s.id,p_login,p_auth);
  insert into public.user_roles(user_id,role) values(p_auth,'student') on conflict do nothing;
  return s.id;
end $function$;

create unique index student_login_case_unique on public.student_portal_accounts(lower(login_id));
create function admissions_private.protect_student_login() returns trigger
language plpgsql set search_path='' as $$
begin
 if new.login_id is distinct from old.login_id then
  raise exception 'Assigned student IDs are permanent' using errcode='23514';
 end if;
 return new;
end $$;
create trigger immutable_student_login before update of login_id on public.student_portal_accounts
 for each row execute function admissions_private.protect_student_login();

-- Public portal rows are accessible to clients. Keep keyed hashes and attempt
-- state outside that schema, with one bounded row per pending Auth identity.
create table admissions_private.login_pins(
 auth_id uuid primary key references auth.users(id) on delete cascade,
 digest text,
 pin_tag text not null,
 issued_at timestamptz not null,
 expires_at timestamptz not null,
 last_try timestamptz,
 attempts smallint not null default 0 check(attempts between 0 and 5)
);
alter table admissions_private.login_pins enable row level security;
revoke all on admissions_private.login_pins from public,anon,authenticated;
create unique index active_pin_unique on admissions_private.login_pins(pin_tag) where digest is not null;
create index active_pin_expiry on admissions_private.login_pins(expires_at) where digest is not null;

create function public.issue_student_pin(p_auth uuid,p_digest text,p_tag text)
returns text language plpgsql security definer set search_path='' as $$
declare
 t timestamptz:=clock_timestamp();
 prev admissions_private.login_pins%rowtype;
begin
 if p_digest is null or p_digest !~ '^[0-9a-f]{64}$' or p_tag is null or p_tag !~ '^[0-9a-f]{64}$' then
   raise invalid_parameter_value;
 end if;
 perform pg_advisory_xact_lock(hashtextextended(p_auth::text,778533));
 if not exists(select from auth.users where id=p_auth and raw_app_meta_data->>'gsai_setup'='true'
    and raw_app_meta_data->>'gsai_pin'='true') then return 'unavailable'; end if;
 select * into prev from admissions_private.login_pins where auth_id=p_auth for update;
 if found and prev.issued_at>t-interval '60 seconds' then return 'wait'; end if;
 if prev.pin_tag=p_tag then return 'retry'; end if;
 update admissions_private.login_pins set digest=null where expires_at<=t and digest is not null;
 insert into admissions_private.login_pins(auth_id,digest,pin_tag,issued_at,expires_at)
 values(p_auth,p_digest,p_tag,t,t+interval '15 minutes')
 on conflict(auth_id) do update set digest=excluded.digest,pin_tag=excluded.pin_tag,
  issued_at=t,expires_at=excluded.expires_at,attempts=0,last_try=null;
 return 'issued';
exception when unique_violation then return 'retry';
end $$;

-- Failed comparisons return normally to persist counters. Never return a
-- credential or create a session for an unlinked or privileged account.
create function public.consume_student_pin(p_login text,p_digest text)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 pin admissions_private.login_pins%rowtype;
 t timestamptz;
begin
 select p.* into pin from admissions_private.login_pins p
 join public.student_portal_accounts a on a.auth_user_id=p.auth_id
 join auth.users u on u.id=p.auth_id
 where lower(a.login_id)=lower(p_login) and u.email=lower(a.login_id)||'@student.gsai.app'
  and u.raw_app_meta_data->>'gsai_setup'='true' and u.raw_app_meta_data->>'gsai_pin'='true'
  and not exists(select from public.user_roles r where r.user_id=p.auth_id and r.role::text<>'student')
 for update of p;
 if not found or pin.digest is null then return null; end if;
 t:=clock_timestamp();
 if pin.expires_at<=t or pin.attempts>=5 then
    update admissions_private.login_pins set digest=null where auth_id=pin.auth_id;
    return null;
 end if;
 if pin.last_try>t-interval '2 seconds' then return null; end if;
 if p_digest is distinct from pin.digest then
   update admissions_private.login_pins set last_try=t, attempts=attempts+1,
    digest=case when attempts>=4 then null else digest end where auth_id=pin.auth_id;
   return null;
 end if;
 update admissions_private.login_pins set digest=null,last_try=t where auth_id=pin.auth_id;
 return pin.auth_id;
end $$;
revoke all on function public.issue_student_pin(uuid,text,text),public.consume_student_pin(text,text) from public,anon,authenticated;
grant execute on function public.issue_student_pin(uuid,text,text),public.consume_student_pin(text,text) to service_role;
