-- Admins can also set or remove the photo of people in their group.
-- A photo belongs to the person (the same in every group), so any admin of a group
-- they're in may change it. Names stay editable only by the person themselves.

-- Am I an admin of a group this person is in?
create function private.is_admin_of(p_profile uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members mine
    join public.group_members theirs on theirs.group_id = mine.group_id
    where mine.profile_id = auth.uid() and mine.role = 'admin' and theirs.profile_id = p_profile
  )
$$;

grant execute on function private.is_admin_of(uuid) to authenticated;

create or replace function private.can_write_avatar(p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  v_parts text[] := storage.foldername(p_name);
  v_uuid constant text := '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
begin
  if array_length(v_parts, 1) <> 2 or v_parts[2] !~ v_uuid then
    return false;
  end if;
  if v_parts[1] = 'users' then
    return v_parts[2] = auth.uid()::text or private.is_admin_of(v_parts[2]::uuid);
  end if;
  if v_parts[1] = 'cars' then
    return private.is_group_admin(v_parts[2]::uuid);
  end if;
  return false;
end $$;

-- Set (or clear, with null) someone's photo: yourself, or someone in a group you admin.
-- The check constraint on profiles keeps the path inside that person's folder.
create function private.set_member_avatar(p_profile uuid, p_path text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_profile is distinct from auth.uid() and not private.is_admin_of(p_profile) then
    raise exception 'admin only' using errcode = 'CS011';
  end if;
  update public.profiles set avatar_path = p_path where id = p_profile;
end $$;

grant execute on function private.set_member_avatar(uuid, text) to authenticated;

create function public.set_member_avatar(p_profile uuid, p_path text) returns void
language sql security invoker set search_path = '' as $$
  select private.set_member_avatar(p_profile, p_path)
$$;

revoke execute on function public.set_member_avatar(uuid, text) from anon;
