-- Sample family and cars. Rename them in the app (Settings).
insert into public.profiles (name, color, role) values
  ('Alon', 6, 'admin'),
  ('Dana', 3, 'member'),
  ('Yossi', 1, 'member'),
  ('Noa', 5, 'member'),
  ('Itay', 7, 'member');

insert into public.cars (name, plate, color) values
  ('Mazda 3', '12-345-67', 6),
  ('Toyota Corolla', '23-456-78', 4),
  ('Kia Picanto', '34-567-89', 2);
