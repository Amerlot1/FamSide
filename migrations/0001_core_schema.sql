-- FamSide PostgreSQL foundation — migration 0001
-- Synthetic-data development only. No authentication, authorization, or storage encryption is provided by this schema.
-- Apply with a migration runner; do not run manually against a production database.
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE case_status AS ENUM ('open', 'closed', 'pending', 'archived');
CREATE TYPE participation_role AS ENUM ('child', 'parent', 'caregiver', 'kinship_caregiver', 'party', 'worker', 'provider', 'other');
CREATE TYPE source_kind AS ENUM ('document', 'timeline_event', 'intake', 'court_order', 'email', 'call_note', 'web_source', 'other');
CREATE TYPE review_status AS ENUM ('unreviewed', 'needs_review', 'supported', 'disputed', 'superseded', 'withdrawn');
CREATE TYPE deadline_instance_status AS ENUM ('pending', 'completed', 'missed', 'paused', 'cancelled', 'needs_review');

CREATE TABLE cases (
  id text PRIMARY KEY CHECK (id ~ '^FS-CASE-[A-Za-z0-9-]+$'),
  title text NOT NULL,
  jurisdiction text NOT NULL DEFAULT 'Washington',
  county text,
  status case_status NOT NULL DEFAULT 'open',
  opened_on date,
  closed_on date,
  summary text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (closed_on IS NULL OR opened_on IS NULL OR closed_on >= opened_on)
);

CREATE TABLE persons (
  id text PRIMARY KEY CHECK (id ~ '^FS-PERSON-[A-Za-z0-9-]+$'),
  display_name text NOT NULL,
  identity_status text NOT NULL DEFAULT 'unverified'
    CHECK (identity_status IN ('unverified', 'verified', 'possible_duplicate', 'merged', 'void')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE case_participation (
  id text PRIMARY KEY CHECK (id ~ '^FS-PART-[A-Za-z0-9-]+$'),
  case_id text NOT NULL REFERENCES cases(id) ON DELETE RESTRICT,
  person_id text NOT NULL REFERENCES persons(id) ON DELETE RESTRICT,
  role participation_role NOT NULL,
  start_date date,
  end_date date,
  source_ref_id text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date),
  UNIQUE (case_id, person_id, role, start_date)
);

CREATE TABLE relationships (
  id text PRIMARY KEY CHECK (id ~ '^FS-REL-[A-Za-z0-9-]+$'),
  case_id text NOT NULL REFERENCES cases(id) ON DELETE RESTRICT,
  from_person_id text NOT NULL REFERENCES persons(id) ON DELETE RESTRICT,
  to_person_id text NOT NULL REFERENCES persons(id) ON DELETE RESTRICT,
  relationship_type text NOT NULL,
  valid_from date,
  valid_to date,
  source_ref_id text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (from_person_id <> to_person_id),
  CHECK (valid_to IS NULL OR valid_from IS NULL OR valid_to >= valid_from)
);

CREATE TABLE source_ref (
  id text PRIMARY KEY CHECK (id ~ '^FS-SOURCE-[A-Za-z0-9-]+$'),
  case_id text REFERENCES cases(id) ON DELETE RESTRICT,
  source_type source_kind NOT NULL,
  title text NOT NULL,
  origin text,
  source_date timestamptz,
  received_at timestamptz,
  entered_at timestamptz NOT NULL DEFAULT now(),
  original_timezone text,
  locator text,
  content_sha256 char(64),
  provenance_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (content_sha256 IS NULL OR content_sha256 ~ '^[0-9a-fA-F]{64}$')
);

ALTER TABLE case_participation
  ADD CONSTRAINT case_participation_source_fk
  FOREIGN KEY (source_ref_id) REFERENCES source_ref(id) ON DELETE RESTRICT;
ALTER TABLE relationships
  ADD CONSTRAINT relationships_source_fk
  FOREIGN KEY (source_ref_id) REFERENCES source_ref(id) ON DELETE RESTRICT;

CREATE TABLE intakes (
  id text PRIMARY KEY CHECK (id ~ '^FS-INTAKE-[A-Za-z0-9-]+$'),
  received_at timestamptz,
  original_timezone text,
  intake_type text,
  status text NOT NULL DEFAULT 'unreviewed',
  summary text,
  source_ref_id text NOT NULL REFERENCES source_ref(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE intake_case_links (
  id text PRIMARY KEY CHECK (id ~ '^FS-ICL-[A-Za-z0-9-]+$'),
  intake_id text NOT NULL REFERENCES intakes(id) ON DELETE RESTRICT,
  case_id text NOT NULL REFERENCES cases(id) ON DELETE RESTRICT,
  link_basis text NOT NULL,
  source_ref_id text NOT NULL REFERENCES source_ref(id) ON DELETE RESTRICT,
  review_status review_status NOT NULL DEFAULT 'unreviewed',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (intake_id, case_id)
);

CREATE TABLE documents (
  id text PRIMARY KEY CHECK (id ~ '^FS-DOC-[A-Za-z0-9-]+$'),
  case_id text NOT NULL REFERENCES cases(id) ON DELETE RESTRICT,
  source_ref_id text NOT NULL REFERENCES source_ref(id) ON DELETE RESTRICT,
  title text NOT NULL,
  document_type text,
  authored_at timestamptz,
  received_at timestamptz,
  entered_at timestamptz NOT NULL DEFAULT now(),
  original_timezone text,
  storage_key text,
  content_sha256 char(64),
  version_number integer NOT NULL DEFAULT 1 CHECK (version_number > 0),
  supersedes_document_id text REFERENCES documents(id) ON DELETE RESTRICT,
  review_status review_status NOT NULL DEFAULT 'unreviewed',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (content_sha256 IS NULL OR content_sha256 ~ '^[0-9a-fA-F]{64}$')
);

CREATE TABLE timeline_events (
  id text PRIMARY KEY CHECK (id ~ '^FS-EVENT-[A-Za-z0-9-]+$'),
  case_id text NOT NULL REFERENCES cases(id) ON DELETE RESTRICT,
  event_type text NOT NULL,
  occurred_at timestamptz,
  original_timezone text,
  date_precision text NOT NULL DEFAULT 'exact'
    CHECK (date_precision IN ('exact', 'date_only', 'approximate', 'unknown')),
  title text NOT NULL,
  description text,
  assertion_status text NOT NULL DEFAULT 'unreviewed'
    CHECK (assertion_status IN ('source_recorded', 'family_reported', 'disputed', 'inferred', 'unknown', 'unreviewed')),
  source_ref_id text REFERENCES source_ref(id) ON DELETE RESTRICT,
  supersedes_event_id text REFERENCES timeline_events(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE discrepancies (
  id text PRIMARY KEY CHECK (id ~ '^FS-DISC-[A-Za-z0-9-]+$'),
  case_id text NOT NULL REFERENCES cases(id) ON DELETE RESTRICT,
  title text NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'under_review', 'resolved', 'unresolved', 'withdrawn')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Join tables allow a source to support, contradict, qualify, or contextualize a record.
CREATE TABLE document_source_refs (
  document_id text NOT NULL REFERENCES documents(id) ON DELETE RESTRICT,
  source_ref_id text NOT NULL REFERENCES source_ref(id) ON DELETE RESTRICT,
  relation text NOT NULL CHECK (relation IN ('supports', 'contradicts', 'contextualizes', 'derived_from', 'supersedes')),
  pinpoint text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (document_id, source_ref_id, relation)
);

CREATE TABLE event_source_refs (
  event_id text NOT NULL REFERENCES timeline_events(id) ON DELETE RESTRICT,
  source_ref_id text NOT NULL REFERENCES source_ref(id) ON DELETE RESTRICT,
  relation text NOT NULL CHECK (relation IN ('supports', 'contradicts', 'contextualizes', 'derived_from', 'supersedes')),
  pinpoint text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (event_id, source_ref_id, relation)
);

CREATE TABLE discrepancy_source_refs (
  discrepancy_id text NOT NULL REFERENCES discrepancies(id) ON DELETE RESTRICT,
  source_ref_id text NOT NULL REFERENCES source_ref(id) ON DELETE RESTRICT,
  relation text NOT NULL CHECK (relation IN ('supports', 'contradicts', 'contextualizes', 'derived_from', 'supersedes')),
  pinpoint text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (discrepancy_id, source_ref_id, relation)
);

CREATE TABLE deadline_rules (
  id text PRIMARY KEY CHECK (id ~ '^FS-RULE-[A-Za-z0-9-]+$'),
  title text NOT NULL,
  authority_type text NOT NULL CHECK (authority_type IN ('statute', 'regulation', 'court_rule', 'court_order', 'agency_policy', 'guidance', 'other')),
  citation text NOT NULL,
  source_url text,
  effective_from date,
  effective_to date,
  currentness_status text NOT NULL DEFAULT 'needs_verification'
    CHECK (currentness_status IN ('needs_verification', 'verified_current', 'historical_verified', 'superseded', 'not_applicable')),
  rule_snapshot jsonb NOT NULL,
  verified_by text,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (effective_to IS NULL OR effective_from IS NULL OR effective_to >= effective_from)
);

CREATE TABLE deadline_instances (
  id text PRIMARY KEY CHECK (id ~ '^FS-DEADLINE-[A-Za-z0-9-]+$'),
  case_id text NOT NULL REFERENCES cases(id) ON DELETE RESTRICT,
  rule_id text REFERENCES deadline_rules(id) ON DELETE RESTRICT,
  rule_snapshot jsonb NOT NULL,
  trigger_source_ref_id text REFERENCES source_ref(id) ON DELETE RESTRICT,
  trigger_at timestamptz,
  calculated_due_at timestamptz,
  original_timezone text,
  calculation_status text NOT NULL DEFAULT 'not_calculated'
    CHECK (calculation_status IN ('not_calculated', 'calculated_needs_review', 'human_verified', 'blocked')),
  status deadline_instance_status NOT NULL DEFAULT 'needs_review',
  completed_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (calculated_due_at IS NULL OR trigger_at IS NULL OR calculated_due_at >= trigger_at)
);

-- Append-only version ledger. Application roles should receive INSERT/SELECT only;
-- enforce this with database privileges and/or triggers in a later security migration.
CREATE TABLE record_version (
  id bigserial PRIMARY KEY,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  version_number integer NOT NULL CHECK (version_number > 0),
  operation text NOT NULL CHECK (operation IN ('created', 'corrected', 'superseded', 'voided', 'merged', 'reassigned')),
  prior_version_id bigint REFERENCES record_version(id) ON DELETE RESTRICT,
  snapshot jsonb NOT NULL,
  change_reason text NOT NULL,
  source_ref_id text REFERENCES source_ref(id) ON DELETE RESTRICT,
  actor_id text,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (entity_type, entity_id, version_number)
);

CREATE TABLE import_quarantine (
  id bigserial PRIMARY KEY,
  import_batch_id uuid NOT NULL,
  record_type text NOT NULL,
  record_id text,
  raw_record jsonb NOT NULL,
  validation_errors jsonb NOT NULL,
  quarantined_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewer_id text,
  disposition text CHECK (disposition IN ('pending', 'accepted_after_review', 'rejected', 'reimported'))
);

CREATE INDEX case_participation_case_idx ON case_participation(case_id);
CREATE INDEX case_participation_person_idx ON case_participation(person_id);
CREATE INDEX source_ref_case_idx ON source_ref(case_id);
CREATE INDEX documents_case_idx ON documents(case_id);
CREATE INDEX timeline_events_case_occurred_idx ON timeline_events(case_id, occurred_at);
CREATE INDEX discrepancies_case_status_idx ON discrepancies(case_id, status);
CREATE INDEX deadline_instances_case_due_idx ON deadline_instances(case_id, calculated_due_at);
CREATE INDEX record_version_entity_idx ON record_version(entity_type, entity_id, version_number DESC);
CREATE INDEX import_quarantine_batch_idx ON import_quarantine(import_batch_id);

COMMIT;
