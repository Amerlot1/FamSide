# Intake and deadline entities — schema notes

**Status:** Draft additive migration 0002; design proposal, synthetic data only.

## Intake records

Migration `0002_intake_deadline_entities.sql` adds separate concern, screening-decision, person-link, and source-link tables. It preserves source spelling in `name_as_recorded`, supports unresolved person matches, and keeps verification status separate from any legal finding. Corrections should create superseding records rather than silently overwriting the source-derived account.

Intake-case links retain a required source reference from migration 0001 and now also record whether the basis is source-stated or user-inferred, a rationale, and a review status. A source link establishes provenance, not truth.

Reporting-source visibility is metadata only; it is not a substitute for authorization, field-level access control, or secure handling of reporter identity.

## Deadline rules

Deadline rule metadata supports trigger type, duration, citation details, currentness, conflicts, verification, and open questions about counting method and start-time convention. Do not populate an assumed counting method when the source does not state one.

The deadline instance keeps frozen rule JSON and a separate evidence status. `no_record_found` means the reviewed production did not contain completion evidence; it does not establish that the event did not happen. The migration does not calculate deadlines and does not validate the legal accuracy of seed rules.

## Seed rules supplied for future review

The supplied candidate rules are intentionally **not activated or treated as verified law** by this migration:

- Initial face-to-face, emergent — 24 hours; cited archived 2018 guide.
- Initial face-to-face, non-emergent — 72 hours; cited archived 2018 guide.
- Safety assessment — 30 calendar days; cited December 2023 policy archive PDF.
- Older 10-day assessment — marked as a claimed superseded rule pending source verification.
- Family assessment — 45 days, or 120 days under the stated service-case-plan condition; verify the exact source language and triggering event.
- Shelter-care hearing — candidate 72-hour rule; verify against the applicable RCW version and counting provisions.
- Fact-finding hearing — candidate 75-day rule; verify statute, exceptions, and continuances.
- Permanency plan — candidate 60-day rule; verify trigger and applicable historical version.
- Plan to parties and court — candidate 14-day notice rule; verify the operative authority.
- Permanency planning hearing — candidate 12-month / 9-month-care formulation; verify current statute and triggering conditions.

All duration and trigger statements above are candidate data from the supplied proposal, not independently verified legal conclusions. The apparent 72-hour/30-day safety-assessment conflict remains open. The schema records open questions; it does not resolve them.

## Safety and next steps

This is not production-ready. Before importing any real records: test the migration against empty and seeded PostgreSQL databases; implement the versioned JSON validator/import pipeline; add append-only enforcement and actor attribution; design authentication, server-side authorization, audit logging, encryption, secure document storage, backup/restore, and privacy controls. Add tests for foreign keys, source-required intake links, round-trip import/export, and preservation of superseded versions.
