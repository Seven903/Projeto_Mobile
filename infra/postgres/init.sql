-- ═══════════════════════════════════════════════════════════
--  IFAL DataHub · PostgreSQL Schema
--  Version: 1.0.0
--  Engine: PostgreSQL 16
-- ═══════════════════════════════════════════════════════════

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";   -- full-text search
CREATE EXTENSION IF NOT EXISTS "btree_gin"; -- composite indexes

-- ──────────────────────────────────────────────────────────
--  ENUM types
-- ──────────────────────────────────────────────────────────

CREATE TYPE severity_level AS ENUM ('critical', 'high', 'medium', 'low', 'info');
CREATE TYPE data_source_status AS ENUM ('online', 'degraded', 'offline', 'unknown');
CREATE TYPE alert_category AS ENUM ('weather', 'traffic', 'transport', 'urban', 'environment', 'system');
CREATE TYPE alert_type AS ENUM (
  'weather-event', 'air-quality', 'traffic-congestion',
  'traffic-accident', 'transport-delay', 'power-outage',
  'flood-risk', 'system'
);
CREATE TYPE traffic_level AS ENUM ('free', 'slow', 'heavy', 'blocked');
CREATE TYPE transport_status AS ENUM ('normal', 'delayed', 'suspended', 'modified');
CREATE TYPE user_role AS ENUM ('admin', 'analyst', 'viewer');
CREATE TYPE insight_type AS ENUM ('correlation', 'anomaly', 'trend', 'prediction', 'comparison', 'ranking');

-- ──────────────────────────────────────────────────────────
--  USERS
-- ──────────────────────────────────────────────────────────

CREATE TABLE users (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email        TEXT NOT NULL UNIQUE,
  name         TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role         user_role NOT NULL DEFAULT 'viewer',
  avatar_url   TEXT,
  is_active    BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users (email);

-- ──────────────────────────────────────────────────────────
--  DATA SOURCES
-- ──────────────────────────────────────────────────────────

CREATE TABLE data_sources (
  id               TEXT PRIMARY KEY,  -- e.g. 'open-meteo'
  name             TEXT NOT NULL,
  short_name       TEXT NOT NULL,
  category         alert_category NOT NULL,
  api_endpoint     TEXT NOT NULL,
  docs_url         TEXT,
  icon             TEXT,
  cache_ttl_sec    INTEGER NOT NULL DEFAULT 900,
  status           data_source_status NOT NULL DEFAULT 'unknown',
  latency_ms       INTEGER,
  last_success_at  TIMESTAMPTZ,
  last_error_at    TIMESTAMPTZ,
  last_error       TEXT,
  rate_limit_hour  INTEGER,
  rate_remaining   INTEGER,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────
--  WEATHER SNAPSHOTS
-- ──────────────────────────────────────────────────────────

CREATE TABLE weather_snapshots (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source_id        TEXT NOT NULL REFERENCES data_sources(id),
  lat              NUMERIC(8,6) NOT NULL,
  lng              NUMERIC(9,6) NOT NULL,
  city             TEXT NOT NULL,
  state_code       CHAR(2) NOT NULL,
  temperature      NUMERIC(5,2),
  feels_like       NUMERIC(5,2),
  humidity         INTEGER,
  wind_speed       NUMERIC(6,2),
  wind_direction   INTEGER,
  precipitation    NUMERIC(6,2),
  weather_code     INTEGER,
  uv_index         INTEGER,
  pressure         NUMERIC(7,2),
  visibility       NUMERIC(6,2),
  cloud_cover      INTEGER,
  raw_payload      JSONB,
  collected_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Partition by month for scalability (manual initially)
CREATE INDEX idx_weather_city_time ON weather_snapshots (city, collected_at DESC);
CREATE INDEX idx_weather_time      ON weather_snapshots (collected_at DESC);

-- ──────────────────────────────────────────────────────────
--  AIR QUALITY READINGS
-- ──────────────────────────────────────────────────────────

CREATE TABLE air_quality_readings (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source_id     TEXT NOT NULL REFERENCES data_sources(id),
  station_name  TEXT NOT NULL,
  lat           NUMERIC(8,6) NOT NULL,
  lng           NUMERIC(9,6) NOT NULL,
  city          TEXT NOT NULL,
  aqi           INTEGER NOT NULL,
  category      TEXT NOT NULL,
  pm25          NUMERIC(7,3),
  pm10          NUMERIC(7,3),
  o3            NUMERIC(7,3),
  no2           NUMERIC(7,3),
  so2           NUMERIC(7,3),
  co            NUMERIC(7,3),
  raw_payload   JSONB,
  collected_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_aq_station_time ON air_quality_readings (station_name, collected_at DESC);
CREATE INDEX idx_aq_aqi          ON air_quality_readings (aqi, collected_at DESC);

-- ──────────────────────────────────────────────────────────
--  TRAFFIC INCIDENTS
-- ──────────────────────────────────────────────────────────

CREATE TABLE traffic_incidents (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  external_id      TEXT UNIQUE,  -- ID from Waze/PRF
  source_id        TEXT NOT NULL REFERENCES data_sources(id),
  type             TEXT NOT NULL,
  title            TEXT NOT NULL,
  description      TEXT,
  severity         severity_level NOT NULL,
  lat              NUMERIC(8,6),
  lng              NUMERIC(9,6),
  city             TEXT,
  affected_roads   TEXT[],
  delay_minutes    INTEGER,
  length_km        NUMERIC(6,2),
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  started_at       TIMESTAMPTZ NOT NULL,
  estimated_end_at TIMESTAMPTZ,
  resolved_at      TIMESTAMPTZ,
  raw_payload      JSONB,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_traffic_active    ON traffic_incidents (is_active, started_at DESC);
CREATE INDEX idx_traffic_severity  ON traffic_incidents (severity, is_active);

-- ──────────────────────────────────────────────────────────
--  TRANSPORT LINES
-- ──────────────────────────────────────────────────────────

CREATE TABLE transport_lines (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code            TEXT NOT NULL,
  name            TEXT NOT NULL,
  type            TEXT NOT NULL DEFAULT 'bus',
  origin          TEXT,
  destination     TEXT,
  color           TEXT,
  status          transport_status NOT NULL DEFAULT 'normal',
  avg_delay_min   INTEGER NOT NULL DEFAULT 0,
  source_id       TEXT REFERENCES data_sources(id),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (code, type)
);

CREATE INDEX idx_transport_status ON transport_lines (status);

-- ──────────────────────────────────────────────────────────
--  ALERTS
-- ──────────────────────────────────────────────────────────

CREATE TABLE alerts (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  external_id     TEXT,
  type            alert_type NOT NULL,
  category        alert_category NOT NULL,
  title           TEXT NOT NULL,
  description     TEXT,
  severity        severity_level NOT NULL,
  lat             NUMERIC(8,6),
  lng             NUMERIC(9,6),
  city            TEXT,
  affected_area   TEXT,
  source_id       TEXT REFERENCES data_sources(id),
  source_name     TEXT NOT NULL,
  source_url      TEXT,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  estimated_end_at TIMESTAMPTZ,
  ended_at        TIMESTAMPTZ,
  metadata        JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_alerts_active      ON alerts (is_active, started_at DESC);
CREATE INDEX idx_alerts_category    ON alerts (category, is_active);
CREATE INDEX idx_alerts_severity    ON alerts (severity, is_active);
CREATE INDEX idx_alerts_city_active ON alerts (city, is_active, started_at DESC);

-- Full-text search on title+description
CREATE INDEX idx_alerts_fts ON alerts
  USING GIN (to_tsvector('portuguese', coalesce(title,'') || ' ' || coalesce(description,'')));

-- ──────────────────────────────────────────────────────────
--  INSIGHTS
-- ──────────────────────────────────────────────────────────

CREATE TABLE insights (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type             insight_type NOT NULL,
  title            TEXT NOT NULL,
  description      TEXT NOT NULL,
  severity         severity_level NOT NULL,
  confidence       NUMERIC(4,3) NOT NULL CHECK (confidence BETWEEN 0 AND 1),
  related_entities TEXT[],
  metadata         JSONB,
  generated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at       TIMESTAMPTZ
);

CREATE INDEX idx_insights_type    ON insights (type, generated_at DESC);
CREATE INDEX idx_insights_recent  ON insights (generated_at DESC);

-- ──────────────────────────────────────────────────────────
--  AUDIT LOG
-- ──────────────────────────────────────────────────────────

CREATE TABLE audit_log (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  action      TEXT NOT NULL,
  entity      TEXT NOT NULL,
  entity_id   TEXT,
  ip_address  INET,
  user_agent  TEXT,
  payload     JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_user   ON audit_log (user_id, created_at DESC);
CREATE INDEX idx_audit_entity ON audit_log (entity, entity_id, created_at DESC);

-- ──────────────────────────────────────────────────────────
--  AUTO-UPDATE updated_at TRIGGER
-- ──────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_traffic_updated_at
  BEFORE UPDATE ON traffic_incidents
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_alerts_updated_at
  BEFORE UPDATE ON alerts
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ──────────────────────────────────────────────────────────
--  SEED: Data Sources
-- ──────────────────────────────────────────────────────────

INSERT INTO data_sources (id, name, short_name, category, api_endpoint, docs_url, icon, cache_ttl_sec) VALUES
  ('open-meteo', 'Open-Meteo',        'Clima',     'weather',     'https://api.open-meteo.com/v1',             'https://open-meteo.com/en/docs',           'cloud',          900),
  ('openaq',     'OpenAQ',            'Ar',        'environment', 'https://api.openaq.org/v3',                 'https://docs.openaq.org',                  'wind',           3600),
  ('ibge-geo',   'IBGE Geo',          'Geo',       'urban',       'https://servicodados.ibge.gov.br/api/v1',   'https://servicodados.ibge.gov.br/api/docs','map',            86400),
  ('inmet',      'INMET',             'Alertas',   'weather',     'https://apitempo.inmet.gov.br',             'https://alertas2.inmet.gov.br',            'alert-triangle', 1800),
  ('waze',       'Waze for Cities',   'Trânsito',  'traffic',     'https://www.waze.com/row-Tilesv3',          'https://waze.com/en/business/waze-for-cities','car',          300),
  ('nominatim',  'Nominatim (OSM)',   'Geocoding', 'urban',       'https://nominatim.openstreetmap.org',       'https://nominatim.org/release-docs/latest','search',         86400),
  ('smtt',       'SMTT Maceió',       'Transporte','transport',   'http://api.smtt.mc.gov.br',                 'http://www.smtt.mc.gov.br',                'bus',            600),
  ('ana',        'ANA',               'Hidrologia','environment', 'https://telemetriaws1.ana.gov.br',          'https://www.snirh.gov.br',                 'droplet',        3600),
  ('iqair',      'IQAir (fallback)',  'Ar (backup)','environment','https://api.airvisual.com/v2',              'https://www.iqair.com/us/air-pollution-data-api','wind',       3600)
ON CONFLICT (id) DO NOTHING;

-- ──────────────────────────────────────────────────────────
--  SEED: Admin user (password: datahub@2024 — change in prod)
-- ──────────────────────────────────────────────────────────
-- Hash generated with: argon2id("datahub@2024")
-- Replace before production deployment.

INSERT INTO users (email, name, password_hash, role) VALUES
  ('admin@ifal.edu.br', 'Admin IFAL DataHub',
   '$argon2id$v=19$m=65536,t=3,p=4$PLACEHOLDER_HASH_REPLACE_IN_PROD',
   'admin')
ON CONFLICT (email) DO NOTHING;
