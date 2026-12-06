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
- **Client state:** Zustand
- **Email:** [Resend](https://resend.com) free tier
- **i18n:** EN / UK / DE / ES / FR / NL
- **Validation:** Zod (`packages/domain`)

Jobs: Vercel Cron → `/api/jobs/drain-outbox` (email outbox + auto-suspend) — **no Redis**.

## Monorepo layout

```
apps/web/                 Next.js — /platform, /app, /book, /api
packages/db/              Drizzle schema, client, seed
packages/domain/          Zod schemas / types
packages/i18n/            Locale messages
packages/ui/              Design tokens + SurfaceShell
```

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

## Deploy: Vercel + Neon (free path)

1. Create a **Neon** project (prefer EU) → copy connection string.
2. Import repo into **Vercel** Hobby.
3. Env: `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `CRON_SECRET`, `RESEND_*`.
4. Migrate + seed once, then deploy.

## Out of scope (this MVP track)

Nest.js, Redis, SMS, Stripe auto-charge, white-label, multi-location UI.

## License

Private — all rights reserved unless otherwise noted.
