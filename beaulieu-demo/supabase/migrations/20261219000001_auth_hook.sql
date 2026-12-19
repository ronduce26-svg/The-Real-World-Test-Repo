-- Custom Access Token Hook (issue #15).
-- Plan: IMPLEMENTATION_PLAN.md decision D5 and section 6 (auth-custom-claims).
--
-- Supabase Auth calls this function before issuing every access token, at
-- sign-in and at each refresh. It:
--   - adds the claims app_role and account_status, read by the proxy to route
--     without a database query;
--   - refuses the token for a banned account, or a suspended one whose
--     suspension has no end or has not ended. A blocked person cannot sign in,
--     and their session ends at the next refresh (one hour at most).
--
-- RLS does not read these claims: a claim stays valid until the token expires,
-- so a demoted or banned admin would keep their rights for up to an hour. The
-- private.* helpers keep reading public.profiles, which takes effect at once.

create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  p record;
begin
  select role, account_status, status_until
    into p
    from public.profiles
   where id = (event ->> 'user_id')::uuid;

  -- Every user gets a profile at signup (trigger on_auth_user_created).
  -- Without one, issue the token unchanged: the app treats it as no access.
  if not found then
    return event;
  end if;

  if p.account_status = 'banned'
     or (p.account_status = 'suspended' and (p.status_until is null or p.status_until > now())) then
    return jsonb_build_object(
      'error', jsonb_build_object('http_code', 403, 'message', 'account_blocked')
    );
  end if;

  return jsonb_set(
    event,
    '{claims}',
    coalesce(event -> 'claims', '{}'::jsonb)
      || jsonb_build_object('app_role', p.role, 'account_status', p.account_status)
  );
end;
$$;

comment on function public.custom_access_token_hook(jsonb) is
  'Supabase Custom Access Token Hook: adds app_role and account_status, refuses blocked accounts. Callable by supabase_auth_admin only.';

revoke execute on function public.custom_access_token_hook(jsonb) from public, anon, authenticated;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
