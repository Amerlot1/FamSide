# PostgreSQL schema foundation

**Status:** Draft migration for FamSide development; synthetic data only.

## Apply and evolve

- Migration file: `migrations/0001_core_schema.sql`.
- Schema migration and data transformation scripts must remain separate.
- Use a migration runner (for example, Prisma Migrate, Drizzle Kit, or Flyway) once the project selects one. This SQL is intentionally ORM-neutral.
- Test against an empty PostgreSQL database and a synthetic seeded database before merging into a deployment workflow.
- Keep migrations additive where possible. Any rollback plan must account for data written after migration; dropping a table is not a safe generic rollback.

## Important boundaries

- This schema does not implement authentication, row-level authorization, encryption-at-rest configuration, encrypted file storage, key management, audit alerting, or a production retention/deletion policy.
- Do not store real child-welfare records in this prototype database.
- `source_ref` records provenance metadata, not necessarily the source file bytes. Files should be stored outside PostgreSQL in a separately secured object store; `storage_key` is only a pointer.
- The generic `record_version` ledger is an application-level design target. Append-only behavior is not guaranteed by table shape alone; restrict database privileges and add enforcement before any real-data use.
- `deadline_rules.rule_snapshot` and `deadline_instances.rule_snapshot` preserve rule text/version used at review time. A saved snapshot is not proof that a rule is legally correct or current.
- Deadline instances default to `needs_review`; this migration does not implement deadline calculations or legal conclusions.
- Foreign keys use `ON DELETE RESTRICT` to discourage destructive cascades. Corrections should supersede prior records and preserve their identifiers.
- IDs are text-based with FamSide prefixes and are never recycled. A person merge must preserve original IDs and record explicit reassignment/merge history.
- Intake-to-case links require `source_ref_id` and a nonempty `link_basis`; this records the evidence basis without asserting the link is correct.

## Included entities

Cases, persons, case participation, relationships, source references, intakes, intake-to-case links, documents, timeline events, discrepancies, source join tables, deadline rules and instances, record-version history, and import quarantine.

## Next implementation gates

1. Add schema-versioned JSON export and a validator for missing/orphaned references.
2. Write a separate import script with transaction boundaries, quarantine behavior, and no silent repairs.
3. Add synthetic fixtures and constraint tests.
4. Select a migration runner and wire CI to migrate both empty and seeded databases.
5. Design and test authentication, backend authorization, audit logging, file integrity, encryption, backup/restore, and privacy controls before any real records are considered.
