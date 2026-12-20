-- Photos for people and cars. Files live in the public "avatars" Storage bucket;
-- the row keeps the file's path (null = show initials).
--   people: users/<profile id>/<random>.jpg   (only you change your own)
--   cars:   cars/<group id>/<random>.jpg      (only the group's admins)
-- The app shrinks every photo to a 256 px JPEG before uploading. The bucket is public
-- so <img> can load it without a token; paths contain random ids and aren't listed.

alter table public.profiles add column avatar_path text
  check (avatar_path like 'users/' || id::text || '/%');
alter table public.cars add column avatar_path text
  check (avatar_path like 'cars/' || group_id::text || '/%');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Can the signed-in person write this file in the avatars bucket?
create function private.can_write_avatar(p_name text) returns boolean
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
  if v_parts[1] = 'cars' and v_parts[2] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return private.is_group_admin(v_parts[2]::uuid);
  end if;
  return false;
end $$;

grant execute on function private.can_write_avatar(text) to authenticated;

-- Reading goes through the public URL. The select policy is what lets the
-- owner replace or delete their own files through the API.
create policy avatars_select on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and private.can_write_avatar(name));
create policy avatars_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and private.can_write_avatar(name));
create policy avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and private.can_write_avatar(name))
  with check (bucket_id = 'avatars' and private.can_write_avatar(name));
create policy avatars_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and private.can_write_avatar(name));

-- A car's photo is managed like its name: admins only. Members still edit notes.
create or replace function private.guard_car_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.group_id is distinct from old.group_id then
    raise exception 'a car stays in its group' using errcode = 'CS011';
  end if;
  if private.is_app_user() and not private.is_group_admin(old.group_id) and (
    new.name is distinct from old.name or new.is_active is distinct from old.is_active
    or new.avatar_path is distinct from old.avatar_path
  ) then
    raise exception 'admin only' using errcode = 'CS011';
  end if;
  return new;
end $$;
