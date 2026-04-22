-- Імпорт CSV у нормалізовані таблиці.
-- Запуск (з кореня проєкту):
--   psql "$DATABASE_URL" -f db/seed.sql
-- Шлях до CSV відносний до cwd, тому запускайте з кореня проєкту.

BEGIN;

DROP TABLE IF EXISTS _staging_csv;
CREATE TEMP TABLE _staging_csv (
    id                    BIGINT,
    stat_date             DATE,
    external_object_id    BIGINT,
    external_object_name  TEXT,
    external_object_type  TEXT,
    account_id            BIGINT,
    cost                  NUMERIC,
    impressions           INTEGER,
    clicks                INTEGER,
    conversions           INTEGER,
    source                TEXT,
    group_name            TEXT,
    group_value           TEXT,
    created_date          TIMESTAMP,
    updated_date          TIMESTAMP,
    group_name_n          TEXT,
    group_value_n         TEXT,
    parent_object_type    TEXT,
    parent_object_id      BIGINT,
    meta_value            TEXT
);

\copy _staging_csv FROM 'data/test_db.csv' WITH (FORMAT csv, HEADER true, NULL 'NULL')

-- Accounts
INSERT INTO accounts (id, name, tenant_id)
SELECT DISTINCT ON (external_object_id)
    external_object_id, external_object_name, account_id
FROM _staging_csv
WHERE external_object_type = 'account'
ORDER BY external_object_id, stat_date DESC
ON CONFLICT (id) DO NOTHING;

-- Campaigns
INSERT INTO campaigns (id, account_id, name)
SELECT DISTINCT ON (external_object_id)
    external_object_id, parent_object_id, external_object_name
FROM _staging_csv
WHERE external_object_type = 'campaign'
ORDER BY external_object_id, stat_date DESC
ON CONFLICT (id) DO NOTHING;

-- Daily stats (account-level: account_id = external_object_id;
-- campaign-level: account_id = parent_object_id)
INSERT INTO daily_stats
    (stat_date, object_type, object_id, account_id,
     cost, impressions, clicks, conversions)
SELECT
    stat_date,
    external_object_type,
    external_object_id,
    CASE WHEN external_object_type = 'account'
         THEN external_object_id
         ELSE parent_object_id END,
    COALESCE(cost, 0),
    COALESCE(impressions, 0),
    COALESCE(clicks, 0),
    COALESCE(conversions, 0)
FROM _staging_csv
ON CONFLICT (stat_date, object_type, object_id) DO NOTHING;

COMMIT;

\echo 'Imported:'
SELECT 'accounts'      AS t, COUNT(*) FROM accounts
UNION ALL SELECT 'campaigns',   COUNT(*) FROM campaigns
UNION ALL SELECT 'daily_stats', COUNT(*) FROM daily_stats;
