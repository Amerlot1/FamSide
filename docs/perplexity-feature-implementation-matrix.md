# Perplexity Feature Guide — FamSide Implementation Matrix

**Status:** Planning artifact; no feature in this matrix is considered implemented merely because it is listed here.
**Source:** `FamSide_Feature_Guide.pdf`, sections 1–17 (screen mock-ups and legal-authority/verification appendix).
**Target:** Washington-first family-side child-welfare organization workspace.
**Boundary:** FamSide is independent of DCYF/FamLink. Use synthetic data in development. Do not represent the prototype as secure production case management or legal advice.

## Status vocabulary

- **Existing foundation** — related UI or data structures are present; this is not proof of complete workflow coverage.
- **Partial / planned** — a prototype or adjacent capability exists, but key requirements remain.
- **Not established** — repository review did not establish a complete implementation.
- **Gate** — must be completed before the feature can safely be represented as production-ready.

## Feature-by-feature matrix

| # | Guide feature | Repository baseline | Missing work / acceptance criteria | Dependencies / priority |
|---|---|---|---|---|
| 1 | Home screen | Application shell and overview exist. | Show only actionable, case-specific priorities; every item links to its source record; distinguish overdue, due soon, unverified, and informational; do not calculate legal urgency from unverified dates. | Case isolation, date verification; P2 |
| 2 | First-time setup | Case Workspace exists as a local demo workspace. | Guided setup captures only necessary case metadata; clearly labels optional fields; records basis/source for entered dates; supports review/edit; no fabricated default facts; explains local-storage limitations. | Case model and privacy notice; P2 |
| 3 | Deadline tracker | Court & deadlines navigation exists; complete deadline workflow not established. | Each deadline stores jurisdiction, authority citation/version, trigger event, date basis, calculation assumptions, exception/holiday treatment, verification state, reviewer and review date; reminders distinguish user-created reminders from legal deadlines. Never label an unverified calculation as confirmed law. | Verified authority registry and case events; P1 after foundations |
| 4 | Contact log | People and timeline foundations exist; dedicated contact log not established. | Record date/time and precision, participants, contact method, purpose, summary, attribution, source link, follow-up, and disputed/unknown status. Preserve original notes and change history. | Case-scoped participants and event model; P2 |
| 5 | Visit log | Placement/family-time workflows remain planned. | Distinguish scheduled, occurred, canceled, missed, rescheduled, and disputed; record who reported status, reason if known, source, location only when needed, and follow-up. Do not infer why a visit did not occur. | Contact/event model; P2 |
| 6 | Safety plan tracker | Compliance-rule and evidence review foundations exist; full plan tracker not established. | Store plan version, effective/review dates, specific terms, responsible person, status, source, and amendment history; separate a recorded plan term from a finding that it was followed or violated. | Document versioning and audit history; P2 |
| 7 | Change log | Discrepancy/review statuses exist; comprehensive audit log not established. | Append-only record of create/update/delete/export/import actions where feasible; timestamp, actor, record ID, changed fields, and reason; corrections preserve prior values and provenance; avoid logging sensitive content unnecessarily. | Persistence and identity model; P1 gate |
| 8 | Voluntary services tracker | Case-plan/services workflows remain planned. | Track referral, provider, offer date, response, start/end, participation, barriers, availability, reported outcome, and linked evidence; distinguish offered, referred, accepted, started, completed, unavailable, and declined. No inference from absent paperwork. | Case-scoped people/organizations and source links; P2 |
| 9 | Document vault | Document inventory/metadata exists; secure binary vault not established. | Separate original files from summaries; preserve filename, source, received/created date, version, content hash where supported, confidentiality label, and review state; validated backup/restore; clear storage/security warning. Secure sharing requires authentication, authorization, revocation, and security review before being advertised. | Security threat model, file-storage design; P1 gate before real records |
| 10 | Legal help | Initial reference library exists. | Curated official and legal-aid links; identify service scope, eligibility caveats, geography, last checked date, and source; do not imply availability or attorney-client relationship. | Source-review workflow; P3 |
| 11 | Support network | People and relationship prototype exists. | Record role and effective dates per case, contact preference, consent and sharing scope, and revocation; minimize personal data; never expose a case or document to a support person without explicit authorization. | Case participation and access-control model; P1/P2 |
| 12 | Relatives and placement tracker | Relationship foundation exists; placement episode workflow remains planned. | Track relative/placement option, relationship and source, identification/referral dates, outreach and responses, status changes, placement episode dates, and unresolved questions. Separate family-reported information from agency-recorded information; do not infer that no record means no outreach. | Person/relationship model and audit history; P2 |
| 13 | Stage guide | Reference library and compliance-rule workbench exist. | Plain-language stage explanations linked to current official sources; separate statute, regulation, policy, and general guidance; record version/effective date and last verification; clearly label informational content and uncertainty. | Verified authority catalog; P3 |
| 14 | My rights card | Complete equivalent not established. | Short, accessible, printable reference with jurisdiction, topic, source citations, review date, and prominent limits; no absolute rights statements without verified authority and applicable context. | Legal review and source versioning; P3 |
| 15 | Concern-to-complaint ladder | Discrepancy register and records-request foundations exist; full escalation workflow not established. | User-controlled steps for documenting a concern, preserving source material, identifying potential channels, and recording replies; distinguish complaint channels from court remedies; explain scope/limits without promising outcomes; generate a draft only after user review. | Source-linked events, correspondence, legal review; P2/P3 |
| 16 | Attorney prep sheet | Evidence review and export foundations exist; complete hearing packet not established. | Generate a dated summary of upcoming hearing, verified dates, completed/open tasks, questions for counsel, and source-linked disputed/unknown issues; include a source index and clear limitations; preview before PDF/share; secure link sharing is gated on security review. | Case isolation, evidence links, verified deadline model, PDF/export tests; P2/P3 |
| 17 | Legal authority and verification appendix | Initial reference catalog and draft rule workbench exist; authority verification remains incomplete. | Track official URL, issuing authority, provision, version, publication/effective dates, last checked, reviewer, and verification status; separate binding law from agency policy/training material; test date calculations against reviewed examples; no automated legal conclusion. | Foundational reference schema; P1 gate for legal automation |

## Recommended delivery sequence

### Phase A — Data safety and integrity (P1)
1. Enforce case ownership on every case-specific record and filter all reads/writes by case.
2. Add validated import/restore with schema versioning, preview, conflict handling, and no silent overwrite.
3. Preserve source metadata and original files separately; document what is and is not stored.
4. Add auditable correction history and user-visible persistence errors.
5. Add automated tests for malformed storage, cross-case leakage, import rejection, export contents, and source-label preservation.

**Exit criteria:** tests prove that a record from Case A cannot appear in Case B; malformed imports do not overwrite current data; a failed save is visible to the user; source references survive edit/export/restore.

### Phase B — Daily case records (P2)
1. Contact and visit logs.
2. Placement and relative tracking.
3. Safety plan versions and voluntary services.
4. Case-specific overview and task list.
5. Records-request and concern correspondence tracking.

**Exit criteria:** every record is case-scoped, attributable, date-aware, source-linkable, and able to represent disputed/unknown information without converting it to fact.

### Phase C — Verified legal reference and reports (P3)
1. Authority versioning and review queue.
2. Deadline calculations only after legal review and tests.
3. Stage guide, rights card, and legal-help directory.
4. Attorney prep sheet and source-linked exports.
5. Accessibility, privacy, and security review before any real-data or sharing claims.

**Exit criteria:** every legal rule has a traceable source and verification state; derived dates show their basis; reports retain source links and uncertainty labels; all generated outputs are previewed before export.

## Cross-cutting acceptance requirements

- Every case-specific record has a stable case ID and is filtered by that ID.
- Use stable internal IDs; never use a person's name as a key.
- Distinguish event date from documentation date, and exact dates from approximate dates.
- Preserve attribution: source states, family-reported, disputed, inference, unknown/not verified.
- Missing records are documentation gaps, not proof that an event did not occur.
- Preserve original evidence; summaries and AI-generated text are derived material and must be labeled.
- Never auto-declare a legal violation, decide credibility, or infer intent from incomplete records.
- Legal rules and deadlines require source, version/effective date, assumptions, and verification state.
- Do not store real child-welfare records in public repository fixtures, issues, screenshots, or tests.
- Do not advertise encryption, secure sharing, authentication, or production readiness until implemented and independently tested.
- Keep all changes on a review branch until tests and human review pass.

## Explicit non-goals

- Connecting to or modifying DCYF/FamLink or other government internal systems.
- Reproducing proprietary agency code or non-public materials.
- Automatically determining truthfulness, legal violations, or court outcomes.
- Treating missing documentation as proof of nonoccurrence.
- Replacing counsel, official records, or a court's decisions.

## Notes on legal content

The guide's appendix lists legal reference points and acknowledges that deadlines must be confirmed with an attorney. Those listed deadlines are **not verified by this planning document**. Before implementing a rule, independently check the current official statute/rule/policy, effective version, triggering event, applicable exceptions, and calculation method. Keep a reviewer and last-checked date in the app.
