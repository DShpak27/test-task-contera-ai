# web — DailyCheck Next.js app

Next.js 16 (App Router) UI for the DailyCheck — Google Ads test task.
See the [project README](../README.md) for the full architecture and
end-to-end setup (database + n8n workflow + UI).

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# edit .env and set DATABASE_URL and N8N_WEBHOOK_URL

# 3. Create schema and seed data (requires psql in PATH)
npx prisma generate
npm run db:push
npm run db:seed     # imports ../data/test_db.csv

# 4. Run the dev server
npm run dev         # http://localhost:3000
```

## Environment variables

Defined in `.env` (see `.env.example`):

| Variable          | Purpose                                                        |
| ----------------- | -------------------------------------------------------------- |
| `DATABASE_URL`    | PostgreSQL connection string used by Prisma and the API.       |
| `N8N_WEBHOOK_URL` | Full URL of the n8n webhook that runs the DailyCheck workflow. |

## Available scripts

| Script            | Description                                            |
| ----------------- | ------------------------------------------------------ |
| `npm run dev`     | Start Next.js in dev mode on `http://localhost:3000`.  |
| `npm run build`   | Production build.                                      |
| `npm run start`   | Start the production server (after `build`).           |
| `npm run db:push` | Apply `prisma/schema.prisma` to the database.          |
| `npm run db:seed` | Run `prisma/seed.sql` via psql (uses `$DATABASE_URL`). |

## Pages

- `/` — Dashboard (totals + `Run check` button).
- `/issues` — all issues, sorted by `detected_at DESC`.
- `/accounts` — accounts with their latest status.
- `/accounts/[id]` — account details (status, conversions, issues, last log).
