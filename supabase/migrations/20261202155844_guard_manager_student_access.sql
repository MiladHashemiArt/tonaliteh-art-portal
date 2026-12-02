-- Restrict changes to privileged roles and student access to managers.
create or replace function private.guard_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  actor_role text;
begin
  select p.role into actor_role
  from public.profiles p
  where p.id = (select auth.uid());

  if tg_op = 'INSERT' then
    if new.role <> 'student' and actor_role is distinct from 'manager' then
      raise exception 'Only a manager can create a profile with a privileged role.'
        using errcode = '42501';
    end if;
    return new;
  end if;

  if (
    new.role is distinct from old.role
    or new.has_student_access is distinct from old.has_student_access
  ) and actor_role is distinct from 'manager' then
    raise exception 'Only a manager can change profile roles or student access.'
      using errcode = '42501';
  end if;

  return new;
end;
$function$;

drop trigger if exists guard_profile_role_change on public.profiles;
create trigger guard_profile_role_change
before insert or update of role, has_student_access
on public.profiles
for each row
execute function private.guard_profile_role_change();
