# DailyCheck — Google Ads (test task)

Stack: **PostgreSQL → n8n → Next.js**.

An n8n workflow runs once a day (and on demand from the UI) to compare the last
7 days of `daily_stats` with the previous 7 days, and stores the detected
problems in the database. The Next.js UI shows a Dashboard, an Issues list and
per-Account details.

```
┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│  PostgreSQL  │◄──┤     n8n      │   │   Next.js    │
│  contera_*   │   │   workflow   │◄──┤  Run check   │
│              │──►│ (3 triggers) │   │  Dashboard   │
└──────────────┘   └──────────────┘   └──────────────┘
        ▲                                    │
        └─────────── Prisma ─────────────────┘
```

## Repository layout

```
data/
  test_db.csv        # input CSV used to seed the database
n8n/
  DailyCheck — Google Ads.json  # exported workflow
web/                 # Next.js 16 app (App Router, Tailwind, Prisma)
  app/
    page.tsx                    # Dashboard
    issues/page.tsx
    accounts/page.tsx
    accounts/[id]/page.tsx
    api/run-check/route.ts      # POST → n8n webhook
  lib/                          # prisma client + queries
  prisma/
    schema.prisma               # source of truth for the DB schema
    seed.sql                    # \copy CSV → normalized tables
  .env.example                  # template for local env vars
.env.example                    # root-level template (same vars)
```

## Prerequisites

- **Node.js** ≥ 20 and **npm** ≥ 10
- **PostgreSQL** ≥ 14 reachable locally (port `5432` by default)
- **psql** CLI (used by `npm run db:seed`)
- **n8n** ≥ 1.50 reachable on `http://localhost:5678` (self-hosted, Docker or
  `npx n8n`)

## 1. Configure environment variables

The project never hard-codes credentials — everything is read from `.env`.

1. Create a database and a role with privileges on it, e.g. in `psql`:
    ```sql
    CREATE DATABASE contera_test;
    CREATE USER contera WITH PASSWORD 'change-me';
    GRANT ALL PRIVILEGES ON DATABASE contera_test TO contera;
    ```
2. Copy the env template and fill in your real values:
    ```bash
    cp web/.env.example web/.env
    # edit web/.env: set DATABASE_URL and N8N_WEBHOOK_URL
    ```

The Next.js app loads `web/.env` automatically. For shell commands run from the
repository root (`npm run db:seed`, manual `psql …`) export the variable in
your shell or copy `.env.example` to a root `.env` and `source` it.

## 2. Database

Schema is defined in [web/prisma/schema.prisma](web/prisma/schema.prisma).
Prisma creates all tables, indexes and UNIQUE constraints automatically.

```bash
cd web
npm install
npx prisma generate

# 1) Create schema (6 tables + indexes)
npm run db:push

# 2) Seed normalized tables from data/test_db.csv
#    (must be run from the web/ directory; seed.sql uses ../data/test_db.csv)
npm run db:seed
```

After seeding you should see:

| table         | rows |
| ------------- | ---- |
| `accounts`    | 2    |
| `campaigns`   | 5    |
| `daily_stats` | 161  |

Tables overview:

- `accounts`, `campaigns` — dimensions.
- `daily_stats` — daily metrics (UNIQUE on `stat_date + object_type + object_id`).
- `campaign_issues` — detected problems. UNIQUE
  `(account_id, campaign_id, trigger, detected_date)` for deduplication on
  repeated workflow runs.
- `account_checks` — `passed` / `failed` per account per run.
- `account_logs` — `check_completed` audit trail.

## 3. n8n workflow

The exported workflow lives in
[n8n/DailyCheck — Google Ads.json](n8n/DailyCheck%20—%20Google%20Ads.json).

Layout:

```
[Manual]    ┐
[Schedule]  ┼─► [Fetch Campaign Aggregates] ─► [Detect Issues] ─► [Upsert Issue]
[Webhook]   ┘
            └─► [Fetch Account Aggregates] ─► [Insert Account Check] ─► [Insert Account Log]
```

- **Manual Trigger** — run from the n8n UI.
- **Schedule Trigger** — every day at 08:00.
- **Webhook Trigger** — `POST /webhook/dailycheck-run` (called from the
  Next.js Run check button).
- **Fetch Campaign Aggregates** — single SQL with a CTE that computes
  `cost / impressions / clicks / conversions` over `last_7`
  (`as_of - 6 … as_of`) and `prev_7` (`as_of - 13 … as_of - 7`), where
  `as_of = MAX(stat_date)` from the database.
- **Detect Issues** (Code node) — for each campaign evaluates 5 triggers:
    - `ctr_decreased` (skipped when impressions = 0)
    - `impressions_decreased`
    - `avg_cpc_increased` (skipped when clicks = 0)
    - `conversions_decreased`
    - `cost_per_conv_increased` (skipped when conversions = 0)
    - If `prev_rows = 0` (no previous window) the campaign is skipped entirely.
- **Upsert Issue** — `INSERT … ON CONFLICT DO UPDATE` (one issue per
  `(account, campaign, trigger)` per day).
- **Fetch Account Aggregates** — `SUM(conversions)` per account over `last_7`.
- **Insert Account Check** — `passed` if `>= 1`, otherwise `failed`.
- **Insert Account Log** — `check_completed` audit row.

### Import & configure

1. **Import the workflow**
    - n8n UI → `Workflows → Import from File` →
      pick `n8n/DailyCheck — Google Ads.json`.

2. **Create a Postgres credential** named `Postgres account` (the name
   referenced by the workflow nodes):
    - n8n UI → `Credentials → New → Postgres`
    - Host: `localhost` (or `host.docker.internal` if n8n runs in Docker)
    - Database: value of the database in your `DATABASE_URL`
    - User / Password / Port: as in your `DATABASE_URL`
    - SSL: `disable` (for local Postgres)

3. **Bind the credential** to every Postgres node in the workflow (n8n will
   prompt for it when nodes are unlinked after import).

4. **Activate the workflow** (toggle in the top-right) — this enables the
   Schedule and Webhook triggers.

### Trigger manually

- From the n8n UI: open the workflow → `Execute workflow`.
- From the Next.js UI: `Run check` button on the Dashboard.
- Via curl (replace the URL with whatever you set in `N8N_WEBHOOK_URL`):
    ```bash
    curl -X POST "$N8N_WEBHOOK_URL" \
         -H 'content-type: application/json' \
         -d '{"source":"curl"}'
    ```

## 4. Next.js UI

```bash
cd web
npm install            # if you skipped step 2
npx prisma generate    # ditto
npm run dev            # http://localhost:3000
```

Pages:

- `/` — Dashboard (5 cards + `Run check` button).
- `/issues` — table of all issues, sorted by `detected_at DESC`, with empty
  state.
- `/accounts` — list of accounts with their latest status.
- `/accounts/[id]` — account details: status, conversions, its issues, last
  log entry.

All pages use `export const dynamic = 'force-dynamic'`, so fresh data from
n8n shows up without restarting the server.

## 5. End-to-end smoke test

```bash
# Comparison window
psql "$DATABASE_URL" -c "SELECT MAX(stat_date) AS as_of FROM daily_stats;"
# 2026-02-23  → last_7 = 2026-02-17..23, prev_7 = 2026-02-10..16

# After one workflow run:
psql "$DATABASE_URL" -c "SELECT COUNT(*) FROM campaign_issues;"
psql "$DATABASE_URL" -c "SELECT account_id, status, conversions_last_7 FROM account_checks ORDER BY checked_at DESC LIMIT 2;"
psql "$DATABASE_URL" -c "SELECT COUNT(*) FROM account_logs;"
```

## Design decisions

- **as_of date** = `MAX(stat_date)` from the DB (the CSV is capped at
  2026-02-23, the real calendar date is irrelevant).
- **Issue dedup**: UNIQUE
  `(account_id, campaign_id, trigger, detected_date)` + UPSERT.
- **Manual trigger from the UI**: Next.js → `POST` to the n8n Webhook node.
- **Trigger threshold**: any regression (`last < prev`, or `last > prev` for
  CPC / cost-per-conversion).
- **ORM**: Prisma + `force-dynamic` pages.
