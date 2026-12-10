-- FamSide migration 0002: richer intake provenance and deadline rule metadata
-- Additive migration; synthetic data only. Does not verify legal deadlines.
BEGIN;

-- Intake fields distinguish the date stated by a source from when FamSide recorded it.
ALTER TABLE intakes
  ADD COLUMN IF NOT EXISTS received_at_source_note text,
  ADD COLUMN IF NOT EXISTS document_date date,
  ADD COLUMN IF NOT EXISTS reporting_source_type text NOT NULL DEFAULT 'unknown'
    CHECK (reporting_source_type IN ('mandated', 'anonymous', 'other', 'unknown')),
  ADD COLUMN IF NOT EXISTS reporting_source_visible boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'unknown'
    CHECK (verification_status IN ('source_states', 'family_reported', 'disputed', 'unknown')),
  ADD COLUMN IF NOT EXISTS review_status text NOT NULL DEFAULT 'draft'
    CHECK (review_status IN ('draft', 'submitted', 'approved', 'returned', 'rejected', 'superseded', 'amended', 'voided')),
  ADD COLUMN IF NOT EXISTS version_number integer NOT NULL DEFAULT 1 CHECK (version_number > 0),
  ADD COLUMN IF NOT EXISTS supersedes_intake_id text REFERENCES intakes(id) ON DELETE RESTRICT;

CREATE TABLE intake_concerns (
  id text PRIMARY KEY CHECK (id ~ '^FS-CONCERN-[A-Za-z0-9-]+$'),
  intake_id text NOT NULL REFERENCES intakes(id) ON DELETE RESTRICT,
  text_summary text NOT NULL,
  verification_status text NOT NULL DEFAULT 'unknown'
    CHECK (verification_status IN ('source_states', 'family_reported', 'disputed', 'unknown')),
  created_at timestamptz NOT NULL DEFAULT now(),
  supersedes_concern_id text REFERENCES intake_concerns(id) ON DELETE RESTRICT
);

CREATE TABLE screening_decisions (
  id text PRIMARY KEY CHECK (id ~ '^FS-SCREEN-[A-Za-z0-9-]+$'),
  intake_id text NOT NULL REFERENCES intakes(id) ON DELETE RESTRICT,
  decision_text text NOT NULL,
  decided_at timestamptz,
  decision_maker_role_or_name text,
  verification_status text NOT NULL DEFAULT 'unknown'
    CHECK (verification_status IN ('source_states', 'family_reported', 'disputed', 'unknown')),
  source_ref_id text NOT NULL REFERENCES source_ref(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  supersedes_decision_id text REFERENCES screening_decisions(id) ON DELETE RESTRICT
);

CREATE TABLE intake_person_links (
  id text PRIMARY KEY CHECK (id ~ '^FS-IPL-[A-Za-z0-9-]+$'),
  intake_id text NOT NULL REFERENCES intakes(id) ON DELETE RESTRICT,
  person_id text REFERENCES persons(id) ON DELETE RESTRICT,
  name_as_recorded text NOT NULL,
  role_in_intake text NOT NULL
    CHECK (role_in_intake IN ('alleged_child', 'parent_guardian', 'caregiver', 'reporter', 'other', 'unknown')),
  match_status text NOT NULL DEFAULT 'unmatched'
    CHECK (match_status IN ('confirmed', 'possible', 'rejected', 'unmatched')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Every link to a source is explicit and supports pinpoint-level provenance.
CREATE TABLE intake_source_refs (
  intake_id text NOT NULL REFERENCES intakes(id) ON DELETE RESTRICT,
  source_ref_id text NOT NULL REFERENCES source_ref(id) ON DELETE RESTRICT,
  relation text NOT NULL DEFAULT 'contextualizes'
    CHECK (relation IN ('supports', 'contradicts', 'contextualizes', 'derived_from', 'supersedes')),
  pinpoint text,
  short_quote text,
  linked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (intake_id, source_ref_id, relation)
);

CREATE TABLE intake_concern_source_refs (
  concern_id text NOT NULL REFERENCES intake_concerns(id) ON DELETE RESTRICT,
  source_ref_id text NOT NULL REFERENCES source_ref(id) ON DELETE RESTRICT,
  relation text NOT NULL CHECK (relation IN ('supports', 'contradicts', 'contextualizes', 'derived_from', 'supersedes')),
  pinpoint text,
  short_quote text,
  linked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (concern_id, source_ref_id, relation)
);

CREATE TABLE intake_person_link_source_refs (
  intake_person_link_id text NOT NULL REFERENCES intake_person_links(id) ON DELETE RESTRICT,
  source_ref_id text NOT NULL REFERENCES source_ref(id) ON DELETE RESTRICT,
  relation text NOT NULL CHECK (relation IN ('supports', 'contradicts', 'contextualizes', 'derived_from', 'supersedes')),
  pinpoint text,
  short_quote text,
  linked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (intake_person_link_id, source_ref_id, relation)
);

-- The initial schema already requires source_ref_id and link_basis for each intake-case link.
-- Add the proposal's explicit distinction between source-stated and inferred linkage.
ALTER TABLE intake_case_links
  ADD COLUMN IF NOT EXISTS basis_type text NOT NULL DEFAULT 'source_states'
    CHECK (basis_type IN ('source_states', 'user_inference')),
  ADD COLUMN IF NOT EXISTS rationale text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS link_status text NOT NULL DEFAULT 'proposed'
    CHECK (link_status IN ('proposed', 'confirmed', 'disputed', 'removed')),
  ADD COLUMN IF NOT EXISTS supersedes_link_id text REFERENCES intake_case_links(id) ON DELETE RESTRICT;

-- Extend existing deadline rules without replacing the earlier core table.
ALTER TABLE deadline_rules
  ADD COLUMN IF NOT EXISTS trigger_event_type text,
  ADD COLUMN IF NOT EXISTS duration_value integer CHECK (duration_value IS NULL OR duration_value >= 0),
  ADD COLUMN IF NOT EXISTS duration_unit text CHECK (duration_unit IS NULL OR duration_unit IN ('hours', 'calendar_days')),
  ADD COLUMN IF NOT EXISTS anchor_type text NOT NULL DEFAULT 'trigger'
    CHECK (anchor_type IN ('trigger', 'other')),
  ADD COLUMN IF NOT EXISTS citation_title text,
  ADD COLUMN IF NOT EXISTS citation_agency text,
  ADD COLUMN IF NOT EXISTS citation_section_or_page text,
  ADD COLUMN IF NOT EXISTS citation_document_date date,
  ADD COLUMN IF NOT EXISTS citation_retrieved_at timestamptz,
  ADD COLUMN IF NOT EXISTS currentness text NOT NULL DEFAULT 'uncertain'
    CHECK (currentness IN ('current', 'archived', 'superseded', 'uncertain')),
  ADD COLUMN IF NOT EXISTS conflicts_with text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS last_verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS verified_against text,
  ADD COLUMN IF NOT EXISTS counting_method_question text,
  ADD COLUMN IF NOT EXISTS start_time_convention_question text,
  ADD COLUMN IF NOT EXISTS legal_review_note text;

-- Preserve the exact frozen rule used by each existing deadline instance.
ALTER TABLE deadline_instances
  ADD COLUMN IF NOT EXISTS rule_version_snapshot jsonb,
  ADD COLUMN IF NOT EXISTS trigger_event_id text,
  ADD COLUMN IF NOT EXISTS computed_due_at timestamptz,
  ADD COLUMN IF NOT EXISTS deadline_review_note text,
  ADD COLUMN IF NOT EXISTS completion_source_ref_id text REFERENCES source_ref(id) ON DELETE RESTRICT;

-- These are not legal findings. 'no_record_found' means only that no completion evidence
-- was found in the reviewed materials. Keep the older status field for compatibility.
ALTER TABLE deadline_instances
  ADD COLUMN IF NOT EXISTS evidence_status text NOT NULL DEFAULT 'needs_review'
    CHECK (evidence_status IN ('upcoming', 'documented_met', 'documented_missed', 'no_record_found', 'extended', 'not_applicable', 'disputed', 'needs_review'));

CREATE TABLE deadline_instance_source_refs (
  deadline_instance_id text NOT NULL REFERENCES deadline_instances(id) ON DELETE RESTRICT,
  source_ref_id text NOT NULL REFERENCES source_ref(id) ON DELETE RESTRICT,
  relation text NOT NULL CHECK (relation IN ('supports', 'contradicts', 'contextualizes', 'completion_evidence', 'extension_order')),
  pinpoint text,
  note text,
  linked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (deadline_instance_id, source_ref_id, relation)
);

CREATE INDEX intake_concerns_intake_idx ON intake_concerns(intake_id);
CREATE INDEX screening_decisions_intake_idx ON screening_decisions(intake_id, decided_at);
CREATE INDEX intake_person_links_intake_idx ON intake_person_links(intake_id);
CREATE INDEX intake_case_links_case_idx ON intake_case_links(case_id);
CREATE INDEX deadline_rules_trigger_idx ON deadline_rules(trigger_event_type, currentness);

COMMIT;
