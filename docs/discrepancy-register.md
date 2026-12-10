# Discrepancy Register — Product Design

**Status:** Design specification for a future FamSide module. This document does not imply that the register is implemented in the application.

## Purpose

Help a family organize unresolved differences between records, statements, and recollections without automatically deciding which account is correct.

The register is an issue-tracking and review aid. It is not a credibility score, a legal conclusion, or an automated finding of misconduct.

## Core record

Each discrepancy item should include:

- **Issue ID:** Stable, non-semantic identifier.
- **Neutral title:** A short question or description that does not assume fault.
- **Issue summary:** What appears inconsistent and why it needs review.
- **Status:** Open, Needs records, Under review, Partially resolved, Resolved with explanation, or Unable to resolve.
- **Date range at issue:** Include precision and uncertainty where relevant.
- **Related people:** Use internal person IDs and minimum necessary details.
- **Related timeline entries:** Links to the entries that raise the question.
- **Supporting sources:** Source-document IDs or explicitly labelled family-reported sources.
- **Conflicting sources:** Source-document IDs or explicitly labelled family-reported sources.
- **What is established:** Narrow statements supported by the referenced source itself.
- **What remains disputed or unknown:** Explicitly preserve unresolved points.
- **Records or clarification needed:** Specific documents, dates, or questions that could help resolve the issue.
- **Review notes:** Dated notes with author attribution where available.
- **Resolution explanation:** Required before using the status “Resolved with explanation.”
- **Created and updated timestamps:** Maintain an auditable change history when implemented.

## Required distinctions

Do not collapse these categories into one “fact” field:

1. **Source states:** A document or recording contains a particular statement.
2. **Family-reported:** A family member or caregiver reports an event or experience.
3. **Corroborated:** More than one sufficiently independent source supports a narrowly defined point. The basis for corroboration must be described.
4. **Disputed:** Sources or accounts conflict, or a party expressly contests the account.
5. **Inference:** A proposed interpretation drawn from stated facts; explain the reasoning and alternatives.
6. **Unknown / not verified:** The available material does not establish the point.
7. **Missing record:** A record has not been located or produced. This does not, by itself, prove that the event did not occur or that no record exists.

## Workflow

1. Create an issue using neutral language.
2. Link the timeline entries and source inventory items that prompted it.
3. Record exactly what each source says, including the source's date and relevant page, timestamp, or section when available.
4. Separate source statements from family reports and reviewer inferences.
5. Identify the precise unresolved question.
6. List targeted records requests or follow-up questions, if appropriate.
7. Update the status only when the review state changes; retain the explanation and prior status in an audit history.
8. If the issue cannot be resolved, preserve that result rather than forcing a conclusion.

## Example using fictional data only

**Title:** Does the available record establish that notice was sent?

- Status: Needs records
- Source A: Synthetic hearing calendar lists a hearing date.
- Source B: Synthetic family note says no notice was received.
- Unknown: Whether notice was created, sent, delivered, or received.
- Records needed: The relevant notice, proof or log of service if maintained, and any related correspondence.
- Conclusion: None. The two example sources alone do not resolve the question.

This example is illustrative only and is not a statement about any real case.

## UX and safety requirements

- Never assign a numerical credibility score to a person.
- Never automatically characterize an inconsistency as fraud, retaliation, negligence, or misconduct.
- Never treat absence from a production as proof that an event did not happen.
- Keep the source and the reviewer's interpretation visibly separate.
- Preserve uncertainty when generating summaries or exports.
- Require a reason when an item is marked resolved.
- Avoid duplicate storage of sensitive details; prefer references to existing records.
- Use synthetic information in development, tests, screenshots, public issues, and demos.

## Acceptance criteria for a future implementation

- Users can create an issue and link multiple timeline entries and documents.
- Supporting and conflicting references are displayed separately.
- Each source link opens the relevant inventory record.
- Status changes and resolution explanations are recorded.
- Search and filtering work without changing the underlying record.
- Export includes source references, uncertainty labels, and current status.
- Automated tests verify that “missing record” is not converted into a factual conclusion.
- The interface clearly states that the module organizes information and does not determine truth or provide a legal finding.
