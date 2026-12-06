# Free deploy: Neon + Vercel

Zero paid infra. Use **Neon free** + **Vercel Hobby** only. Do **not** paste secrets into chat or commit them — create values in each dashboard.

> **Status:** This repo ships deploy config + scripts. Live Neon/Vercel deploy requires your account clicks (no CLI tokens in the agent environment).

## What you must click (checklist)

### A. Neon Postgres (free)

**Preferred (CLI):** with the Neon CLI authenticated and this repo linked (see root `neon.ts` / `.neon`):

```bash
neon deploy          # applies neon.ts + writes root .env.local (gitignored)
# or: neon env pull  # env only
```

That sets pooled `DATABASE_URL` (app) and `DATABASE_URL_UNPOOLED` (Drizzle migrate/push). Never commit `.env.local`.

**Manual:** 

1. Open [neon.tech](https://neon.tech) → sign up / sign in (GitHub OK).
2. **Create project** → prefer an **EU** region for EU/UA users.
3. **Connection details** → copy the **pooled** connection string as `DATABASE_URL`, and the **direct** string as `DATABASE_URL_UNPOOLED` (must include `?sslmode=require` or Neon’s SSL params). Keep the DB empty; schema comes from this repo.

### B. Link GitHub → Vercel (Hobby)

1. Push this repo to GitHub (if not already).
2. [vercel.com](https://vercel.com) → **Add New… → Project** → import the GitHub repo.
3. Set **Root Directory** to `apps/web` (required for this monorepo layout).
4. Confirm settings match `apps/web/vercel.json`:
   - **Install Command:** `cd ../.. && pnpm install`
   - **Build Command:** `cd ../.. && pnpm --filter @booking/web build`
   - Framework: **Next.js**
5. Do **not** deploy until env vars are set (next step).

### C. Environment variables (Vercel → Settings → Environment Variables)

Set for **Production** (and Preview if you use PR previews). Generate secrets yourself — never reuse examples.

| Name | Required | How to get it |
|------|----------|---------------|
| `DATABASE_URL` | yes (for real data) | Neon pooled URL |
| `DATABASE_URL_UNPOOLED` | recommended | Neon direct URL (migrations); optional on Vercel if you only run migrate locally |
| `AUTH_SECRET` | yes (for auth) | `openssl rand -hex 32` locally |
| `AUTH_URL` | recommended | `https://YOUR_PROJECT.vercel.app` |
| `NEXT_PUBLIC_APP_URL` | recommended | same as `AUTH_URL` |
| `CRON_SECRET` | recommended | `openssl rand -hex 32` — Vercel Cron sends `Authorization: Bearer …` |
| `RESEND_API_KEY` | optional | [Resend](https://resend.com) free; omit → emails log to stdout |
| `EMAIL_FROM` | optional | e.g. `Booking <onboarding@resend.dev>` |
| `DEMO_COMPANY_ID` | optional | after seed, defaults match demo UUID |

Without `DATABASE_URL`, the app runs **memory-mock** (UI smoke only).

### D. Apply schema + seed (from your machine)

```bash
cp .env.example .env.local
# paste real DATABASE_URL into .env.local (never commit)

pnpm install

# Option 1 — versioned migrations (preferred for shared/prod DBs)
pnpm db:generate   # only when schema changes; initial migration is already committed
pnpm db:migrate

# Option 2 — push schema directly (fine for empty Neon free project / prototyping)
pnpm db:push

# Demo data (idempotent)
pnpm db:seed
```

**Seed note:** `pnpm db:seed` creates company slug `demo-salon` (18-day trial), services, staff, weekly hours, and demo users:

| Email | Password | Role |
|-------|----------|------|
| `owner@demo-salon.test` | `password123` | company owner → `/app` |
| `ops@example.com` | `password123` | platform → `/platform` |

Client booking: `/book/demo-salon`. Re-running seed is safe (`onConflictDoNothing`).

### E. Deploy

1. In Vercel, click **Deploy** (or push to the connected branch).
2. Smoke-check:
   - `/api/health` → `postgres` when `DATABASE_URL` is set
   - `/book/demo-salon`
   - `/app` (sign in as owner)
   - `/platform`
3. Cron: daily at 03:00 UTC `/api/jobs/drain-outbox` (see `apps/web/vercel.json`). Ensure `CRON_SECRET` matches the route’s bearer check.

### F. Optional Resend

1. Free account at [resend.com](https://resend.com).
2. Add `RESEND_API_KEY` + `EMAIL_FROM` in Vercel → redeploy.
3. Until then, outbox drain logs instead of sending.

## Drizzle scripts (exact)

| Script | Command | Needs `DATABASE_URL`? | Purpose |
|--------|---------|----------------------|---------|
| Generate | `pnpm db:generate` | no | Write SQL under `packages/db/drizzle/` from schema |
| Migrate | `pnpm db:migrate` | yes | Apply pending SQL migrations |
| Push | `pnpm db:push` | yes | Push schema without migration files (prototyping) |
| Seed | `pnpm db:seed` | yes | Demo company + users |
| Studio | `pnpm db:studio` | yes | Drizzle Studio |

Env loading: scripts read monorepo root `.env.local` / `.env` via `packages/db/src/load-env.ts`. You can also export `DATABASE_URL` in the shell.

Migrations live in `packages/db/drizzle/` (including `meta/`) and **must be committed**.

## Monorepo Vercel notes

- Prefer **Root Directory = `apps/web`** so Next resolves from the app package; install/build `cd` to the workspace root for pnpm.
- Fallback: Root Directory = repo root uses root `vercel.json` (`pnpm install` + `pnpm --filter @booking/web build`). Prefer the `apps/web` path above.
- `packageManager` is `pnpm@9.15.0` at the repo root — install from root so the lockfile is honored.
