import { useMemo, useState } from "react";
import { BookOpen, ExternalLink, Search, ShieldCheck, Scale, FileText, AlertCircle } from "lucide-react";

type AuthorityKind = "Statute" | "Regulation" | "Agency policy" | "Training reference";
type Authority = {
  id: string; title: string; kind: AuthorityKind; issuer: string; topic: string;
  summary: string; url: string; checked: string; implementation: string;
};

const authorities: Authority[] = [
  { id: "RCW-13.34", title: "Chapter 13.34 RCW — Dependency and termination", kind: "Statute", issuer: "Washington Legislature", topic: "Dependency / court procedure", summary: "Chapter-level index for dependency proceedings, hearings, notice, placement, services, review, and permanency. Select the specific section and applicable version before applying a rule.", url: "https://app.leg.wa.gov/rcw/default.aspx?cite=13.34", checked: "2026-12-10", implementation: "Catalogued; section-level rule mapping pending" },
  { id: "RCW-74.13", title: "Chapter 74.13 RCW — Child welfare services", kind: "Statute", issuer: "Washington Legislature", topic: "Child welfare services", summary: "Statutory framework for child welfare services. Specific duties must be mapped to individual sections and effective dates.", url: "https://app.leg.wa.gov/rcw/default.aspx?cite=74.13", checked: "2026-12-10", implementation: "Catalogued; section-level rule mapping pending" },
  { id: "RCW-26.44", title: "Chapter 26.44 RCW — Abuse of children", kind: "Statute", issuer: "Washington Legislature", topic: "Intake / CPS", summary: "Statutory framework concerning reports and investigation of child abuse or neglect. Do not infer a violation from a case record alone.", url: "https://app.leg.wa.gov/rcw/default.aspx?cite=26.44", checked: "2026-12-10", implementation: "Catalogued; section-level rule mapping pending" },
  { id: "RCW-13.38", title: "Chapter 13.38 RCW — Indian Child Welfare Act", kind: "Statute", issuer: "Washington Legislature", topic: "ICWA / tribal inquiry", summary: "Washington Indian child welfare provisions. Application depends on facts, statutory definitions, and the relevant procedural stage.", url: "https://app.leg.wa.gov/rcw/default.aspx?cite=13.38", checked: "2026-12-10", implementation: "Catalogued; section-level rule mapping pending" },
  { id: "WAC-110-30", title: "Chapter 110-30 WAC — Child Protective Services", kind: "Regulation", issuer: "Washington Legislature / DCYF", topic: "Intake / CPS / notice", summary: "Regulations addressing CPS, including reports, response, placement circumstances, and notification. The exact section and effective version must be checked for each rule.", url: "https://app.leg.wa.gov/wac/default.aspx?cite=110-30", checked: "2026-12-10", implementation: "Catalogued; section-level rule mapping pending" },
  { id: "WAC-110-50", title: "Chapter 110-50 WAC — Child welfare services", kind: "Regulation", issuer: "Washington Legislature / DCYF", topic: "Child welfare services", summary: "Regulations relating to child welfare services. Applicability depends on the specific program and event date.", url: "https://app.leg.wa.gov/wac/default.aspx?cite=110-50", checked: "2026-12-10", implementation: "Catalogued; section-level rule mapping pending" },
  { id: "WAC-110-110", title: "Chapter 110-110 WAC — Indian child welfare services", kind: "Regulation", issuer: "Washington Legislature / DCYF", topic: "ICWA / tribal inquiry", summary: "Rules concerning Indian child welfare services. A rule engine must account for tribal status/inquiry facts and procedural timing without assuming either.", url: "https://app.leg.wa.gov/wac/default.aspx?cite=110-110", checked: "2026-12-10", implementation: "Catalogued; section-level rule mapping pending" },
  { id: "DCYF-2200", title: "Policy 2200 — Intake Process and Response", kind: "Agency policy", issuer: "Washington DCYF", topic: "Intake / screening", summary: "Published agency policy describing intake process and response. Agency policy is tracked separately from statutes and regulations; applicability and version must be confirmed.", url: "https://dcyf.wa.gov/child-welfare-division-policies-and-procedures/2200-intake-process-and-response", checked: "2026-12-10", implementation: "Catalogued; policy paragraph mapping pending" },
  { id: "DCYF-2331", title: "Policy 2331 — Child Protective Services", kind: "Agency policy", issuer: "Washington DCYF", topic: "CPS investigation / FAR", summary: "Published agency policy addressing investigations and Family Assessment Response. The current page lists an effective date of June 5, 2026; review historical versions for earlier events.", url: "https://www.dcyf.wa.gov/child-welfare-division-policies-and-procedures/2331-child-protective-services", checked: "2026-12-10", implementation: "Catalogued; policy paragraph mapping pending" },
  { id: "DCYF-INDEX", title: "DCYF Policies, Laws, and Rules index", kind: "Agency policy", issuer: "Washington DCYF", topic: "Source discovery / version control", summary: "Official index for current and archived policies and procedures. DCYF notes that policy and procedure materials are being restructured; a missing webpage is not proof a policy never existed.", url: "https://dcyf.wa.gov/practice/policy-laws-rules", checked: "2026-12-10", implementation: "Source index" },
  { id: "FAMLINK-SEARCH-TRAINING", title: "FamLink Search training guide (2017)", kind: "Training reference", issuer: "Children’s Administration Technology Services", topic: "Search / record discovery", summary: "Uploaded training material describes search categories and filters, including date-restricted results, participant view, and wildcard searching. It is workflow context—not law and not proof of current FamLink behavior.", url: "", checked: "2026-12-10", implementation: "Training source reviewed; not a legal rule" },
  { id: "FAMLINK-SDM-RA", title: "FamLink SDM Risk Assessment Quick Help Guide (2013)", kind: "Training reference", issuer: "Washington Children’s Administration", topic: "SDM risk assessment", summary: "Uploaded guide describes an SDM risk-assessment workflow and its questions. The guide is dated 2013 and must not be treated as current policy or law without verification.", url: "", checked: "2026-12-10", implementation: "Training source reviewed; not a legal rule" },
  { id: "FAMLINK-SDM-ITEMS", title: "SDM Item Definitions", kind: "Training reference", issuer: "Source document supplied by user", topic: "SDM assessment criteria", summary: "Uploaded definitions explain assessment items. They can inform a workflow map but cannot independently establish legal duties, correct scoring in a particular case, or a violation.", url: "", checked: "2026-12-10", implementation: "Training source reviewed; not a legal rule" },
  { id: "FAMLINK-SERVICES", title: "FamLink Service Referral Resources and Services", kind: "Training reference", issuer: "Source document supplied by user", topic: "Service referrals", summary: "Uploaded list of service referral categories and examples. It is a reference list, not a complete statement of legal entitlement or reasonable-efforts requirements.", url: "", checked: "2026-12-10", implementation: "Training source reviewed; not a legal rule" },
];

const kinds: ("All sources" | AuthorityKind)[] = ["All sources", "Statute", "Regulation", "Agency policy", "Training reference"];

export default function LegalReferenceLibrary() {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<(typeof kinds)[number]>("All sources");
  const [topic, setTopic] = useState("All topics");
  const topics = useMemo(() => ["All topics", ...Array.from(new Set(authorities.map(a => a.topic))).sort()], []);
  const filtered = useMemo(() => authorities.filter(a =>
    (kind === "All sources" || a.kind === kind) &&
    (topic === "All topics" || a.topic === topic) &&
    [a.id, a.title, a.issuer, a.topic, a.summary, a.implementation].join(" ").toLowerCase().includes(query.toLowerCase())
  ), [query, kind, topic]);

  return <section className="panel full-panel legal-library">
    <div className="page-heading compact"><div><div className="eyebrow">WASHINGTON · AUTHORITIES & VERSION TRACKING</div><h1>Laws & policy library</h1><p>A structured authority catalog for later rule-based compliance review.</p></div><span className="review-status under-review"><Scale size={13} /> RULE ENGINE IN DEVELOPMENT</span></div>
    <div className="discrepancy-callout"><ShieldCheck size={17} /><span>Legal authorities, agency policy, and training documents are classified separately. A source listing is not itself a finding that a law was violated.</span></div>
    <div className="legal-library-controls">
      <label className="search-box"><Search size={17} /><input aria-label="Search legal references" placeholder="Search title, topic, source, or summary…" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <label>Source type<select value={kind} onChange={e => setKind(e.target.value as (typeof kinds)[number])}>{kinds.map(k => <option key={k}>{k}</option>)}</select></label>
      <label>Topic<select value={topic} onChange={e => setTopic(e.target.value)}>{topics.map(t => <option key={t}>{t}</option>)}</select></label>
    </div>
    <div className="legal-library-summary"><strong>{filtered.length} sources</strong><span>Initial catalog · last checked December 10, 2026</span></div>
    <div className="legal-authority-list">{filtered.map(a => <article className="legal-authority-card" key={a.id}>
      <div className="legal-authority-icon">{a.kind === "Statute" || a.kind === "Regulation" ? <Scale size={18} /> : a.kind === "Agency policy" ? <ShieldCheck size={18} /> : <FileText size={18} />}</div>
      <div className="legal-authority-body"><div className="legal-authority-meta"><span className={`authority-kind ${a.kind.toLowerCase().replace(/ /g, "-")}`}>{a.kind}</span><span>{a.topic}</span><span>ID: {a.id}</span></div><h2>{a.title}</h2><p>{a.summary}</p><div className="legal-authority-footer"><span><strong>Issuer:</strong> {a.issuer}</span><span><strong>Checked:</strong> {a.checked}</span></div><div className="legal-authority-status"><AlertCircle size={14} />{a.implementation}</div></div>
      {a.url ? <a className="authority-link" href={a.url} target="_blank" rel="noreferrer">Official source <ExternalLink size={14} /></a> : <span className="authority-link disabled-link">Uploaded source</span>}
    </article>)}</div>
    <div className="legal-engine-next"><h2>How compliance detection will work</h2><ol><li>Identify a specific provision and its effective version for the event date.</li><li>Translate the provision into explicit elements, conditions, exceptions, and required time limits.</li><li>Match each element to dated evidence and source locations, including evidence against a concern.</li><li>Return a review flag with the rule, evidence, counterevidence, missing information, and confidence limits.</li></ol><p><strong>Current status:</strong> This release catalogs authorities; automated legal-rule matching is not yet active. No legal violation is automatically declared.</p></div>
  </section>;
}
