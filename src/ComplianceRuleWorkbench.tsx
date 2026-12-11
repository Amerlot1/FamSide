import { useMemo, useState, type FormEvent } from "react";
import { AlertCircle, ClipboardCheck, Download, Plus, Scale, ShieldCheck, X } from "lucide-react";

type RuleStatus = "Draft" | "Needs verification" | "Verified" | "Active" | "Superseded";
type TimelineEvidence = { id: number; date: string; title: string; detail: string; category: string; status: string; source: string; sourceDocumentId?: number | null };
type DocumentEvidence = { id: number; title: string; type: string; date: string; status: string };
type ReviewOutcome = "Potential compliance issue" | "Evidence supports a concern" | "Insufficient information" | "Conflicting evidence" | "No issue identified under this rule" | "Requires legal review";
type EvidenceReview = { id: string; ruleId: string; createdAt: string; outcome: ReviewOutcome; eventId: number | null; documentId: number | null; pinpoint: string; supportingFacts: string; counterEvidence: string; missingEvidence: string; reviewerNotes: string; status: string };
type RuleRecord = {
  id: string; title: string; authorityType: string; citation: string; sourceUrl: string;
  effectiveFrom: string; effectiveTo: string; trigger: string; elements: string;
  exceptions: string; evidenceNeeded: string; counterEvidence: string; reviewer: string;
  verificationNote: string; testCase: string; status: RuleStatus; createdAt: string;
};
const STORE_KEY = "famside-demo-legal-rules";
const REVIEW_STORE_KEY = "famside-demo-compliance-reviews";
const outcomes: ReviewOutcome[] = ["Potential compliance issue", "Evidence supports a concern", "Insufficient information", "Conflicting evidence", "No issue identified under this rule", "Requires legal review"];
const seedRules: RuleRecord[] = [
  {
    id: "WA-RCW-13.34.062-NOTICE", title: "Custody notice and rights — timing and content review", authorityType: "RCW statute",
    citation: "RCW 13.34.062(1)-(2)", sourceUrl: "https://app.leg.wa.gov/rcw/default.aspx?cite=13.34.062",
    effectiveFrom: "", effectiveTo: "", trigger: "A child is taken into custody under the circumstances described in RCW 13.34.062(1). Confirm the statutory trigger and responsible agency before applying.",
    elements: "Check whether the record addresses: (1) notice of custody, reasons, and legal rights; (2) notice provided as soon as possible and no later than the statutory 24-hour limit; (3) understandable manner and relevant language/education/cultural considerations; (4) if initial notice was oral, reasonable efforts to provide written notice; (5) required receipt/court-file documentation where applicable.",
    exceptions: "The statute contains conditions about when this section applies and separate provisions for other notice situations. Review the full current text and event-date version; do not apply this checklist without confirming the triggering custody circumstances.",
    evidenceNeeded: "Custody date/time; when DCYF was notified if relevant; notice creation/sent/delivery records; contact notes; written notice; language/accessibility information if relevant; signed receipt or documented reason for missing signature; court-file copy.",
    counterEvidence: "Dated call logs, email/text records, service notes, written notice, receipt, declaration/testimony, or other evidence that notice was given by a permitted method. Distinguish created, sent, delivered, and received.",
    reviewer: "", verificationNote: "Seeded from the official RCW page on 2026-12-10. Verify historical text and effective date for the event, all subsections and applicability before marking Verified. This is a review checklist, not a conclusion that notice was required or omitted.",
    testCase: "Synthetic test only: custody date is recorded but notice evidence is absent from the inventory. Expected result: Insufficient information / records to request, not a violation finding.",
    status: "Needs verification", createdAt: "2026-12-10T00:00:00.000Z"
  },
  {
    id: "WA-RCW-13.34.060-SHELTER-CARE", title: "Custody and continued shelter care — timing review", authorityType: "RCW statute",
    citation: "RCW 13.34.060(1)", sourceUrl: "https://app.leg.wa.gov/rcw/default.aspx?cite=13.34.060",
    effectiveFrom: "", effectiveTo: "", trigger: "A child is taken into custody under one of the statutory provisions identified in RCW 13.34.060. Confirm the applicable custody authority and time-of-custody evidence.",
    elements: "Check whether the record identifies the custody date/time and whether a court order for continued shelter care was entered before the statutory 72-hour limit, excluding Saturdays, Sundays, and holidays, where the subsection applies.",
    exceptions: "Confirm the precise custody authority, any applicable statutory amendments, court orders, and how excluded days are counted. This prototype does not calculate court deadlines or legal holidays.",
    evidenceNeeded: "Custody order or legal basis; reliable custody timestamp; court docket; filed and signed shelter-care order; hearing record; official court calendar and applicable holiday calendar.",
    counterEvidence: "A signed order entered within the applicable period, evidence of a different lawful custody basis, or reliable timestamps correcting the assumed start time.",
    reviewer: "", verificationNote: "Seeded from the official RCW page on 2026-12-10. Verify event-date version and application of excluded Saturdays, Sundays, and holidays before marking Verified. No deadline calculation is performed.",
    testCase: "Synthetic test only: custody date exists but time and order-entry timestamp are unknown. Expected result: Unknown / obtain docket and custody records.",
    status: "Needs verification", createdAt: "2026-12-10T00:00:00.000Z"
  },
  {
    id: "WA-RCW-13.34.065-SHELTER-HEARING", title: "Shelter-care hearing timing — removal event review", authorityType: "RCW statute",
    citation: "RCW 13.34.065(1)(a)", sourceUrl: "https://app.leg.wa.gov/rcw/default.aspx?cite=13.34.065",
    effectiveFrom: "", effectiveTo: "", trigger: "A child is removed, or a petitioner seeks removal, in circumstances covered by RCW 13.34.065. Check whether a later removal after an initial shelter-care hearing creates a separate hearing trigger.",
    elements: "Check whether the hearing record and docket establish a shelter-care hearing within the statutory 72-hour period, excluding Saturdays, Sundays, and holidays; if a child is removed from care after an initial shelter-care hearing, separately review the additional-hearing requirement in the applicable statutory text.",
    exceptions: "The provision includes defined procedures and related subsections. Confirm the specific facts, current and historical text, and all applicable subsections; do not infer a violation from a calendar entry alone.",
    evidenceNeeded: "Custody/removal timestamp; initial and subsequent shelter-care hearing dates/times; filed petitions and orders; docket entries; continuance/request records; official court calendar and applicable holiday calendar.",
    counterEvidence: "Hearing minutes, docket and signed orders showing a hearing within the applicable period, corrected removal timing, or records showing the cited subsection does not apply.",
    reviewer: "", verificationNote: "Seeded from the official RCW page on 2026-12-10. Verify historical text and all conditions/exceptions for the event date. Prototype does not calculate the statutory period.",
    testCase: "Synthetic test only: an entry lists a hearing date but does not establish custody time, whether weekends/holidays are excluded, or whether an order was entered. Expected result: Insufficient information.",
    status: "Needs verification", createdAt: "2026-12-10T00:00:00.000Z"
  }
];
const statuses: RuleStatus[] = ["Draft", "Needs verification", "Verified", "Active", "Superseded"];

function readStoredArray<T>(raw: string | null, fallback: T[]): T[] {
  if (!raw) return fallback;
  try { const parsed: unknown = JSON.parse(raw); return Array.isArray(parsed) ? parsed as T[] : fallback; } catch { return fallback; }
}
function safeSetItem(key: string, value: string): boolean {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}
function caseStorageKey(key: string, caseId: string): string { return `${key}:case:${encodeURIComponent(caseId)}`; }
function readCaseArray<T>(key: string, caseId: string, fallback: T[]): T[] {
  try {
    const scoped = localStorage.getItem(caseStorageKey(key, caseId));
    if (scoped !== null) return readStoredArray<T>(scoped, fallback);
    if (caseId === "FAMSIDE-DEMO-CASE-0001") {
      const legacy = localStorage.getItem(key);
      if (legacy !== null) { const parsed = readStoredArray<T>(legacy, fallback); safeSetItem(caseStorageKey(key, caseId), JSON.stringify(parsed)); return parsed; }
    }
  } catch { return fallback; }
  return fallback;
}
function createRecordId(): string {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
}
export default function ComplianceRuleWorkbench({ timeline = [], documents = [], caseId = "FAMSIDE-DEMO-CASE-0001" }: { timeline?: TimelineEvidence[]; documents?: DocumentEvidence[]; caseId?: string }) {
  const [rules, setRules] = useState<RuleRecord[]>(() => {
    const parsed = readCaseArray<RuleRecord>(STORE_KEY, caseId, []);
    return parsed.length ? parsed : caseId === "FAMSIDE-DEMO-CASE-0001" ? seedRules : [];
  });
  const [reviews, setReviews] = useState<EvidenceReview[]>(() => { return readCaseArray<EvidenceReview>(REVIEW_STORE_KEY, caseId, []); });
  const [reviewingRule, setReviewingRule] = useState<RuleRecord | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState("All statuses");
  const [notice, setNotice] = useState("");
  const filtered = useMemo(() => rules.filter(r => filter === "All statuses" || r.status === filter), [rules, filter]);
  function persist(next: RuleRecord[]) { setRules(next); safeSetItem(caseStorageKey(STORE_KEY, caseId), JSON.stringify(next)); }
  function saveReview(review: Omit<EvidenceReview, "id" | "createdAt" | "status">) {
    const rule = rules.find(r => r.id === review.ruleId);
    const safeOutcome: ReviewOutcome = rule && (rule.status === "Verified" || rule.status === "Active") ? review.outcome : "Requires legal review";
    const next: EvidenceReview = { ...review, outcome: safeOutcome, id: "REV-" + createRecordId().toUpperCase(), createdAt: new Date().toISOString(), status: rule && (rule.status === "Verified" || rule.status === "Active") ? "Human review draft" : "Blocked: rule not verified" };
    const updated = [next, ...reviews]; setReviews(updated); safeSetItem(caseStorageKey(REVIEW_STORE_KEY, caseId), JSON.stringify(updated));
    setReviewingRule(null); setNotice(next.status === "Blocked: rule not verified" ? "Review saved as Requires legal review because this rule is not verified. No compliance determination was made." : "Evidence review saved. This is a human-review flag, not a legal finding.");
  }
  function exportReviews() {
    const bundle = { schemaVersion: "1.0.0", application: "FamSide", exportType: "compliance-evidence-reviews", exportedAt: new Date().toISOString(), reviews: reviews.map(r => ({ ...r, event: timeline.find(e => e.id === r.eventId) || null, document: documents.find(d => d.id === r.documentId) || null, rule: rules.find(rule => rule.id === r.ruleId) || null })), limitations: ["Human-entered review records only; no automated legal determination.", "Missing inventory items do not prove an event did not occur.", "Synthetic demo data only; browser-local storage is not secure."] };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "famside-compliance-evidence-reviews.json"; a.click(); URL.revokeObjectURL(url);
  }
  function saveRule(rule: RuleRecord) { persist([rule, ...rules]); setShowAdd(false); setNotice("Draft rule saved locally."); }
  function updateStatus(rule: RuleRecord, next: RuleStatus) {
    if (next === "Active" && (!rule.citation.trim() || !rule.sourceUrl.trim() || !rule.effectiveFrom || !rule.trigger.trim() || !rule.elements.trim() || !rule.evidenceNeeded.trim() || !rule.reviewer.trim() || !rule.verificationNote.trim() || !rule.testCase.trim())) {
      setNotice("Cannot activate: add the exact citation, official source, effective date, trigger, elements, evidence requirements, reviewer, verification note, and test case."); return;
    }
    if (next === "Active" && rule.status !== "Verified") {
      setNotice("A rule must first be marked Verified. Review the authority and test case before activation."); return;
    }
    persist(rules.map(r => r.id === rule.id ? { ...r, status: next } : r));
    setNotice(next === "Active" ? "Rule activated for future review workflows; this does not establish a violation." : "Rule status updated.");
  }
  function exportRules() {
    const bundle = { schemaVersion: "1.0.0", application: "FamSide", exportType: "legal-rule-registry", exportedAt: new Date().toISOString(), rules, limitations: ["Registry is a working draft; legal review is required.", "Active status does not itself make automated findings or establish a violation.", "Verify exact authority text, effective version, applicability, exceptions, and test cases."] };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "famside-legal-rule-registry.json"; a.click(); URL.revokeObjectURL(url);
  }
  return <section className="panel full-panel compliance-workbench">
    <div className="page-heading compact"><div><div className="eyebrow">LEGAL RULES · VERSIONED REQUIREMENTS</div><h1>Compliance rule workbench</h1><p>Turn verified legal provisions into explicit, reviewable rules before connecting them to case evidence.</p></div><button className="primary-button" onClick={() => setShowAdd(true)}><Plus size={16} /> Add rule</button></div>
    <div className="discrepancy-callout"><ShieldCheck size={17} /><span>Rules start as drafts. FamSide must not invent legal duties or automatically declare violations. Every active rule needs an exact citation, applicable date, documented review, and test case.</span></div>
    <div className="compliance-metrics"><div><span>Total rules</span><strong>{rules.length}</strong></div><div><span>Draft / unverified</span><strong>{rules.filter(r => r.status === "Draft" || r.status === "Needs verification").length}</strong></div><div><span>Verified</span><strong>{rules.filter(r => r.status === "Verified").length}</strong></div><div><span>Active</span><strong>{rules.filter(r => r.status === "Active").length}</strong></div></div>
    <div className="compliance-toolbar"><label>Filter rules<select value={filter} onChange={e => setFilter(e.target.value)}>{["All statuses", ...statuses].map(s => <option key={s}>{s}</option>)}</select></label><button className="secondary-button" onClick={exportRules}><Download size={15} /> Export rules</button><button className="secondary-button" onClick={exportReviews}><Download size={15} /> Export reviews ({reviews.length})</button></div>
    {notice && <div className="rule-notice" role="status"><AlertCircle size={15} />{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={14} /></button></div>}
    {filtered.length ? <div className="rule-card-list">{filtered.map(rule => <article className="rule-card" key={rule.id}>
      <div className="rule-card-top"><div><span className="issue-id">{rule.id}</span><h2>{rule.title}</h2></div><span className={`review-status ${rule.status.toLowerCase().replace(/ /g, "-")}`}>{rule.status}</span></div>
      <p className="rule-citation"><Scale size={14} />{rule.citation} · {rule.authorityType}</p>
      {rule.sourceUrl && <a className="rule-source-link" href={rule.sourceUrl} target="_blank" rel="noreferrer">Open authority source</a>}
      <div className="rule-fields"><div><strong>Trigger</strong><p>{rule.trigger || "Not defined"}</p></div><div><strong>Elements to test</strong><p>{rule.elements || "Not defined"}</p></div><div><strong>Evidence needed</strong><p>{rule.evidenceNeeded || "Not defined"}</p></div><div><strong>Exceptions / limits</strong><p>{rule.exceptions || "Not specified — must be researched"}</p></div><div><strong>Counterevidence to consider</strong><p>{rule.counterEvidence || "Not defined"}</p></div><div><strong>Applicable dates</strong><p>{rule.effectiveFrom || "Unknown"} to {rule.effectiveTo || "open / not specified"}</p></div></div>
      {rule.verificationNote && <div className="rule-review-note"><strong>Verification notes</strong><p>{rule.verificationNote}</p><small>Reviewer: {rule.reviewer || "Not recorded"}</small></div>}
      {rule.testCase && <div className="rule-review-note"><strong>Test case</strong><p>{rule.testCase}</p></div>}
      <div className="rule-status-controls"><button className="secondary-button" onClick={() => setReviewingRule(rule)}><ClipboardCheck size={15} /> Review evidence ({reviews.filter(r => r.ruleId === rule.id).length})</button><label>Rule status<select value={rule.status} onChange={e => updateStatus(rule, e.target.value as RuleStatus)}>{statuses.map(s => <option key={s}>{s}</option>)}</select></label><span><ClipboardCheck size={14} /> Status changes are recorded locally only; durable audit history is not implemented.</span></div>
    </article>)}</div> : <div className="empty-state"><ClipboardCheck size={23} /><strong>No rule records yet</strong><span>Start with a specific RCW/WAC section or DCYF policy paragraph. Capture the exact citation, effective version, elements, exceptions, and evidence needed. Do not activate a rule until verified.</span><button className="primary-button" onClick={() => setShowAdd(true)}><Plus size={15} /> Create first draft rule</button></div>}
    <section className="evidence-review-section"><div className="panel-heading"><div><h2>Evidence review register</h2><p>Human-entered, source-linked issue flags · newest first</p></div></div>
      {reviews.length ? <div className="rule-card-list">{reviews.map(review => { const rule = rules.find(r => r.id === review.ruleId); const event = timeline.find(e => e.id === review.eventId); const document = documents.find(d => d.id === review.documentId); return <article className="rule-card evidence-review-card" key={review.id}><div className="rule-card-top"><div><span className="issue-id">{review.id} · {review.ruleId}</span><h3>{rule?.title || "Rule no longer in registry"}</h3></div><span className="review-status under-review">{review.outcome}</span></div><div className="rule-fields"><div><strong>Timeline reference</strong><p>{event ? `${event.date} · ${event.title} [${event.status}]` : "No timeline event linked"}</p></div><div><strong>Document inventory reference</strong><p>{document ? `${document.title} · ${document.type}` : "No document linked — this is not proof of absence"}</p></div><div><strong>Pinpoint / source note</strong><p>{review.pinpoint || "Not supplied"}</p></div><div><strong>Supporting facts</strong><p>{review.supportingFacts || "Not supplied"}</p></div><div><strong>Counterevidence</strong><p>{review.counterEvidence || "Not supplied"}</p></div><div><strong>Missing evidence / questions</strong><p>{review.missingEvidence || "Not supplied"}</p></div></div>{review.reviewerNotes && <div className="rule-review-note"><strong>Reviewer notes</strong><p>{review.reviewerNotes}</p></div>}<small>Saved {new Date(review.createdAt).toLocaleString()} · {review.status}</small></article>; })}</div> : <div className="empty-state"><ClipboardCheck size={22}/><strong>No evidence reviews yet</strong><span>Choose “Review evidence” on a rule to map timeline events, inventory records, pinpoint notes, supporting facts, counterevidence, and missing evidence.</span></div>}
    </section>
    <div className="legal-engine-next"><h2>Current capability and limits</h2><p><strong>Implemented:</strong> human-entered evidence review records linked to a rule, optional timeline event and document inventory item, pinpoint/source note, supporting facts, counterevidence, missing evidence, and reviewer notes.</p><p><strong>Not implemented:</strong> automated element matching, deadline calculations, legal conclusions, or source-document text extraction. Rules that are not Verified or Active are forced to “Requires legal review.”</p></div>
    {reviewingRule && <EvidenceReviewModal rule={reviewingRule} timeline={timeline} documents={documents} onClose={() => setReviewingRule(null)} onSave={saveReview} />}
    {showAdd && <AddRuleModal onClose={() => setShowAdd(false)} onSave={saveRule} />}
  </section>;
}

function EvidenceReviewModal({ rule, timeline, documents, onClose, onSave }: { rule: RuleRecord; timeline: TimelineEvidence[]; documents: DocumentEvidence[]; onClose: () => void; onSave: (r: Omit<EvidenceReview, "id" | "createdAt" | "status">) => void }) {
  const [eventId, setEventId] = useState("");
  const [documentId, setDocumentId] = useState("");
  const [outcome, setOutcome] = useState<ReviewOutcome>("Insufficient information");
  const [pinpoint, setPinpoint] = useState("");
  const [supportingFacts, setSupportingFacts] = useState("");
  const [counterEvidence, setCounterEvidence] = useState("");
  const [missingEvidence, setMissingEvidence] = useState("");
  const [reviewerNotes, setReviewerNotes] = useState("");
  const verified = rule.status === "Verified" || rule.status === "Active";
  function submit(e: FormEvent) { e.preventDefault(); onSave({ ruleId: rule.id, outcome, eventId: eventId ? Number(eventId) : null, documentId: documentId ? Number(documentId) : null, pinpoint: pinpoint.trim(), supportingFacts: supportingFacts.trim(), counterEvidence: counterEvidence.trim(), missingEvidence: missingEvidence.trim(), reviewerNotes: reviewerNotes.trim() }); }
  return <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><section className="modal rule-modal" role="dialog" aria-modal="true" aria-labelledby="evidence-review-title"><div className="modal-heading"><div><div className="eyebrow">SOURCE MAPPING · HUMAN REVIEW</div><h2 id="evidence-review-title">Review evidence</h2><p>{rule.title}</p></div><button className="icon-button" aria-label="Close modal" onClick={onClose}><X size={18}/></button></div><div className="modal-notice"><AlertCircle size={16}/>{verified ? "This creates a human-reviewed issue flag only. It does not decide whether a law was violated." : "This rule is not verified. The saved outcome will be forced to “Requires legal review”; no compliance determination is permitted."}</div><form onSubmit={submit}>
  <label>Timeline event (optional)<select value={eventId} onChange={e => setEventId(e.target.value)}><option value="">No event linked</option>{timeline.map(e => <option key={e.id} value={e.id}>{e.date} · {e.title} [{e.status}]</option>)}</select></label>
  <label>Document inventory item (optional)<select value={documentId} onChange={e => setDocumentId(e.target.value)}><option value="">No document linked</option>{documents.map(d => <option key={d.id} value={d.id}>{d.title} · {d.type} · {d.status}</option>)}</select><span className="field-help">Inventory metadata is not the document's contents. Link only records actually reviewed.</span></label>
  <label>Source pinpoint / page, paragraph, line, or source note<textarea rows={2} value={pinpoint} onChange={e => setPinpoint(e.target.value)} placeholder="Identify the exact passage reviewed; do not invent a quote." /></label>
  <label>Supporting facts / evidence<textarea rows={3} value={supportingFacts} onChange={e => setSupportingFacts(e.target.value)} placeholder="What does the cited source actually establish? Distinguish reported claims from source-stated facts." /></label>
  <label>Counterevidence / facts that may show compliance<textarea rows={3} value={counterEvidence} onChange={e => setCounterEvidence(e.target.value)} placeholder="Include contrary records, alternate explanations, applicability limits, or facts that may show the rule was met." /></label>
  <label>Missing evidence / follow-up questions<textarea rows={2} value={missingEvidence} onChange={e => setMissingEvidence(e.target.value)} placeholder="List records or facts needed. A missing inventory item does not prove the event did not occur." /></label>
  <label>Preliminary review outcome<select value={outcome} onChange={e => setOutcome(e.target.value as ReviewOutcome)}>{outcomes.map(o => <option key={o}>{o}</option>)}</select></label>
  <label>Reviewer notes<textarea rows={2} value={reviewerNotes} onChange={e => setReviewerNotes(e.target.value)} placeholder="Limitations, unresolved facts, or next review step." /></label>
  <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button"><ClipboardCheck size={15}/> Save evidence review</button></div>
  </form></section></div>;
}

function AddRuleModal({ onClose, onSave }: { onClose: () => void; onSave: (r: RuleRecord) => void }) {
  const [title, setTitle] = useState(""); const [authorityType, setAuthorityType] = useState("RCW statute");
  const [citation, setCitation] = useState(""); const [sourceUrl, setSourceUrl] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState(""); const [effectiveTo, setEffectiveTo] = useState("");
  const [trigger, setTrigger] = useState(""); const [elements, setElements] = useState("");
  const [exceptions, setExceptions] = useState(""); const [evidenceNeeded, setEvidenceNeeded] = useState("");
  const [counterEvidence, setCounterEvidence] = useState(""); const [reviewer, setReviewer] = useState("");
  const [verificationNote, setVerificationNote] = useState(""); const [testCase, setTestCase] = useState("");
  function submit(e: FormEvent) { e.preventDefault(); if (!title.trim() || !citation.trim()) return; onSave({ id: "RULE-" + Date.now().toString(36).toUpperCase(), title: title.trim(), authorityType, citation: citation.trim(), sourceUrl: sourceUrl.trim(), effectiveFrom, effectiveTo, trigger: trigger.trim(), elements: elements.trim(), exceptions: exceptions.trim(), evidenceNeeded: evidenceNeeded.trim(), counterEvidence: counterEvidence.trim(), reviewer: reviewer.trim(), verificationNote: verificationNote.trim(), testCase: testCase.trim(), status: "Draft", createdAt: new Date().toISOString() }); }
  return <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><section className="modal rule-modal" role="dialog" aria-modal="true" aria-labelledby="rule-modal-title"><div className="modal-heading"><div><div className="eyebrow">RULE AUTHORING</div><h2 id="rule-modal-title">Create draft legal rule</h2></div><button className="icon-button" aria-label="Close modal" onClick={onClose}><X size={18} /></button></div><div className="modal-notice"><AlertCircle size={16} />This creates a draft only. Verify exact authority text, applicability, effective dates, and exceptions before use.</div><form onSubmit={submit}>
    <label>Rule title<input required value={title} onChange={e => setTitle(e.target.value)} placeholder="Neutral name for the requirement to test" /></label>
    <div className="form-grid"><label>Authority class<select value={authorityType} onChange={e => setAuthorityType(e.target.value)}>{["RCW statute","WAC regulation","DCYF policy","Court rule","Court order","Federal law / regulation","Nonbinding guidance"].map(s => <option key={s}>{s}</option>)}</select></label><label>Exact citation / pinpoint<input required value={citation} onChange={e => setCitation(e.target.value)} placeholder="e.g. RCW 13.34.__ / WAC 110-__-___, subsection" /></label></div>
    <label>Official source URL<input type="url" value={sourceUrl} onChange={e => setSourceUrl(e.target.value)} placeholder="https://..." /></label>
    <div className="form-grid"><label>Effective from<input type="date" value={effectiveFrom} onChange={e => setEffectiveFrom(e.target.value)} /></label><label>Effective to (if superseded)<input type="date" value={effectiveTo} onChange={e => setEffectiveTo(e.target.value)} /></label></div>
    <label>Trigger / when this rule applies<textarea rows={2} value={trigger} onChange={e => setTrigger(e.target.value)} placeholder="Event or conditions that make this provision relevant" /></label>
    <label>Required elements to test<textarea rows={3} value={elements} onChange={e => setElements(e.target.value)} placeholder="List each element separately; quote or paraphrase only after checking the source" /></label>
    <label>Exceptions, prerequisites, and limits<textarea rows={2} value={exceptions} onChange={e => setExceptions(e.target.value)} placeholder="Exceptions or conditions that may make the rule inapplicable" /></label>
    <label>Evidence needed<textarea rows={2} value={evidenceNeeded} onChange={e => setEvidenceNeeded(e.target.value)} placeholder="Documents, event dates, service/notice records, or other facts needed to test each element" /></label>
    <label>Counterevidence / compliance indicators<textarea rows={2} value={counterEvidence} onChange={e => setCounterEvidence(e.target.value)} placeholder="Evidence that could show the requirement was met or the rule does not apply" /></label>
    <label>Verification notes<textarea rows={2} value={verificationNote} onChange={e => setVerificationNote(e.target.value)} placeholder="Exact source version, effective date verification, applicability review, and limitations" /></label>
    <div className="form-grid"><label>Reviewer<input value={reviewer} onChange={e => setReviewer(e.target.value)} placeholder="Reviewer / review role" /></label><label>Test case<textarea rows={2} value={testCase} onChange={e => setTestCase(e.target.value)} placeholder="Expected outcome for a synthetic example" /></label></div>
    <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button"><Plus size={15} /> Save draft rule</button></div>
  </form></section></div>;
}
