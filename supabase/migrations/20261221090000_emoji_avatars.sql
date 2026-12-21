-- Emoji avatars. A person or a car can show an emoji instead of their initials.
-- A photo still wins over the emoji; the emoji wins over the initials.
--   people: profiles.emoji, on their person color in each group (only you change yours,
--           through the existing own_update policy)
--   cars:   cars.emoji on one of 6 background tints (cars.emoji_color, `car-bg-*` tokens
--           in src/styles/app.css); admins only, like the car's name and photo
-- The app offers a fixed set (src/lib/emoji.ts); the database only bounds the length,
-- so the set can change without a migration.

alter table public.profiles add column emoji text
  check (char_length(emoji) between 1 and 16);
alter table public.cars add column emoji text
  check (char_length(emoji) between 1 and 16);
alter table public.cars add column emoji_color smallint not null default 1
  check (emoji_color between 1 and 6);

-- Same rules as before, plus the car's emoji and its background: admins only.
create or replace function private.guard_car_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.group_id is distinct from old.group_id then
    raise exception 'a car stays in its group' using errcode = 'CS011';
  end if;
  if private.is_app_user() and not private.is_group_admin(old.group_id) and (
    new.name is distinct from old.name or new.is_active is distinct from old.is_active
    or new.avatar_path is distinct from old.avatar_path
    or new.emoji is distinct from old.emoji or new.emoji_color is distinct from old.emoji_color
  ) then
    raise exception 'admin only' using errcode = 'CS011';
  end if;
  return new;
end $$;
