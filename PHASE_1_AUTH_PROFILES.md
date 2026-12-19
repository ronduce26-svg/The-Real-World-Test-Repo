# Phase 1: database, auth, roles and mockup dashboards

This document replaces the phase 1 section of `IMPLEMENTATION_PLAN.md` (section 11).
The rest of the plan (data model, security, routes, UI rules, branding) still applies.

## Why the order changed

The original phase 1 built only the identity tables and added the others phase by phase.
The new order builds the whole database first, then the auth pages, then roles, then
two mockup dashboards. The goal is a testable loop early: sign up, log in, land on the
right dashboard for your role.

## Steps

Each step is one or more GitHub issues, all sub-issues of #9. Work them in this order.

### Step 1. Supabase setup (#10)

- Hosted project `beaulieu-gestion` in `ca-central-1` (done).
- `beaulieu-demo/.env.example` with `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` (server only).
- `.env.local` git-ignored.
- `supabase init` in `beaulieu-demo/supabase/`, `supabase start` works locally.

### Step 2. All tables (#14, #16)

Every table of `IMPLEMENTATION_PLAN.md` section 3, with enums, indexes and constraints
(section 3.7), split into two migrations so each PR stays reviewable:

- **#14 Identity and roles**: enums `app_role` (`user`, `client`, `staff`, `admin`) and
  `account_status` (`active`, `rejected`, `suspended`, `banned`), `profiles`,
  `admin_notes`. Profile created on signup with role `user` and status `active`.
  Trigger that blocks changes to `role`, `account_status`, `status_reason` and
  `status_until` unless the caller is an admin **or** the change comes from the SQL
  editor or a migration (no `auth.uid()`). That exception is what lets us create the
  first admin by hand (step 4).
- **#16 Everything else**: `properties`, `units`, `unit_photos`, `session_types`,
  `sessions`, `availability_rules`, `availability_exceptions`, `session_occurrences`,
  `bookings`, `waitlist_entries`, `login_events`, `session_events`, `booking_events`,
  `account_events`, `admin_audit_log`, `email_log`, `settings_events`, `settings`,
  `notifications`. Event tables append-only. Trigger `user` to `client` on the first
  confirmed booking.

Rules for both:

- RLS enabled on every table. Policies from section 4. A table with no policy yet is
  readable by nobody, which is the safe default.
- pgTAP tests for each policy and trigger.
- Types generated with `supabase gen types` and committed.

Not in this step, left to the phase that uses them: `book_occurrence`,
`cancel_booking`, `cancel_occurrence`, `generate_occurrences`, pg_cron jobs, Edge
Functions, storage buckets.

### Step 3. Signup and login pages (#13, #17)

- **#13**: Supabase clients (server, browser, middleware) and session refresh in
  `proxy.ts`, ported from Ducev1.
- **#17**: `/inscription`, `/verifier-courriel`, `/connexion`, `/deconnexion`.
  Each login, failed login and logout writes a `login_events` row (no UI for it yet).

Email confirmation: locally, emails land in the local mail catcher that
`supabase start` runs, so no SMTP is needed. On the hosted project, the built-in
Supabase mailer only sends to the project's team members and is heavily rate-limited.
Real signups on Vercel need Resend (#11) first.

### Step 4. Roles (#15, #20, #22)

- **#15**: Auth Hook that copies `role` and `account_status` into the JWT and refuses a
  token to suspended or banned accounts. **Done**: claims `app_role` and
  `account_status`, read by the proxy. RLS keeps reading `profiles` (see D5 in the
  plan). After promoting someone, they must sign in again to reach `/admin`.
- **#20**: `proxy.ts` and a server-side guard redirect by role: not logged in to
  `/connexion?next=…`, wrong role to `/acces-refuse`, suspended or banned to
  `/compte-suspendu`.
- **#22**: the first admin is created by hand. Sign up normally, then run in the
  Supabase SQL editor:

  ```sql
  update public.profiles set role = 'admin' where email = '<admin email>';
  ```

  The user logs out and back in so the new role reaches the JWT.

### Step 5. Mockup dashboards (#21)

Two pages with fake data, only to prove that roles route correctly:

- `/admin` for `staff` and `admin`: sidebar, a few placeholder cards (bookings today,
  new signups), the current user's name and role.
- `/espace` for `user` and `client`: next booking placeholder, empty state, the current
  user's name and role.

shadcn components, toasts at the top left, branding of section 9. No real queries
except the current profile.

### Step 6. Profile page and account menu (#19)

Every logged-in person, whatever their role, has a profile page and reaches it
from an account menu on the home page.

- **Account menu on the home page.** For a logged-in visitor, the navbar shows a
  round profile button instead of the login link: their avatar if they uploaded
  one, otherwise a placeholder with their initials. Clicking it opens a dropdown
  with three entries: **Tableau de bord** (`/espace` for `user` and `client`,
  `/admin` for `staff` and `admin`), **Profil** (link to `/compte`) and
  **Se déconnecter** (the existing logout route, unchanged). Logged-out visitors
  keep the current navbar. The same menu sits in the header of `/espace`,
  `/admin` and `/compte`.
- **Profile page `/compte`.** Open to every role (`user`, `client`, `staff`,
  `admin`). Shows email (read-only), first name, last name, phone and avatar;
  the person edits their own fields and uploads or removes their avatar.
- **Avatar storage.** Private bucket `avatars`, files named `<user id>/<uuid>.<ext>`,
  JPEG, PNG or WebP, 5 MB max. A `user` or `client` reads only their own picture;
  `staff` and `admin` read every picture. Only the owner writes it.
  The page shows it through a short-lived signed URL.

Checklist:

- [x] Private `avatars` bucket and its storage policies, with pgTAP tests
- [x] Navbar: profile button with avatar or initials placeholder, only when logged in
- [x] Dropdown with **Tableau de bord** (by role), **Profil** (`/compte`) and **Se déconnecter** (existing route)
- [x] `/compte` reachable by every role, redirects to `/connexion?next=/compte` when logged out
- [x] Edit first name, last name and phone, with validation and a top-left toast
- [x] Upload, replace and remove the avatar; the navbar button updates after the change
- [x] Keyboard and screen reader: the menu opens with Enter, closes with Escape, has a label

## Exit criteria

1. A visitor signs up, confirms the email (local mail catcher) and logs in.
2. After login, a `user` lands on `/espace` and sees their role.
3. The same `user` typing `/admin` lands on `/acces-refuse`.
4. An admin created by the SQL above logs in and reaches `/admin`.
5. A user set to `banned` in the SQL editor can no longer log in.
6. Any logged-in person opens the account menu from the home page, reaches `/compte`,
   edits their name and uploads an avatar that then shows in the menu.
7. All pgTAP tests pass in CI.

## Moved out of phase 1

- **#18** password reset, and the security page of #19 (password change, login
  history): after phase 1, before bookings. The profile page itself is back in
  phase 1 (step 6).
- Seed data: replaced by the manual admin. pgTAP tests create their own data.
