# DailyCheck — Google Ads (test task)

Стек: **PostgreSQL → n8n → Next.js**.

n8n workflow раз на день (а також за кнопкою у UI) рахує метрики з таблиці
`daily_stats` за останні 7 днів проти попередніх 7 днів і фіксує знайдені
проблеми у БД. Next.js UI відображає Dashboard / Issues / Account.

```
┌──────────────┐   ┌─────────────┐   ┌──────────────┐
│   Postgres   │◄──┤  n8n        │   │   Next.js    │
│ contera-test │   │  workflow   │◄──┤  Run check   │
│              │──►│  (3 triggers)│   │  Dashboard   │
└──────────────┘   └─────────────┘   └──────────────┘
        ▲                                   │
        └─────────── Prisma ────────────────┘
```

## 1. База даних

PostgreSQL 18 (локально, `postgresql://dshpak:Qweszxc33+@localhost:5432/contera-test`).

Схема описана у [web/prisma/schema.prisma](web/prisma/schema.prisma) — Prisma
створює всі таблиці, індекси та UNIQUE-обмеження сама.

```bash
export DATABASE_URL="postgresql://dshpak:Qweszxc33+@localhost:5432/contera-test"
cd web

# 1) Створити схему з Prisma (6 таблиць + індекси)
npm run db:push

# 2) Імпортувати CSV у нормалізовані таблиці
npm run db:seed
```

Після імпорту:

| таблиця       | рядків |
| ------------- | ------ |
| `accounts`    | 2      |
| `campaigns`   | 5      |
| `daily_stats` | 161    |

Структура таблиць — у [web/prisma/schema.prisma](web/prisma/schema.prisma):

- `accounts`, `campaigns` — довідники.
- `daily_stats` — щоденна статистика (UNIQUE на `stat_date + object_type + object_id`).
- `campaign_issues` — знайдені проблеми. UNIQUE `(account_id, campaign_id, trigger, detected_date)` для дедуплікації при повторних запусках.
- `account_checks` — `passed`/`failed` per account.
- `account_logs` — лог `check_completed`.

## 2. n8n workflow

Self-hosted n8n локально на `http://localhost:5678`.

Workflow складається з 3 тригерів і двох гілок:

```
[Manual]    ┐
[Schedule]  ┼─► [Fetch Campaign Aggregates] ─► [Detect Issues] ─► [Upsert Issue]
[Webhook]   ┘
            └─► [Fetch Account Aggregates] ─► [Insert Account Check] ─► [Insert Account Log]
```

- **Manual Trigger** — запуск з UI n8n.
- **Schedule Trigger** — щодня о 08:00.
- **Webhook Trigger** — `POST /webhook/dailycheck-run` (викликається з Next.js).
- **Fetch Campaign Aggregates** — одним SQL із CTE рахує `cost / impressions / clicks / conversions` за `last_7` (`as_of - 6 ... as_of`) та `prev_7` (`as_of - 13 ... as_of - 7`), де `as_of = MAX(stat_date)` із БД.
- **Detect Issues** (Code node) — для кожної кампанії перевіряє 5 тригерів:
    - `ctr_decreased` (skip якщо impressions=0)
    - `impressions_decreased`
    - `avg_cpc_increased` (skip якщо clicks=0)
    - `conversions_decreased`
    - `cost_per_conv_increased` (skip якщо conversions=0)
    - Якщо `prev_rows = 0` (нема попереднього вікна) — кампанія пропускається.
- **Upsert Issue** — `INSERT ... ON CONFLICT DO UPDATE` (одна issue на (acc, camp, trigger) на день).
- **Fetch Account Aggregates** — `SUM(conversions)` по акаунту за `last_7`.
- **Insert Account Check** — `passed` якщо `>= 1`, інакше `failed`.
- **Insert Account Log** — рядок `check_completed`.

### Імпорт workflow та налаштування

1. **Workflow вже створений** через MCP (id `VbP3VBni1Crs7Kpf`,
   <http://localhost:5678/workflow/VbP3VBni1Crs7Kpf>).
   Якщо потрібно перенести на іншу інстанцію — у n8n UI `Settings → Download` або
   використовуйте файл [n8n/workflow.json](n8n/workflow.json) (експортується з UI
   після створення).

2. **Створити Postgres credential** з ім'ям `Contera Postgres`:
    - n8n UI → `Credentials → New → Postgres`
    - Host: `localhost` (або `host.docker.internal` якщо n8n у Docker)
    - Database: `contera-test`
    - User: `dshpak`, Password: `Qweszxc33+`, Port: `5432`, SSL: `disable`

3. **Прив'язати credential** до всіх Postgres-нод у workflow.

4. **Активувати workflow** (toggle справа зверху) — це увімкне Schedule та Webhook
   тригери.

### Запуск вручну

- з n8n UI: відкрити workflow → `Execute workflow`.
- з Next.js UI: кнопка `Run check` на Dashboard.
- через curl:
    ```bash
    curl -X POST http://localhost:5678/webhook/dailycheck-run \
         -H 'content-type: application/json' -d '{"source":"curl"}'
    ```

## 3. Next.js UI

```bash
cd web
npm install
npx prisma generate
npm run dev      # http://localhost:3000
```

Переменні середовища (файл `web/.env`):

```env
DATABASE_URL="postgresql://dshpak:Qweszxc33+@localhost:5432/contera-test"
N8N_WEBHOOK_URL="http://localhost:5678/webhook/dailycheck-run"
```

Сторінки:

- `/` — Dashboard (5 карток + кнопка `Run check`).
- `/issues` — таблиця всіх issues, sort `detected_at DESC`, empty state.
- `/accounts` — список акаунтів з останнім статусом.
- `/accounts/[id]` — деталі акаунта: статус, conversions, його issues, останній лог.

Усі сторінки помічені `export const dynamic = 'force-dynamic'`, тому нові дані з n8n
з'являються без перезапуску сервера.

## 4. Демо (sanity check)

```bash
# як виглядає вікно порівняння
psql "$DATABASE_URL" -c "SELECT MAX(stat_date) AS as_of FROM daily_stats;"
# 2026-02-23  → last_7 = 2026-02-17..23, prev_7 = 2026-02-10..16

# після одного запуску workflow:
psql "$DATABASE_URL" -c "SELECT COUNT(*) FROM campaign_issues;"
psql "$DATABASE_URL" -c "SELECT account_id, status, conversions_last_7 FROM account_checks ORDER BY checked_at DESC LIMIT 2;"
psql "$DATABASE_URL" -c "SELECT COUNT(*) FROM account_logs;"
```

## Структура репо

```
data/
  test_db.csv        # вхідні дані
n8n/
  workflow.json      # експорт workflow з n8n UI
web/                 # Next.js 16 (App Router, Tailwind, Prisma)
  app/
    page.tsx         # Dashboard
    issues/page.tsx
    accounts/page.tsx
    accounts/[id]/page.tsx
    api/run-check/route.ts
  lib/prisma.ts
  lib/queries.ts
  components/RunCheckButton.tsx
  prisma/
    schema.prisma    # джерело істини для схеми БД
    seed.sql         # \copy CSV → нормалізовані таблиці
docs/screenshots/    # скріншоти демо
```

## Рішення (зафіксовано)

- **as_of date** = `MAX(stat_date)` із БД (CSV ≤ 2026-02-23, реальна дата інша).
- **Issues dedup**: UNIQUE `(acc_id, camp_id, trigger, detected_date)` + UPSERT.
- **Manual trigger з UI**: Next.js → POST на n8n Webhook node.
- **Поріг тригерів**: будь-яке погіршення (`last < prev` або `last > prev` для CPC/CPConv).
- **ORM**: Prisma + `force-dynamic` сторінки.
