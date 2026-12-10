#!/usr/bin/env node
/**
 * FamSide synthetic family fixture validator.
 * Run: node scripts/validate-family-fixture.mjs
 * No dependencies. This validates fixture structure only; it does not verify legal accuracy.
 */
import { readFileSync } from "node:fs";

const path = new URL("../test-fixtures/synthetic-family-case.json", import.meta.url);
const data = JSON.parse(readFileSync(path, "utf8"));
const errors = [];
const warnings = [];
const requireValue = (condition, message) => { if (!condition) errors.push(message); };
const isArray = (v) => Array.isArray(v);
const hasSource = (refs) => isArray(refs) && refs.length > 0;
const topRecords = [
  ["people", data.people], ["documents", data.documents], ["intakes", data.intakes],
  ["concerns", data.concerns], ["screeningDecisions", data.screeningDecisions],
  ["timeline", data.timeline], ["discrepancies", data.discrepancies],
  ["placements", data.placements], ["statements", data.statements],
  ["explanations", data.explanations], ["sourceRecords", data.sourceRecords],
  ["versionHistory", data.versionHistory]
];

requireValue(data.synthetic === true && data.syntheticOnly === true,
  "Fixture root must declare synthetic: true and syntheticOnly: true.");
for (const [name, rows] of topRecords) {
  requireValue(isArray(rows), `${name} must be an array.`);
  if (isArray(rows)) rows.forEach((row, index) => {
    requireValue(row && row.synthetic === true, `${name}[${index}] must declare synthetic: true.`);
  });
}
requireValue(data.people?.length >= 5, "Fixture must contain at least 5 people.");
requireValue(data.documents?.length >= 10, "Fixture must contain at least 10 documents.");
requireValue(data.timeline?.length >= 15, "Fixture must contain at least 15 timeline events.");
requireValue(data.placements?.length >= 2, "Fixture must contain at least 2 placements.");

const allowedStatuses = new Set(["documented", "reported", "disputed", "unknown"]);
for (const statement of data.statements ?? []) {
  requireValue(typeof statement.id === "string" && statement.id.length > 0, "Every statement needs an id.");
  requireValue(typeof statement.text === "string" && statement.text.trim().length > 0,
    `Statement ${statement.id ?? "(missing id)"} needs atomic text.`);
  requireValue(allowedStatuses.has(statement.status),
    `Statement ${statement.id} has unsupported status: ${statement.status}.`);
  requireValue(isArray(statement.sourceRefs), `Statement ${statement.id} must have sourceRefs array.`);
  if (statement.status !== "unknown") {
    requireValue(hasSource(statement.sourceRefs),
      `Statement ${statement.id} has status "${statement.status}" but no source reference.`);
  }
  requireValue(isArray(statement.discrepancyIds),
    `Statement ${statement.id} must have discrepancyIds array.`);
  for (const id of statement.discrepancyIds ?? []) {
    requireValue((data.discrepancies ?? []).some(d => d.id === id),
      `Statement ${statement.id} references missing discrepancy ${id}.`);
  }
}
for (const explanation of data.explanations ?? []) {
  requireValue((data.statements ?? []).some(s => s.id === explanation.statementId),
    `Explanation ${explanation.id} references missing statement ${explanation.statementId}.`);
  requireValue(["term_definition", "process_context", "what_record_does_not_show"].includes(explanation.kind),
    `Explanation ${explanation.id} has invalid kind.`);
  requireValue(["draft", "reviewed"].includes(explanation.reviewState),
    `Explanation ${explanation.id} has invalid reviewState.`);
}
for (const event of data.timeline ?? []) {
  requireValue(["received", "decided", "entered", "unknown"].includes(event.dateType),
    `Timeline event ${event.id} must have a valid dateType.`);
  if (event.dateType === "unknown") {
    requireValue(!event.date, `Unknown-date event ${event.id} must not invent a date.`);
  } else {
    requireValue(typeof event.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(event.date),
      `Timeline event ${event.id} needs an ISO date unless dateType is unknown.`);
  }
}
const documentIds = new Set((data.documents ?? []).map(item => item.id));
const sourceRecordIds = new Set((data.sourceRecords ?? []).map(item => item.id));
function validateRefs(ownerLabel, refs) {
  requireValue(isArray(refs), `${ownerLabel} must have a sourceRefs array.`);
  for (const ref of refs ?? []) {
    if (ref.documentId) requireValue(documentIds.has(ref.documentId),
      `${ownerLabel} references missing document ${ref.documentId}.`);
    else if (ref.sourceId) requireValue(sourceRecordIds.has(ref.sourceId),
      `${ownerLabel} references missing source record ${ref.sourceId}.`);
    else requireValue(false, `${ownerLabel} has a source reference without documentId or sourceId.`);
  }
}
for (const statement of data.statements ?? []) validateRefs(`Statement ${statement.id}`, statement.sourceRefs);
for (const event of data.timeline ?? []) {
  if (event.status !== "Unknown" && event.status !== "unknown") {
    requireValue(hasSource(event.sourceRefs), `Timeline event ${event.id} needs a source reference unless its status is unknown.`);
  }
  validateRefs(`Timeline event ${event.id}`, event.sourceRefs);
}
for (const discrepancy of data.discrepancies ?? []) {
  validateRefs(`Discrepancy ${discrepancy.id} supportingSourceRefs`, discrepancy.supportingSourceRefs ?? []);
  validateRefs(`Discrepancy ${discrepancy.id} conflictingSourceRefs`, discrepancy.conflictingSourceRefs ?? []);
}
const allText = (data.explanations ?? []).map(e => e.plainText ?? "").join("\n");
const flaggedPhrases = ["violated", "failed to", "proves", "proven", "illegal", "negligent"];
for (const phrase of flaggedPhrases) {
  if (new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(allText)) {
    warnings.push(`Explanation text contains review-flag phrase "${phrase}". Human review required.`);
  }
}
const requiredDiscrepancies = ["DISC-004", "DISC-005", "DISC-006"];
for (const id of requiredDiscrepancies) {
  const discrepancy = (data.discrepancies ?? []).find(d => d.id === id);
  requireValue(Boolean(discrepancy), `Required planted discrepancy ${id} is missing.`);
  if (discrepancy) {
    const refs = [...(discrepancy.supportingSourceRefs ?? []), ...(discrepancy.conflictingSourceRefs ?? [])];
    for (const ref of refs) {
      requireValue(Boolean(ref.documentId || ref.sourceId),
        `Discrepancy ${id} contains a source reference without documentId or sourceId.`);
    }
  }
}
const original = (data.versionHistory ?? []).find(v => v.id === "VER-001");
const amended = (data.versionHistory ?? []).find(v => v.id === "VER-002");
requireValue(Boolean(original && amended && original.status === "preserved" &&
  amended.versionNumber > original.versionNumber && amended.supersedes === original.recordId),
  "Amended record must preserve the original version and link the newer version to it.");

if (errors.length) {
  console.error("FamSide fixture validation FAILED:");
  for (const error of errors) console.error(` - ${error}`);
  for (const warning of warnings) console.warn(` WARNING: ${warning}`);
  process.exitCode = 1;
} else {
  console.log("FamSide synthetic fixture structure: PASS");
  console.log(`Checked ${data.people.length} people, ${data.documents.length} documents, ${data.timeline.length} timeline events, ${data.discrepancies.length} discrepancies, and ${data.statements.length} statements.`);
  console.log("This result does not verify legal accuracy, accessibility, UI behavior, or the application build.");
  for (const warning of warnings) console.warn(` WARNING: ${warning}`);
}
