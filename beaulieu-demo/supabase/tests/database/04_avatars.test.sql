-- Profile pictures (issue #19).
begin;
select plan(9);

create function pg_temp.act_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'staff@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000c', 'user1@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000d', 'user2@test.local', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000000a';
update public.profiles set role = 'staff' where id = '00000000-0000-0000-0000-00000000000b';

select results_eq(
  $$ select public, file_size_limit::bigint from storage.buckets where id = 'avatars' $$,
  $$ values (false, 5242880::bigint) $$, 'avatars bucket is private, 5 MB max');

-- Pictures for user1 and user2 (as superuser, like an upload).
insert into storage.objects (bucket_id, name, owner_id) values
  ('avatars', '00000000-0000-0000-0000-00000000000c/a.png', '00000000-0000-0000-0000-00000000000c'),
  ('avatars', '00000000-0000-0000-0000-00000000000d/b.png', '00000000-0000-0000-0000-00000000000d');

-- Lets RLS decide on deletes (the Storage API sets this too).
set local storage.allow_delete_query = 'true';

select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from storage.objects where bucket_id = 'avatars'), 1, 'a user sees only their own picture');
select lives_ok(
  $$ insert into storage.objects (bucket_id, name, owner_id) values ('avatars', '00000000-0000-0000-0000-00000000000c/new.webp', '00000000-0000-0000-0000-00000000000c') $$,
  'a user uploads into their own folder');
select throws_ok(
  $$ insert into storage.objects (bucket_id, name, owner_id) values ('avatars', '00000000-0000-0000-0000-00000000000d/evil.png', '00000000-0000-0000-0000-00000000000c') $$,
  '42501', null, 'a user cannot upload into someone else''s folder');
select is_empty(
  $$ delete from storage.objects where name = '00000000-0000-0000-0000-00000000000d/b.png' returning name $$,
  'a user cannot delete someone else''s picture');
select lives_ok(
  $$ update public.profiles set avatar_path = '00000000-0000-0000-0000-00000000000c/new.webp' where id = '00000000-0000-0000-0000-00000000000c' $$,
  'a user points their profile to their own picture');
select throws_ok(
  $$ update public.profiles set avatar_path = '00000000-0000-0000-0000-00000000000d/b.png' where id = '00000000-0000-0000-0000-00000000000c' $$,
  '23514', null, 'a profile cannot point to another person''s picture');
reset role;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from storage.objects where bucket_id = 'avatars'), 3, 'an admin sees every picture');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from storage.objects where bucket_id = 'avatars'), 3, 'staff sees every picture');
reset role;

select * from finish();
rollback;
