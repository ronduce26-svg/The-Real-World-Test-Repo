-- Remaining tables: properties, sessions, bookings, history, settings (issue #16).
begin;
select plan(40);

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

-- 1. Every public table has RLS on.
select is(
  (select array_agg(tablename::text order by tablename) from pg_tables where schemaname = 'public' and not rowsecurity),
  null, 'RLS is enabled on every public table');

-- 2. Every table of the plan exists.
select tables_are('public', array[
  'profiles', 'admin_notes', 'properties', 'units', 'unit_photos', 'session_types', 'sessions',
  'availability_rules', 'availability_exceptions', 'session_occurrences', 'bookings', 'booking_notes',
  'waitlist_entries', 'login_events', 'session_events', 'booking_events', 'account_events',
  'admin_audit_log', 'email_log', 'settings_events', 'settings', 'notifications'
], 'public has exactly the planned tables');

-- Fixtures (as superuser).
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'staff@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000c', 'user1@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000d', 'user2@test.local', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000000a';
update public.profiles set role = 'staff' where id = '00000000-0000-0000-0000-00000000000b';

insert into public.properties (id, slug, name, address_line, city, is_active) values
  ('10000000-0000-0000-0000-000000000001', 'rue-principale', 'Rue Principale', '12 rue Principale', 'Sherbrooke', true),
  ('10000000-0000-0000-0000-000000000002', 'ancien-immeuble', 'Ancien', '1 rue Vieille', 'Sherbrooke', false);
insert into public.session_types (id, slug, name, audience) values
  ('20000000-0000-0000-0000-000000000001', 'audit-gratuit', 'Audit gratuit', 'owner');
insert into public.sessions (id, slug, session_type_id, title, status, max_slots) values
  ('30000000-0000-0000-0000-000000000001', 'audit-mars', '20000000-0000-0000-0000-000000000001', 'Audit', 'published', 2),
  ('30000000-0000-0000-0000-000000000002', 'brouillon', '20000000-0000-0000-0000-000000000001', 'Brouillon', 'draft', 1);
insert into public.session_occurrences (id, session_id, starts_at, ends_at, max_slots) values
  ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', now() + interval '2 days', now() + interval '2 days 30 minutes', 2),
  ('40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001', now() - interval '2 days', now() - interval '2 days' + interval '30 minutes', 2),
  ('40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000002', now() + interval '3 days', now() + interval '3 days 30 minutes', 1);

-- 3-7. Visitors see only what is public.
select pg_temp.act_as_anon();
select is((select count(*)::int from public.properties), 1, 'anon sees active properties only');
select is((select count(*)::int from public.sessions), 1, 'anon sees published sessions only');
select is((select count(*)::int from public.session_occurrences), 1, 'anon sees future occurrences of published sessions only');
select throws_ok($$ select * from public.bookings $$, '42501', null, 'anon cannot read bookings');
select throws_ok($$ select * from public.availability_rules $$, '42501', null, 'anon cannot read availability rules');
reset role;

-- 8-10. A regular user cannot write the catalogue or book directly.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select throws_ok(
  $$ insert into public.sessions (slug, session_type_id, title) values ('pirate', '20000000-0000-0000-0000-000000000001', 'x') $$,
  '42501', null, 'a user cannot create a session');
select throws_ok(
  $$ insert into public.bookings (occurrence_id, session_id, user_id) values ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000c') $$,
  '42501', null, 'a user cannot insert a booking directly (book_occurrence comes in phase 3)');
select is((select count(*)::int from public.session_types), 1, 'a user reads active session types');
reset role;

-- 11-13. Staff manages sessions but not types or properties.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select lives_ok(
  $$ insert into public.availability_rules (session_id, weekday, start_time, end_time, slot_duration_min) values ('30000000-0000-0000-0000-000000000001', 2, '18:00', '20:00', 30) $$,
  'staff can add an availability rule');
select throws_ok(
  $$ insert into public.session_types (slug, name, audience) values ('visite', 'Visite', 'tenant') $$,
  '42501', null, 'staff cannot create a session type');
select is((select count(*)::int from public.sessions), 2, 'staff sees draft sessions too');
reset role;

-- 14-15. Admin manages types and properties.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok(
  $$ insert into public.session_types (slug, name, audience) values ('visite', 'Visite', 'tenant') $$,
  'admin can create a session type');
select lives_ok(
  $$ insert into public.units (property_id, label, rooms) values ('10000000-0000-0000-0000-000000000001', '4½ au 2e', 4.5) $$,
  'admin can add a unit');
reset role;

-- 16-23. Bookings: reference, seats, capacity, promotion, privacy.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
insert into public.bookings (id, occurrence_id, session_id, user_id, status, source) values
  ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000c', 'pending', 'admin');
reset role;
select matches((select reference from public.bookings where id = '50000000-0000-0000-0000-000000000001'), '^BL-[2-9A-HJKMNP-Z]{6}$', 'booking gets a BL- reference');
select is((select booked_count from public.session_occurrences where id = '40000000-0000-0000-0000-000000000001'), 1, 'booked_count follows bookings');
select throws_ok(
  $$ insert into public.bookings (occurrence_id, session_id, user_id) values ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000c') $$,
  '23505', null, 'one active booking per user and occurrence');
select throws_ok(
  $$ insert into public.bookings (occurrence_id, session_id, user_id, seats) values ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000d', 2) $$,
  '23514', null, 'overbooking is refused');
select throws_ok(
  $$ insert into public.bookings (occurrence_id, session_id, user_id) values ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000d') $$,
  '23514', null, 'session_id must match the occurrence');
insert into public.bookings (occurrence_id, session_id, user_id) values
  ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000d');
select is((select status::text from public.session_occurrences where id = '40000000-0000-0000-0000-000000000001'), 'full', 'occurrence turns full at capacity');
update public.bookings set status = 'confirmed' where id = '50000000-0000-0000-0000-000000000001';
select is((select role::text from public.profiles where id = '00000000-0000-0000-0000-00000000000c'), 'client', 'first confirmed booking turns a user into a client');
update public.bookings set status = 'cancelled_by_client', cancel_reason = 'Empêchement' where id = '50000000-0000-0000-0000-000000000001';
select is(
  (select array[role::text, status::text] from public.profiles, public.session_occurrences
   where profiles.id = '00000000-0000-0000-0000-00000000000c' and session_occurrences.id = '40000000-0000-0000-0000-000000000001'),
  array['client', 'scheduled'], 'cancelling frees the seat and the client stays a client');

-- 24-27. Each person sees only their own bookings; internal notes stay internal.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
insert into public.booking_notes (booking_id, author_id, body) values ('50000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'Rappeler lundi');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.bookings), 1, 'a client sees only their own bookings');
select is((select count(*)::int from public.booking_notes), 0, 'a client never sees internal booking notes');
select ok((select count(*)::int from public.booking_events) >= 3, 'a client sees the history of their own booking');
select is_empty(
  $$ update public.bookings set seats = 1 where id = '50000000-0000-0000-0000-000000000001' returning id $$,
  'a client cannot edit a booking directly');
reset role;

-- 28-34. History.
select is(
  (select count(*)::int from public.account_events where entity_id = '00000000-0000-0000-0000-00000000000c' and action = 'role'),
  1, 'role change written to account_events');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
update public.profiles set account_status = 'rejected', status_reason = 'Doublon' where id = '00000000-0000-0000-0000-00000000000d';
reset role;
select results_eq(
  $$ select actor_id, reason from public.account_events where entity_id = '00000000-0000-0000-0000-00000000000d' and action = 'status' $$,
  $$ values ('00000000-0000-0000-0000-00000000000a'::uuid, 'Doublon'::text) $$,
  'status change records the admin and the reason');
select ok(
  (select count(*) from public.session_events where entity_id = '30000000-0000-0000-0000-000000000001' and source_table = 'availability_rules') = 1,
  'rule changes are written to the session history');
select is(
  (select count(*)::int from public.session_events where source_id = '40000000-0000-0000-0000-000000000001' and action <> 'insert'),
  2, 'occurrence history logs status changes (full, scheduled), not every seat count');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select throws_ok($$ delete from public.account_events $$, '42501', null, 'an admin cannot delete history');
select throws_ok($$ update public.booking_events set reason = 'x' $$, '42501', null, 'an admin cannot edit history');
select throws_ok(
  $$ insert into public.login_events (user_id, event) values ('00000000-0000-0000-0000-00000000000a', 'login') $$,
  '42501', null, 'nobody forges a login event through the API');
reset role;

-- 35. Even the database owner cannot edit history rows.
select throws_ok($$ update public.account_events set reason = 'x' $$, '42501', null, 'history rows cannot be updated, even by the owner');

-- 36-37. Settings.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select throws_ok(
  $$ insert into public.settings (key, value) values ('booking.cancel_deadline_hours', '24') $$,
  '42501', null, 'staff cannot change settings');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into public.settings (key, value) values ('booking.cancel_deadline_hours', '24');
reset role;
select is((select count(*)::int from public.settings_events), 1, 'settings changes are logged');

-- 38-40. Notifications.
insert into public.notifications (id, user_id, kind, title) values
  ('60000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000c', 'booking', 'Réservation reçue'),
  ('60000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000d', 'booking', 'Autre');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.notifications), 1, 'a user sees only their own notifications');
select lives_ok($$ update public.notifications set read_at = now() where id = '60000000-0000-0000-0000-000000000001' $$, 'a user marks a notification as read');
select throws_ok($$ update public.notifications set title = 'x' where id = '60000000-0000-0000-0000-000000000001' $$, '42501', null, 'a user cannot rewrite a notification');
reset role;

select * from finish();
rollback;
