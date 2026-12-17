export const SCHEMA_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS modules (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  version TEXT NOT NULL,
  status TEXT NOT NULL,
  dependencies TEXT NOT NULL DEFAULT '[]',
  api_endpoint TEXT NOT NULL,
  api_method TEXT NOT NULL DEFAULT 'GET',
  integration_notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS entities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '[]',
  data_source TEXT NOT NULL DEFAULT 'SYNTHETIC_SEED',
  verification_status TEXT NOT NULL DEFAULT 'SYNTHETIC',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS relationships (
  id TEXT PRIMARY KEY,
  source_entity_id TEXT NOT NULL,
  target_entity_id TEXT NOT NULL,
  relationship_type TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  confidence_note TEXT NOT NULL DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'SYNTHETIC',
  created_at TEXT NOT NULL,
  FOREIGN KEY (source_entity_id) REFERENCES entities(id) ON DELETE CASCADE,
  FOREIGN KEY (target_entity_id) REFERENCES entities(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS evidence (
  id TEXT PRIMARY KEY,
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL DEFAULT '',
  data_type TEXT NOT NULL,
  collection_date TEXT NOT NULL,
  reliability_rating INTEGER NOT NULL CHECK (reliability_rating BETWEEN 1 AND 5),
  verification_status TEXT NOT NULL DEFAULT 'SYNTHETIC',
  related_entity_id TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  FOREIGN KEY (related_entity_id) REFERENCES entities(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS opportunities (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  buyer_entity_id TEXT NOT NULL,
  supplier_entity_id TEXT NOT NULL,
  product_or_service TEXT NOT NULL,
  estimated_value REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'EUR',
  country TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'DETECTED',
  evidence_ids TEXT NOT NULL DEFAULT '[]',
  approval_status TEXT NOT NULL DEFAULT 'PENDING',
  requires_human_approval INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (buyer_entity_id) REFERENCES entities(id) ON DELETE RESTRICT,
  FOREIGN KEY (supplier_entity_id) REFERENCES entities(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS approvals (
  id TEXT PRIMARY KEY,
  object_type TEXT NOT NULL,
  object_id TEXT NOT NULL,
  title TEXT NOT NULL,
  requested_action TEXT NOT NULL,
  requested_by TEXT NOT NULL,
  decision TEXT NOT NULL DEFAULT 'PENDING',
  reviewer TEXT,
  decision_date TEXT,
  decision_notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_events (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT UNIQUE NOT NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  object_type TEXT NOT NULL,
  object_id TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  timestamp TEXT NOT NULL,
  previous_hash TEXT NOT NULL,
  current_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS security_credentials (
  key TEXT PRIMARY KEY,
  value_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  actor_label TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS security_sessions (
  token_hash TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  role TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
`;
