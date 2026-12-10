import { useMemo, useState } from "react";
import { AlertTriangle, BookOpen, ChevronDown, ChevronUp, FileText, HelpCircle, MessageSquareText, ShieldCheck } from "lucide-react";
import fixture from "../test-fixtures/synthetic-family-case.json";

type SourceRef = { documentId?: string; sourceId?: string; sourceType?: string; pinpoint?: string; relation?: string };
type Statement = { id: string; text: string; status: "documented" | "reported" | "disputed" | "unknown"; sourceRefs: SourceRef[]; discrepancyIds?: string[] };
type FixtureShape = {
  case: { title: string; jurisdiction: string; county: string; standingNotice: string };
  warning: string;
  documents: Array<{ id: string; title: string; documentType: string; documentDate: string; notes: string; versionNumber?: number; originalVersionPreserved?: boolean }>;
  sourceRecords: Array<{ id: string; title: string; sourceType?: string; notes?: string }>;
  statements: Statement[];
  explanations: Array<{ id: string; statementId: string; plainLanguage?: string; text?: string; reviewStatus?: string; kind?: string }>;
  timeline: Array<{ id: string; date: string; dateType: string; title: string; detail: string; status: string; sourceRefs: SourceRef[] }>;
  discrepancies: Array<{ id: string; title: string; question: string; status: string; summary: string; supportingSourceRefs: SourceRef[]; conflictingSourceRefs: SourceRef[]; missingEvidence: string[]; doNotInfer: string }>;
};
const data = fixture as unknown as FixtureShape;

function statusLabel(status: string) {
  return ({ documented: "Source states", reported: "Reported by a person", disputed: "Disputed", unknown: "Unknown" } as Record<string, string>)[status] ?? status;
}
function sourceName(ref: SourceRef, docs: FixtureShape["documents"], reports: FixtureShape["sourceRecords"]) {
  if (ref.documentId) {
    const doc = docs.find(item => item.id === ref.documentId);
    return doc ? `${doc.id} · ${doc.title}` : `${ref.documentId} · Source record not found in fixture`;
  }
  if (ref.sourceId) {
    const report = reports.find(item => item.id === ref.sourceId);
    return report ? `${report.id} · ${report.title}` : `${ref.sourceId} · Source record not found in fixture`;
  }
  return "No source reference supplied";
}

export default function FamilyEvidenceView() {
  const [expanded, setExpanded] = useState<string[]>(["ST-001"]);
  const [tab, setTab] = useState<"statements" | "timeline" | "questions">("statements");
  const [selectedSource, setSelectedSource] = useState<string | null>(null);
  const statementById = useMemo(() => new Map(data.statements.map(item => [item.id, item])), []);
  const selectedDoc = data.documents.find(item => item.id === selectedSource);
  const selectedReport = data.sourceRecords.find(item => item.id === selectedSource);
  const toggle = (id: string) => setExpanded(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);

  return <section className="panel full-panel family-evidence-view">
    <div className="page-heading compact"><div><div className="eyebrow">FAMILY VIEW · EVIDENCE FIRST</div><h1>Family evidence</h1><p>Plain-language organization that keeps source references and uncertainty visible.</p></div><span className="review-status under-review">SYNTHETIC DEMO</span></div>
    <div className="discrepancy-callout"><ShieldCheck size={17}/><span>{data.warning} {data.case.standingNotice}</span></div>
    <div className="family-case-strip"><div><span>Workspace</span><strong>{data.case.title}</strong></div><div><span>Jurisdiction</span><strong>{data.case.jurisdiction} · {data.case.county}</strong></div><div><span>Evidence items</span><strong>{data.statements.length} statements · {data.timeline.length} events</strong></div></div>
    <div className="family-tabs" role="tablist" aria-label="Family evidence views">
      <button role="tab" aria-selected={tab === "statements"} className={tab === "statements" ? "selected" : ""} onClick={() => setTab("statements")}><BookOpen size={16}/> Statements</button>
      <button role="tab" aria-selected={tab === "timeline"} className={tab === "timeline" ? "selected" : ""} onClick={() => setTab("timeline")}><FileText size={16}/> Timeline</button>
      <button role="tab" aria-selected={tab === "questions"} className={tab === "questions" ? "selected" : ""} onClick={() => setTab("questions")}><HelpCircle size={16}/> Open questions ({data.discrepancies.length})</button>
    </div>
    {tab === "statements" && <div className="family-statement-list">{data.statements.map(statement => {
      const explanation = data.explanations.find(item => item.statementId === statement.id);
      const isOpen = expanded.includes(statement.id);
      return <article className="family-statement-card" key={statement.id}>
        <div className="family-statement-heading"><div><span className="issue-id">{statement.id}</span><span className={`family-status family-status-${statement.status}`}>{statusLabel(statement.status)}</span></div><button className="family-expand" aria-expanded={isOpen} onClick={() => toggle(statement.id)}>{isOpen ? "Hide details" : "Show details"} {isOpen ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}</button></div>
        <p className="family-statement-text">{statement.text ?? "Statement text is not supplied in this fixture record."}</p>
        {statement.status === "unknown" && <div className="family-gap-notice"><AlertTriangle size={16}/><span>The available fixture does not establish this point. Unknown does not mean that the event did not happen.</span></div>}
        {isOpen && <div className="family-statement-details">
          <h3>Source references</h3>
          {statement.sourceRefs.length ? statement.sourceRefs.map((ref, i) => <button className="family-source-link" key={i} onClick={() => setSelectedSource(ref.documentId ?? ref.sourceId ?? null)}><FileText size={15}/><span>{sourceName(ref, data.documents, data.sourceRecords)}{ref.pinpoint ? <small>{ref.pinpoint}</small> : null}</span></button>) : <p className="family-muted">No source reference is attached. The status is not upgraded by the interface.</p>}
          {explanation && <div className="family-explanation"><div><MessageSquareText size={15}/> Plain-language explanation <span className="review-status needs-review">{explanation.reviewStatus ?? "Draft"}</span></div><p>{explanation.plainLanguage ?? explanation.text ?? "No explanation text is supplied."}</p><small>This explanation is separate from the source statement. It does not replace or amend the original.</small></div>}
        </div>}
      </article>;
    })}</div>}
    {tab === "timeline" && <div className="family-timeline">{data.timeline.map(event => <article className="family-event" key={event.id}><div className="family-event-date">{event.date || "Date unknown"}<small>{event.dateType}</small></div><div className="family-event-body"><div className="family-event-heading"><h3>{event.title}</h3><span className={`family-status family-status-${event.status.toLowerCase().includes("disput") ? "disputed" : event.status.toLowerCase().includes("unknown") ? "unknown" : event.status.toLowerCase().includes("report") ? "reported" : "documented"}`}>{event.status}</span></div><p>{event.detail}</p><div className="family-source-row">{event.sourceRefs.length ? event.sourceRefs.map((ref, i) => <button key={i} className="family-source-link" onClick={() => setSelectedSource(ref.documentId ?? ref.sourceId ?? null)}><FileText size={14}/>{sourceName(ref, data.documents, data.sourceRecords)}{ref.pinpoint ? ` · ${ref.pinpoint}` : ""}</button>) : <span className="family-muted">No independent source attached; this entry remains attributed as reported.</span>}</div></div></article>)}</div>}
    {tab === "questions" && <div className="family-question-list">{data.discrepancies.map(item => <article className="family-question-card" key={item.id}><div className="family-event-heading"><span className="issue-id">{item.id}</span><span className="review-status needs-review">{item.status}</span></div><h3>{item.title}</h3><p>{item.summary}</p><strong>Question to resolve</strong><p>{item.question}</p><strong>Sources currently listed</strong>{[...item.supportingSourceRefs, ...item.conflictingSourceRefs].length ? [...item.supportingSourceRefs, ...item.conflictingSourceRefs].map((ref, i) => <button key={i} className="family-source-link" onClick={() => setSelectedSource(ref.documentId ?? ref.sourceId ?? null)}><FileText size={14}/>{sourceName(ref, data.documents, data.sourceRecords)}{ref.pinpoint ? ` · ${ref.pinpoint}` : ""}</button>) : <p className="family-muted">No source references supplied.</p>}<strong>Evidence to look for</strong><ul>{item.missingEvidence.map((evidence, i) => <li key={i}>{evidence}</li>)}</ul><div className="family-gap-notice"><AlertTriangle size={16}/><span>{item.doNotInfer}</span></div></article>)}</div>}
    {selectedSource && <div className="family-source-detail" role="region" aria-label="Source record details"><div className="family-event-heading"><h3>Source record details</h3><button className="secondary-button" onClick={() => setSelectedSource(null)}>Close</button></div>{selectedDoc ? <><strong>{selectedDoc.id} · {selectedDoc.title}</strong><p>{selectedDoc.documentType} · Date on record: {selectedDoc.documentDate}</p><p>{selectedDoc.notes}</p>{selectedDoc.originalVersionPreserved && <div className="family-gap-notice"><ShieldCheck size={16}/><span>Fixture metadata says the original version is preserved. The original file text itself is not embedded in this demo.</span></div>}</> : selectedReport ? <><strong>{selectedReport.id} · {selectedReport.title}</strong><p>{selectedReport.sourceType ?? "Family report"}</p><p>{selectedReport.notes ?? "This source is an attributed family report; no independent supporting document is attached in this fixture."}</p></> : <p>That source reference does not resolve to a record in this fixture.</p>}</div>}
    <p className="family-footer-note">This demo displays fixture metadata, not original document files. In a real implementation, each source link must open an immutable stored original with page/paragraph pinpointing; no original file is available from this synthetic fixture alone.</p>
  </section>;
}
