# FamSide Roadmap

This is an initial plan, not a guarantee that every feature will ship.

## Phase 0 — Foundations
- [x] Establish project name and repository
- [x] Document mission, independence, privacy, and scope
- [x] Choose an OSI-approved open-source license (MIT)
- [ ] Establish contribution expectations and decision log
- [ ] Create synthetic example data and a data dictionary
- [ ] Define a threat model and sensitive-data handling requirements
- [x] Document FamLink-informed workflow coverage and recommended implementation order (`docs/famlink-informed-workflow-map.md`; design target, not verified internal FamLink parity)

## Phase 1 — Minimum useful workspace

**Implementation order:** establish case and participant boundaries first, then people/relationships, then connect events, assertions, and sources. Build service/placement and court/coordination workflows on that shared foundation. A navigation placeholder does not count as a completed module.
- [x] Responsive application shell and accessible navigation (initial prototype)
- [x] Initial editable Case Workspace screen with jurisdiction, county/location, status, dates, summary, and source/basis note (single local demo workspace; stable local FamSide case ID added, but enforced relationships remain unimplemented)
- [x] Initial People & Relationships UI with case-role dates, source/basis notes, and a participant-to-participant relationship register (local demo storage only; persistent cross-case Person identity still needed)
- [x] Source/document inventory with browser-local numeric IDs and metadata (prototype)
- [x] Chronological timeline with optional source-document links (prototype)
- [x] Clear source-type, provenance, and review labels (initial prototype)
- [x] Versioned JSON export bundle for case workspace, participants, timeline, document inventory, and discrepancy register (prototype convenience export only; secure backup/restore remains unimplemented)\n- [ ] Backup/restore design with validation, schema migration, and safe handling
- [ ] Synthetic-data tests

## Phase 2 — Case organization
- [ ] Case plan, services, referrals, and effort tracking
- [ ] Placement, family time, contacts, and visit records
- [ ] Education and health coordination
- [ ] Court hearings, deadlines, and reminders
- [ ] Public-records requests and response tracking
- [ ] Oversight correspondence tracker
- [x] Initial discrepancy register prototype with linked inventory references and status tracking (local demo storage; further audit-history work remains)
- [x] Harden local demo storage parsing/writes and surface storage failures in the primary case workspace and record-entry flows (browser-local only; not a substitute for durable persistence)
- [x] Avoid duplicate timestamp-based numeric IDs within each current local collection
- [x] Namespace primary workspace collections by case ID; legacy unscoped demo collections migrate only into the original synthetic demo case
- [ ] Complete case isolation across all workbenches, enforce case membership on every record, and add automated cross-case leakage tests
- [ ] Reports that preserve source links and uncertainty labels

## Phase 3 — Washington reference library
- [x] Add searchable initial authority catalog for core Washington child-welfare statutes, regulations, DCYF policies, and uploaded training references (initial seed; not exhaustive)
- [ ] Catalog public statutes, regulations, policies, and forms
- [x] Show issuing authority, official source links, topic, and last-checked date for seed records
- [ ] Record historical versions, exact provision/paragraph citations, and verified effective dates
- [x] Distinguish statutes, regulations, agency policies, and training references in the UI
- [ ] Distinguish binding law from agency guidance and general information at provision/rule level
- [ ] Establish a process for reviewing source changes
- [x] Add a structured rule workbench with citations, triggers, elements, exceptions, evidence, counterevidence, reviewer notes, and test cases
- [x] Seed three unverified draft checklists for RCW 13.34.060, .062, and .065 (not automated legal conclusions)
- [ ] Implement provision-level rule records with verified effective versions and approved rule tests
- [x] Add human-entered evidence review register linked to optional timeline events and document inventory items, with pinpoint notes, supporting facts, counterevidence, missing evidence, and review outcomes\n- [ ] Match rule elements to case events and pinpointed evidence/counterevidence
- [ ] Generate review flags with uncertainty labels; never auto-declare a legal violation
- [ ] Keep jurisdiction-specific rules separate from core case records

## Phase 4 — Security and reliability
- [ ] Privacy and threat-model review
- [ ] Authentication, authorization, and workspace-isolation review for hosted use
- [ ] Review encryption, retention, deletion, and backups
- [ ] Automated tests and dependency/security checks
- [ ] Audit exports, logs, analytics, and error reports for sensitive-data leakage
- [ ] Document limitations and safe-use guidance

## Phase 5 — Community
- [ ] Publish contributor documentation and public design discussions
- [ ] Invite feedback from families, advocates, accessibility specialists, and engineers
- [ ] Track issues transparently without exposing case details
- [ ] Consider other states only after Washington workflows are documented and tested

## Non-goals
- Connecting to or modifying DCYF's internal FamLink or ProFam systems
- Copying proprietary agency software or non-public internal materials
- Automatically deciding whether someone is truthful or an agency action is lawful
- Treating absent records as proof an event did not happen
- Replacing legal counsel, official records, or government case-management systems
- Publishing real child-welfare case information in demos, tests, issues, or screenshots
