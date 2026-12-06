# Booking Platform

Industry-agnostic booking SaaS (free-MVP scaffold). One Next.js app, path-based surfaces, zero paid-infra bias.

| Surface | Path | UX |
|---------|------|----|
| Platform (ops) | `/platform` | desktop-first |
| Company | `/app` | phone/tablet-first |
| Client | `/book` | phone/tablet-first |

Product / architecture locks live in the project store (`booking-architecture.md`, `booking-platform.plan.md`). This repo is scaffold + schema + routing shells — **not** full business logic yet.

## Stack (free tier)

- **App:** Next.js App Router (TypeScript) on [Vercel Hobby](https://vercel.com)
- **DB:** Postgres via [Neon](https://neon.tech) free (or Supabase free)
- **ORM:** Drizzle (`packages/db`)
- **Email:** [Resend](https://resend.com) free tier (`RESEND_API_KEY`)
- **i18n:** EN / UK / DE / ES / FR / NL (`packages/i18n` + next-intl)
- **Validation:** Zod (`packages/domain`)
- **Auth (stubs):** email+password **or** invite/magic link → set password

Jobs (later): Vercel Cron + Postgres email outbox — **no Redis** in phase 1.

## Monorepo layout

```
apps/web/                 Next.js — /platform, /app, /book, /api
packages/db/              Drizzle schema + client
packages/domain/          Zod schemas / types
packages/i18n/            Locale messages
packages/ui/              Design tokens + SurfaceShell
```

## Prerequisites

- Node.js 20+
- [pnpm](https://pnpm.io) 9+
- A Postgres database (local or Neon)

## Local setup

```bash
pnpm install
cp .env.example .env.local
# edit DATABASE_URL, AUTH_SECRET, RESEND_API_KEY as needed

pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

| URL | Purpose |
|-----|---------|
| `/` | Surface picker |
| `/platform` | Platform placeholder |
| `/app` | Company placeholder |
| `/book` | Client placeholder |
| `/book/{slug}` | Public booking link shell |
| `/auth/set-password` | Invite / magic-link set-password shell |
| `/api/health` | Liveness JSON |

### Database migrations (when ready)

```bash
# requires DATABASE_URL
pnpm db:generate
pnpm db:migrate
pnpm db:studio
```

Schema stubs cover: Company, Location (many / one active), User + roles/memberships, invitations & magic links, Service/Category, Staff + availability, Booking + booking_items (multi-service), Subscription (trial 18d + end date), Consent texts/snapshots, email outbox.

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | yes (for DB) | Postgres connection string (Neon recommended) |
| `AUTH_SECRET` | yes (for auth) | Long random secret for session cookies |
| `AUTH_URL` / `NEXT_PUBLIC_APP_URL` | recommended | App origin (`http://localhost:3000` locally) |
| `RESEND_API_KEY` | for email | Resend API key |
| `EMAIL_FROM` | for email | From address (Resend onboarding domain works on free tier) |

See `.env.example`.

## Deploy: Vercel + Neon (free path)

1. Create a **Neon** project (prefer EU region if available) → copy connection string.
2. Push this repo → import into **Vercel** (Hobby).
3. Set Root / install: monorepo defaults in `vercel.json` (`pnpm install`, build `@booking/web`).
4. Add env vars in Vercel: `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `RESEND_API_KEY`, `EMAIL_FROM`.
5. Deploy. Run migrations once (`pnpm db:migrate` against Neon) before using APIs.
6. Create a Resend account; start with `onboarding@resend.dev` until a domain is verified.

No paid add-ons required for the sellable free MVP path.

## Auth stubs

Implemented as **stubs only** under `apps/web/src/lib/auth` and `/api/auth/*`:

- `POST /api/auth/sign-in` — email + password → session (501)
- `POST /api/auth/magic-link` — email magic link (501)
- `POST /api/auth/set-password` — redeem invite/magic token + set password (501)
- UI shells: `/platform/sign-in`, `/app/sign-in`, `/auth/set-password`

## What’s intentionally not built yet

Full RBAC, slot engine, anti-overbook, subscription cron, Resend drain, and real password hashing. Next slices: `mvp-platform` → `mvp-company` → `mvp-client`.

## License

Private — all rights reserved unless otherwise noted.
