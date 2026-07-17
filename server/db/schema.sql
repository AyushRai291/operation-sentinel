CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'operator')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS zones (
  id text PRIMARY KEY,
  name text NOT NULL,
  size_s integer NOT NULL CHECK (size_s BETWEEN 1 AND 10),
  density_d integer NOT NULL CHECK (density_d BETWEEN 1 AND 10),
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  version integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS zone_edges (
  from_zone_id text NOT NULL REFERENCES zones(id) ON DELETE CASCADE,
  to_zone_id text NOT NULL REFERENCES zones(id) ON DELETE CASCADE,
  travel_cost numeric(8,2) NOT NULL DEFAULT 1 CHECK (travel_cost > 0),
  PRIMARY KEY (from_zone_id, to_zone_id),
  CHECK (from_zone_id <> to_zone_id)
);

CREATE TABLE IF NOT EXISTS officers (
  officer_id text PRIMARY KEY,
  name text NOT NULL,
  rank text NOT NULL,
  fatigue_score numeric(4,1) NOT NULL DEFAULT 0 CHECK (fatigue_score BETWEEN 0 AND 10),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS roster_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid REFERENCES users(id),
  standby_count integer NOT NULL CHECK (standby_count >= 0),
  shortfall_count integer NOT NULL CHECK (shortfall_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS roster_assignments (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  run_id uuid NOT NULL REFERENCES roster_runs(id) ON DELETE CASCADE,
  zone_id text NOT NULL REFERENCES zones(id),
  officer_id text NOT NULL REFERENCES officers(officer_id),
  day integer NOT NULL CHECK (day BETWEEN 1 AND 30),
  shift text NOT NULL CHECK (shift IN ('Morning', 'Evening', 'Night')),
  required_units integer NOT NULL CHECK (required_units >= 0),
  UNIQUE (run_id, officer_id, day)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid REFERENCES users(id),
  type text NOT NULL,
  message text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_roster_run_zone_day ON roster_assignments(run_id, zone_id, day);
CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_logs(created_at DESC);
