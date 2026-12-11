#!/usr/bin/env node
/**
 * Structural guard for case-scoped storage wiring.
 * This is not a runtime/browser isolation test; it checks that key safeguards
 * remain present in the source. Runtime behavior is tested separately with node:test.
 */
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
const storage = readFileSync(new URL("../src/caseStorage.js", import.meta.url), "utf8");
const sourceComparison = readFileSync(new URL("../src/SourceComparisonWorkbench.tsx", import.meta.url), "utf8");
const compliance = readFileSync(new URL("../src/ComplianceRuleWorkbench.tsx", import.meta.url), "utf8");
const errors = [];
const requireText = (content, pattern, label) => {
  if (!pattern.test(content)) errors.push(label);
};

requireText(app, /from "\.\/caseStorage\.js"/, "App must import the shared case storage module.");
requireText(storage, /function caseStorageKey\(key, caseId\)/, "Shared module must define caseStorageKey.");
requireText(storage, /function readCaseStoredArray\(key, caseId, fallback/, "Shared module must define readCaseStoredArray.");
requireText(storage, /caseId === initialCaseId/, "Legacy collection migration must be restricted to the original demo case.");
requireText(app, /useEffect\(\(\) => \{[\s\S]*?setTimeline\(readCaseStoredArray[\s\S]*?setDocuments\(readCaseStoredArray[\s\S]*?setDiscrepancies\(readCaseStoredArray[\s\S]*?setParticipants\(readCaseStoredArray[\s\S]*?setRelationships\(readCaseStoredArray[\s\S]*?\}, \[caseWorkspace\.caseId\]\)/, "All five primary collections must reload when the case ID changes.");
requireText(app, /caseWorkspace\.caseId, isDemoCase \? initialTimeline : \[\]/, "Non-demo cases must not receive demo timeline fixtures.");
requireText(sourceComparison, /caseStorageKey\(key, caseId\)/, "Source Comparison storage must be case-scoped.");
requireText(sourceComparison, /caseId === ['"]FAMSIDE-DEMO-CASE-0001['"]/, "Source Comparison legacy migration must be demo-case-only.");
requireText(compliance, /caseStorageKey\(key, caseId\)/, "Compliance Rule storage must be case-scoped.");
requireText(compliance, /caseId === ['"]FAMSIDE-DEMO-CASE-0001['"]/, "Compliance Rule legacy migration must be demo-case-only.");

if (errors.length) {
  console.error("Case-scoped storage structural guard FAILED:");
  for (const error of errors) console.error(" - " + error);
  process.exitCode = 1;
} else {
  console.log("Case-scoped storage structural guard: PASS");
  console.log("Checked key scoping, demo-only migration, case-ID reload wiring, and workbench scoping.");
  console.log("Runtime storage helper behavior is covered separately by node:test; UI/browser integration is not covered.");
}
