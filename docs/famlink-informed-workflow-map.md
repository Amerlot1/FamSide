# FamLink-Informed Workflow Coverage Map

**Status:** Planning and design artifact. This is a proposed family-side workflow map, not a verified description of FamLink's internal screens, database schema, permissions, or business rules.

## Purpose

Keep FamSide aligned with the broad work a family may need to organize across a child-welfare case, rather than allowing the product to become only a document vault or evidence tracker. Use publicly available laws, policies, forms, and authorized workflow descriptions to validate Washington-specific details. Do not infer non-public FamLink internals.

FamSide is independent and must not imply affiliation with Washington State DCYF, FamLink, or ProFam.

## Coverage map

| Workflow domain | Family-side tasks to support | Core records and relationships | Current prototype status |
| --- | --- | --- | --- |
| Case workspace | Maintain case identity, jurisdiction, status, important dates, and a concise overview | Case; people; events; deadlines; sources | Basic dashboard only; case workspace model not yet implemented |
| People and relationships | Track participants and how they relate to the child and case, with effective dates and source notes | Person; CaseParticipant; Relationship; SourceDocument | Planned |
| Case activity and contacts | Record dated contacts, meetings, notices, conversations, and other activities without collapsing conflicting accounts | CaseEvent; Assertion; Person; SourceDocument | Basic timeline; limited fields and relationships |
| Documents and source records | Inventory records, record provenance and dates, and link records to relevant events or questions | SourceDocument; SourceVersion; SourcePassage; CaseEvent | Basic metadata inventory; no secure file storage or passage-level citations |
| Case plans and services | Track stated goals, referrals, provider contacts, service offers, participation, reported outcomes, and unresolved barriers | CasePlanItem; ServiceReferral; Provider; Contact; Assertion; SourceDocument | Planned |
| Placement and family time | Track placement history, transitions, planned and reported family time, participants, changes, and source records | PlacementEpisode; FamilyTimeEvent; Person; CaseEvent; Assertion | Planned |
| Health and education coordination | Organize minimum-necessary tasks, appointments, school coordination, records, and status without presenting unverified claims as facts | CoordinationItem; Organization; Person; SourceDocument; Assertion | Planned |
| Court and deadlines | Track hearings, orders, due dates, source of each date, and verification state | CourtEvent; CourtOrder; Deadline; SourceDocument | Planned |
| Records requests and oversight | Track request scope, agency, correspondence, productions, response dates, follow-up questions, and alleged gaps | RecordsRequest; Correspondence; Production; SourceDocument; Discrepancy | Planned |
| Discrepancy and question review | Compare what sources say, preserve competing accounts, record unanswered questions, and document review or resolution rationale | Discrepancy; Assertion; SourceDocument; SourcePassage; ReviewEvent | Initial local prototype implemented; no durable audit history |
| Reports and exports | Produce source-linked chronology and summaries that preserve uncertainty labels and document dates | ReportSnapshot; CaseEvent; Assertion; SourceDocument; export manifest | Basic JSON export; report generation and backup/restore not implemented |
| Washington reference library | Keep statutes, regulations, agency guidance, forms, and public policy references separate from case-specific records | PolicyReference; IssuingAuthority; Version; ReviewDate | Planned |
| Privacy, access, and audit | Control who can see or change data, preserve meaningful change history, and support safe export, retention, and deletion | User; Workspace; Role; Permission; AuditEvent; ExportManifest | Not implemented; current browser-local prototype is not suitable for real sensitive records |

## Cross-cutting workflow requirements

1. **A case is the organizing boundary.** Case participants, relationships, events, source records, services, placements, court activity, and review issues should be connected to a case rather than implemented as isolated feature lists.
2. **People can have multiple roles.** A person may have different roles across cases or over time. Store role and effective dates as relationships, not as a single permanent label on the person.
3. **Events and assertions are different.** A timeline event is a dated item to organize; an assertion is a claim attributed to a source or person. A record stating that something happened is not automatically proof that it happened.
4. **Preserve date meaning.** Distinguish event date, date a statement was made, document creation/issue date, date received, date entered into FamSide, and date range concerned. Represent uncertain or approximate dates explicitly.
5. **Link to specific sources.** Where feasible, cite the document and page/paragraph/line or other stable location supporting an assertion. Preserve source labels when no document has yet been obtained.
6. **Preserve conflicting accounts.** Do not overwrite one account with another. Record attribution, source, review status, and rationale for any later resolution.
7. **Missing is not disproven.** A missing record or absent entry creates an information gap; it does not, by itself, prove that an event did not occur.
8. **Record history matters.** Meaningful edits to dates, source links, statuses, or resolution notes should be attributable and reviewable in a future secure design.
9. **Keep child-centered coordination visible.** Education, health, family relationships, placement stability, services, and permanency-related tasks should be represented as connected workflows, with only necessary personal data.
10. **Exports must retain context.** Reports should preserve source identifiers, source locations, attribution, dates, uncertainty, and export time; they must not turn unverified information into categorical findings.

## Recommended implementation order

### Foundation A — case and people
Implement Case, CaseParticipant, Person, and Relationship records with stable IDs, case scoping, role history, and synthetic fixtures. Avoid real identifiers in public demo data.

### Foundation B — unified activity and source model
Connect CaseEvent, Assertion, and SourceDocument. Add event/source relationships, attribution, distinct date fields, and source-location metadata. Reuse this model across future modules.

### Foundation C — service and placement workflows
Implement case-plan/service records and placement/family-time records as structured data that link to the same people, events, assertions, and sources.

### Foundation D — court, coordination, and requests
Add court/deadline tracking, education/health coordination, records requests, and oversight correspondence without duplicating source or event models.

### Foundation E — review history, reports, and security
Add audit history, backup/restore, source-linked reports, tests, access control, retention/deletion design, and a threat-model review before any real-data pilot.

## Acceptance criteria for a workflow to be considered implemented

A module is not complete merely because a navigation item or placeholder screen exists. At minimum, it should have:
- A documented purpose and data model.
- Stable identifiers and links to the case and relevant people.
- Source and attribution fields where factual claims are recorded.
- Explicit handling for unknown, disputed, and not-applicable information.
- Validation and error states.
- Synthetic-data tests covering normal and conflicting cases.
- Accessible keyboard and screen-reader behavior.
- Export behavior that preserves provenance and uncertainty.
- Privacy review appropriate to the sensitivity of its data.

## Validation needed before calling this a FamLink mirror

The coverage categories above are product-design targets, not claims about exact FamLink parity. Before making a detailed comparison, assemble authorized and reliable public references—such as Washington statutes and regulations, public DCYF policies and forms, public training materials, and official workflow descriptions. Record the source, publication/effective date, and last-checked date for each requirement. Mark unsupported assumptions as unknown instead of presenting them as facts.
