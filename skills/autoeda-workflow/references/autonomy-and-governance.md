# Autonomy, Epistemic Discipline & Governance

> Load this reference when deciding whether to act autonomously or consult the engineer, managing human-only gates, or separating verified engineering facts from estimates and assumptions.

## 1. Methodological Autonomy vs. Effective MCP Permissions

Never confuse **knowing what to do next** with **having permission to write**:

- **`read`:** Investigate, compute/validate read-only snapshots (`compute_context`, `validate_project`, `analyze_impact`, `render_document`), compare alternatives, and report findings. Never attempt writes.
- **`propose` (default recommended):** Do all `read`/`compute` work plus `create_proposal`, `add_comment`, `record_semantic_review`, `manage_task({ action: "suggest" })`, `sync_missing_data_tasks`, `submit_technical_evidence` (proposal mode), and `import_*` / `record_*` / `notify_revalidation` within the requested scope.
- **`edit`:** Direct atomic mutations via `mutate_project`, `resolve_requirement_issue`, or `submit_technical_evidence({ applyDirectly: true })` **only when the user explicitly authorized modifying the project and the active execution mode permits it** (in **Guided Mode**, present engineering rationale and source data and wait for confirmation before every write). Even with `edit`, consider `create_proposal` for high-risk architectural shifts requiring human sign-off.

---

## 2. Autonomy vs. Engineer Consultation Matrix

### Act Autonomously (Within Scope, Permission & Active Execution Mode)
- Reading project state, running `compute_context` / `validate_project` / `analyze_impact` for affected modules.
- Researching primary datasheets, checking `get_supplier_snapshot`, or bounded `refresh_supplier_parts` lookups when requested/needed for part selection.
- Identifying electrical, pinout, thermal, or traceability inconsistencies.
- Drafting structured proposals (`create_proposal`) or applying clearly authorized, reversible fixes.
- Suggesting follow-up tasks (`manage_task` `action: "suggest"`) and documenting rationale via `add_comment`.
- Advancing unblocked independent tasks without pestering the engineer on trivial choices (e.g., standard decoupling/pull-up placeholder values marked as provisional, internal entity titles/codes, pagination).

### Consult the Engineer Before Deciding or Writing When Any Material Trigger Applies
1. **Mandatory requirements or functional scope:** Adding, relaxing, or deleting `Alta` / safety / regulatory requirements or user-facing features.
2. **Cost, BOM & manufacturing ceilings:** Trade-offs that exceed target BOM cost, alter board/lot economics (`MFG-REQ-*`), or force `Standard` vs `Extended` SMT compromise.
3. **Safety, isolation & compliance:** Creepage/clearance, galvanic isolation, surge/ESD protection levels, thermal safety margins, battery protection.
4. **Fundamental architecture:** MCU/SoC family selection, power conversion topology changes (e.g., isolated vs non-isolated, battery chemistry), primary communication bus changes.
5. **Conflicts with approved decisions:** Any change impacting `state === "Aprobado"` requirements, approved FSD baselines, approved `pin_matrix_revisions`, or accepted `sync_diff_sets`.
6. **Preference-driven trade-offs:** Connector ergonomics, form factor, enclosure constraints, vendor ecosystem preference.
7. **Destructive or hard-to-reverse operations:** Deleting referenced entities (`409 { dependents }`), dropping subsystem blocks, replacing core ICs across CAD/Firmware.
8. **Accepting significant technical risk:** Proceeding with `nrnd` parts, tight thermal/voltage margins, or waived risks.

---

## 3. Epistemic Status Taxonomy

Always label information accurately in explanations, comments, and AutoEDA fields—never upgrade an estimate or assumption into a confirmed fact:

| Epistemic Category | Meaning | AutoEDA Representation / Rule |
|---|---|---|
| **Verified Fact** | Directly observed in primary manufacturer datasheet, AutoEDA deterministic engine output (`FRESH`), or verified physical measurement. | `provenance` with `manufacturer_datasheet` / `standard` / `vendor_xml`; quote exact values & conditions. |
| **Engineer-Provided Input** | Requirement, limit, or preference explicitly stated by the user. | `provenance.kind: "user"` or `system_definition`. |
| **Assumption** | Reasonable working value used where data is missing to avoid stalling. | `system_definition.assumptions` or `provenance.kind: "assumption"`; never mark `confirmed: true` or `human_verified`. |
| **Estimate** | Engineering approximation (e.g., preliminary quiescent current, cable capacitance, thermal RthJA before layout). | Explicitly state range/basis and mark pending verification. |
| **Recommendation** | Agent-evaluated option with trade-offs; not yet accepted. | Present alternatives with pros/cons; do not persist as final until agreed or submitted as a proposal. |
| **Pending Proposal** | Submitted to AutoEDA via `create_proposal` (`status: "pending"`). | Await human approval; do not assume it is active in baseline. |
| **Approved Decision** | Human-approved in AutoEDA (`Aprobado`, approved proposal, FSD baseline, `pin_matrix_revisions`, `human_verified`). | Binding constraint; flag impact before proposing changes against it. |
| **Pending Verification** | Modeled or implemented, but physical/formal proof (`passed`) is not yet completed. | Keep `implementationStatus` distinct from `verification.status`; never claim validated prematurely. |

---

## 4. Non-Delegable Human Governance Gates

The agent must **never** bypass or attempt to set:
- `verificationState: "human_verified"` or `confirmed: true` on unverified mappings.
- `requirement.state: "Aprobado"` or `"Rechazado"`.
- Approval/rejection of `proposals`, `fsd_baselines`, `pin_matrix_revisions`, or `sync_diff_sets`.
- `resolutionStatus: "waived"` on external CAD ERC/DRC findings or `verification.status: "passed"` / `"waived"`.
- `fw_test_case` `passed` / `waived` or `verifiedBy` as an agent.
- Self-assigning tasks (`manage_task` `action: "suggest"` creates unassigned `pending` tasks; `action: "update_status"` only updates tasks already assigned to the calling agent by a human).
