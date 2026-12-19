-- Identity tables: profiles, admin_notes, roles and statuses (issue #14).
begin;
select plan(30);

-- Helpers: act as a given user, or as the anonymous role.
create function pg_temp.act_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;

create function pg_temp.act_as_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';
end $$;

-- Profiles already in the database (local accounts), so counts below only
-- look at what this file adds.
select set_config('test.base_profiles', (select count(*) from public.profiles)::text, true);

-- Fixtures, created as the superuser (like the SQL editor).
insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.local', 'authenticated', 'authenticated', '{"first_name":"Ada","last_name":"Admin"}'),
  ('00000000-0000-0000-0000-00000000000b', 'staff@test.local', 'authenticated', 'authenticated', '{}'),
  ('00000000-0000-0000-0000-00000000000c', 'user1@test.local', 'authenticated', 'authenticated', '{"first_name":"Ulysse"}'),
  ('00000000-0000-0000-0000-00000000000d', 'user2@test.local', 'authenticated', 'authenticated', '{}');

-- 1-4. Schema
select enum_has_labels('public', 'app_role', array['user', 'client', 'staff', 'admin'], 'app_role has the four roles');
select enum_has_labels('public', 'account_status', array['active', 'rejected', 'suspended', 'banned'], 'account_status has the four statuses');
select has_table('public', 'profiles', 'profiles exists');
select has_table('public', 'admin_notes', 'admin_notes exists');

-- 5-7. Profile created on signup
select is((select count(*)::int from public.profiles), current_setting('test.base_profiles')::int + 4, 'a profile is created for each new user');
select results_eq(
  $$ select role::text, account_status::text, first_name from public.profiles where id = '00000000-0000-0000-0000-00000000000c' $$,
  $$ values ('user', 'active', 'Ulysse') $$,
  'new profile starts as user, active, with first name from signup metadata');
select is((select email from public.profiles where id = '00000000-0000-0000-0000-00000000000c'), 'user1@test.local', 'profile email copied from auth');

-- 8. The SQL editor (superuser) can set roles: this is how the first admin is created.
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000000a';
update public.profiles set role = 'staff' where id = '00000000-0000-0000-0000-00000000000b';
select is((select role::text from public.profiles where id = '00000000-0000-0000-0000-00000000000a'), 'admin', 'superuser can promote an admin');

-- 9. A status other than active needs a reason
select throws_ok(
  $$ update public.profiles set account_status = 'banned' where id = '00000000-0000-0000-0000-00000000000d' $$,
  '23514', null, 'banning without a reason is refused');

-- 10. Auth email change is mirrored on the profile
update auth.users set email = 'user2-new@test.local' where id = '00000000-0000-0000-0000-00000000000d';
select is((select email from public.profiles where id = '00000000-0000-0000-0000-00000000000d'), 'user2-new@test.local', 'email change in auth is copied to the profile');

-- 11-12. Anonymous visitors see nothing
select pg_temp.act_as_anon();
select throws_ok($$ select * from public.profiles $$, '42501', null, 'anon cannot read profiles');
select throws_ok($$ select * from public.admin_notes $$, '42501', null, 'anon cannot read admin notes');
reset role;

-- 13-19. A regular user
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.profiles), 1, 'a user sees only their own profile');
update public.profiles set phone = '514-555-0101' where id = '00000000-0000-0000-0000-00000000000c';
select is((select phone from public.profiles where id = '00000000-0000-0000-0000-00000000000c'), '514-555-0101', 'a user can edit their own profile');
select throws_ok(
  $$ update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000000c' $$,
  '42501', null, 'a user cannot change their own role');
select throws_ok(
  $$ update public.profiles set account_status = 'suspended', status_reason = 'x' where id = '00000000-0000-0000-0000-00000000000c' $$,
  '42501', null, 'a user cannot change their own status');
update public.profiles set phone = 'hacked' where id = '00000000-0000-0000-0000-00000000000d';
reset role;
select isnt((select phone from public.profiles where id = '00000000-0000-0000-0000-00000000000d'), 'hacked', 'a user cannot edit another profile');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select throws_ok(
  $$ insert into public.profiles (id, email) values ('00000000-0000-0000-0000-0000000000ff', 'x@test.local') $$,
  '42501', null, 'a user cannot insert a profile');
select is((select count(*)::int from public.admin_notes), 0, 'a user sees no admin notes');
reset role;

-- 20-23. Staff
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.profiles), current_setting('test.base_profiles')::int + 4, 'staff sees every profile');
select lives_ok(
  $$ insert into public.admin_notes (user_id, author_id, body) values ('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000b', 'Called back') $$,
  'staff can write an admin note');
select throws_ok(
  $$ insert into public.admin_notes (user_id, author_id, body) values ('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000a', 'Forged') $$,
  '42501', null, 'staff cannot sign a note as someone else');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000000c';
reset role;
select is((select role::text from public.profiles where id = '00000000-0000-0000-0000-00000000000c'), 'user', 'staff cannot change roles');

-- 24-28. Admin
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok(
  $$ update public.profiles set account_status = 'rejected', status_reason = 'Duplicate account' where id = '00000000-0000-0000-0000-00000000000d' $$,
  'an admin can reject another account with a reason');
select lives_ok(
  $$ update public.profiles set role = 'staff' where id = '00000000-0000-0000-0000-00000000000c' $$,
  'an admin can change another user''s role');
select throws_ok(
  $$ update public.profiles set role = 'staff' where id = '00000000-0000-0000-0000-00000000000a' $$,
  '42501', null, 'an admin cannot remove their own admin role');
select throws_ok(
  $$ update public.profiles set account_status = 'banned', status_reason = 'oops' where id = '00000000-0000-0000-0000-00000000000a' $$,
  '42501', null, 'an admin cannot ban themselves');
select is((select count(*)::int from public.admin_notes), 1, 'an admin reads admin notes');
reset role;

-- 29. A banned or suspended admin loses admin powers
update public.profiles set account_status = 'suspended', status_reason = 'Leave' where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.profiles), 1, 'a suspended admin sees only their own profile');
reset role;

-- 30. Deleting the auth user removes the profile
delete from auth.users where id = '00000000-0000-0000-0000-00000000000d';
select is((select count(*)::int from public.profiles where id = '00000000-0000-0000-0000-00000000000d'), 0, 'profile removed with its auth user');

select * from finish();
rollback;
