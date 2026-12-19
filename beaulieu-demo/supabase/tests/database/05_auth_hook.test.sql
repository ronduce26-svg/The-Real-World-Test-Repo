-- Custom Access Token Hook (issue #15).
begin;
select plan(13);

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'hook-user@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a2', 'hook-admin@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a3', 'hook-banned@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a4', 'hook-susp@test.local', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000a2';
update public.profiles set account_status = 'banned', status_reason = 'test' where id = '00000000-0000-0000-0000-0000000000a3';
update public.profiles set account_status = 'suspended', status_reason = 'test' where id = '00000000-0000-0000-0000-0000000000a4';

create function pg_temp.event(uid text) returns jsonb language sql as $$
  select jsonb_build_object(
    'user_id', uid,
    'claims', jsonb_build_object('sub', uid, 'aud', 'authenticated', 'role', 'authenticated'),
    'authentication_method', 'password')
$$;

-- Who may call it
select ok(has_function_privilege('supabase_auth_admin', 'public.custom_access_token_hook(jsonb)', 'execute'), 'Supabase Auth can call the hook');
select ok(not has_function_privilege('authenticated', 'public.custom_access_token_hook(jsonb)', 'execute'), 'a logged-in user cannot call the hook');
select ok(not has_function_privilege('anon', 'public.custom_access_token_hook(jsonb)', 'execute'), 'a visitor cannot call the hook');

-- Claims
select is(public.custom_access_token_hook(pg_temp.event('00000000-0000-0000-0000-0000000000a1')) -> 'claims' ->> 'app_role', 'user', 'a user gets app_role user');
select is(public.custom_access_token_hook(pg_temp.event('00000000-0000-0000-0000-0000000000a1')) -> 'claims' ->> 'account_status', 'active', 'a user gets account_status active');
select is(public.custom_access_token_hook(pg_temp.event('00000000-0000-0000-0000-0000000000a1')) -> 'claims' ->> 'role', 'authenticated', 'the Postgres role claim is untouched');
select is(public.custom_access_token_hook(pg_temp.event('00000000-0000-0000-0000-0000000000a2')) -> 'claims' ->> 'app_role', 'admin', 'an admin gets app_role admin');

-- Blocking
select is(public.custom_access_token_hook(pg_temp.event('00000000-0000-0000-0000-0000000000a3')) -> 'error' ->> 'message', 'account_blocked', 'a banned account gets no token');
select is(public.custom_access_token_hook(pg_temp.event('00000000-0000-0000-0000-0000000000a4')) -> 'error' ->> 'http_code', '403', 'a suspension with no end blocks the token');

update public.profiles set status_until = now() + interval '1 day' where id = '00000000-0000-0000-0000-0000000000a4';
select ok(public.custom_access_token_hook(pg_temp.event('00000000-0000-0000-0000-0000000000a4')) ? 'error', 'a suspension that has not ended blocks the token');

update public.profiles set status_until = now() - interval '1 day' where id = '00000000-0000-0000-0000-0000000000a4';
select is(public.custom_access_token_hook(pg_temp.event('00000000-0000-0000-0000-0000000000a4')) -> 'claims' ->> 'account_status', 'suspended', 'an ended suspension gets a token again');

-- A role change shows in the next token
update public.profiles set role = 'staff' where id = '00000000-0000-0000-0000-0000000000a1';
select is(public.custom_access_token_hook(pg_temp.event('00000000-0000-0000-0000-0000000000a1')) -> 'claims' ->> 'app_role', 'staff', 'a role change shows in the next token');

-- Unknown user: token unchanged
select is(public.custom_access_token_hook(pg_temp.event('00000000-0000-0000-0000-0000000000ff')), pg_temp.event('00000000-0000-0000-0000-0000000000ff'), 'a user without profile gets the token unchanged');

select * from finish();
rollback;
