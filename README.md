# Booking Platform

Industry-agnostic booking SaaS (free-MVP). One Next.js monorepo, path-based surfaces, zero paid-infra bias. Client UI state uses **Zustand** (not Redux). APIs are **Next.js Route Handlers** (no Nest.js).

| Surface | Path | UX |
|---------|------|----|
| Platform (ops) | `/platform` | desktop-first |
| Company | `/app` | phone/tablet-first |
| Client | `/book` | phone/tablet-first |

## Stack (free tier)

- **App:** Next.js App Router (TypeScript) on [Vercel Hobby](https://vercel.com)
- **DB:** Postgres via [Neon](https://neon.tech) free (or local Postgres) — **not SQLite**
- **ORM:** Drizzle (`packages/db`)
- **UI:** [shadcn/ui](https://ui.shadcn.com) pattern (Radix primitives + Tailwind) in `@booking/ui` — not MUI / Bootstrap / Ant Design
- **Client state:** Zustand (UI only — wizard, day-board filters). Server data via **TanStack Query** (`useQuery` / `useMutation`) over Route Handlers (memory-mock or Drizzle)
- **Forms:** React Hook Form + Zod (`@hookform/resolvers`) on auth, company profile, booking contacts, and create/edit location
- **Email:** [Resend](https://resend.com) free tier
- **i18n:** EN / UK / DE / ES / FR / NL (DE nav uses short/full abbreviation helpers)
- **Validation:** Zod (`packages/domain` + client forms)

Jobs: Vercel Cron → `/api/jobs/drain-outbox` (email outbox + auto-suspend) — **no Redis**.

## Monorepo layout

```
apps/web/                 Next.js — /platform, /app, /book, /api
packages/db/              Drizzle schema, client, seed
packages/domain/          Zod schemas / types
packages/i18n/            Locale messages
packages/ui/              Design tokens + shadcn Button/Input/Textarea/Card/Select
```

Shared query keys live in `apps/web/src/lib/query/keys.ts`. Company day board, reviews, locations, book slots/create, and client “my bookings” use TanStack Query; auth/profile/contacts/location forms use RHF + Zod against `@booking/domain` schemas.

## Prerequisites

- Node.js 20+
- [pnpm](https://pnpm.io) 9+
- Optional: Neon/Postgres (`DATABASE_URL`)

## Local setup

```bash
pnpm install
cp .env.example .env.local
# DATABASE_URL optional — omit to use memory-mock demo data

pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Data modes

| Mode | When | Notes |
|------|------|--------|
| **memory-mock** | `DATABASE_URL` unset | In-process demo company (`demo-salon`). Marked in UI + `/api/health`. Keeps typecheck/build green in CI without a DB. |
| **postgres** | `DATABASE_URL` set | Real Drizzle queries against Neon/local Postgres. |

There is **no SQLite** path — schema is Postgres-only. For free local DB use Neon (or Docker Postgres).

### Seed (Postgres)

```bash
# after migrations
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```

Seed creates slug `demo-salon` with trial subscription (18 days), services, staff, and sample hours.

| URL | Purpose |
|-----|---------|
| `/` | Surface picker |
| `/platform` | Platform console: companies, trial/end date, suspend, invites |
| `/app` | Company home + day board (date, own/all, status actions) |
| `/app/profile` | Edit company profile |
| `/app/location` | Edit active location |
| `/app/services` | Categories + services CRUD |
| `/app/staff` | Staff list + service links |
| `/app/availability` | Weekly hours + blockouts |
| `/app/reviews` | List reviews + hide/unhide moderation stub |
| `/book/demo-salon` | Full client flow: services → staff\|any → slots → contacts → confirm |
| `/book/demo-salon?serviceId=` / `?staffId=` | Deep links into the wizard |
| `/book/demo-salon/me` | Client upcoming/past by phone/email (or session email); leave review after completed |
| `/api/health` | Liveness + data mode |
| `/api/company/*` | Company Route Handlers |
| `/api/company/bookings` | Day board list (`date`, `scope=own\|all`, optional `staffId`) |
| `/api/company/bookings/[id]` | PATCH status: confirm / complete / cancel / no_show |
| `/api/book/[slug]/me` | Client booking history + cancel |
| `/api/book/[slug]/reviews` | POST review after completed booking |
| `/api/company/reviews` | List company reviews |
| `/api/company/reviews/[id]` | PATCH hide/unhide (moderation stub) |
| `/api/platform/companies` | List/create companies (18-day trial) |
| `/api/platform/companies/[id]/subscription` | End date / suspend / reactivate / access_deny |
| `/api/platform/invitations` | Invite + outbox set-password email |
| `/api/auth/sign-in` | Email+password session cookie |
| `/api/auth/register` | Create account + session |
| `/api/auth/magic-link` | Queue magic link → `/auth/set-password` |
| `/api/auth/set-password` | Redeem invite/magic token + set password |
| `/api/jobs/drain-outbox` | Cron: auto-suspend + drain email outbox |
| `/api/book/[slug]` | Public catalog + consent |
| `/api/book/[slug]/slots` | Availability slots (anti-overbook aware) |
| `/api/book/[slug]/create` | Persist booking + confirmed/reminder outbox + **subscription gate** |

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | for Postgres | Neon/local Postgres URL; omit for memory-mock |
| `DEMO_COMPANY_ID` | optional | Company context until auth exists |
| `AUTH_SECRET` | for auth | Long random secret for HMAC session cookies |
| `AUTH_URL` / `NEXT_PUBLIC_APP_URL` | recommended | App origin |
| `CRON_SECRET` | recommended in prod | Bearer token for `/api/jobs/drain-outbox` |
| `RESEND_API_KEY` | for email | Resend API key (omit → log emails) |
| `EMAIL_FROM` | for email | From address |

## Platform console

Desktop-first `/platform`: list companies (trial/active/suspended/access_denied), create with **18-day trial**, set/extend manual billing end date, suspend/reactivate/access-deny with company-facing copy, invite stubs. Zustand filters in `platform-ui-store`. Suspended/access_denied already block new bookings via the shared gate.

## Company day board

`/app` lists bookings for a local date (location TZ). Zustand filters: date + **Own / All** staff scope (`company-ui-store`). Status actions: pending→confirm/cancel; confirmed→complete/cancel/no-show. Memory-mock seeds a few today slots for demo.

## Client booking

Zustand wizard (`booking-wizard-store`): multi-service → staff or any → date/slots → name+phone+email+consent → confirm. Slots come from weekly rules/blockouts minus existing bookings; create re-checks for anti-overbook and queues `booking.confirmed` + `booking.reminder` on the email outbox (**no SMS**).

`/book/[slug]/me` looks up upcoming + past by phone/email (or signed-in session email). Client cancel has **no time limit**. After status `completed`, the same contact can leave one review (rating + text) tied to company/staff/service from the booking.

### Reviews & share links

- Company `/app/reviews` lists reviews and can **hide/unhide** (moderation stub — no delete).
- Copy-link buttons on `/app`, services, staff, and `/book/[slug]` share company / service / staff deep links (`?serviceId=` / `?staffId=`).

## Auth

Email+password sign-in/register; invite/magic link → `/auth/set-password`. Session = HTTP-only cookie signed with `AUTH_SECRET` (HMAC). Memory-mock demos: `ops@example.com` / `owner@demo-salon.test` — password `password123`. Company APIs prefer `session.companyId`, else `DEMO_COMPANY_ID` / demo UUID.

## Email outbox + cron

`/api/jobs/drain-outbox` (hourly in `vercel.json`): auto-suspend past end date, then drain due outbox rows via Resend or stdout log. Optional `CRON_SECRET`.

## Subscription gate (locked)

If subscription status is `suspended` or `access_denied`, **new bookings are blocked** with a clear API/UI error. Existing future bookings are **not** auto-cancelled. Cron auto-suspends when `currentPeriodEnd` / `trialEndsAt` has passed.

## Deploy: Vercel + Neon (free path, step-by-step)

Zero paid infra. Use Hobby/free tiers only.

### 1. Neon Postgres (free)

1. Sign up at [neon.tech](https://neon.tech) (GitHub login is fine).
2. **Create project** → prefer an **EU** region if your users are EU/UA.
3. Open **Connection details** → copy the **pooled** connection string (`DATABASE_URL`).
4. Keep the project empty for now; migrations run from this repo.

### 2. Import the app on Vercel (Hobby)

1. Push this repo to GitHub (already done if you forked/cloned).
2. Go to [vercel.com](https://vercel.com) → **Add New… → Project** → import the GitHub repo.
3. Framework: **Next.js**. Root directory: repo root (monorepo).
4. Confirm build settings match `vercel.json`:
   - Install: `pnpm install`
   - Build: `pnpm --filter @booking/web build`
5. Do **not** deploy yet — add env vars first (next step).

### 3. Environment variables (Vercel → Settings → Environment Variables)

Set these for **Production** (and Preview if you use PR deploys):

| Name | Example / notes |
|------|-----------------|
| `DATABASE_URL` | Neon pooled URL (`?sslmode=require`) |
| `AUTH_SECRET` | Long random string (`openssl rand -hex 32`) |
| `AUTH_URL` | `https://YOUR_PROJECT.vercel.app` |
| `NEXT_PUBLIC_APP_URL` | Same as `AUTH_URL` |
| `CRON_SECRET` | Random string; Vercel Cron sends `Authorization: Bearer …` |
| `RESEND_API_KEY` | Optional — omit to log emails to stdout |
| `EMAIL_FROM` | e.g. `Booking <onboarding@resend.dev>` |
| `DEMO_COMPANY_ID` | Optional override after seed |

Without `DATABASE_URL`, the app runs **memory-mock** (fine for UI smoke tests, not for real data).

### 4. First migrate + seed

From your machine (with `DATABASE_URL` in `.env.local`):

```bash
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```

Seed creates company slug `demo-salon` (18-day trial), services, staff, hours.

### 5. Deploy

1. In Vercel, click **Deploy** (or push to the connected branch).
2. After success, open:
   - `/` surface picker
   - `/book/demo-salon` client flow
   - `/app` company (sign-in: `owner@demo-salon.test` / `password123` in seed/memory-mock)
   - `/platform` ops console
3. Confirm `/api/health` reports `postgres` when `DATABASE_URL` is set.
4. Cron: `vercel.json` schedules hourly `/api/jobs/drain-outbox` (auto-suspend + email outbox). Ensure `CRON_SECRET` matches what you expect in that route.

### 6. Optional email

1. Create a free [Resend](https://resend.com) account.
2. Add `RESEND_API_KEY` + `EMAIL_FROM` in Vercel.
3. Redeploy. Until then, drain-outbox logs messages instead of sending.

## Frontend conventions (light)

- **UI library:** shadcn/ui (Radix + Tailwind) via `@booking/ui`; CSS variables for theme (teal/paper — not purple-default).
- **State:** Zustand for client UI stores; do not put server entities in Zustand.
- **Imports:** `@/` alias inside `apps/web`.
- **Forms / query (later):** React Hook Form + Zod and TanStack Query are planned; query key stubs live in `apps/web/src/lib/query/keys.ts`.
- Internal SPA frontend rules are used as **inspiration only**, mapped to Next.js App Router (not copied 1:1).

## Out of scope (this MVP track)

Nest.js, Redis, SMS, Stripe auto-charge, white-label, multi-location UI.

## License

Private — all rights reserved unless otherwise noted.
