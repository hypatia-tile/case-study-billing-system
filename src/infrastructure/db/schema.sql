PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('OPERATOR', 'MANAGER')),
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('ACTIVE', 'INACTIVE')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS contracts (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id),
  service_name TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT,
  status TEXT NOT NULL CHECK (status IN ('ACTIVE', 'TERMINATED')),
  current_amount_minor INTEGER NOT NULL CHECK (current_amount_minor > 0),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS contract_amount_revisions (
  id TEXT PRIMARY KEY,
  contract_id TEXT NOT NULL REFERENCES contracts(id),
  amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
  effective_from TEXT NOT NULL,
  recorded_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS billing_runs (
  id TEXT PRIMARY KEY,
  billing_period TEXT NOT NULL,
  requested_by TEXT NOT NULL,
  requested_at TEXT NOT NULL,
  created_count INTEGER NOT NULL,
  skipped_count INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS charges (
  id TEXT PRIMARY KEY,
  contract_id TEXT NOT NULL REFERENCES contracts(id),
  customer_id TEXT NOT NULL REFERENCES customers(id),
  billing_run_id TEXT REFERENCES billing_runs(id),
  billing_period TEXT NOT NULL,
  amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
  description TEXT NOT NULL,
  billing_state TEXT NOT NULL CHECK (billing_state IN ('UNCONFIRMED', 'CONFIRMED', 'CANCELLED')),
  collection_state TEXT NOT NULL CHECK (collection_state IN ('NOT_COLLECTIBLE', 'OUTSTANDING', 'COLLECTION_PENDING', 'COLLECTED')),
  customer_reference_snapshot TEXT NOT NULL,
  customer_name_snapshot TEXT NOT NULL,
  service_name_snapshot TEXT NOT NULL,
  version INTEGER NOT NULL,
  generated_at TEXT NOT NULL,
  confirmed_at TEXT,
  confirmed_by TEXT,
  UNIQUE (contract_id, billing_period)
);

CREATE TABLE IF NOT EXISTS collection_requests (
  id TEXT PRIMARY KEY,
  charge_id TEXT NOT NULL REFERENCES charges(id),
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'SUCCEEDED', 'FAILED')),
  amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
  submitted_at TEXT NOT NULL,
  submitted_by TEXT NOT NULL,
  failure_reason TEXT,
  processor_result_id TEXT,
  completed_at TEXT,
  version INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS one_pending_collection_per_charge
  ON collection_requests(charge_id)
  WHERE status = 'PENDING';

CREATE TABLE IF NOT EXISTS processed_results (
  processor_result_id TEXT PRIMARY KEY,
  collection_request_id TEXT NOT NULL REFERENCES collection_requests(id),
  processed_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS state_transitions (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  from_state TEXT,
  to_state TEXT NOT NULL,
  actor TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  reason TEXT
);

CREATE INDEX IF NOT EXISTS charges_period_idx ON charges(billing_period);
CREATE INDEX IF NOT EXISTS charges_customer_idx ON charges(customer_id);
CREATE INDEX IF NOT EXISTS transitions_entity_idx ON state_transitions(entity_type, entity_id);
