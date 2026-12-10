# Legal and Policy Compliance Engine

**Status:** Searchable authority catalog, rule registry, and human-entered evidence review register are implemented in the prototype. Automated rule evaluation is not active.

## Purpose

FamSide will organize Washington child-welfare authorities and use explicitly defined, versioned rules to flag potential compliance questions against case records. The system is family-side and independent; it does not connect to, modify, or reproduce DCYF's internal FamLink system.

## Authority hierarchy and source classes

Store each source as a versioned record and keep these classes separate:

1. **Statutes** — RCW sections and applicable federal statutes.
2. **Regulations** — WAC sections and applicable federal regulations.
3. **Court rules and orders** — applicable procedural rules and case-specific orders, tracked separately from statutes and agency policies.
4. **Agency policy/procedure** — DCYF policy documents, effective dates, archived versions, and paragraph references.
5. **Training/reference material** — user-provided FamLink guides, SDM item definitions, service lists, and training slides. These help describe workflows but are not, by themselves, law or binding policy.
6. **Interpretive material** — guidance, explanatory summaries, and secondary sources, clearly labeled as nonbinding unless a specific authority provides otherwise.

## Authority record fields

Every authority record should support:
- stable FamSide source ID;
- official title and citation;
- issuer and authority class;
- official source URL and retrieval timestamp;
- publication, effective-from, effective-to, superseded, and archived dates where known;
- exact section/subsection or policy paragraph;
- version or document hash where available;
- plain-language summary that does not replace the source text;
- scope, covered program, triggering conditions, exceptions, and definitions;
- binding/nonbinding classification;
- review status, reviewer, and next verification date;
- change history and links to superseding sources.

Never silently overwrite an older version. A rule must be evaluated against the version applicable to the event date, not merely the newest version available today.

## Rule model

A legal rule is not just a keyword. Each structured rule should include:
- rule ID and title;
- one or more authority citations and precise pinpoint locations;
- legal element(s) to test;
- covered actors and case/program types;
- triggering event and relevant date semantics;
- required action, time limit, or procedural safeguard, if the authority actually states one;
- prerequisites, exceptions, and dependencies;
- facts/evidence needed to evaluate each element;
- known counter-indicators or facts that could make the rule inapplicable;
- whether evaluation can be automated, partially assisted, or requires legal review;
- effective dates and test cases;
- review and approval history.

Rules should be small, traceable, and testable. Do not invent a deadline, duty, or legal standard from a training document or a generalized description.

## Evidence-to-rule evaluation

For each possible issue, the engine should create a review finding with:
- rule and authority version;
- triggering event/date and why the rule may apply;
- each element marked **Supported by source**, **Contradicted by source**, **Not established**, **Unknown**, or **Not applicable**;
- source-document ID and pinpoint (page/paragraph/line) for every supporting or countervailing proposition;
- evidence that supports compliance as well as evidence suggesting noncompliance;
- missing records and follow-up requests;
- confidence/limitations and reviewer notes;
- review status and change history.

Allowed outcome labels:
- **Potential compliance issue**
- **Evidence supports a concern**
- **Insufficient information**
- **Conflicting evidence**
- **No issue identified under this rule**
- **Requires legal review**

Do not use a binary “violation” conclusion as an automated result. A flag is an issue for review, not a finding of fact, an adjudication, or legal advice. Absence of a document or FamLink entry is not proof that an event did not happen.

## Initial catalog

The first UI release includes a searchable catalog for:
- RCW Chapters 13.34, 74.13, 26.44, and 13.38;
- WAC Chapters 110-30, 110-50, and 110-110;
- DCYF Policy 2200 (Intake Process and Response), Policy 2331 (Child Protective Services), and the DCYF policy/law/rule index;
- uploaded FamLink Search training (2017), SDM Risk Assessment Quick Help Guide (2013), SDM Item Definitions, and Service Referral Resources and Services.

These are seed references, not a complete or lawyer-verified corpus. Official sources must be checked for current text, historical version, exact section, and applicability before any rule is enabled. The 2013/2017 training documents are explicitly classified as training references, not law.

## Implementation stages

1. **Catalog** — searchable authority sources, classifications, official links, retrieval dates, and caveats. Implemented as the initial UI.
2. **Provision-level records** — add exact RCW/WAC sections and policy paragraphs, historical versions, and verified effective dates.
3. **Rule authoring** — create testable elements, conditions, exceptions, and event triggers linked to pinpoint citations.
4. **Evidence mapping** — connect timeline events, assertions, source documents, source passages, and case facts.
5. **Review findings** — human-entered evidence review records now link a rule to optional timeline and document inventory references, source pinpoint notes, supporting facts, counterevidence, missing evidence, and reviewer notes. Unverified rules are forced to “Requires legal review.” This is not automated rule evaluation.
6. **Change monitoring and QA** — verify source updates, preserve prior versions, test known scenarios, and require human approval before rule activation.

## Privacy and safety

The current FamSide app uses browser-local demo storage and is not suitable for real child-welfare records. Do not add confidential case facts to the public repository, screenshots, issue reports, or test fixtures. Use synthetic data until authentication, authorization, encryption, audit, retention/deletion, backup, and security review are implemented.
