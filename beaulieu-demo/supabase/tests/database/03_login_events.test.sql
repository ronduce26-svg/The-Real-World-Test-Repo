-- Login history writer and signup consent (issue #17).
begin;
select plan(8);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000c', 'user1@test.local', 'authenticated', 'authenticated',
   '{"first_name":"Ulysse","privacy_consent":true,"marketing_consent":false}'),
  ('00000000-0000-0000-0000-00000000000d', 'user2@test.local', 'authenticated', 'authenticated', '{}');

select isnt((select consent_at from public.profiles where id = '00000000-0000-0000-0000-00000000000c'), null, 'privacy consent at signup is timestamped');
select is((select consent_at from public.profiles where id = '00000000-0000-0000-0000-00000000000d'), null, 'no consent, no timestamp');

-- The server (secret key) records events.
set local role service_role;
select lives_ok(
  $$ select public.record_login_event('login', '00000000-0000-0000-0000-00000000000c', 'user1@test.local', '203.0.113.7', 'Firefox') $$,
  'the server records a login');
select lives_ok(
  $$ select public.record_login_event('login_failed', null, 'Inconnu@Test.local') $$,
  'the server records a failed login by email only');
reset role;
select isnt((select last_login_at from public.profiles where id = '00000000-0000-0000-0000-00000000000c'), null, 'a login updates last_login_at');
select is((select email from public.login_events where event = 'login_failed'), 'inconnu@test.local', 'emails are stored lowercase');

-- Users and visitors cannot call it.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);
set local role authenticated;
select throws_ok(
  $$ select public.record_login_event('login', '00000000-0000-0000-0000-00000000000d') $$,
  '42501', null, 'a logged-in user cannot write login history');
reset role;
set local role anon;
select throws_ok(
  $$ select public.record_login_event('login_failed', null, 'x@test.local') $$,
  '42501', null, 'a visitor cannot write login history');
reset role;

select * from finish();
rollback;
