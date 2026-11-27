# RateWings — CLAUDE.md

## Project overview
RateWings is a Next.js + TypeScript app for discovering, reviewing, and ranking chicken wing spots.

## Stack
- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS v4
- **ORM**: Prisma 7 + `@prisma/adapter-pg` (PostgreSQL)
- **Runtime**: Node.js 22+
- **Hosting**: Vercel
- **Database**: Neon (PostgreSQL)

## Conventions

### File structure
- Pages live in `src/app/` (App Router)
- Shared UI components in `src/components/`
- DB client singleton in `src/lib/db.ts`
- Shared TypeScript types in `src/types/index.ts`
- Prisma schema in `prisma/schema.prisma`

### Data fetching
- Prefer server components for data fetching — keep async DB calls in page files, not components.
- Use `export const dynamic = "force-dynamic"` on pages that read live data.
- API routes in `src/app/api/` are for client-side mutations only (POST/PUT/DELETE).

### Styling
- Use Tailwind utility classes. No CSS modules or custom stylesheets beyond `globals.css`.
- Orange-500 is the brand accent color.
- Mobile-first: design for small screens first, add `sm:`/`lg:` breakpoints as needed.

### Database
- All DB access goes through the singleton in `src/lib/db.ts`.
- Never import `PrismaClient` directly in page or component files.
- Migrations live in `prisma/migrations/`. Always commit migration files.
- Run `npx prisma migrate dev` to apply schema changes locally.
- Run `npx prisma generate` after changing `schema.prisma` to update the client.
- **Prisma 7 note**: the DB URL lives in `prisma.config.ts` (for migrations). The runtime client uses `@prisma/adapter-pg` — import from `@/generated/prisma/client`, not `@prisma/client`.

### Auth (not yet implemented)
- Auth is intentionally deferred to v2. A placeholder `userId` string is used in the rating form.
- When adding auth, use Next.js middleware + session cookies. Do not use third-party auth services without discussion.

## Environment variables
Copy `.env.example` to `.env.local` and fill in:
- `DATABASE_URL` — Postgres connection string (local: `postgresql://ratewings:ratewings@localhost:5432/ratewings`)
- `ADMIN_PASSWORD` — Password for `/admin`. Admin login requires this variable.
- `PROD_DB_URL` — Production Neon DB URL (used by sync script and for pointing local dev at prod)
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` — Cloudflare Turnstile site key (public). If unset, the widget is hidden and no challenge is shown.
- `TURNSTILE_SECRET_KEY` — Cloudflare Turnstile secret. If unset, verification is bypassed in dev but **fails closed in production**.

## Deployment
- **Platform**: Vercel — auto-deploys on push to `main`. Build runs `prisma generate`, `prisma migrate deploy`, then `next build`.
- **Database**: Neon (PostgreSQL) — see [Neon dashboard](https://console.neon.tech/app/projects/damp-mud-32435268?branchId=br-late-silence-anq6li88)
- **Dashboards**: [Vercel](https://vercel.com/msheppard-8671s-projects/ratewings2026)
- To run migrations against production manually: `DATABASE_URL=<prod-url> npx prisma migrate deploy` (normally not needed — Vercel build does this)
- To import seed data against production: `DATABASE_URL=<prod-url> python3 scripts/import-wings-db.py`
- To sync local DB → prod (destructive): `./scripts/sync-db-to-prod.sh` (reads `PROD_DB_URL` from `.env.local`)
- To run the local dev server against the prod DB: `DATABASE_URL="$(grep ^PROD_DB_URL .env.local | cut -d= -f2- | tr -d '"')" npm run dev`

## Dev workflow
```bash
# Install dependencies
npm install

# Start local Postgres (Docker)
docker run -d --name ratewings-db -e POSTGRES_USER=ratewings -e POSTGRES_PASSWORD=ratewings -e POSTGRES_DB=ratewings -p 5432:5432 postgres:16

# Run Prisma migrations
npx prisma migrate dev

# Generate Prisma client
npx prisma generate

# Start dev server
npm run dev
```

## Things to avoid
- Do not add AI/LLM features without discussion.
- Do not over-abstract — prefer a bit of duplication over a premature utility.
- Do not add external auth libraries (NextAuth, Clerk, etc.) without prior agreement.
- Do not use `any` types.
