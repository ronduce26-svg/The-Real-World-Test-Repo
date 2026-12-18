-- Properties and sessions (issue #16).
-- Plan: IMPLEMENTATION_PLAN.md sections 3.2, 3.3, 3.7 and 4.
-- Functions that generate or cancel occurrences come in phase 2.

-- Public policies below call the role helpers for visitors too. They return
-- false without a logged-in user. The private schema is not exposed by the API.
grant usage on schema private to anon;
grant execute on function private.current_app_role(), private.is_admin(), private.is_staff() to anon;

create type public.unit_status as enum ('available', 'rented', 'off_market');
create type public.session_status as enum ('draft', 'published', 'paused', 'archived');
create type public.location_mode as enum ('on_site', 'phone', 'video');
create type public.exception_kind as enum ('closed', 'extra', 'capacity');
create type public.occurrence_status as enum ('scheduled', 'full', 'cancelled', 'completed');
create type public.occurrence_source as enum ('rule', 'exception', 'manual');

-- ---------------------------------------------------------------- properties

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  address_line text not null,
  city text not null,
  postal_code text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.units (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  label text not null,
  rooms numeric(3, 1) check (rooms is null or rooms > 0),
  rent_cents integer check (rent_cents is null or rent_cents >= 0),
  available_from date,
  status public.unit_status not null default 'available',
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index units_property_id_idx on public.units (property_id);

create table public.unit_photos (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units (id) on delete cascade,
  storage_path text not null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index unit_photos_unit_id_position_idx on public.unit_photos (unit_id, position);

-- ---------------------------------------------------------------- sessions

create table public.session_types (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  audience public.audience not null,
  description text,
  default_duration_min integer not null default 30 check (default_duration_min > 0),
  default_max_slots integer not null default 1 check (default_max_slots > 0),
  default_price_cents integer not null default 0 check (default_price_cents >= 0),
  default_location_mode public.location_mode not null default 'on_site',
  color text check (color is null or color ~ '^#[0-9a-fA-F]{6}$'),
  requires_approval boolean not null default false,
  is_active boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  session_type_id uuid not null references public.session_types (id) on delete restrict,
  title text not null,
  summary text,
  description text,
  cover_path text,
  status public.session_status not null default 'draft',
  max_slots integer not null default 1 check (max_slots > 0),
  min_slots integer check (min_slots is null or min_slots > 0),
  max_bookings_per_user integer not null default 1 check (max_bookings_per_user > 0),
  price_cents integer not null default 0 check (price_cents >= 0),
  currency text not null default 'CAD' check (currency ~ '^[A-Z]{3}$'),
  pricing_note text,
  location_mode public.location_mode not null default 'on_site',
  property_id uuid references public.properties (id) on delete set null,
  unit_id uuid references public.units (id) on delete set null,
  location_label text,
  address text,
  active_from date not null default current_date,
  active_until date,
  booking_opens_hours_before integer not null default 720 check (booking_opens_hours_before > 0),
  booking_closes_hours_before integer not null default 12 check (booking_closes_hours_before >= 0),
  cancel_deadline_hours integer not null default 24 check (cancel_deadline_hours >= 0),
  cancelled_at timestamptz,
  cancelled_by uuid references public.profiles (id) on delete set null,
  cancel_reason text,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sessions_min_le_max check (min_slots is null or min_slots <= max_slots),
  constraint sessions_period check (active_until is null or active_until >= active_from),
  constraint sessions_booking_window check (booking_closes_hours_before < booking_opens_hours_before),
  constraint sessions_cancel_reason_required check (cancelled_at is null or nullif(btrim(cancel_reason), '') is not null)
);

comment on column public.sessions.location_label is 'Video links are not stored here: they must stay hidden until a booking is confirmed (decided in phase 3).';

create index sessions_session_type_id_idx on public.sessions (session_type_id);
create index sessions_status_idx on public.sessions (status);

create table public.availability_rules (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  slot_duration_min integer not null check (slot_duration_min > 0),
  slot_interval_min integer not null default 0 check (slot_interval_min >= 0),
  valid_from date,
  valid_until date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint availability_rules_times check (end_time > start_time),
  constraint availability_rules_period check (valid_until is null or valid_from is null or valid_until >= valid_from)
);

create index availability_rules_session_id_idx on public.availability_rules (session_id);

create table public.availability_exceptions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  date date not null,
  kind public.exception_kind not null,
  start_time time,
  end_time time,
  max_slots integer check (max_slots is null or max_slots > 0),
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint availability_exceptions_times check (
    (start_time is null and end_time is null) or (start_time is not null and end_time is not null and end_time > start_time)
  ),
  constraint availability_exceptions_extra_has_times check (kind <> 'extra' or start_time is not null),
  constraint availability_exceptions_capacity_has_slots check (kind <> 'capacity' or max_slots is not null)
);

create index availability_exceptions_session_id_date_idx on public.availability_exceptions (session_id, date);

create table public.session_occurrences (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  max_slots integer not null check (max_slots > 0),
  booked_count integer not null default 0 check (booked_count >= 0),
  status public.occurrence_status not null default 'scheduled',
  cancelled_at timestamptz,
  cancelled_by uuid references public.profiles (id) on delete set null,
  cancel_reason text,
  source public.occurrence_source not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint session_occurrences_unique_start unique (session_id, starts_at),
  constraint session_occurrences_times check (ends_at > starts_at),
  constraint session_occurrences_capacity check (booked_count <= max_slots),
  constraint session_occurrences_cancel_reason_required check (status <> 'cancelled' or nullif(btrim(cancel_reason), '') is not null)
);

create index session_occurrences_starts_at_idx on public.session_occurrences (starts_at);

-- ---------------------------------------------------------------- updated_at

create trigger properties_set_updated_at before update on public.properties for each row execute function private.set_updated_at();
create trigger units_set_updated_at before update on public.units for each row execute function private.set_updated_at();
create trigger unit_photos_set_updated_at before update on public.unit_photos for each row execute function private.set_updated_at();
create trigger session_types_set_updated_at before update on public.session_types for each row execute function private.set_updated_at();
create trigger sessions_set_updated_at before update on public.sessions for each row execute function private.set_updated_at();
create trigger availability_rules_set_updated_at before update on public.availability_rules for each row execute function private.set_updated_at();
create trigger availability_exceptions_set_updated_at before update on public.availability_exceptions for each row execute function private.set_updated_at();
create trigger session_occurrences_set_updated_at before update on public.session_occurrences for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------- RLS
-- Public (anon and authenticated): active properties and units, active types,
-- published sessions, their future non-cancelled occurrences.
-- Staff: read everything, write sessions, rules, exceptions and occurrences.
-- Admin: also writes properties, units, photos and session types.

alter table public.properties enable row level security;
alter table public.units enable row level security;
alter table public.unit_photos enable row level security;
alter table public.session_types enable row level security;
alter table public.sessions enable row level security;
alter table public.availability_rules enable row level security;
alter table public.availability_exceptions enable row level security;
alter table public.session_occurrences enable row level security;

revoke insert, update, delete on
  public.properties, public.units, public.unit_photos, public.session_types,
  public.sessions, public.availability_rules, public.availability_exceptions,
  public.session_occurrences
from anon;
revoke select on public.availability_rules, public.availability_exceptions from anon;

-- properties
create policy properties_select_public on public.properties for select to anon, authenticated
  using (is_active or (select private.is_staff()));
create policy properties_write_admin on public.properties for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- units
create policy units_select_public on public.units for select to anon, authenticated
  using (
    (select private.is_staff())
    or (status <> 'off_market' and exists (select 1 from public.properties p where p.id = property_id and p.is_active))
  );
create policy units_write_admin on public.units for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- unit_photos
create policy unit_photos_select_public on public.unit_photos for select to anon, authenticated
  using (
    (select private.is_staff())
    or exists (
      select 1 from public.units u join public.properties p on p.id = u.property_id
      where u.id = unit_id and u.status <> 'off_market' and p.is_active
    )
  );
create policy unit_photos_write_admin on public.unit_photos for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- session_types
create policy session_types_select_public on public.session_types for select to anon, authenticated
  using (is_active or (select private.is_staff()));
create policy session_types_write_admin on public.session_types for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- sessions
create policy sessions_select_public on public.sessions for select to anon, authenticated
  using (status = 'published' or (select private.is_staff()));
create policy sessions_write_staff on public.sessions for all to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));

-- availability rules and exceptions: staff only
create policy availability_rules_staff on public.availability_rules for all to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy availability_exceptions_staff on public.availability_exceptions for all to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));

-- session_occurrences
create policy session_occurrences_select_public on public.session_occurrences for select to anon, authenticated
  using (
    (select private.is_staff())
    or (
      status in ('scheduled', 'full')
      and starts_at > now()
      and exists (select 1 from public.sessions s where s.id = session_id and s.status = 'published')
    )
  );
create policy session_occurrences_write_staff on public.session_occurrences for all to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
