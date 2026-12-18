-- Login history writer and signup consent (issue #17).
-- Plan: IMPLEMENTATION_PLAN.md sections 3.1 (consent), 3.5 (login_events) and 7.2.

-- Login history is written by server code with the secret key, through this
-- function only: API roles cannot insert into login_events directly, and the
-- logged-in user cannot call it, so nobody forges their own history.
create or replace function public.record_login_event(
  p_event public.login_event_kind,
  p_user_id uuid default null,
  p_email text default null,
  p_ip inet default null,
  p_user_agent text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user_id is null and nullif(btrim(p_email), '') is null then
    raise exception 'A login event needs a user id or an email' using errcode = '22023';
  end if;

  insert into public.login_events (user_id, email, event, ip, user_agent)
  values (p_user_id, lower(nullif(btrim(p_email), '')), p_event, p_ip, left(p_user_agent, 500));

  if p_event = 'login' and p_user_id is not null then
    update public.profiles set last_login_at = now() where id = p_user_id;
  end if;
end;
$$;

revoke execute on function public.record_login_event(public.login_event_kind, uuid, text, inet, text) from public, anon, authenticated;
grant execute on function public.record_login_event(public.login_event_kind, uuid, text, inet, text) to service_role;

-- Signup form sends consent in the user metadata: the privacy policy
-- (required) and marketing emails (optional).
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, first_name, last_name, consent_at, marketing_consent)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(btrim(new.raw_user_meta_data ->> 'first_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'last_name'), ''),
    case when (new.raw_user_meta_data ->> 'privacy_consent') = 'true' then now() end,
    coalesce((new.raw_user_meta_data ->> 'marketing_consent') = 'true', false)
  );
  return new;
end;
$$;
