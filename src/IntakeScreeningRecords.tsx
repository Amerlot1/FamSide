import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, FileText, Plus, ShieldCheck } from "lucide-react";
import { caseStorageKey, readCaseStoredArray, safeSetItem } from "./caseStorage.js";

type IntakeRecord = {
  id: string;
  agencyReference: string;
  receivedAt: string;
  enteredAt: string;
  decisionAt: string;
  screeningStatus: "Unknown" | "Pending in available records" | "Screened in" | "Screened out / redirected" | "Other recorded outcome";
  statedOutcome: string;
  sourceBasis: string;
  recordAvailability: "Original record available" | "Referenced but original not available" | "Family account only" | "Unknown";
  familyResponse: string;
  sourceStatus: "Agency record states" | "Family-reported" | "Disputed" | "Unknown";
  linkedDocumentId: number | null;
  createdAt: string;
};

const STORAGE_KEY = "famside-intake-screening-records";
const statuses: IntakeRecord["screeningStatus"][] = ["Unknown", "Pending in available records", "Screened in", "Screened out / redirected", "Other recorded outcome"];

function newId() {
  return `FAM-INT-${Date.now().toString(36).toUpperCase()}`;
}

type TimelineDraft = { date: string; title: string; detail: string; category: string; status: "Source states" | "Family-reported" | "Disputed" | "Unknown"; source: string; sourceDocumentId?: number | null };

export default function IntakeScreeningRecords({ caseId, documents = [], onAddTimeline }: { caseId: string; documents?: Array<{ id: number; title: string; type: string; date: string }>; onAddTimeline?: (item: TimelineDraft) => void }) {
  const [records, setRecords] = useState<IntakeRecord[]>(() =>
    readCaseStoredArray<IntakeRecord>(STORAGE_KEY, caseId, [])
  );
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState<Omit<IntakeRecord, "id" | "createdAt">>({
    agencyReference: "", receivedAt: "", enteredAt: "", decisionAt: "",
    screeningStatus: "Unknown", statedOutcome: "", sourceBasis: "",
    recordAvailability: "Unknown", familyResponse: "", sourceStatus: "Unknown", linkedDocumentId: null,
  });

  useEffect(() => {
    setRecords(readCaseStoredArray<IntakeRecord>(STORAGE_KEY, caseId, []));
    setShowForm(false);
  }, [caseId]);

  function update<K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) {
    setDraft(current => ({ ...current, [key]: value }));
  }

  function save(e: FormEvent) {
    e.preventDefault();
    if (!draft.agencyReference.trim() || !draft.sourceBasis.trim()) return;
    const item: IntakeRecord = {
      ...draft,
      id: newId(),
      agencyReference: draft.agencyReference.trim(),
      sourceBasis: draft.sourceBasis.trim(),
      linkedDocumentId: draft.linkedDocumentId,
      statedOutcome: draft.statedOutcome.trim(),
      familyResponse: draft.familyResponse.trim(),
      createdAt: new Date().toISOString(),
    };
    const next = [item, ...records];
    setRecords(next);
    const saved = safeSetItem(caseStorageKey(STORAGE_KEY, caseId), JSON.stringify(next));
    setNotice(saved
      ? "Intake reference saved in this case's browser-local FamSide workspace."
      : "Entry is visible for this session only; browser storage failed, so it may not persist.");
    setDraft({ agencyReference: "", receivedAt: "", enteredAt: "", decisionAt: "", screeningStatus: "Unknown", statedOutcome: "", sourceBasis: "", recordAvailability: "Unknown", familyResponse: "", sourceStatus: "Unknown", linkedDocumentId: null });
    setShowForm(false);
  }

  return <section className="panel full-panel">
    <div className="page-heading compact">
      <div><div className="eyebrow">FAMILY-SIDE RECORD REVIEW</div><h1>Intake &amp; screening records</h1>
        <p>Track an intake or report that the agency has already created, using information available to the family.</p>
      </div>
      <button className="primary-button" onClick={() => setShowForm(value => !value)}><Plus size={17} /> Record existing intake</button>
    </div>
    <div className="discrepancy-callout"><ShieldCheck size={17}/><span>FamSide does not submit reports, create official DCYF intakes, or make screening decisions. This is a family-maintained reference to an existing or reported agency record.</span></div>
    {notice && <p role="status" className="family-muted">{notice}</p>}
    {showForm && <section className="panel" style={{ padding: 18, marginBottom: 20 }}>
      <div className="modal-heading"><div><div className="eyebrow">REFERENCE ENTRY</div><h2>Record an existing intake or report</h2></div></div>
      <div className="modal-notice"><AlertCircle size={16}/>Use the agency's reference number if available. If the original record was not provided, mark that limitation instead of implying you reviewed it.</div>
      <form onSubmit={save}>
        <label>Agency reference / neutral label *<input required value={draft.agencyReference} onChange={e => update("agencyReference", e.target.value)} placeholder="e.g. number on a notice, or 'report referenced in letter'" /></label>
        <div className="form-grid">
          <label>Report received date/time (if documented)<input type="datetime-local" value={draft.receivedAt} onChange={e => update("receivedAt", e.target.value)} /></label>
          <label>Intake entered date/time (if documented)<input type="datetime-local" value={draft.enteredAt} onChange={e => update("enteredAt", e.target.value)} /></label>
          <label>Screening decision date/time (if documented)<input type="datetime-local" value={draft.decisionAt} onChange={e => update("decisionAt", e.target.value)} /></label>
          <label>Outcome shown in available records<select value={draft.screeningStatus} onChange={e => update("screeningStatus", e.target.value as IntakeRecord["screeningStatus"])}>{statuses.map(s => <option key={s}>{s}</option>)}</select></label>
        </div>
        <label>Recorded outcome / rationale (quote or summarize the source)<textarea rows={3} value={draft.statedOutcome} onChange={e => update("statedOutcome", e.target.value)} placeholder="Do not invent a reason or infer a decision from a later event." /></label>
        <div className="form-grid">
          <label>What source supports this entry? *<input required value={draft.sourceBasis} onChange={e => update("sourceBasis", e.target.value)} placeholder="Document title/page, letter, email, or person's account" /></label>
          <label>Source status<select value={draft.sourceStatus} onChange={e => update("sourceStatus", e.target.value as IntakeRecord["sourceStatus"])}>{["Agency record states", "Family-reported", "Disputed", "Unknown"].map(s => <option key={s}>{s}</option>)}</select></label>
          <label>Original record availability<select value={draft.recordAvailability} onChange={e => update("recordAvailability", e.target.value as IntakeRecord["recordAvailability"])}>{["Original record available", "Referenced but original not available", "Family account only", "Unknown"].map(s => <option key={s}>{s}</option>)}</select></label>
        </div>
        <label>Link an inventory document (optional)<select value={draft.linkedDocumentId === null ? "" : String(draft.linkedDocumentId)} onChange={e => update("linkedDocumentId", e.target.value ? Number(e.target.value) : null)}><option value="">No inventory document linked</option>{documents.map(doc => <option key={doc.id} value={doc.id}>{doc.title} · {doc.type} · {doc.date}</option>)}</select><span className="field-help">This links to the inventory entry only; it does not verify or upload the document.</span></label>
        <label>Family response / unresolved questions<textarea rows={3} value={draft.familyResponse} onChange={e => update("familyResponse", e.target.value)} placeholder="Disagreement, correction requested, records to seek, or what remains unknown." /></label>
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="primary-button"><Plus size={16}/> Save reference</button></div>
      </form>
    </section>}
    {records.length === 0 ? <div className="empty-state"><FileText size={22}/><strong>No intake references recorded</strong><span>This does not mean no intake exists. Add a reference only when you have information about an agency-created or agency-referenced record.</span></div> :
      <div style={{ display: "grid", gap: 13 }}>{records.map(item => <article key={item.id} className="discrepancy-card">
        <div className="discrepancy-card-top"><div><span className="issue-id">{item.id}</span><h2>{item.agencyReference}</h2></div><span className="review-status needs-review">{item.screeningStatus}</span></div>
        <div className="form-grid" style={{ margin: "12px 0" }}>
          <div><strong>Received</strong><p>{item.receivedAt || "Not documented here"}</p></div>
          <div><strong>Entered</strong><p>{item.enteredAt || "Not documented here"}</p></div>
          <div><strong>Decision date</strong><p>{item.decisionAt || "Not documented here"}</p></div>
          <div><strong>Original record</strong><p>{item.recordAvailability}</p></div>
        </div>
        {item.statedOutcome && <p><strong>Source's stated outcome:</strong> {item.statedOutcome}</p>}
        <p><strong>Source / basis:</strong> {item.sourceBasis}</p>
        {item.linkedDocumentId !== null && <p><strong>Linked inventory document:</strong> {documents.find(doc => doc.id === item.linkedDocumentId)?.title ?? `Inventory item #${item.linkedDocumentId} (not currently found)`}</p>}
        <p><strong>Attribution:</strong> {item.sourceStatus}</p>
        {item.familyResponse && <p><strong>Family response / open questions:</strong> {item.familyResponse}</p>}
        {onAddTimeline && <div className="modal-actions" style={{ justifyContent: "flex-start", flexWrap: "wrap" }}>
          {([
            ["receivedAt", "Add received date to timeline", "Report received date recorded"],
            ["enteredAt", "Add entered date to timeline", "Intake entered date recorded"],
            ["decisionAt", "Add decision date to timeline", "Screening decision date recorded"],
          ] as const).map(([field, label, title]) => {
            const value = item[field];
            return <button key={field} type="button" className="secondary-button" disabled={!value} onClick={() => {
              if (!value || !onAddTimeline) return;
              const sourceStatus = item.sourceStatus === "Agency record states" ? "Source states" : item.sourceStatus;
              const linkedDocument = item.linkedDocumentId === null ? undefined : documents.find(doc => doc.id === item.linkedDocumentId);
              onAddTimeline({
                date: value.slice(0, 10),
                title: `${title}: ${item.agencyReference}`,
                detail: `This date is recorded in a family-maintained intake reference. Source/basis: ${item.sourceBasis}. Original record availability: ${item.recordAvailability}. Screening status recorded in the reference: ${item.screeningStatus}. This timeline entry preserves the selected attribution and does not independently verify the date or underlying event.${item.statedOutcome ? ` Source's stated outcome: ${item.statedOutcome}` : ""}${item.familyResponse ? ` Family response/open questions: ${item.familyResponse}` : ""}`,
                category: "Intake / screening",
                status: sourceStatus,
                source: `Intake reference ${item.id} · ${item.agencyReference}`,
                ...(linkedDocument ? { sourceDocumentId: linkedDocument.id } : {}),
              });
            }}>{label}</button>;
          })}
        </div>}
        <small>FamSide entry created {new Date(item.createdAt).toLocaleString()}; this is not an official agency record. Timeline dates are added only when you choose a button above.</small>
      </article>)}</div>}
  </section>;
}
