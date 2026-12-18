-- Bookings and waitlist (issue #16).
-- Plan: IMPLEMENTATION_PLAN.md sections 2 (user to client), 3.4, 3.7 and 4.
-- book_occurrence, cancel_booking and cancel_occurrence come in phase 3.
-- Until then nobody books through the API: only staff writes bookings.

create type public.booking_status as enum (
  'pending', 'confirmed', 'cancelled_by_client', 'cancelled_by_admin',
  'cancelled_session', 'attended', 'no_show'
);
create type public.booking_source as enum ('web', 'admin');

-- Short readable reference, e.g. BL-7K3F9Q. No 0, O, 1, I, L to avoid confusion.
create or replace function private.generate_booking_reference()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  ref text := 'BL-';
begin
  for i in 1..6 loop
    ref := ref || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  return ref;
end;
$$;

grant execute on function private.generate_booking_reference() to authenticated;

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default private.generate_booking_reference()
    check (reference ~ '^BL-[2-9A-HJKMNP-Z]{6}$'),
  occurrence_id uuid not null references public.session_occurrences (id) on delete restrict,
  session_id uuid not null references public.sessions (id) on delete restrict,
  user_id uuid not null references public.profiles (id) on delete restrict,
  seats integer not null default 1 check (seats > 0),
  status public.booking_status not null default 'pending',
  price_cents_snapshot integer not null default 0 check (price_cents_snapshot >= 0),
  currency text not null default 'CAD' check (currency ~ '^[A-Z]{3}$'),
  answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object'),
  client_note text,
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  cancelled_by uuid references public.profiles (id) on delete set null,
  cancel_reason text,
  attended_at timestamptz,
  source public.booking_source not null default 'web',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.bookings is 'Internal staff notes live in booking_notes, so a client can never read them.';

create index bookings_occurrence_id_status_idx on public.bookings (occurrence_id, status);
create index bookings_user_id_status_idx on public.bookings (user_id, status);
create index bookings_session_id_idx on public.bookings (session_id);

-- One active booking per person per occurrence.
create unique index bookings_one_active_per_user_occurrence
  on public.bookings (user_id, occurrence_id)
  where status in ('pending', 'confirmed');

-- session_id must match the occurrence's session.
create or replace function private.bookings_check_session()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.session_occurrences o
    where o.id = new.occurrence_id and o.session_id = new.session_id
  ) then
    raise exception 'session_id does not match the occurrence' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger bookings_check_session
  before insert or update of occurrence_id, session_id on public.bookings
  for each row execute function private.bookings_check_session();

-- booked_count on the occurrence follows the bookings that hold a seat.
-- The capacity check on session_occurrences refuses overbooking.
create or replace function private.refresh_booked_count(p_occurrence_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  seats_taken integer;
begin
  select coalesce(sum(seats), 0) into seats_taken
  from public.bookings
  where occurrence_id = p_occurrence_id
    and status in ('pending', 'confirmed', 'attended', 'no_show');

  update public.session_occurrences
  set booked_count = seats_taken,
      status = case
        when status in ('cancelled', 'completed') then status
        when seats_taken >= max_slots then 'full'::public.occurrence_status
        else 'scheduled'::public.occurrence_status
      end
  where id = p_occurrence_id;
end;
$$;

create or replace function private.bookings_refresh_booked_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    perform private.refresh_booked_count(old.occurrence_id);
  end if;
  if tg_op in ('INSERT', 'UPDATE') and (tg_op = 'INSERT' or new.occurrence_id is distinct from old.occurrence_id or new.status is distinct from old.status or new.seats is distinct from old.seats) then
    perform private.refresh_booked_count(new.occurrence_id);
  end if;
  return null;
end;
$$;

create trigger bookings_refresh_booked_count
  after insert or update or delete on public.bookings
  for each row execute function private.bookings_refresh_booked_count();

-- First confirmed booking turns a user into a client. Clients stay clients.
create or replace function private.bookings_promote_client()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'confirmed' and (tg_op = 'INSERT' or old.status is distinct from 'confirmed') then
    update public.profiles set role = 'client' where id = new.user_id and role = 'user';
  end if;
  return null;
end;
$$;

create trigger bookings_promote_client
  after insert or update of status on public.bookings
  for each row execute function private.bookings_promote_client();

create table public.booking_notes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  body text not null check (length(btrim(body)) between 1 and 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.booking_notes is 'Internal notes on a booking (plan: bookings.internal_note). Staff only.';

create index booking_notes_booking_id_idx on public.booking_notes (booking_id, created_at desc);

create table public.waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  occurrence_id uuid not null references public.session_occurrences (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  position integer not null check (position > 0),
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint waitlist_entries_unique_user unique (occurrence_id, user_id),
  constraint waitlist_entries_unique_position unique (occurrence_id, position)
);

create trigger bookings_set_updated_at before update on public.bookings for each row execute function private.set_updated_at();
create trigger booking_notes_set_updated_at before update on public.booking_notes for each row execute function private.set_updated_at();
create trigger waitlist_entries_set_updated_at before update on public.waitlist_entries for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------- RLS

alter table public.bookings enable row level security;
alter table public.booking_notes enable row level security;
alter table public.waitlist_entries enable row level security;

revoke all on public.bookings, public.booking_notes, public.waitlist_entries from anon;

create policy bookings_select_own_or_staff on public.bookings for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_staff()));
create policy bookings_write_staff on public.bookings for all to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));

create policy booking_notes_select_staff on public.booking_notes for select to authenticated
  using ((select private.is_staff()));
create policy booking_notes_insert_staff_as_self on public.booking_notes for insert to authenticated
  with check ((select private.is_staff()) and author_id = (select auth.uid()));
create policy booking_notes_change_author_or_admin on public.booking_notes for update to authenticated
  using ((select private.is_staff()) and (author_id = (select auth.uid()) or (select private.is_admin())))
  with check ((select private.is_staff()) and (author_id = (select auth.uid()) or (select private.is_admin())));
create policy booking_notes_delete_author_or_admin on public.booking_notes for delete to authenticated
  using ((select private.is_staff()) and (author_id = (select auth.uid()) or (select private.is_admin())));

create policy waitlist_entries_select_own_or_staff on public.waitlist_entries for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_staff()));
create policy waitlist_entries_write_staff on public.waitlist_entries for all to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
