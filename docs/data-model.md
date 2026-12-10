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

### Case
Case ID, user-defined label, jurisdiction, optional sensitive case reference, status, and timestamps.

### Person
Person ID, display label, optional roles, and optional identifying fields that require minimization and access controls.

### Relationship
Relationship ID, person IDs, relationship type, effective dates if known, and source references.

### SourceDocument
Source ID, title/label, source type, author or issuer, issue/received dates, file reference, version/integrity metadata, confidentiality classification, and review status. Timeline entries should link to a stable source-document ID when the referenced item is in the inventory; keep a human-readable source label for notes or sources not yet catalogued. A link records provenance, not authenticity or truth.

### Assertion
Assertion ID, statement or summary, attribution, date made, date range concerned, source IDs, status, supporting/conflicting references, and reviewer notes. Suggested statuses: source states, family-reported, corroborated, disputed, inference, unknown/not verified.

### CaseEvent
Event ID, date/time or date range with precision indicator, type, neutral summary, associated people, linked assertions/sources, and uncertainty notes.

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
