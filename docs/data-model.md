# Initial Data Model

**Status:** Conceptual draft. Names and relationships may change before implementation.

## Design rules
1. Use stable internal identifiers rather than names as keys.
2. Store source provenance with assertions and events.
3. Separate event date from documentation date.
4. Allow multiple and conflicting sources to link to the same issue.
5. Distinguish unknown, missing, and not-applicable values.
6. Minimize duplication of sensitive information.
7. Use synthetic data in development and public examples.

## Proposed entities

### Case / CaseWorkspace
Stable case ID, user-defined label, jurisdiction, optional court/county location, status, key dates with date meaning, summary, source/basis for case metadata, and timestamps. The case is the organizing boundary for participants, events, documents, placement episodes, services, court activity, and review items. Avoid collecting sensitive identifiers unless there is a justified need and suitable protection.

### Person
Person ID and minimal identity/display information. Do not make a person's role in a case a permanent property of the person record.

### CaseParticipant
Participation ID, case ID, person ID, role in that case, effective-from and effective-to dates, source/basis references, verification state, and timestamps. A person may have different roles across cases or over time. Historical role assignments should remain queryable rather than silently overwritten.

### Relationship
Relationship ID, case ID where applicable, related person IDs, relationship type, effective dates if known, source references, and verification state. Distinguish a family relationship (for example, aunt/parent/sibling) from a professional role (for example, caseworker/provider) and from a case participation role.

### SourceDocument
Source ID, title/label, source type, author or issuer, issue/received dates, file reference, version/integrity metadata, confidentiality classification, and review status. Timeline entries should link to a stable source-document ID when the referenced item is in the inventory; keep a human-readable source label for notes or sources not yet catalogued. A link records provenance, not authenticity or truth.

### Assertion
Assertion ID, statement or summary, attribution, date made, date range concerned, source IDs, status, supporting/conflicting references, and reviewer notes. Suggested statuses: source states, family-reported, corroborated, disputed, inference, unknown/not verified.

### CaseEvent
Event ID, case ID, date/time or date range with precision indicator, type, neutral summary, associated CaseParticipant/person IDs, linked assertions/sources, and uncertainty notes.

### ServiceOrEffort
Service ID, type, provider, referral/completion dates if known, reported outcome, source references, and status.

### PlacementOrContact
Record ID, type, date/time, participants, planned versus reported status, notes, source references, and dispute/uncertainty status.

### EducationHealthItem
Item ID, category, date/date range, task/status, responsible contact or organization, source references, and minimum necessary detail.

### CourtDeadline
Deadline ID, event type, date/time, source and jurisdiction, verification status, and reminder preferences.

### RecordsRequest
Request ID, agency, request/response dates, scope summary, status, production inventory, gaps/follow-up questions, and correspondence links.

### PolicyReference
Policy ID, title, issuing authority, source URL, category, publication/effective date, last-checked date, version history, and summary with explicit limits.

## Important distinctions
- A source document differs from a statement about what it says.
- A statement in a document does not automatically establish the underlying event as true.
- Family reports must not be silently rewritten as agency findings, or vice versa.
- A missing source is a documentation gap, not a factual conclusion.
- Derived reports should preserve source links and clearly label unverified information.

## Security note
This model does not authorize storing real sensitive records in this public repository or in an unreviewed prototype.


## Current prototype boundary

The Case Workspace screen edits one browser-local demo workspace and now carries a stable local `caseId` field. Existing saved workspaces are merged with the demo defaults on load, so older local data receives the synthetic demo identifier when it has no `caseId`. This identifier is a FamSide-local identifier only; it is not a DCYF/FamLink case number.

Participants, relationships, timeline entries, documents, and discrepancies are still stored in separate browser-local collections and are **not yet enforced through case foreign keys**. Relationship links reference local participant-row IDs, not durable Person IDs across cases. The export bundle now includes the case workspace, participants, participant-to-participant relationship records, timeline, document inventory, discrepancy register, export timestamp, schema version, and explicit limitations. The People screen includes a first-pass relationship register with source/basis notes and effective dates. This is a convenience export, not a secure backup or a production data migration.

Do not treat the current UI as secure storage or as production case management.
