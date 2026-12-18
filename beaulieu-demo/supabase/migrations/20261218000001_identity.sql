-- Identity tables: profiles, admin_notes, roles and statuses (issue #14).
-- Plan: IMPLEMENTATION_PLAN.md sections 2, 3.1 and 4; PHASE_1_AUTH_PROFILES.md step 2.

-- Private schema for helpers and trigger functions: not exposed by the API.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create type public.app_role as enum ('user', 'client', 'staff', 'admin');
create type public.account_status as enum ('active', 'rejected', 'suspended', 'banned');
create type public.audience as enum ('owner', 'tenant');

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------- profiles

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  first_name text,
  last_name text,
  phone text,
  avatar_path text,
  role public.app_role not null default 'user',
  account_status public.account_status not null default 'active',
  status_reason text,
  status_until timestamptz,
  audience public.audience[] not null default '{}',
  units_owned integer check (units_owned is null or units_owned >= 0),
  marketing_consent boolean not null default false,
  consent_at timestamptz,
  last_login_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Every status other than active needs a written reason.
  constraint profiles_status_reason_required
    check (account_status = 'active' or nullif(btrim(status_reason), '') is not null)
);

comment on table public.profiles is 'One row per Supabase user. Role and status change only through an admin or the SQL editor.';

create index profiles_role_idx on public.profiles (role);
create index profiles_account_status_idx on public.profiles (account_status);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

-- Profile created on signup.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, first_name, last_name)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(btrim(new.raw_user_meta_data ->> 'first_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'last_name'), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Email kept in sync with auth.
create or replace function private.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function private.handle_user_email_change();

-- Users that signed up before this migration get a profile too.
insert into public.profiles (id, email, first_name, last_name)
select
  u.id,
  coalesce(u.email, ''),
  nullif(btrim(u.raw_user_meta_data ->> 'first_name'), ''),
  nullif(btrim(u.raw_user_meta_data ->> 'last_name'), '')
from auth.users u
on conflict (id) do nothing;

-- ---------------------------------------------------------------- role helpers
-- Read the caller's role from profiles. Only active accounts get staff or admin
-- powers. Issue #15 will move these to JWT claims.

create or replace function private.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles
  where id = (select auth.uid()) and account_status = 'active';
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.current_app_role() = 'admin', false);
$$;

create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.current_app_role() in ('staff', 'admin'), false);
$$;

revoke execute on function private.current_app_role(), private.is_admin(), private.is_staff() from public, anon;
grant execute on function private.current_app_role(), private.is_admin(), private.is_staff() to authenticated;

-- ---------------------------------------------------------------- protections
-- Role, status and identity columns change only when the caller is an active
-- admin, or when there is no API caller (SQL editor, migrations, service key).
-- security invoker on purpose: current_user must be the calling role.

create or replace function private.protect_profile_columns()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (new.role is distinct from old.role
      or new.account_status is distinct from old.account_status
      or new.status_reason is distinct from old.status_reason
      or new.status_until is distinct from old.status_until
      or new.email is distinct from old.email
      or new.id is distinct from old.id)
     and current_user in ('authenticated', 'anon')
  then
    if not private.is_admin() then
      raise exception 'Only an admin can change role, status or email'
        using errcode = '42501';
    end if;

    -- An admin cannot demote, suspend or ban themselves.
    if new.id = (select auth.uid())
       and (new.role is distinct from 'admin' or new.account_status is distinct from 'active')
    then
      raise exception 'An admin cannot remove their own admin role or block their own account'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_columns
  before update on public.profiles
  for each row execute function private.protect_profile_columns();

-- ---------------------------------------------------------------- admin_notes

create table public.admin_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  body text not null check (length(btrim(body)) between 1 and 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.admin_notes is 'Internal notes about a user. Never visible to that user.';

create index admin_notes_user_id_created_at_idx on public.admin_notes (user_id, created_at desc);

create trigger admin_notes_set_updated_at
  before update on public.admin_notes
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------- RLS

alter table public.profiles enable row level security;
alter table public.admin_notes enable row level security;

revoke all on public.profiles, public.admin_notes from anon;
-- Profiles are created by trigger and deleted by cascade from auth.users.
revoke insert, delete on public.profiles from authenticated;

create policy profiles_select_own_or_staff
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select private.is_staff()));

create policy profiles_update_own_or_admin
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()))
  with check (id = (select auth.uid()) or (select private.is_admin()));

create policy admin_notes_select_staff
  on public.admin_notes for select
  to authenticated
  using ((select private.is_staff()));

create policy admin_notes_insert_staff_as_self
  on public.admin_notes for insert
  to authenticated
  with check ((select private.is_staff()) and author_id = (select auth.uid()));

create policy admin_notes_update_author_or_admin
  on public.admin_notes for update
  to authenticated
  using ((select private.is_staff()) and (author_id = (select auth.uid()) or (select private.is_admin())))
  with check ((select private.is_staff()) and (author_id = (select auth.uid()) or (select private.is_admin())));

create policy admin_notes_delete_author_or_admin
  on public.admin_notes for delete
  to authenticated
  using ((select private.is_staff()) and (author_id = (select auth.uid()) or (select private.is_admin())));
