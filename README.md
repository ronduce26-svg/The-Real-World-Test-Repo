# The Real World Test

Working repo for **Beaulieu Gestion Locative**, a property management company for owners of multiplexes and small buildings in Laval, Montréal-Nord and the Rive-Nord (Québec).

## What this is

Today the repo holds the company's **marketing site**: a static Next.js demo (built with v0) whose only conversion is a free portfolio audit request. Nothing is stored: the audit form shows a confirmation and sends nothing.

The next step is a **portal** on top of it, planned in [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md):

- **Owners** book their free audit or an appointment.
- **Prospective tenants** book a visit of an available unit.
- **The Beaulieu team** manages sessions, availability, bookings, clients and roles from an admin space, with full history.

No code of the portal exists yet. Work starts with the prerequisites (#8), then phase 1 (#9).

> The metrics, testimonials and contact details on the landing page are placeholders, not real business data.

## Stack

### Current (`beaulieu-demo/`)

| Area | Tool |
|---|---|
| Framework | Next.js 16.3 (App Router), React 19 |
| Language | TypeScript 5.7, type checking on at build |
| Styling | Tailwind CSS 4, `tw-animate-css`, design tokens in `app/globals.css` |
| UI components | shadcn/ui on Base UI 1.5 (`components/ui/`), Lucide icons |
| Forms | React Hook Form + Zod |
| Motion | Framer Motion |
| Font | Geist (`next/font/google`) |
| Analytics | `@vercel/analytics` |
| Package manager | pnpm 9 (pnpm 12 refuses the current lockfile) |
| Lint | ESLint 9 flat config, `eslint-config-next` |

### Planned (see the plan)

Supabase in `ca-central-1`: Postgres with Row Level Security, Auth, Storage, Edge Functions and pg_cron. Resend for email. pgTAP for database tests. No online payment for now.

## Repo layout

```
.
├── beaulieu-demo/            Next.js site
│   ├── app/                  Routes: / and /contact
│   ├── components/
│   │   ├── site-app.tsx      All page sections, navbar, footer, audit modal
│   │   └── ui/               shadcn components
│   ├── lib/
│   │   ├── site-content.ts   Landing copy: stats, services, pricing, FAQ
│   │   └── modal-context.tsx Shared state for the audit modal
│   └── public/               Images and icons
├── .github/workflows/ci.yml  CI
├── IMPLEMENTATION_PLAN.md    Backend, pages, branding guide, phases
├── GITHUB_ISSUES_GUIDE.md    How work is tracked (read it before contributing)
└── README.md
```

## Run it locally

Requires Node.js 20 or later. Use pnpm 9 through `npx` if you do not have it installed.

```bash
cd beaulieu-demo
```

```bash
npx pnpm@9 install
```

```bash
npx pnpm@9 dev
```

Then open http://localhost:3000. The current pages need no environment variables.

### Local Supabase

Requires Docker. The Supabase CLI is a dev dependency, no global install.

```bash
npx pnpm@9 db:start
```

```bash
npx pnpm@9 exec supabase status
```

Copy `.env.example` to `.env.local` and fill it with `API_URL`, `PUBLISHABLE_KEY` and `SECRET_KEY` from `supabase status`. Local Studio runs on http://127.0.0.1:54323. Signup confirmation emails land in Mailpit on http://127.0.0.1:54324: email confirmation is on locally, as on the hosted project.

The Custom Access Token Hook (`public.custom_access_token_hook`) is enabled locally by `supabase/config.jsonc`. On the hosted project it must be turned on once by hand: Supabase dashboard, **Authentication > Hooks**, add a **Customize Access Token (JWT) Claims** hook, type **Postgres**, schema `public`, function `custom_access_token_hook`. Until then the app still works: the proxy falls back to reading `profiles`. A role change shows in the token at the next sign-in or refresh (one hour at most); blocked accounts are refused at sign-in and at the next refresh.

### Scripts (in `beaulieu-demo/`)

| Command | What it does |
|---|---|
| `pnpm dev` | Dev server |
| `pnpm build` | Production build, fails on type errors |
| `pnpm start` | Serves the production build |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm lint` | ESLint |
| `pnpm db:start` | Starts local Supabase (Docker) |
| `pnpm db:stop` | Stops it |
| `pnpm db:reset` | Recreates the local database from the migrations |
| `pnpm db:test` | Runs the pgTAP database tests |
| `pnpm db:types` | Regenerates `lib/database.types.ts` from the local database |

`next dev` generates `AGENTS.md` and `CLAUDE.md` in `beaulieu-demo/`. They are committed on purpose.

## How we work

- **Every change starts from an issue.** Read [`GITHUB_ISSUES_GUIDE.md`](GITHUB_ISSUES_GUIDE.md): labels, issue template, branch and commit naming, closing rules. AI agents must read it at the start of every session.
- **The board** ([The Real World Test project](https://github.com/users/ronduce26-svg/projects/2)) shows the repo's issues and pull requests automatically. The issue is the source of truth.
- **`main` is protected**: no direct push, no force push, every change goes through a pull request that closes its issue (`Closes #N`).
- **CI** runs on every pull request: typecheck, lint and build of the site, plus a placeholder for database tests until the first migrations land.
- **Branches**: `<type>/<issue-number>-<short-slug>`, for example `feature/17-signup-login`.
- **Language**: code and issues in English, product copy in Québec French (`fr-CA`).

## Docs

- [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md): data model, roles, pages, security, branding guide, phases
- [`GITHUB_ISSUES_GUIDE.md`](GITHUB_ISSUES_GUIDE.md): tracking rules for humans and agents
- [`beaulieu-demo/README.md`](beaulieu-demo/README.md): notes specific to the site
