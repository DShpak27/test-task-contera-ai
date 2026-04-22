-- DailyCheck schema
-- Run: psql "$DATABASE_URL" -f db/schema.sql

DROP TABLE IF EXISTS account_logs CASCADE;
DROP TABLE IF EXISTS account_checks CASCADE;
DROP TABLE IF EXISTS campaign_issues CASCADE;
DROP TABLE IF EXISTS daily_stats CASCADE;
DROP TABLE IF EXISTS campaigns CASCADE;
DROP TABLE IF EXISTS accounts CASCADE;

CREATE TABLE accounts (
    id          BIGINT PRIMARY KEY,
    name        TEXT NOT NULL,
    tenant_id   INTEGER NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE campaigns (
    id          BIGINT PRIMARY KEY,
    account_id  BIGINT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    name        TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX campaigns_account_id_idx ON campaigns(account_id);

CREATE TABLE daily_stats (
    id            BIGSERIAL PRIMARY KEY,
    stat_date     DATE NOT NULL,
    object_type   TEXT NOT NULL CHECK (object_type IN ('account', 'campaign')),
    object_id     BIGINT NOT NULL,
    account_id    BIGINT NOT NULL,
    cost          NUMERIC(14, 4) NOT NULL DEFAULT 0,
    impressions   INTEGER NOT NULL DEFAULT 0,
    clicks        INTEGER NOT NULL DEFAULT 0,
    conversions   INTEGER NOT NULL DEFAULT 0,
    UNIQUE (stat_date, object_type, object_id)
);
CREATE INDEX daily_stats_lookup_idx
    ON daily_stats(object_type, object_id, stat_date);
CREATE INDEX daily_stats_account_date_idx
    ON daily_stats(account_id, stat_date);

CREATE TABLE campaign_issues (
    id             BIGSERIAL PRIMARY KEY,
    account_id     BIGINT NOT NULL,
    campaign_id    BIGINT NOT NULL,
    campaign_name  TEXT NOT NULL,
    trigger        TEXT NOT NULL,
    last_7_value   NUMERIC(14, 4) NOT NULL,
    prev_7_value   NUMERIC(14, 4) NOT NULL,
    detected_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    detected_date  DATE NOT NULL DEFAULT CURRENT_DATE
);
-- Dedup: один issue на (account, campaign, trigger) на день
CREATE UNIQUE INDEX campaign_issues_dedup_idx
    ON campaign_issues(account_id, campaign_id, trigger, detected_date);
CREATE INDEX campaign_issues_detected_at_idx
    ON campaign_issues(detected_at DESC);

CREATE TABLE account_checks (
    id                  BIGSERIAL PRIMARY KEY,
    account_id          BIGINT NOT NULL,
    status              TEXT NOT NULL CHECK (status IN ('passed', 'failed')),
    conversions_last_7  INTEGER NOT NULL,
    checked_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX account_checks_account_idx ON account_checks(account_id, checked_at DESC);

CREATE TABLE account_logs (
    id          BIGSERIAL PRIMARY KEY,
    account_id  BIGINT NOT NULL,
    type        TEXT NOT NULL DEFAULT 'check_completed',
    checked_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX account_logs_account_idx ON account_logs(account_id, checked_at DESC);
