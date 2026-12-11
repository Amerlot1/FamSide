import { useMemo, useState } from "react";
import { AlertTriangle, Archive, ClipboardCopy, FileText, Plus, ShieldCheck } from "lucide-react";

type SourceRecord = {
  id: string; title: string; kind: string; author: string; eventDate: string; entryDate: string;
  receivedDate: string; version: string; location: string; note: string;
};
type Comparison = {
  id: string; issue: string; exactStatement: string; sourceId: string; attribution: string;
  classification: string; familyEvidence: string; missingSource: string; effect: string;
  priority: string; status: string; remedy: string;
};
const sourceKinds = ["FamLink case note/contact log", "Intake report or amendment", "Investigation / FAR", "Face-to-face documentation", "Interview note / recording / transcript", "Safety or risk assessment", "Photo / metadata", "Email / portal correspondence", "Provider / school / medical record", "Visitation / family-time record", "Law-enforcement record", "Supervisor review / correction", "Safety plan / service agreement", "Court filing / order", "Other"];
const classifications = ["Direct contradiction", "Changed fact / version", "Unsupported statement", "Attribution / hearsay question", "Omission", "Misleading compression", "Date / chronology conflict", "Source-chain gap", "Unanswered question"];
const priorities = ["High", "Medium", "Low"];
const inputStyle: React.CSSProperties = { width: "100%", padding: "10px 11px", border: "1px solid var(--border, #d9dce3)", borderRadius: 8, background: "var(--surface, #fff)", color: "inherit", font: "inherit", boxSizing: "border-box" };
const labelStyle: React.CSSProperties = { display: "block", fontSize: 12, fontWeight: 650, marginBottom: 6, color: "var(--muted, #5f6877)" };
const cardStyle: React.CSSProperties = { border: "1px solid var(--border, #e1e4ea)", borderRadius: 12, padding: 16, background: "var(--card, #fff)", minWidth: 0 };
const sectionStyle: React.CSSProperties = { display: "grid", gap: 14 };
const buttonStyle: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: 7, border: "1px solid var(--border, #d9dce3)", borderRadius: 8, padding: "9px 12px", background: "var(--surface, #fff)", color: "inherit", font: "inherit", cursor: "pointer" };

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
function Field({ label, value, onChange, placeholder, multiline = false }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; multiline?: boolean }) {
  return <label style={{ display: "block", minWidth: 0 }}><span style={labelStyle}>{label}</span>{multiline ? <textarea rows={3} style={{ ...inputStyle, resize: "vertical" }} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} /> : <input style={inputStyle} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} />}</label>;
}
function SelectField({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return <label style={{ display: "block", minWidth: 0 }}><span style={labelStyle}>{label}</span><select style={inputStyle} value={value} onChange={e => onChange(e.target.value)}>{options.map(option => <option key={option}>{option}</option>)}</select></label>;
}

export default function SourceComparisonWorkbench({ caseId = "FAMSIDE-DEMO-CASE-0001" }: { caseId?: string }) {
  const [tab, setTab] = useState("Compare records");
  const [sources, setSources] = useState<SourceRecord[]>(() => {
    return readCaseArray<SourceRecord>("famside-demo-source-comparison-sources", caseId, []);
  });
  const [comparisons, setComparisons] = useState<Comparison[]>(() => {
    return readCaseArray<Comparison>("famside-demo-source-comparison-items", caseId, []);
  });
  const [sourceDraft, setSourceDraft] = useState<SourceRecord>({ id: "", title: "", kind: sourceKinds[0], author: "", eventDate: "", entryDate: "", receivedDate: "", version: "1", location: "", note: "" });
  const [draft, setDraft] = useState<Comparison>({ id: "", issue: "", exactStatement: "", sourceId: "", attribution: "Not yet determined", classification: classifications[0], familyEvidence: "", missingSource: "", effect: "", priority: "Medium", status: "Open", remedy: "" });
  const [notice, setNotice] = useState("");
  const [checked, setChecked] = useState<string[]>([]);
  const [correction, setCorrection] = useState({ recipient: "Assigned worker and supervisor", original: "", proposed: "", basis: "", requestedAction: "Please preserve the original entry and add a dated, attributed correction or supplement with the attached supporting records." });

  const selectedSource = sources.find(s => s.id === draft.sourceId);
  const highPriority = comparisons.filter(item => item.priority === "High" && item.status !== "Resolved").length;
  const updateDraft = (key: keyof Comparison, value: string) => setDraft(current => ({ ...current, [key]: value }));
  const persistSources = (next: SourceRecord[]) => { setSources(next); safeSetItem(caseStorageKey("famside-demo-source-comparison-sources", caseId), JSON.stringify(next)); };
  const persistComparisons = (next: Comparison[]) => { setComparisons(next); safeSetItem(caseStorageKey("famside-demo-source-comparison-items", caseId), JSON.stringify(next)); };
  const saveSource = () => {
    if (!sourceDraft.title.trim()) { setNotice("Enter a source title before saving."); return; }
    const item = { ...sourceDraft, id: sourceDraft.id || createRecordId() };
    persistSources([item, ...sources]); setSourceDraft({ id: "", title: "", kind: sourceKinds[0], author: "", eventDate: "", entryDate: "", receivedDate: "", version: "1", location: "", note: "" }); setNotice("Source inventory item saved locally.");
  };
  const saveComparison = () => {
    if (!draft.issue.trim() || !draft.exactStatement.trim()) { setNotice("Add an issue label and the exact statement or claim before saving."); return; }
    persistComparisons([{ ...draft, id: draft.id || createRecordId() }, ...comparisons]); setDraft({ id: "", issue: "", exactStatement: "", sourceId: "", attribution: "Not yet determined", classification: classifications[0], familyEvidence: "", missingSource: "", effect: "", priority: "Medium", status: "Open", remedy: "" }); setNotice("Comparison item saved locally.");
  };
  const correctionDraft = useMemo(() => [
    "Subject: Request to correct or supplement a case record",
    "",
    `To: ${correction.recipient}`,
    "",
    "I am requesting review of the record identified below. This request distinguishes the original wording from the correction or additional context I am asking the agency to consider. Please preserve the original entry and any prior versions.",
    "",
    "Original wording / record reference:",
    correction.original || "[Insert exact wording, record identifier, author, and date]",
    "",
    "Requested correction or supplement:",
    correction.proposed || "[State the specific factual correction or context requested]",
    "",
    "Supporting basis and attached records:",
    correction.basis || "[Identify each attachment and what it supports]",
    "",
    "Requested action:",
    correction.requestedAction,
    "",
    "Please provide a written response identifying any action taken or the reason the requested change cannot be made. This request does not ask that a historical entry be silently overwritten; please retain the original and document any addendum, correction, author, and date."
  ].join("\n"), [correction]);
  const counselQuestions = [
    "What is the original source for this statement, and is that source included in discovery or the production?",
    "Is the statement a direct observation, a quotation, a summary, an opinion, or information attributed to someone else?",
    "Should the underlying source be requested, subpoenaed, or authenticated?",
    "Does the issue relate to a dependency element, safety finding, placement, visitation, services/reasonable efforts, or disposition?",
    "What deadline or procedural forum applies, and does an urgent court order or hearing change the sequence?",
    "How should the family response and supporting exhibits be offered or preserved for the relevant hearing?"
  ];
  const preservationItems = [
    "Keep the original production exactly as received.",
    "Preserve emails, portal notices, envelopes, filenames, timestamps, and delivery confirmations.",
    "Keep every version; do not overwrite earlier documents or metadata.",
    "Record source title, author/role, event date, entry date, issue/received date, page or record identifier.",
    "Keep the correction request, attachments, response, and proof of delivery together.",
    "If available, create a hash for a stable copy and record the method used.",
    "Make a concise contradiction packet with an index and source-linked exhibits."
  ];
  const toggleChecked = (item: string) => setChecked(old => old.includes(item) ? old.filter(x => x !== item) : [...old, item]);
  const downloadText = (filename: string, text: string, mimeType = "text/plain;charset=utf-8") => {
    const url = URL.createObjectURL(new Blob([text], { type: mimeType }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click(); URL.revokeObjectURL(url);
  };
  const exportRegister = () => downloadText("famside-source-comparison-register.json", JSON.stringify({ schemaVersion: "1.0", exportedAt: new Date().toISOString(), mode: "browser-local-prototype", sources, comparisons, checkedPreservationSteps: checked, limitations: ["Export is not a secure backup.", "A missing record is not proof that an event did not happen.", "A source reference does not establish authenticity or truth."] }, null, 2), "application/json;charset=utf-8");

  return <div style={{ display: "grid", gap: 18 }}>
    <div className="page-heading"><div><div className="eyebrow">RECORD REVIEW · SOURCE TRACEABILITY</div><h1>Source comparison</h1><p>Compare what a record says with its underlying source and independent supporting material—without turning gaps into conclusions.</p></div><button className="primary-button" onClick={exportRegister}><Archive size={16} /> Export register</button></div>
    <div style={{ ...cardStyle, background: "var(--surface-soft, #f7f8fb)", display: "flex", gap: 10, alignItems: "flex-start" }}><ShieldCheck size={20} /><div><strong>Evidence discipline</strong><p style={{ margin: "5px 0 0", color: "var(--muted, #5f6877)", fontSize: 13 }}>Keep exact language and source identifiers. Separate source statements, family reports, corroboration, disputed points, inference, and unknowns. A missing source is a documentation gap—not proof that a statement is false. This browser-local prototype is not approved for real confidential records.</p></div></div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
      <div style={cardStyle}><span style={labelStyle}>Catalogued sources</span><strong style={{ fontSize: 28 }}>{sources.length}</strong></div>
      <div style={cardStyle}><span style={labelStyle}>Comparison items</span><strong style={{ fontSize: 28 }}>{comparisons.length}</strong></div>
      <div style={cardStyle}><span style={labelStyle}>High-priority open</span><strong style={{ fontSize: 28 }}>{highPriority}</strong></div>
      <div style={cardStyle}><span style={labelStyle}>Preservation steps</span><strong style={{ fontSize: 28 }}>{checked.length}/{preservationItems.length}</strong></div>
    </div>
    <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>{["Compare records", "Source inventory", "Correction request", "Preservation & counsel"].map(item => <button key={item} style={{ ...buttonStyle, background: tab === item ? "var(--accent-soft, #eceef8)" : "var(--surface, #fff)", borderColor: tab === item ? "var(--accent, #6b658b)" : undefined, fontWeight: tab === item ? 700 : 500 }} onClick={() => setTab(item)}>{item}</button>)}</div>
    {notice && <div role="status" style={{ ...cardStyle, padding: 10 }}>{notice}<button style={{ ...buttonStyle, marginLeft: 8 }} onClick={() => setNotice("")}>Dismiss</button></div>}

    {tab === "Source inventory" && <div style={sectionStyle}>
      <div style={cardStyle}><h2 style={{ marginTop: 0 }}>Add source record</h2><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
        <Field label="Source title / label *" value={sourceDraft.title} onChange={v => setSourceDraft(s => ({ ...s, title: v }))} placeholder="Exact filename or record title" />
        <SelectField label="Source type" value={sourceDraft.kind} options={sourceKinds} onChange={v => setSourceDraft(s => ({ ...s, kind: v }))} />
        <Field label="Author / issuer and role" value={sourceDraft.author} onChange={v => setSourceDraft(s => ({ ...s, author: v }))} placeholder="Name or role as shown in record" />
        <Field label="Event date / date range" value={sourceDraft.eventDate} onChange={v => setSourceDraft(s => ({ ...s, eventDate: v }))} placeholder="When the event allegedly occurred" />
        <Field label="Entry / creation date" value={sourceDraft.entryDate} onChange={v => setSourceDraft(s => ({ ...s, entryDate: v }))} placeholder="When the entry was created" />
        <Field label="Received / issued date" value={sourceDraft.receivedDate} onChange={v => setSourceDraft(s => ({ ...s, receivedDate: v }))} placeholder="When issued or received" />
        <Field label="Version / page / e-record ID" value={sourceDraft.version} onChange={v => setSourceDraft(s => ({ ...s, version: v }))} placeholder="v1, page 4, record ID" />
        <Field label="Filename / storage reference" value={sourceDraft.location} onChange={v => setSourceDraft(s => ({ ...s, location: v }))} placeholder="Local label only; do not upload sensitive files" />
        <Field label="Notes about provenance" value={sourceDraft.note} onChange={v => setSourceDraft(s => ({ ...s, note: v }))} multiline placeholder="Direct observation, quotation, summary, opinion, source named, parent response included?" />
      </div><button className="primary-button" style={{ marginTop: 14 }} onClick={saveSource}><Plus size={16} /> Save source</button></div>
      <div style={cardStyle}><h2 style={{ marginTop: 0 }}>Inventory ({sources.length})</h2>{sources.length === 0 ? <p>No sources catalogued yet. Add a source record above. Preserve the original file separately.</p> : <div style={{ display: "grid", gap: 10 }}>{sources.map(s => <div key={s.id} style={{ borderTop: "1px solid var(--border, #e1e4ea)", paddingTop: 10 }}><strong>{s.title}</strong><div style={{ color: "var(--muted, #5f6877)", fontSize: 13 }}>{s.kind} · Author: {s.author || "Not recorded"} · Event date: {s.eventDate || "Unknown"} · Entry date: {s.entryDate || "Unknown"} · Issued/received: {s.receivedDate || "Unknown"} · Version/page: {s.version || "Not recorded"}</div>{s.location && <div style={{ fontSize: 13 }}>Reference: {s.location}</div>}{s.note && <p style={{ margin: "5px 0" }}>{s.note}</p>}<button style={buttonStyle} onClick={() => { setDraft(d => ({ ...d, sourceId: s.id })); setTab("Compare records"); }}>Compare this source</button> <button style={buttonStyle} onClick={() => persistSources(sources.filter(x => x.id !== s.id))}>Remove inventory item</button></div>)}</div>}</div>
    </div>}

    {tab === "Compare records" && <div style={sectionStyle}>
      <div style={cardStyle}><h2 style={{ marginTop: 0 }}>Record-to-source comparison</h2><p style={{ color: "var(--muted, #5f6877)", fontSize: 13 }}>Enter the exact wording before interpreting it. Use one item per distinct statement or discrepancy.</p><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
        <Field label="Issue label *" value={draft.issue} onChange={v => updateDraft("issue", v)} placeholder="e.g., date of contact / notice" />
        <label style={{ display: "block", minWidth: 0 }}><span style={labelStyle}>Linked source</span><select style={inputStyle} value={draft.sourceId} onChange={e => updateDraft("sourceId", e.target.value)}><option value="">No source linked yet</option>{sources.map(s => <option key={s.id} value={s.id}>{s.title} · {s.kind}</option>)}</select></label>
        <SelectField label="Classification" value={draft.classification} options={classifications} onChange={v => updateDraft("classification", v)} />
        <SelectField label="Attribution / statement type" value={draft.attribution} options={["Not yet determined", "Direct observation", "Exact quotation", "Summary of another source", "Opinion / assessment", "Hearsay / attributed information", "Family-reported", "Unknown"]} onChange={v => updateDraft("attribution", v)} />
        <SelectField label="Priority (relevance, not credibility)" value={draft.priority} options={priorities} onChange={v => updateDraft("priority", v)} />
        <SelectField label="Review status" value={draft.status} options={["Open", "Needs records", "Under review", "Partially resolved", "Resolved", "Unable to resolve"]} onChange={v => updateDraft("status", v)} />
        <Field label="Exact statement / claim *" value={draft.exactStatement} onChange={v => updateDraft("exactStatement", v)} multiline placeholder="Quote exact wording and include page/e-record ID if known" />
        <Field label="Independent / family evidence" value={draft.familyEvidence} onChange={v => updateDraft("familyEvidence", v)} multiline placeholder="Identify source, date, page, metadata, or witness; separate fact from inference" />
        <Field label="Source chain / records still needed" value={draft.missingSource} onChange={v => updateDraft("missingSource", v)} multiline placeholder="Conclusion → stated source → original source → independent comparison" />
        <Field label="Potential case relevance / effect" value={draft.effect} onChange={v => updateDraft("effect", v)} multiline placeholder="Possible relevance to safety, removal, placement, family time, services, findings, or recommendations" />
        <Field label="Proposed next step / remedy" value={draft.remedy} onChange={v => updateDraft("remedy", v)} multiline placeholder="Request source, correction/supplement, counsel review, or appropriate hearing step" />
      </div>{selectedSource && <p style={{ fontSize: 13, marginBottom: 0 }}>Selected source: <strong>{selectedSource.title}</strong> · {selectedSource.kind} · Event date: {selectedSource.eventDate || "Unknown"} · Entry date: {selectedSource.entryDate || "Unknown"}</p>}<button className="primary-button" style={{ marginTop: 14 }} onClick={saveComparison}><Plus size={16} /> Save comparison item</button></div>
      <div style={cardStyle}><h2 style={{ marginTop: 0 }}>Comparison register ({comparisons.length})</h2>{comparisons.length === 0 ? <p>No comparison items yet.</p> : <div style={{ display: "grid", gap: 12 }}>{comparisons.map(item => <article key={item.id} style={{ borderTop: "1px solid var(--border, #e1e4ea)", paddingTop: 12 }}><div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}><strong>{item.issue}</strong><span style={{ fontSize: 12, fontWeight: 700 }}>{item.priority} priority · {item.status}</span></div><p style={{ margin: "6px 0" }}><strong>Exact statement:</strong> {item.exactStatement}</p><p style={{ margin: "6px 0", fontSize: 13, color: "var(--muted, #5f6877)" }}>{item.classification} · {item.attribution} · Source: {sources.find(s => s.id === item.sourceId)?.title || "Not linked"}</p>{item.familyEvidence && <p style={{ margin: "6px 0" }}><strong>Independent material:</strong> {item.familyEvidence}</p>}{item.missingSource && <p style={{ margin: "6px 0" }}><strong>Source chain / gap:</strong> {item.missingSource}</p>}{item.effect && <p style={{ margin: "6px 0" }}><strong>Potential relevance:</strong> {item.effect}</p>}{item.remedy && <p style={{ margin: "6px 0" }}><strong>Next step:</strong> {item.remedy}</p>}<div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}><button style={buttonStyle} onClick={() => setDraft({ ...item, id: "" })}>Edit by reusing</button><button style={buttonStyle} onClick={() => persistComparisons(comparisons.filter(x => x.id !== item.id))}>Remove item</button></div></article>)}</div>}</div>
    </div>}

    {tab === "Correction request" && <div style={sectionStyle}>
      <div style={cardStyle}><h2 style={{ marginTop: 0 }}>Correction / supplementation request builder</h2><p style={{ color: "var(--muted, #5f6877)", fontSize: 13 }}>Use exact record wording and a narrowly stated factual correction. This is a draft for review, not a determination that the record must legally be changed.</p><div style={{ display: "grid", gap: 12 }}>
        <Field label="Intended recipient(s)" value={correction.recipient} onChange={v => setCorrection(c => ({ ...c, recipient: v }))} />
        <Field label="Original wording and record identifier" value={correction.original} onChange={v => setCorrection(c => ({ ...c, original: v }))} multiline placeholder="Exact text, author, entry date, page or record ID" />
        <Field label="Specific correction / context requested" value={correction.proposed} onChange={v => setCorrection(c => ({ ...c, proposed: v }))} multiline placeholder="State the precise factual change or additional context requested" />
        <Field label="Supporting basis and attachments" value={correction.basis} onChange={v => setCorrection(c => ({ ...c, basis: v }))} multiline placeholder="List each attachment and the point it supports" />
        <Field label="Requested action" value={correction.requestedAction} onChange={v => setCorrection(c => ({ ...c, requestedAction: v }))} multiline />
      </div><div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}><button className="primary-button" onClick={() => downloadText("famside-correction-supplement-request.txt", correctionDraft)}><FileText size={16} /> Download draft</button><button style={buttonStyle} onClick={() => { navigator.clipboard?.writeText(correctionDraft); setNotice("Draft copy requested. Check your device for clipboard permission or use Download draft."); }}><ClipboardCopy size={16} /> Copy draft</button></div><pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", border: "1px solid var(--border, #e1e4ea)", borderRadius: 8, padding: 12, marginTop: 14, font: "inherit", fontSize: 13 }}>{correctionDraft}</pre></div>
    </div>}

    {tab === "Preservation & counsel" && <div style={sectionStyle}>
      <div style={cardStyle}><h2 style={{ marginTop: 0 }}>Record preservation checklist</h2><p style={{ fontSize: 13, color: "var(--muted, #5f6877)" }}>Check steps as completed. This checklist is saved only in the current component session; it is not a durable audit log.</p>{preservationItems.map(item => <label key={item} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "9px 0", borderBottom: "1px solid var(--border, #eceef2)" }}><input type="checkbox" checked={checked.includes(item)} onChange={() => toggleChecked(item)} /><span>{item}</span></label>)}</div>
      <div style={cardStyle}><h2 style={{ marginTop: 0 }}>Questions for counsel / case review</h2><p style={{ fontSize: 13, color: "var(--muted, #5f6877)" }}>Use these to prepare a focused discussion. The correct forum and deadlines depend on the case posture and applicable rules.</p><ol>{counselQuestions.map(q => <li key={q} style={{ marginBottom: 9 }}>{q}</li>)}</ol></div>
      <div style={cardStyle}><h2 style={{ marginTop: 0 }}>Choose the correct channel</h2><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>{[
        ["Records access / discovery", "Use the applicable records process, discovery procedure, or court request to seek missing material."],
        ["Record correction / supplement", "Submit a focused request identifying the exact entry, requested change, and supporting basis."],
        ["Evidence issue at hearing", "Discuss relevance, foundation, hearsay, authentication, and questioning with counsel for the appropriate hearing."],
        ["Court order / urgent safety", "Seek clarification or enforcement through the proper court process when an order or immediate safety issue requires it."],
        ["Administrative complaint / oversight", "Use the relevant complaint or oversight channel for the issue; do not assume it replaces court deadlines."],
        ["Appeal / review of a formal finding", "Verify the specific notice, review rights, filing deadline, and required forum before choosing this route."]
      ].map(([title, body]) => <div key={title} style={{ border: "1px solid var(--border, #e1e4ea)", borderRadius: 9, padding: 12 }}><strong>{title}</strong><p style={{ marginBottom: 0, fontSize: 13, color: "var(--muted, #5f6877)" }}>{body}</p></div>)}</div></div>
    </div>}
    <div style={{ ...cardStyle, display: "flex", alignItems: "flex-start", gap: 10 }}><AlertTriangle size={19} /><div><strong>Do not overstate what a gap proves.</strong><p style={{ margin: "5px 0 0", fontSize: 13, color: "var(--muted, #5f6877)" }}>A missing source, omitted response, or inconsistent date may warrant follow-up, but does not alone establish falsity, misconduct, or a legal violation. Preserve both supporting and conflicting material and record what remains unknown.</p></div></div>
  </div>;
}
