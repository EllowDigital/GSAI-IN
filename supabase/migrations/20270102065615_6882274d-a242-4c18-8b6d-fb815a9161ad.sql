CREATE OR REPLACE FUNCTION public.guard_enrollment_request()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  stamp boolean := false;
begin
  if tg_op = 'INSERT' then
    if current_user = 'anon' then
      stamp := true;
    elsif current_user = 'authenticated' then
      if public.has_role('admin'::text) is not true then
        if not exists (select from public.admin_users where email = auth.email()) then
          stamp := true;
        end if;
      end if;
    end if;
    if stamp then
      new.created_at := now();
      new.staff_notified_at := null;
    end if;
    return new;
  end if;
  if new.status is distinct from old.status and (
       old.status = 'rejected'
       or (old.status = 'approved' and new.status <> 'rejected')
     ) then
    raise exception 'This enrollment has already been reviewed. Refresh and try again.'
      using errcode = '23514';
  end if;
  return new;
end;
$function$;