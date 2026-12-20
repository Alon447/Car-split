-- A photo for each group, set by its admins. Stored like car photos (*_avatars.sql):
--   groups/<group id>/<random>.jpg
-- Who writes where in the avatars bucket:
--   users/<id>/       only that person (nobody else, admins included)
--   cars/<group id>/  the group's admins
--   groups/<group id>/ the group's admins

alter table public.groups add column avatar_path text
  check (avatar_path like 'groups/' || id::text || '/%');
-- The row itself is admin-only already (admin_update policy on groups).

create or replace function private.can_write_avatar(p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  v_parts text[] := storage.foldername(p_name);
begin
  if array_length(v_parts, 1) <> 2 then
    return false;
  end if;
  if v_parts[1] = 'users' then
    return v_parts[2] = auth.uid()::text;
  end if;
  if v_parts[1] in ('cars', 'groups') and v_parts[2] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return private.is_group_admin(v_parts[2]::uuid);
  end if;
  return false;
end $$;
