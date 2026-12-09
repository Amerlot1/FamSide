# Proposed Architecture

**Status:** Design proposal, not a description of implemented software.

## Goals
- Organize child-welfare case information in a clear, accessible workspace.
- Keep records traceable to sources and preserve uncertainty.
- Evaluate local-first storage and user-controlled export for an initial version.
- Separate core case data from jurisdiction-specific policy references.
- Design for privacy and export safety from the beginning.

## Conceptual layers
1. **User interface:** Case overview, people, documents, timeline, services, placement and family time, education and health, court dates, records requests, discrepancies, and reports. Support plain language, keyboard access, and clear review states.
2. **Application services:** Source linking, timeline ordering, deadline calculations, exports, and validation. Procedural rules must be transparent and clearly labeled as informational.
3. **Domain model:** Cases, people, relationships, events, sources, assertions, services, placements, contacts, education/health items, deadlines, records requests, and policy references.
4. **Storage and portability:** Evaluate local-first storage and user-controlled export/backup. A hosted version would need authentication, authorization, tenant isolation, secure file storage, audit controls, and security review before handling sensitive data.
5. **Reference library:** Public Washington statutes, regulations, policies, and forms stored separately from user-specific case records, with provenance and review dates.

## Provenance model
Each issue should distinguish the event or question, who made a statement, the source, the date stated, the date it concerns, review status, supporting/conflicting references, and unresolved questions.

Suggested labels: **Source states**, **Family-reported**, **Corroborated**, **Disputed**, **Inference**, and **Unknown / not yet verified**. These are organizational labels, not automated findings of truth. A missing document is a gap or unanswered question, not proof that an event did not occur.

## AI-assisted features
If added later, AI extraction or summaries should link to source passages, distinguish extraction from verified conclusions, preserve conflicting accounts, require human review, make external processing optional and explicit, and never present output as legal advice or an official agency determination.

## Independence
Do not access or modify internal agency systems, use non-public credentials, or reproduce proprietary source code. Publicly documented workflows may inform design with attribution. Keep jurisdiction-specific rules separate from the core model.

## Open questions
- Which framework and storage model best support local-first use?
- What is the minimum viable export format?
- How should source integrity and document versions be represented?
- Which license and governance model should be adopted?
- What security review is required before a real-data pilot?
