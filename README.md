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

Jobs later: Vercel Cron + Postgres outbox — **no Redis** in phase 1.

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
| `/app` | Company home |
| `/app/profile` | Edit company profile |
| `/app/location` | Edit active location |
| `/app/services` | Categories + services CRUD |
| `/app/staff` | Staff list + service links |
| `/app/availability` | Weekly hours + blockouts |
| `/book/demo-salon` | Full client flow: services → staff\|any → slots → contacts → confirm |
| `/api/health` | Liveness + data mode |
| `/api/company/*` | Company Route Handlers |
| `/api/platform/companies` | List/create companies (18-day trial) |
| `/api/platform/companies/[id]/subscription` | End date / suspend / reactivate / access_deny |
| `/api/platform/invitations` | Invite stub (platform/company roles) |
| `/api/book/[slug]` | Public catalog + consent |
| `/api/book/[slug]/slots` | Availability slots (anti-overbook aware) |
| `/api/book/[slug]/create` | Persist booking + email outbox stub + **subscription gate** |

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | for Postgres | Neon/local Postgres URL; omit for memory-mock |
| `DEMO_COMPANY_ID` | optional | Company context until auth exists |
| `AUTH_SECRET` | for auth | Long random secret for session cookies |
| `AUTH_URL` / `NEXT_PUBLIC_APP_URL` | recommended | App origin |
| `RESEND_API_KEY` | for email | Resend API key |
| `EMAIL_FROM` | for email | From address |

## Platform console

Desktop-first `/platform`: list companies (trial/active/suspended/access_denied), create with **18-day trial**, set/extend manual billing end date, suspend/reactivate/access-deny with company-facing copy, invite stubs. Zustand filters in `platform-ui-store`. Suspended/access_denied already block new bookings via the shared gate.

## Client booking

Zustand wizard (`booking-wizard-store`): multi-service → staff or any → date/slots → name+phone+email+consent → confirm. Slots come from weekly rules/blockouts minus existing bookings; create re-checks for anti-overbook and queues `booking.confirmed` on the email outbox (drain later — **no SMS**).

## Subscription gate (locked)

If subscription status is `suspended` or `access_denied`, **new bookings are blocked** with a clear API/UI error. Existing future bookings are **not** auto-cancelled.

## Deploy: Vercel + Neon (free path)

1. Create a **Neon** project (prefer EU) → copy connection string.
2. Import repo into **Vercel** Hobby.
3. Env: `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `RESEND_*`.
4. Migrate + seed once, then deploy.

## Auth stubs

Still stubs under `apps/web/src/lib/auth` and `/api/auth/*`. Company APIs currently use demo company context (`DEMO_COMPANY_ID` / fixed demo UUID) until sessions land.

## Out of scope (this MVP track)

Nest.js, Redis, SMS, Stripe auto-charge, white-label, multi-location UI.

## License

Private — all rights reserved unless otherwise noted.
