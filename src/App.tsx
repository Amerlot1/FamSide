import { useEffect, useMemo, useState, type FormEvent } from "react";
import { caseStorageKey, getStoredCaseId, readCaseStoredArray, safeSetItem } from "./caseStorage.js";
import LegalReferenceLibrary from "./LegalReferenceLibrary";
import ComplianceRuleWorkbench from "./ComplianceRuleWorkbench";
import FamilyEvidenceView from "./FamilyEvidenceView";
import SourceComparisonWorkbench from "./SourceComparisonWorkbench";
import IntakeScreeningRecords from "./IntakeScreeningRecords";
import {
  Activity, Archive, BookOpen, CalendarDays, CheckCircle2,
  CircleHelp, ClipboardList, FileText, FolderOpen, HeartHandshake,
  LayoutDashboard, LockKeyhole, Menu, Plus, Search, Settings2, ShieldCheck,
  Users, X, Upload, ArrowUpRight, AlertCircle, CircleDot, GitCompareArrows
} from "lucide-react";

type Section = "Overview" | "Intake & screening records" | "Family evidence" | "Case workspace" | "Timeline" | "Documents" | "Discrepancy register" | "Source comparison" | "People" | "Case plan" | "Court & deadlines" | "Records requests" | "Reference library" | "Compliance rules";
type CaseStatus = "Planning" | "Active" | "On hold" | "Closed" | "Unknown";
type CaseWorkspace = { caseId: string; label: string; jurisdiction: string; county: string; status: CaseStatus; openedDate: string; reviewDate: string; summary: string; sourceNote: string };
type RecordStatus = "Source states" | "Family-reported" | "Disputed" | "Unknown";
type TimelineItem = { id: number; date: string; title: string; detail: string; category: string; status: RecordStatus; source: string; sourceDocumentId?: number | null };
type DocumentItem = { id: number; title: string; type: string; date: string; status: string };
type DiscrepancyStatus = "Open" | "Needs records" | "Under review" | "Partially resolved" | "Resolved with explanation" | "Unable to resolve";
type DiscrepancyItem = { id: number; title: string; summary: string; question: string; status: DiscrepancyStatus; supportingDocumentId: number | null; conflictingDocumentId: number | null; notes: string; resolution: string; createdAt: string };
type ParticipantRole = "Child" | "Parent" | "Caregiver" | "Caseworker" | "Attorney" | "GAL/CASA" | "Service provider" | "Relative" | "Other";
type CaseParticipant = { id: number; displayName: string; role: ParticipantRole; relationshipToChild: string; effectiveFrom: string; effectiveTo: string; sourceNote: string };
type PersonRelationship = { id: number; fromParticipantId: number; toParticipantId: number; relationshipType: string; effectiveFrom: string; effectiveTo: string; sourceNote: string };

const initialTimeline: TimelineItem[] = [
  { id: 1, date: "2026-04-06", title: "Screening decision recorded", detail: "Example entry: a screening decision is referenced in a source record. Review the original document before drawing conclusions.", category: "Agency record", status: "Source states", source: "DEMO-001 · Synthetic screening letter", sourceDocumentId: 1 },
  { id: 2, date: "2026-03-20", title: "Hearing date noted", detail: "Example entry: a hearing date appears in a hypothetical case chronology. Notice and attendance are not inferred from this entry.", category: "Court", status: "Unknown", source: "DEMO-002 · Synthetic hearing notice", sourceDocumentId: 2 },
  { id: 3, date: "2026-03-17", title: "Placement change reported", detail: "Example entry: one account reports a placement change. Confirm the date, authority, and available documentation independently.", category: "Placement", status: "Family-reported", source: "DEMO-003 · Synthetic family note", sourceDocumentId: 3 },
  { id: 4, date: "2026-03-12", title: "Safety concern documented", detail: "Example entry: a safety-related concern was noted in a fictional case. The entry does not establish the cause or resolution.", category: "Safety", status: "Disputed", source: "DEMO-004 · Synthetic contact note" },
];

const initialDocuments: DocumentItem[] = [
  { id: 1, title: "Synthetic screening decision", type: "Agency record", date: "Apr 6, 2026", status: "Needs review" },
  { id: 2, title: "Synthetic hearing notice", type: "Court record", date: "Mar 20, 2026", status: "Unverified" },
  { id: 3, title: "Synthetic family chronology note", type: "Family record", date: "Mar 17, 2026", status: "Reviewed" },
  { id: 4, title: "Synthetic contact note", type: "Agency record", date: "Mar 12, 2026", status: "Needs review" },
];

const initialParticipants: CaseParticipant[] = [
  { id: 101, displayName: "DEMO CHILD A", role: "Child", relationshipToChild: "Child in case", effectiveFrom: "2025-04-01", effectiveTo: "", sourceNote: "Synthetic example participant; not a real person." },
  { id: 102, displayName: "DEMO CAREGIVER B", role: "Caregiver", relationshipToChild: "Kinship caregiver", effectiveFrom: "2025-04-24", effectiveTo: "", sourceNote: "Synthetic example participant; dates are fictional." },
  { id: 103, displayName: "DEMO WORKER C", role: "Caseworker", relationshipToChild: "Assigned worker (example)", effectiveFrom: "2025-05-01", effectiveTo: "", sourceNote: "Synthetic example participant; not an agency record." },
];

const initialRelationships: PersonRelationship[] = [
  { id: 201, fromParticipantId: 101, toParticipantId: 102, relationshipType: "Caregiver for", effectiveFrom: "2025-04-24", effectiveTo: "", sourceNote: "Synthetic relationship example; not a verified finding." },
];

const initialDiscrepancies: DiscrepancyItem[] = [
  { id: 1, title: "Does the available record establish that notice was sent?", summary: "Fictional example: a calendar entry and a family note do not answer whether notice was created, sent, delivered, or received.", question: "Which records, if any, document creation and service of notice?", status: "Needs records", supportingDocumentId: 2, conflictingDocumentId: 3, notes: "Record what each source actually says. Do not infer a conclusion from a missing record.", resolution: "", createdAt: "2026-12-09" },
];

const initialCase: CaseWorkspace = { caseId: "FAMSIDE-DEMO-CASE-0001", label: "Family Case — Demo", jurisdiction: "Washington", county: "Example County (fictional)", status: "Active", openedDate: "2025-04-01", reviewDate: "", summary: "Synthetic workspace to demonstrate case-centered organization. No real case information is represented.", sourceNote: "All values are fictional demo data; no agency record has been verified." };

const nav: { label: Section; icon: typeof LayoutDashboard; group: string }[] = [
  { label: "Overview", icon: LayoutDashboard, group: "WORKSPACE" },
  { label: "Case workspace", icon: FolderOpen, group: "WORKSPACE" },
  { label: "Family evidence", icon: HeartHandshake, group: "WORKSPACE" },
  { label: "Intake & screening records", icon: FileText, group: "WORKSPACE" },
  { label: "Timeline", icon: Activity, group: "WORKSPACE" },
  { label: "Documents", icon: FolderOpen, group: "WORKSPACE" },
  { label: "Discrepancy register", icon: CircleHelp, group: "WORKSPACE" },
  { label: "Source comparison", icon: GitCompareArrows, group: "WORKSPACE" },
  { label: "People", icon: Users, group: "WORKSPACE" },
  { label: "Case plan", icon: ClipboardList, group: "CASE MANAGEMENT" },
  { label: "Court & deadlines", icon: CalendarDays, group: "CASE MANAGEMENT" },
  { label: "Records requests", icon: Archive, group: "RECORDS & OVERSIGHT" },
  { label: "Reference library", icon: BookOpen, group: "RECORDS & OVERSIGHT" },
  { label: "Compliance rules", icon: ShieldCheck, group: "RECORDS & OVERSIGHT" },
];

function createRecordId<T extends { id: number }>(records: T[]): number {
  let candidate = Date.now();
  while (records.some((record) => record.id === candidate)) candidate += 1;
  return candidate;
}

function statusClass(status: string) {
  return status.toLowerCase().replace(/ /g, "-");
}

function App() {
  const [section, setSection] = useState<Section>("Overview");
  const [caseWorkspace, setCaseWorkspace] = useState<CaseWorkspace>(() => {
    try { const saved = localStorage.getItem("famside-demo-case"); return saved ? { ...initialCase, ...JSON.parse(saved) as Partial<CaseWorkspace> } : initialCase; } catch { return initialCase; }
  });
  const [knownCases, setKnownCases] = useState<CaseWorkspace[]>(() => {
    try {
      const saved = localStorage.getItem("famside-case-registry");
      const parsed = saved ? JSON.parse(saved) as CaseWorkspace[] : [];
      const active = (() => { try { const raw = localStorage.getItem("famside-demo-case"); return raw ? { ...initialCase, ...JSON.parse(raw) as Partial<CaseWorkspace> } : initialCase; } catch { return initialCase; } })();
      const combined = [...parsed.filter((item) => item && item.caseId !== active.caseId), active];
      return combined.length ? combined : [initialCase];
    } catch { return [initialCase]; }
  });
  const [timeline, setTimeline] = useState<TimelineItem[]>(() => {
    try {
      return readCaseStoredArray<TimelineItem>("famside-demo-timeline", getStoredCaseId(), initialTimeline);
    } catch { return initialTimeline; }
  });
  const [documents, setDocuments] = useState<DocumentItem[]>(() => {
    try {
      return readCaseStoredArray<DocumentItem>("famside-demo-documents", getStoredCaseId(), initialDocuments);
    } catch { return initialDocuments; }
  });
  const [discrepancies, setDiscrepancies] = useState<DiscrepancyItem[]>(() => {
    return readCaseStoredArray<DiscrepancyItem>("famside-demo-discrepancies", getStoredCaseId(), initialDiscrepancies);
  });
  const [participants, setParticipants] = useState<CaseParticipant[]>(() => {
    return readCaseStoredArray<CaseParticipant>("famside-demo-participants", getStoredCaseId(), initialParticipants);
  });
  const [relationships, setRelationships] = useState<PersonRelationship[]>(() => {
    return readCaseStoredArray<PersonRelationship>("famside-demo-relationships", getStoredCaseId(), initialRelationships);
  });

  // Reload every case-owned collection when the active workspace ID changes.
  // Demo fixtures are defaults only for the original synthetic case; a different
  // case starts empty unless it already has its own scoped records.
  useEffect(() => {
    const isDemoCase = caseWorkspace.caseId === initialCase.caseId;
    setTimeline(readCaseStoredArray<TimelineItem>("famside-demo-timeline", caseWorkspace.caseId, isDemoCase ? initialTimeline : []));
    setDocuments(readCaseStoredArray<DocumentItem>("famside-demo-documents", caseWorkspace.caseId, isDemoCase ? initialDocuments : []));
    setDiscrepancies(readCaseStoredArray<DiscrepancyItem>("famside-demo-discrepancies", caseWorkspace.caseId, isDemoCase ? initialDiscrepancies : []));
    setParticipants(readCaseStoredArray<CaseParticipant>("famside-demo-participants", caseWorkspace.caseId, isDemoCase ? initialParticipants : []));
    setRelationships(readCaseStoredArray<PersonRelationship>("famside-demo-relationships", caseWorkspace.caseId, isDemoCase ? initialRelationships : []));
    setShowAddEvent(false);
    setShowAddDocument(false);
    setShowAddDiscrepancy(false);
    setShowAddParticipant(false);
    setShowAddRelationship(false);
  }, [caseWorkspace.caseId]);
  const [query, setQuery] = useState("");
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [showAddDocument, setShowAddDocument] = useState(false);
  const [showAddDiscrepancy, setShowAddDiscrepancy] = useState(false);
  const [showAddParticipant, setShowAddParticipant] = useState(false);
  const [showAddRelationship, setShowAddRelationship] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [notice, setNotice] = useState("");

  const filteredTimeline = useMemo(() => timeline.filter((item) =>
    [item.title, item.detail, item.category, item.status, item.source].join(" ").toLowerCase().includes(query.toLowerCase())
  ).sort((a, b) => b.date.localeCompare(a.date)), [timeline, query]);

  function persistCaseRegistry(items: CaseWorkspace[]) {
    const saved = safeSetItem("famside-case-registry", JSON.stringify(items));
    if (!saved) setNotice("Case list could not be saved. Browser storage may be unavailable or full.");
    return saved;
  }

  function switchCase(caseId: string) {
    if (caseId === caseWorkspace.caseId) return;
    const nextCase = knownCases.find((item) => item.caseId === caseId);
    if (!nextCase) return;
    const updatedCases = [...knownCases.filter((item) => item.caseId !== caseWorkspace.caseId), caseWorkspace];
    persistCaseRegistry(updatedCases);
    if (!safeSetItem("famside-demo-case", JSON.stringify(nextCase))) {
      setNotice("Could not switch cases because browser storage is unavailable or full.");
      return;
    }
    setKnownCases(updatedCases);
    setCaseWorkspace(nextCase);
    setSection("Overview");
    setNotice(`Switched to ${nextCase.label}. Records are loaded from that case's browser-local storage.`);
    window.setTimeout(() => setNotice(""), 3500);
  }

  function createCase() {
    const label = window.prompt("Name this new family case (use a fictional name for testing):");
    if (!label || !label.trim()) return;
    const jurisdiction = window.prompt("Jurisdiction (for example, Washington):", "Washington") || "Washington";
    const county = window.prompt("County or location (optional):", "") || "";
    const caseId = `FAMSIDE-CASE-${Date.now().toString(36).toUpperCase()}`;
    const nextCase: CaseWorkspace = {
      caseId, label: label.trim(), jurisdiction: jurisdiction.trim() || "Unknown", county: county.trim(),
      status: "Planning", openedDate: new Date().toISOString().slice(0, 10), reviewDate: "",
      summary: "New workspace. Add only verified information and preserve source references.",
      sourceNote: "Created in the local FamSide prototype; not an official case identifier."
    };
    const updatedCases = [...knownCases.filter((item) => item.caseId !== caseWorkspace.caseId), caseWorkspace, nextCase];
    if (!safeSetItem("famside-demo-case", JSON.stringify(nextCase))) {
      setNotice("Could not create the case because browser storage is unavailable or full.");
      return;
    }
    persistCaseRegistry(updatedCases);
    setKnownCases(updatedCases);
    setCaseWorkspace(nextCase);
    setSection("Overview");
    setNotice("New case created in this browser's local demo storage. Its case-owned collections start empty.");
    window.setTimeout(() => setNotice(""), 3500);
  }

  function saveCaseWorkspace(item: CaseWorkspace) {
    const saved = safeSetItem("famside-demo-case", JSON.stringify(item));
    if (!saved) {
      setNotice("Save failed: browser storage is unavailable or full. Your changes may not persist; export or copy them before leaving.");
      return;
    }
    setCaseWorkspace(item);
    const updatedCases = [...knownCases.filter((existing) => existing.caseId !== item.caseId), item];
    setKnownCases(updatedCases);
    persistCaseRegistry(updatedCases);
    setNotice("Case workspace saved to this browser’s local demo storage.");
    window.setTimeout(() => setNotice(""), 3500);
  }

  function addTimeline(item: Omit<TimelineItem, "id">) {
    const next = [{ ...item, id: createRecordId(timeline) }, ...timeline];
    setTimeline(next);
    const saved = safeSetItem(caseStorageKey("famside-demo-timeline", caseWorkspace.caseId), JSON.stringify(next));
    setShowAddEvent(false);
    setNotice(saved ? "Timeline entry added to this browser's local demo storage." : "Timeline entry added for this session only; browser storage failed, so it may not persist.");
    window.setTimeout(() => setNotice(""), 3500);
  }

  function addDocument(item: Omit<DocumentItem, "id">) {
    const next = [{ ...item, id: createRecordId(documents) }, ...documents];
    setDocuments(next);
    const saved = safeSetItem(caseStorageKey("famside-demo-documents", caseWorkspace.caseId), JSON.stringify(next));
    setShowAddDocument(false);
    setNotice(saved ? "Document inventory item added to this browser's local demo storage." : "Document item added for this session only; browser storage failed, so it may not persist.");
    window.setTimeout(() => setNotice(""), 3500);
  }

  function addParticipant(item: Omit<CaseParticipant, "id">) {
    const next = [{ ...item, id: createRecordId(participants) }, ...participants];
    setParticipants(next);
    const saved = safeSetItem(caseStorageKey("famside-demo-participants", caseWorkspace.caseId), JSON.stringify(next));
    setShowAddParticipant(false);
    setNotice(saved ? "Case participant added to this browser’s local demo storage." : "Participant added for this session only; browser storage failed, so it may not persist.");
    window.setTimeout(() => setNotice(""), 3500);
  }

  function addRelationship(item: Omit<PersonRelationship, "id">) {
    const next = [{ ...item, id: createRecordId(relationships) }, ...relationships];
    setRelationships(next);
    const saved = safeSetItem(caseStorageKey("famside-demo-relationships", caseWorkspace.caseId), JSON.stringify(next));
    setShowAddRelationship(false);
    setNotice(saved ? "Relationship saved to this browser’s local demo storage." : "Relationship saved for this session only; browser storage failed, so it may not persist.");
    window.setTimeout(() => setNotice(""), 3500);
  }

  function addDiscrepancy(item: Omit<DiscrepancyItem, "id" | "createdAt">) {
    const next = [{ ...item, id: createRecordId(discrepancies), createdAt: new Date().toISOString().slice(0, 10) }, ...discrepancies];
    setDiscrepancies(next);
    const saved = safeSetItem(caseStorageKey("famside-demo-discrepancies", caseWorkspace.caseId), JSON.stringify(next));
    setNotice(saved ? "Discrepancy item saved to this browser’s local demo storage." : "Discrepancy saved for this session only; browser storage failed, so it may not persist.");
    window.setTimeout(() => setNotice(""), 3500);
  }

  function updateDiscrepancyStatus(id: number, status: DiscrepancyStatus, resolution: string) {
    const next = discrepancies.map((item) => item.id === id ? { ...item, status, resolution } : item);
    setDiscrepancies(next);
    const saved = safeSetItem(caseStorageKey("famside-demo-discrepancies", caseWorkspace.caseId), JSON.stringify(next));
    if (!saved) setNotice("Status change is session-only because browser storage failed; it may not persist.");
  }

  function exportDemoData() {
    const exportBundle = { schemaVersion: "1.1.0", exportedAt: new Date().toISOString(), application: "FamSide", mode: "synthetic-demo-local-storage", caseWorkspace, participants, relationships, timeline, documents, discrepancies, limitations: ["Browser-local prototype export; not a secure backup.", "Numeric record IDs are local demo identifiers, not official agency identifiers.", "Source links preserve provenance associations but do not establish authenticity or truth."] };
    const blob = new Blob([JSON.stringify(exportBundle, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "famside-demo-export-v1.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const groups = [...new Set(nav.map((item) => item.group))];

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <div className="brand-mark"><HeartHandshake size={22} strokeWidth={1.8} /></div>
          <div><div className="brand-name">FamSide</div><div className="brand-caption">FAMILY CASE WORKSPACE</div></div>
          <button className="icon-button mobile-close" aria-label="Close navigation" onClick={() => setMobileNav(false)}><X size={18} /></button>
        </div>
        <div className="case-switcher">
          <div className="case-avatar">FC</div>
          <div className="case-switcher-copy" style={{ minWidth: 0, flex: 1 }}>
            <strong style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis" }}>{caseWorkspace.label}</strong>
            <span>{caseWorkspace.jurisdiction} · Local workspace</span>
            <select aria-label="Switch family case" value={caseWorkspace.caseId} onChange={(event) => switchCase(event.target.value)} style={{ width: "100%", marginTop: 7, padding: "5px 6px", border: "1px solid var(--border, #d9dee7)", borderRadius: 6, background: "var(--surface, #fff)", color: "inherit", fontSize: 12 }}>
              {knownCases.map((item) => <option key={item.caseId} value={item.caseId}>{item.label}</option>)}
            </select>
          </div>
          <button className="icon-button" aria-label="Create new family case" title="Create new family case" onClick={createCase}><Plus size={17} /></button>
        </div>
        <nav aria-label="Main navigation">
          {groups.map((group) => (
            <div className="nav-group" key={group}>
              <div className="nav-heading">{group}</div>
              {nav.filter((item) => item.group === group).map((item) => {
                const Icon = item.icon;
                return <button key={item.label} className={`nav-item ${section === item.label ? "active" : ""}`} onClick={() => { setSection(item.label); setMobileNav(false); }}>
                  <Icon size={17} strokeWidth={1.8} /><span>{item.label}</span>
                  {item.label === "Documents" && <span className="nav-count">{documents.length}</span>}
                </button>;
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-mini"><ShieldCheck size={17} /><div><strong>Privacy-first design</strong><span>Prototype · synthetic data only</span></div></div>
          <button className="nav-item" onClick={() => setNotice("Settings and security controls are planned; this prototype is not approved for real case data.")}><Settings2 size={17} /><span>Settings</span></button>
          <div className="profile-row"><div className="profile-avatar">FS</div><div><strong>Demo workspace</strong><span>Local prototype</span></div><CircleHelp size={17} className="muted-icon" /></div>
        </div>
      </aside>

      {mobileNav && <button className="scrim" aria-label="Close navigation overlay" onClick={() => setMobileNav(false)} />}

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNav(true)}><Menu size={20} /></button><span className="breadcrumb">Workspace</span><span className="breadcrumb-separator">/</span><strong>{section}</strong></div>
          <div className="topbar-actions"><span className="demo-pill"><span className="demo-dot" /> DEMO DATA</span><button className="icon-button" aria-label="Help" onClick={() => setNotice("FamSide is a planning prototype. Use synthetic information only.")}><CircleHelp size={18} /></button></div>
        </header>

        <div className="content">
          <div className="prototype-banner"><LockKeyhole size={16} /><span><strong>Prototype mode.</strong> All example records are fictional. Do not enter real child-welfare or confidential information.</span><button aria-label="Dismiss warning" onClick={(e) => e.currentTarget.parentElement?.remove()}><X size={15} /></button></div>

          {section === "Family evidence" && <FamilyEvidenceView />}
          {section === "Intake & screening records" && <IntakeScreeningRecords key={caseWorkspace.caseId} caseId={caseWorkspace.caseId} documents={documents} onAddTimeline={(item) => { addTimeline(item); setSection("Timeline"); }} />}
          {section === "Source comparison" && <SourceComparisonWorkbench key={caseWorkspace.caseId} caseId={caseWorkspace.caseId} />}
          {section === "Case workspace" && <CaseWorkspaceView value={caseWorkspace} onSave={saveCaseWorkspace} participantCount={participants.length} eventCount={timeline.length} documentCount={documents.length} />}

          {section === "Overview" && <>
            <div className="page-heading"><div><div className="eyebrow">WASHINGTON · FAMILY-SIDE CASE ORGANIZATION</div><h1>Your case, organized.</h1><p>A clear workspace for records, events, relationships, and the questions still needing answers.</p></div><button className="primary-button" onClick={() => setShowAddEvent(true)}><Plus size={17} /> Add timeline entry</button></div>
            <div className="metric-grid">
              <div className="metric-card"><div className="metric-top"><span>Timeline entries</span><span className="metric-icon blue"><Activity size={18} /></span></div><div className="metric-number">{timeline.length}</div><div className="metric-foot">Source-linked chronology</div></div>
              <div className="metric-card"><div className="metric-top"><span>Documents catalogued</span><span className="metric-icon green"><FileText size={18} /></span></div><div className="metric-number">{documents.length}</div><div className="metric-foot">Inventory items, not file uploads</div></div>
              <div className="metric-card"><div className="metric-top"><span>Open questions</span><span className="metric-icon gold"><CircleHelp size={18} /></span></div><div className="metric-number">{timeline.filter((item) => item.status === "Unknown" || item.status === "Disputed").length}</div><div className="metric-foot">Disputed or not yet verified</div></div>
              <div className="metric-card"><div className="metric-top"><span>People</span><span className="metric-icon plum"><Users size={18} /></span></div><div className="metric-number">{participants.length}</div><div className="metric-foot">Case participants in local demo</div></div>
            </div>
            <div className="dashboard-grid">
              <section className="panel timeline-panel">
                <div className="panel-heading"><div><h2>Recent timeline</h2><p>Events and reports, with source status preserved</p></div><button className="text-button" onClick={() => setSection("Timeline")}>View all <ArrowUpRight size={15} /></button></div>
                <TimelineList items={filteredTimeline.slice(0, 4)} documents={documents} />
                <button className="panel-footer-button" onClick={() => setSection("Timeline")}>Open full timeline <ArrowUpRight size={15} /></button>
              </section>
              <section className="panel documents-panel">
                <div className="panel-heading"><div><h2>Document inventory</h2><p>Track what you have and what needs review</p></div><button className="icon-button" aria-label="Add document" onClick={() => setShowAddDocument(true)}><Plus size={18} /></button></div>
                <div className="document-list">{documents.slice(0, 4).map((doc) => <DocumentRow key={doc.id} doc={doc} />)}</div>
                <button className="panel-footer-button" onClick={() => setSection("Documents")}>View all documents <ArrowUpRight size={15} /></button>
              </section>
            </div>
            <section className="principle-card"><div className="principle-icon"><ShieldCheck size={20} /></div><div><h3>Separate the record from the conclusion.</h3><p>FamSide preserves what a source says, what a person reports, what is disputed, and what remains unknown. A missing document is a question to investigate—not proof that an event did not happen.</p></div><span className="principle-tag">CORE PRINCIPLE</span></section>
          </>}

          {section === "Timeline" && <section className="panel full-panel"><div className="page-heading compact"><div><div className="eyebrow">CASE HISTORY</div><h1>Timeline</h1><p>Every entry should identify its source and preserve uncertainty.</p></div><button className="primary-button" onClick={() => setShowAddEvent(true)}><Plus size={17} /> Add entry</button></div><div className="toolbar"><label className="search-box"><Search size={17} /><input placeholder="Search timeline, source, or status…" value={query} onChange={(e) => setQuery(e.target.value)} /></label><span className="result-count">{filteredTimeline.length} entries</span></div><TimelineList items={filteredTimeline} documents={documents} /></section>}

          {section === "Discrepancy register" && <section className="panel full-panel"><div className="page-heading compact"><div><div className="eyebrow">OPEN QUESTIONS · SOURCE COMPARISON</div><h1>Discrepancy register</h1><p>Track conflicting accounts and unresolved questions without deciding which source is true.</p></div><button className="primary-button" onClick={() => setShowAddDiscrepancy(true)}><Plus size={17} /> Add issue</button></div><div className="discrepancy-callout"><ShieldCheck size={17} /><span>A discrepancy is a question to review—not proof of dishonesty or misconduct. A missing record is not proof that an event did not occur.</span></div><div className="discrepancy-list">{discrepancies.map((item) => <article className="discrepancy-card" key={item.id}><div className="discrepancy-card-top"><div><span className="issue-id">ISSUE #{String(item.id).slice(-5)}</span><h2>{item.title}</h2></div><span className={`review-status ${statusClass(item.status)}`}>{item.status}</span></div><p className="discrepancy-summary">{item.summary}</p><div className="discrepancy-question"><strong>Question to resolve</strong><span>{item.question || "Not specified"}</span></div><div className="discrepancy-sources"><div><strong>Supporting reference</strong><span>{documents.find((doc) => doc.id === item.supportingDocumentId)?.title || "No inventory item linked"}</span></div><div><strong>Conflicting reference</strong><span>{documents.find((doc) => doc.id === item.conflictingDocumentId)?.title || "No inventory item linked"}</span></div></div>{item.notes && <div className="discrepancy-notes"><strong>Review notes</strong><p>{item.notes}</p></div>}<div className="discrepancy-update"><label>Status<select value={item.status} onChange={(e) => { const nextStatus = e.target.value as DiscrepancyStatus; if (nextStatus === "Resolved with explanation" && !item.resolution.trim()) return; updateDiscrepancyStatus(item.id, nextStatus, item.resolution); }}>{["Open","Needs records","Under review","Partially resolved","Resolved with explanation","Unable to resolve"].map((status) => <option key={status}>{status}</option>)}</select></label><label>Resolution explanation <textarea value={item.resolution} onChange={(e) => updateDiscrepancyStatus(item.id, item.status === "Resolved with explanation" && !e.target.value.trim() ? "Under review" : item.status, e.target.value)} placeholder="Add an explanation before marking resolved; distinguish what is established from what remains uncertain." rows={2} /></label></div></article>)}</div>{discrepancies.length === 0 && <div className="empty-state"><CircleHelp size={22} /><strong>No discrepancy items yet</strong><span>Add an issue when two sources appear inconsistent or a question remains unanswered.</span></div>}</section>}

          {section === "Documents" && <section className="panel full-panel"><div className="page-heading compact"><div><div className="eyebrow">SOURCE LIBRARY</div><h1>Document inventory</h1><p>Catalogue records and track review status. This prototype does not upload document files.</p></div><button className="primary-button" onClick={() => setShowAddDocument(true)}><Plus size={17} /> Add document</button></div><div className="document-table"><div className="table-head"><span>DOCUMENT</span><span>TYPE</span><span>DATE</span><span>REVIEW STATUS</span></div>{documents.map((doc) => <div className="table-row" key={doc.id}><div className="table-document"><div className="file-icon"><FileText size={17} /></div><strong>{doc.title}</strong></div><span>{doc.type}</span><span>{doc.date}</span><span className={`review-status ${statusClass(doc.status)}`}>{doc.status}</span></div>)}</div><div className="document-actions"><button className="secondary-button" onClick={exportDemoData}><Upload size={16} /> Export demo data (.json)</button><span>Exports contain this browser's saved demo entries.</span></div></section>}

          {section === "People" && <section className="panel full-panel"><div className="page-heading compact"><div><div className="eyebrow">CASE PARTICIPANTS · RELATIONSHIP HISTORY</div><h1>People & relationships</h1><p>Track each person’s role in this case and the period it applies. A role is case-specific and may change over time.</p></div><button className="primary-button" onClick={() => setShowAddParticipant(true)}><Plus size={17} /> Add participant</button></div><div className="discrepancy-callout"><ShieldCheck size={17} /><span>Use fictional names only in this prototype. Record the source or basis for a role; do not treat an unverified label as an official finding.</span></div><div className="participant-grid">{participants.map((person) => <article className="participant-card" key={person.id}><div className="participant-card-heading"><div className="participant-avatar"><Users size={18} /></div><div><h2>{person.displayName}</h2><span>{person.role}</span></div></div><dl><div><dt>Relationship to child</dt><dd>{person.relationshipToChild || "Not specified"}</dd></div><div><dt>Role effective from</dt><dd>{person.effectiveFrom || "Unknown"}</dd></div><div><dt>Role effective to</dt><dd>{person.effectiveTo || "Current / not recorded"}</dd></div></dl>{person.sourceNote && <div className="participant-source"><strong>Source / basis note</strong><p>{person.sourceNote}</p></div>}</article>)}</div>{participants.length === 0 && <div className="empty-state"><Users size={22} /><strong>No participants added</strong><span>Add a synthetic participant to begin mapping case roles.</span></div>}<section className="panel relationship-panel"><div className="panel-heading"><div><h2>Relationship register</h2><p>Explicit links between case participants, with dates and source notes</p></div><button className="secondary-button" onClick={() => setShowAddRelationship(true)}><Plus size={15} /> Add relationship</button></div>{relationships.length ? <div className="relationship-list">{relationships.map((rel) => { const from = participants.find((person) => person.id === rel.fromParticipantId); const to = participants.find((person) => person.id === rel.toParticipantId); return <article className="relationship-row" key={rel.id}><div><strong>{from?.displayName || "Unknown participant"}</strong><span>{rel.relationshipType}</span><strong>{to?.displayName || "Unknown participant"}</strong></div><p>{rel.effectiveFrom || "Start date unknown"} — {rel.effectiveTo || "End date not recorded"}</p><small>{rel.sourceNote}</small></article>; })}</div> : <div className="empty-state"><Users size={22} /><strong>No relationships recorded</strong><span>Add a relationship and identify the source or basis.</span></div>}</section><p className="participant-footnote">Prototype limitation: participants and relationships are stored in this browser only. These are case-participant links, not a persistent cross-case person master index. Identity matching, case membership constraints, permissions, and durable role-change audit remain future work.</p></section>}

          {section === "Reference library" && <LegalReferenceLibrary />}
          {section === "Compliance rules" && <ComplianceRuleWorkbench key={caseWorkspace.caseId} caseId={caseWorkspace.caseId} timeline={timeline} documents={documents} />}

          {section !== "Overview" && section !== "Intake & screening records" && section !== "Family evidence" && section !== "Case workspace" && section !== "Timeline" && section !== "Documents" && section !== "Discrepancy register" && section !== "People" && section !== "Reference library" && section !== "Compliance rules" && <section className="panel planned-panel"><div className="planned-icon"><Settings2 size={24} /></div><div className="eyebrow">PLANNED MODULE</div><h1>{section}</h1><p>This module is mapped in the FamSide roadmap but has not been implemented yet. The first prototype is focused on the dashboard, timeline, and document inventory.</p><button className="secondary-button" onClick={() => setSection("Overview")}>Return to overview</button></section>}

          <footer className="app-footer"><span>FamSide · Independent open-source project</span><span><LockKeyhole size={13} /> Local browser demo storage · Not production-secure</span></footer>
        </div>
      </main>

      {notice && <div className="toast" role="status"><CheckCircle2 size={17} />{notice}<button aria-label="Dismiss notification" onClick={() => setNotice("")}><X size={15} /></button></div>}
      {showAddEvent && <AddEventModal onClose={() => setShowAddEvent(false)} onSave={addTimeline} documents={documents} />}
      {showAddDocument && <AddDocumentModal onClose={() => setShowAddDocument(false)} onSave={addDocument} />}
      {showAddDiscrepancy && <AddDiscrepancyModal onClose={() => setShowAddDiscrepancy(false)} onSave={(item) => { addDiscrepancy(item); setShowAddDiscrepancy(false); }} documents={documents} />}
      {showAddParticipant && <AddParticipantModal onClose={() => setShowAddParticipant(false)} onSave={addParticipant} />}
      {showAddRelationship && <AddRelationshipModal onClose={() => setShowAddRelationship(false)} onSave={addRelationship} participants={participants} />}
    </div>
  );
}

function TimelineList({ items, documents = [] }: { items: TimelineItem[]; documents?: DocumentItem[] }) {
  if (!items.length) return <div className="empty-state"><Search size={22} /><strong>No matching entries</strong><span>Try another search term.</span></div>;
  return <div className="timeline-list">{items.map((item) => <article className="timeline-item" key={item.id}><div className="timeline-rail"><span className="timeline-marker"><CircleDot size={13} /></span></div><div className="timeline-content"><div className="timeline-meta"><time>{new Date(item.date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</time><span className="timeline-category">{item.category}</span><span className={`status-badge ${statusClass(item.status)}`}>{item.status}</span></div><h3>{item.title}</h3><p>{item.detail}</p><div className="source-reference"><FileText size={13} /><span>{item.sourceDocumentId && documents.find((doc) => doc.id === item.sourceDocumentId) ? `Linked document: ${documents.find((doc) => doc.id === item.sourceDocumentId)!.title}` : item.source}</span>{item.sourceDocumentId && documents.some((doc) => doc.id === item.sourceDocumentId) && <span className="linked-source-badge">LINKED</span>}</div></div></article>)}</div>;
}

function DocumentRow({ doc }: { doc: DocumentItem }) {
  return <div className="document-row"><div className="file-icon"><FileText size={17} /></div><div className="document-row-copy"><strong>{doc.title}</strong><span>{doc.type} · {doc.date}</span></div><span className={`review-status ${statusClass(doc.status)}`}>{doc.status}</span></div>;
}

function AddEventModal({ onClose, onSave, documents }: { onClose: () => void; onSave: (item: Omit<TimelineItem, "id">) => void; documents: DocumentItem[] }) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState("Family report");
  const [status, setStatus] = useState<RecordStatus>("Family-reported");
  const [source, setSource] = useState("");
  const [sourceDocumentId, setSourceDocumentId] = useState("");
  const [detail, setDetail] = useState("");
  function submit(e: FormEvent) { e.preventDefault(); if (!title.trim() || (!sourceDocumentId && !source.trim())) return; const linkedDocument = documents.find((doc) => doc.id === Number(sourceDocumentId)); onSave({ title: title.trim(), date, category, status, source: source.trim() || (linkedDocument ? `${linkedDocument.title} · inventory record` : ""), sourceDocumentId: linkedDocument?.id ?? null, detail: detail.trim() }); }
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="event-modal-title"><div className="modal-heading"><div><div className="eyebrow">CASE CHRONOLOGY</div><h2 id="event-modal-title">Add timeline entry</h2></div><button className="icon-button" aria-label="Close modal" onClick={onClose}><X size={18} /></button></div><div className="modal-notice"><AlertCircle size={16} />Use synthetic information only. Include a source label, even if the source is a family note.</div><form onSubmit={submit}><label>Entry title<input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short, neutral description" /></label><div className="form-grid"><label>Date<input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label><label>Category<select value={category} onChange={(e) => setCategory(e.target.value)}><option>Family report</option><option>Agency record</option><option>Court</option><option>Placement</option><option>Education</option><option>Health</option><option>Service</option><option>Other</option></select></label></div><label>Record status<select value={status} onChange={(e) => setStatus(e.target.value as RecordStatus)}><option>Source states</option><option>Family-reported</option><option>Disputed</option><option>Unknown</option></select></label><label>Link an inventory document (optional)<select value={sourceDocumentId} onChange={(e) => setSourceDocumentId(e.target.value)}><option value="">No inventory link — use a source label below</option>{documents.map((doc) => <option key={doc.id} value={doc.id}>{doc.title} · {doc.type}</option>)}</select><span className="field-help">Linking a document creates a direct relationship to its inventory record. It does not verify the document contents.</span></label><label>Source label {sourceDocumentId ? "(optional when linked)" : ""}<input required={!sourceDocumentId} value={source} onChange={(e) => setSource(e.target.value)} placeholder="e.g. DEMO-005 · Synthetic family note" /></label><label>Details<textarea value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Describe what the source says; do not overstate conclusions." rows={3} /></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit"><Plus size={16} /> Save entry</button></div></form></section></div>;
}

function AddDiscrepancyModal({ onClose, onSave, documents }: { onClose: () => void; onSave: (item: Omit<DiscrepancyItem, "id" | "createdAt">) => void; documents: DocumentItem[] }) {
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [question, setQuestion] = useState("");
  const [status, setStatus] = useState<DiscrepancyStatus>("Open");
  const [supportingDocumentId, setSupportingDocumentId] = useState("");
  const [conflictingDocumentId, setConflictingDocumentId] = useState("");
  const [notes, setNotes] = useState("");
  const [resolution, setResolution] = useState("");
  function submit(e: FormEvent) { e.preventDefault(); if (!title.trim() || !summary.trim() || !question.trim()) return; if (status === "Resolved with explanation" && !resolution.trim()) return; onSave({ title: title.trim(), summary: summary.trim(), question: question.trim(), status, supportingDocumentId: supportingDocumentId ? Number(supportingDocumentId) : null, conflictingDocumentId: conflictingDocumentId ? Number(conflictingDocumentId) : null, notes: notes.trim(), resolution: resolution.trim() }); }
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="discrepancy-modal-title"><div className="modal-heading"><div><div className="eyebrow">SOURCE COMPARISON</div><h2 id="discrepancy-modal-title">Add discrepancy issue</h2></div><button className="icon-button" aria-label="Close modal" onClick={onClose}><X size={18} /></button></div><div className="modal-notice"><AlertCircle size={16} />Use synthetic information only. Describe the question neutrally; do not label a person or source dishonest.</div><form onSubmit={submit}><label>Neutral issue title<input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Is the date confirmed by the available records?" /></label><label>What appears inconsistent or unresolved?<textarea required value={summary} onChange={(e) => setSummary(e.target.value)} rows={3} placeholder="Describe what the sources say without assuming which is correct." /></label><label>Question to resolve<input required value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="What specific point needs clarification?" /></label><div className="form-grid"><label>Supporting reference<select value={supportingDocumentId} onChange={(e) => setSupportingDocumentId(e.target.value)}><option value="">No inventory link</option>{documents.map((doc) => <option key={doc.id} value={doc.id}>{doc.title}</option>)}</select></label><label>Conflicting reference<select value={conflictingDocumentId} onChange={(e) => setConflictingDocumentId(e.target.value)}><option value="">No inventory link</option>{documents.map((doc) => <option key={doc.id} value={doc.id}>{doc.title}</option>)}</select></label></div><label>Status<select value={status} onChange={(e) => setStatus(e.target.value as DiscrepancyStatus)}>{["Open","Needs records","Under review","Partially resolved","Resolved with explanation","Unable to resolve"].map((value) => <option key={value}>{value}</option>)}</select></label>{status === "Resolved with explanation" && <label>Resolution explanation<input required value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="What do the available sources establish?" /></label>}<label>Review notes<textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Records to request, follow-up questions, or limits of current review." /></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit"><Plus size={16} /> Save issue</button></div></form></section></div>;
}

function AddDocumentModal({ onClose, onSave }: { onClose: () => void; onSave: (item: Omit<DocumentItem, "id">) => void }) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState("Agency record");
  const [date, setDate] = useState(new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }));
  const [status, setStatus] = useState("Needs review");
  function submit(e: React.FormEvent) { e.preventDefault(); if (!title.trim()) return; onSave({ title: title.trim(), type, date, status }); }
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="document-modal-title"><div className="modal-heading"><div><div className="eyebrow">SOURCE LIBRARY</div><h2 id="document-modal-title">Catalogue a document</h2></div><button className="icon-button" aria-label="Close modal" onClick={onClose}><X size={18} /></button></div><div className="modal-notice"><AlertCircle size={16} />This adds an inventory entry only. It does not upload a file.</div><form onSubmit={submit}><label>Document title<input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Use a fictional or generic label" /></label><div className="form-grid"><label>Source type<select value={type} onChange={(e) => setType(e.target.value)}><option>Agency record</option><option>Court record</option><option>Family record</option><option>School record</option><option>Medical record</option><option>Email</option><option>Other</option></select></label><label>Date label<input value={date} onChange={(e) => setDate(e.target.value)} /></label></div><label>Review status<select value={status} onChange={(e) => setStatus(e.target.value)}><option>Needs review</option><option>Unverified</option><option>Reviewed</option><option>Follow-up needed</option></select></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit"><Plus size={16} /> Add to inventory</button></div></form></section></div>;
}

export default App;


function AddParticipantModal({ onClose, onSave }: { onClose: () => void; onSave: (item: Omit<CaseParticipant, "id">) => void }) {
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<ParticipantRole>("Other");
  const [relationshipToChild, setRelationshipToChild] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState("");
  const [effectiveTo, setEffectiveTo] = useState("");
  const [sourceNote, setSourceNote] = useState("");
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!displayName.trim() || !sourceNote.trim()) return;
    onSave({ displayName: displayName.trim(), role, relationshipToChild: relationshipToChild.trim(), effectiveFrom, effectiveTo, sourceNote: sourceNote.trim() });
  }
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="participant-modal-title"><div className="modal-heading"><div><div className="eyebrow">CASE PARTICIPANT</div><h2 id="participant-modal-title">Add person / role</h2></div><button className="icon-button" aria-label="Close modal" onClick={onClose}><X size={18} /></button></div><div className="modal-notice"><AlertCircle size={16} />Use synthetic information only. The role and relationship are recorded for this demo case, not as a verified agency determination.</div><form onSubmit={submit}><label>Display name or synthetic label<input required value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. DEMO PARENT D" /></label><div className="form-grid"><label>Role in this case<select value={role} onChange={(e) => setRole(e.target.value as ParticipantRole)}>{["Child","Parent","Caregiver","Caseworker","Attorney","GAL/CASA","Service provider","Relative","Other"].map((value) => <option key={value}>{value}</option>)}</select></label><label>Relationship to child<input value={relationshipToChild} onChange={(e) => setRelationshipToChild(e.target.value)} placeholder="e.g. maternal aunt" /></label></div><div className="form-grid"><label>Role effective from<input type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} /></label><label>Role effective to (optional)<input type="date" value={effectiveTo} onChange={(e) => setEffectiveTo(e.target.value)} /></label></div><label>Source / basis note<input required value={sourceNote} onChange={(e) => setSourceNote(e.target.value)} placeholder="e.g. Synthetic demo data; source not verified" /><span className="field-help">Explain where the role information comes from or explicitly say it is unverified.</span></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit"><Plus size={16} /> Save participant</button></div></form></section></div>;
}


function CaseWorkspaceView({ value, onSave, participantCount, eventCount, documentCount }: { value: CaseWorkspace; onSave: (value: CaseWorkspace) => void; participantCount: number; eventCount: number; documentCount: number }) {
  const [draft, setDraft] = useState<CaseWorkspace>(value);
  const [dirty, setDirty] = useState(false);
  function update<K extends keyof CaseWorkspace>(key: K, next: CaseWorkspace[K]) {
    setDraft(current => ({ ...current, [key]: next }));
    setDirty(true);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!draft.label.trim() || !draft.jurisdiction.trim() || !draft.sourceNote.trim()) return;
    onSave({ ...draft, label: draft.label.trim(), jurisdiction: draft.jurisdiction.trim(), county: draft.county.trim(), summary: draft.summary.trim(), sourceNote: draft.sourceNote.trim() });
    setDirty(false);
  }
  return <section className="panel full-panel"><div className="page-heading compact"><div><div className="eyebrow">CASE FOUNDATION · DEMO WORKSPACE</div><h1>Case workspace</h1><p>Maintain the organizing record that future people, events, placements, services, and documents will belong to.</p></div><span className="review-status under-review">CASE RECORD</span></div><div className="discrepancy-callout"><ShieldCheck size={17} /><span>Use synthetic information only. This prototype does not create a secure case file, verify jurisdiction, or connect records to an agency system.</span></div><div className="case-summary-grid"><div className="case-summary-tile"><span>Participants</span><strong>{participantCount}</strong></div><div className="case-summary-tile"><span>Timeline entries</span><strong>{eventCount}</strong></div><div className="case-summary-tile"><span>Document inventory</span><strong>{documentCount}</strong></div></div><form className="case-form" onSubmit={submit}><div className="case-form-heading"><h2>Case details</h2><span>Stable local identifier · required fields marked by form controls</span></div><label>Case ID<input value={draft.caseId} readOnly aria-describedby="case-id-help" /><span id="case-id-help" className="field-help">Generated demo identifier. It is not a DCYF/FamLink case number and cannot be edited here.</span></label><label>Workspace label<input required value={draft.label} onChange={e => update("label", e.target.value)} placeholder="Synthetic case label" /></label><div className="form-grid"><label>Jurisdiction<input required value={draft.jurisdiction} onChange={e => update("jurisdiction", e.target.value)} placeholder="e.g. Washington" /></label><label>County / court location<input value={draft.county} onChange={e => update("county", e.target.value)} placeholder="Use a fictional label in demo mode" /></label></div><div className="form-grid"><label>Workspace status<select value={draft.status} onChange={e => update("status", e.target.value as CaseStatus)}>{["Planning","Active","On hold","Closed","Unknown"].map(v => <option key={v}>{v}</option>)}</select></label><label>Case opened / start date<input type="date" value={draft.openedDate} onChange={e => update("openedDate", e.target.value)} /></label></div><label>Next review date (optional)<input type="date" value={draft.reviewDate} onChange={e => update("reviewDate", e.target.value)} /><span className="field-help">A planning reminder only; this does not calculate court deadlines.</span></label><label>Workspace summary<textarea rows={3} value={draft.summary} onChange={e => update("summary", e.target.value)} placeholder="Neutral summary of the workspace purpose" /></label><label>Source / basis note<input required value={draft.sourceNote} onChange={e => update("sourceNote", e.target.value)} placeholder="Identify demo status or the basis for case metadata" /><span className="field-help">Keep the source/basis explicit. Do not enter real case numbers, names, or confidential facts in this prototype.</span></label><div className="case-form-footer"><span>{dirty ? "Unsaved changes" : "No unsaved changes"}</span><button type="submit" className="primary-button"><CheckCircle2 size={16} /> Save case details</button></div></form><p className="participant-footnote">Current limitation: this is one local demo workspace. The case ID is a local FamSide identifier only; participant, event, document, and discrepancy records are not yet enforced through case foreign keys. Production use needs multi-case isolation, validation, permissions, durable audit history, and secure storage.</p></section>;
}


function AddRelationshipModal({ onClose, onSave, participants }: { onClose: () => void; onSave: (item: Omit<PersonRelationship, "id">) => void; participants: CaseParticipant[] }) {
  const [fromParticipantId, setFromParticipantId] = useState(participants[0] ? String(participants[0].id) : "");
  const [toParticipantId, setToParticipantId] = useState(participants[1] ? String(participants[1].id) : "");
  const [relationshipType, setRelationshipType] = useState("Related to");
  const [effectiveFrom, setEffectiveFrom] = useState("");
  const [effectiveTo, setEffectiveTo] = useState("");
  const [sourceNote, setSourceNote] = useState("");
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!fromParticipantId || !toParticipantId || fromParticipantId === toParticipantId || !sourceNote.trim()) return;
    onSave({ fromParticipantId: Number(fromParticipantId), toParticipantId: Number(toParticipantId), relationshipType: relationshipType.trim(), effectiveFrom, effectiveTo, sourceNote: sourceNote.trim() });
  }
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="relationship-modal-title"><div className="modal-heading"><div><div className="eyebrow">PEOPLE & RELATIONSHIPS</div><h2 id="relationship-modal-title">Add relationship</h2></div><button className="icon-button" aria-label="Close modal" onClick={onClose}><X size={18} /></button></div><div className="modal-notice"><AlertCircle size={16} />Use synthetic data. A relationship is recorded as reported/documented, not automatically verified.</div>{participants.length < 2 ? <div className="empty-state"><Users size={22} /><strong>At least two participants are required</strong><span>Add another participant before creating a relationship.</span><button type="button" className="secondary-button" onClick={onClose}>Close</button></div> : <form onSubmit={submit}><label>From participant<select value={fromParticipantId} onChange={(e) => setFromParticipantId(e.target.value)}>{participants.map((person) => <option key={person.id} value={person.id}>{person.displayName} · {person.role}</option>)}</select></label><label>Relationship type<input required value={relationshipType} onChange={(e) => setRelationshipType(e.target.value)} placeholder="e.g. sibling of, caregiver for, assigned worker to" /></label><label>To participant<select value={toParticipantId} onChange={(e) => setToParticipantId(e.target.value)}>{participants.map((person) => <option key={person.id} value={person.id}>{person.displayName} · {person.role}</option>)}</select></label><div className="form-grid"><label>Effective from<input type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} /></label><label>Effective to<input type="date" value={effectiveTo} onChange={(e) => setEffectiveTo(e.target.value)} /></label></div><label>Source / basis note<input required value={sourceNote} onChange={(e) => setSourceNote(e.target.value)} placeholder="e.g. Synthetic demo relationship; not verified" /></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit"><Plus size={16} /> Save relationship</button></div></form>}</section></div>;
}
