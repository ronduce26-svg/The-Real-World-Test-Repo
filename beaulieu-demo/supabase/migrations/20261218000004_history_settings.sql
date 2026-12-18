-- History, settings and notifications (issue #16).
-- Plan: IMPLEMENTATION_PLAN.md sections 3.5, 3.6, 3.7 and 4.
-- Event tables are append-only for every API role, admins included.
-- Retention purge (phase 6) runs as the database owner.

-- ---------------------------------------------------------------- event tables
-- Common format: id, entity_id, actor_id, action, before, after, reason, created_at.

create table public.session_events (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid not null,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  source_table text not null,
  source_id uuid not null,
  before jsonb,
  after jsonb,
  reason text,
  created_at timestamptz not null default now()
);
comment on table public.session_events is 'entity_id is the session; source_table and source_id point to the changed row (session, rule, exception or occurrence).';

create table public.booking_events (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid not null,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  before jsonb,
  after jsonb,
  reason text,
  created_at timestamptz not null default now()
);

create table public.account_events (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid not null,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  before jsonb,
  after jsonb,
  reason text,
  created_at timestamptz not null default now()
);

create table public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid,
  entity_table text not null,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  before jsonb,
  after jsonb,
  reason text,
  created_at timestamptz not null default now()
);

create table public.settings_events (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid not null,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  before jsonb,
  after jsonb,
  reason text,
  created_at timestamptz not null default now()
);

create type public.login_event_kind as enum ('login', 'login_failed', 'logout', 'password_reset');

create table public.login_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  email text,
  event public.login_event_kind not null,
  ip inet,
  user_agent text,
  created_at timestamptz not null default now(),
  constraint login_events_who check (user_id is not null or email is not null)
);

create type public.email_status as enum ('queued', 'sent', 'failed', 'bounced');

create table public.email_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  template text not null,
  recipient text not null,
  status public.email_status not null default 'queued',
  provider_id text,
  error text,
  created_at timestamptz not null default now()
);

create index session_events_entity_idx on public.session_events (entity_id, created_at desc);
create index booking_events_entity_idx on public.booking_events (entity_id, created_at desc);
create index account_events_entity_idx on public.account_events (entity_id, created_at desc);
create index admin_audit_log_entity_idx on public.admin_audit_log (entity_id, created_at desc);
create index settings_events_entity_idx on public.settings_events (entity_id, created_at desc);
create index login_events_user_idx on public.login_events (user_id, created_at desc);
create index email_log_user_idx on public.email_log (user_id, created_at desc);

-- Rows in event tables are never updated, by anyone.
create or replace function private.refuse_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'History rows cannot be changed' using errcode = '42501';
end;
$$;

create trigger session_events_no_update before update on public.session_events for each row execute function private.refuse_update();
create trigger booking_events_no_update before update on public.booking_events for each row execute function private.refuse_update();
create trigger account_events_no_update before update on public.account_events for each row execute function private.refuse_update();
create trigger admin_audit_log_no_update before update on public.admin_audit_log for each row execute function private.refuse_update();
create trigger settings_events_no_update before update on public.settings_events for each row execute function private.refuse_update();
create trigger login_events_no_update before update on public.login_events for each row execute function private.refuse_update();

-- ---------------------------------------------------------------- logging triggers

-- Generic: TG_ARGV[0] = event table, TG_ARGV[1] = column holding the entity id.
-- Updates that change nothing but updated_at or booked_count are not logged.
create or replace function private.log_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_row jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  new_row jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  row_data jsonb := coalesce(new_row, old_row);
  entity uuid := (row_data ->> tg_argv[1])::uuid;
  why text := coalesce(new_row ->> 'cancel_reason', new_row ->> 'status_reason', new_row ->> 'reason', old_row ->> 'reason');
  verb text := lower(tg_op);
begin
  if tg_op = 'UPDATE'
     and (old_row - 'updated_at' - 'booked_count') = (new_row - 'updated_at' - 'booked_count') then
    return null;
  end if;

  if tg_op = 'UPDATE' and new_row ? 'status' and old_row ->> 'status' is distinct from new_row ->> 'status' then
    verb := 'status:' || (new_row ->> 'status');
  end if;

  if tg_argv[0] = 'session_events' then
    insert into public.session_events (entity_id, actor_id, action, source_table, source_id, before, after, reason)
    values (entity, auth.uid(), verb, tg_table_name, (row_data ->> 'id')::uuid, old_row, new_row, why);
  elsif tg_argv[0] = 'booking_events' then
    insert into public.booking_events (entity_id, actor_id, action, before, after, reason)
    values (entity, auth.uid(), verb, old_row, new_row, why);
  elsif tg_argv[0] = 'settings_events' then
    insert into public.settings_events (entity_id, actor_id, action, before, after, reason)
    values (entity, auth.uid(), verb, old_row, new_row, why);
  end if;
  return null;
end;
$$;

-- Session history: the session and everything that shapes its slots.
-- Deleting a session also cascades to its children: their delete events are
-- logged too, and none of them depends on the deleted session row.
create trigger sessions_log after insert or update or delete on public.sessions
  for each row execute function private.log_change('session_events', 'id');
create trigger availability_rules_log after insert or update or delete on public.availability_rules
  for each row execute function private.log_change('session_events', 'session_id');
create trigger availability_exceptions_log after insert or update or delete on public.availability_exceptions
  for each row execute function private.log_change('session_events', 'session_id');
create trigger session_occurrences_log after insert or update or delete on public.session_occurrences
  for each row execute function private.log_change('session_events', 'session_id');

create trigger bookings_log after insert or update or delete on public.bookings
  for each row execute function private.log_change('booking_events', 'id');

-- Account history: role and status changes only.
create or replace function private.log_account_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    insert into public.account_events (entity_id, actor_id, action, before, after, reason)
    values (new.id, auth.uid(), 'role',
            jsonb_build_object('role', old.role), jsonb_build_object('role', new.role),
            new.status_reason);
  end if;
  if new.account_status is distinct from old.account_status
     or new.status_until is distinct from old.status_until then
    insert into public.account_events (entity_id, actor_id, action, before, after, reason)
    values (new.id, auth.uid(), 'status',
            jsonb_build_object('account_status', old.account_status, 'status_until', old.status_until),
            jsonb_build_object('account_status', new.account_status, 'status_until', new.status_until),
            new.status_reason);
  end if;
  return null;
end;
$$;

create trigger profiles_log_account_change
  after update of role, account_status, status_until on public.profiles
  for each row execute function private.log_account_change();

-- ---------------------------------------------------------------- settings and notifications

create table public.settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z0-9_.]+$'),
  value jsonb not null,
  description text,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger settings_set_updated_at before update on public.settings for each row execute function private.set_updated_at();
create trigger settings_log after insert or update or delete on public.settings
  for each row execute function private.log_change('settings_events', 'id');

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  link text check (link is null or link ~ '^/'),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_unread_idx on public.notifications (user_id, created_at desc) where read_at is null;

-- A user may only mark their own notifications as read.
create or replace function private.notifications_only_read_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') and not private.is_staff()
     and (to_jsonb(new) - 'read_at') is distinct from (to_jsonb(old) - 'read_at') then
    raise exception 'Only read_at can be changed' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger notifications_only_read_at before update on public.notifications
  for each row execute function private.notifications_only_read_at();

-- ---------------------------------------------------------------- RLS

alter table public.session_events enable row level security;
alter table public.booking_events enable row level security;
alter table public.account_events enable row level security;
alter table public.admin_audit_log enable row level security;
alter table public.settings_events enable row level security;
alter table public.login_events enable row level security;
alter table public.email_log enable row level security;
alter table public.settings enable row level security;
alter table public.notifications enable row level security;

revoke all on
  public.session_events, public.booking_events, public.account_events,
  public.admin_audit_log, public.settings_events, public.login_events,
  public.email_log, public.settings, public.notifications
from anon;

-- Append-only for every API role. Rows are written by triggers or, for
-- login_events, admin_audit_log and email_log, by server code (phases 1 to 5).
revoke insert, update, delete on
  public.session_events, public.booking_events, public.account_events,
  public.admin_audit_log, public.settings_events, public.login_events, public.email_log
from authenticated, service_role;

create policy session_events_select_staff on public.session_events for select to authenticated
  using ((select private.is_staff()));
create policy booking_events_select_own_or_staff on public.booking_events for select to authenticated
  using (
    (select private.is_staff())
    or exists (select 1 from public.bookings b where b.id = entity_id and b.user_id = (select auth.uid()))
  );
create policy account_events_select_staff on public.account_events for select to authenticated
  using ((select private.is_staff()));
create policy admin_audit_log_select_admin on public.admin_audit_log for select to authenticated
  using ((select private.is_admin()));
create policy settings_events_select_admin on public.settings_events for select to authenticated
  using ((select private.is_admin()));
create policy login_events_select_own_or_staff on public.login_events for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_staff()));
create policy email_log_select_staff on public.email_log for select to authenticated
  using ((select private.is_staff()));

create policy settings_select_staff on public.settings for select to authenticated
  using ((select private.is_staff()));
create policy settings_write_admin on public.settings for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy notifications_select_own on public.notifications for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_staff()));
create policy notifications_update_own on public.notifications for update to authenticated
  using (user_id = (select auth.uid()) or (select private.is_staff()))
  with check (user_id = (select auth.uid()) or (select private.is_staff()));
create policy notifications_insert_staff on public.notifications for insert to authenticated
  with check ((select private.is_staff()));
revoke delete on public.notifications from authenticated;
