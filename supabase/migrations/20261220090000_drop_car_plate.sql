-- Cars are known by name; the license plate isn't used anywhere anymore.
-- The car guard trigger (*_groups.sql) compared plates, so it's redefined without it.

create or replace function private.guard_car_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.group_id is distinct from old.group_id then
    raise exception 'a car stays in its group' using errcode = 'CS011';
  end if;
  if private.is_app_user() and not private.is_group_admin(old.group_id) and (
    new.name is distinct from old.name or new.is_active is distinct from old.is_active
  ) then
    raise exception 'admin only' using errcode = 'CS011';
  end if;
  return new;
end $$;

alter table public.cars drop column plate;
