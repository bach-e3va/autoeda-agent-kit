# Task Planning, Intent Triage & Dynamic Prioritization

> Load this reference when interpreting ambiguous requests, decomposing multi-domain engineering goals, prioritizing competing work, or progressing safely with partial data.

## 1. Request Archetypes (12 Intents)

Identify the exact archetype before planning so localized requests never trigger heavyweight whole-project ceremonies:

| Archetype | Expected Agent Action | Avoid |
|---|---|---|
| **1. New project from scratch** | Load `autoeda-requirements`; capture `system_definition`, key constraints, and initial `REQ-*` incrementally. | Jumping to BOM/CAD before scope and core bounds exist. |
| **2. Continue existing project** | Run compact D1 recovery (`project-continuity.md`); resume the highest-priority unblocked work. | Asking the engineer to re-explain persisted specs or restarting from step 1. |
| **3. Design a subsystem** | Read linked `REQ-*`, neighboring blocks/rails, and domain constraints; design & validate only the subsystem. | Re-auditing unrelated subsystems without dependency link. |
| **4. Select / replace component** | Check constraints & `get_supplier_snapshot`; compare candidates; run `analyze_impact({ kind: "replacement", ... })`. | Swapping `seleccionado` parts without checking ratings, package, or pin impact. |
| **5. Resolve validation error** | Read `get_validation_report` / domain `get_*`; trace root cause; fix within scope & re-validate affected module. | Blindly retrying writes or running full-project validation after every tiny read. |
| **6. Compare alternatives** | Gather facts (`get_supplier_snapshot`, datasheets, `analyze_impact`); present structured trade-off matrix. | Creating persistent entities or proposals when only comparison was asked. |
| **7. Audit a module** | Use `autoeda-review` posture: inspect `FRESH` snapshots + semantic checks; report findings / comments. | Modifying design entities without explicit authorization. |
| **8. Simple information query** | Answer directly using 1–2 targeted reads (`get_entities`, `get_bom`, `get_power_budget`, etc.). | Triggering `validate_project` or loading unrelated skills. |
| **9. Analyze change impact** | Run `analyze_impact({ kind: "cascade" | "replacement", ... })` and `list_relations({ entityId })`. | Applying speculative edits before presenting cascade effects. |
| **10. Generate documentation** | Check snapshot readiness (`check_fsd_readiness` / `get_validation_report`), then call `render_document`. | Claiming metadata-only `overview` represents full validation. |
| **11. Prepare engineering review** | Reconcile stale/missing checks, inspect open proposals/tasks/suspect links, summarize blockers & readiness. | Auto-approving baselines, proposals, or verification statuses. |
| **12. Execute agreed modification** | Verify target IDs/versions, apply coherent batch via `create_proposal` or `mutate_project` (`edit`), verify affected module. | Expanding scope into unrequested refactors or extra modules. |

---

## 2. Dynamic Prioritization Order

When multiple valid engineering tasks compete, order work using these 8 criteria (highest weight first):

1. **Real technical blockers:** Issues preventing downstream design, export, or safe operation (e.g., missing primary voltage rail, unverified MCU pinout, conflicting voltage domains).
2. **Cross-domain dependencies:** Upstream definitions needed by multiple modules (e.g., `system_definition` modes, `architecture` blocks/interfaces, `power_rail` definitions).
3. **Electrical & functional risks:** Safety/isolation violations, thermal runaway (`regulator_tj_c`), AMR exceedance, or high **AIAG-VDA Action Priority (`H`)** `risk` items (`rpn` informative only).
4. **Mandatory requirements:** `Alta`-priority, regulatory, safety, or binding `PIN-015` / `MFG-REQ-*` constraints.
5. **Pending human decisions:** Surface blocking `openQuestions` and pending proposals early so humans are not the late bottleneck, while continuing unblocked branches.
6. **Manufacturing, cost & availability impact:** Single-source `nrnd`/`eol` parts, package mismatches, MOQ/feeder-fee surprises.
7. **Project progress value:** Completing critical-path traceability or unlocking blocked verification.
8. **Execution cost:** Prefer low-token, localized read/compute steps that resolve uncertainty quickly before expensive external searches or global runs.

---

## 3. Information Triage & Working with Incomplete Data

Classify every missing piece of information before asking the engineer or stalling progress:

| Category | Meaning | Action |
|---|---|---|
| **Essential (Blocking)** | Cannot choose safe topology, voltage, interface, or safety boundary without it. | Ask concise targeted question; record in `system_definition.openQuestions` (`blocking: true`) if persisting. |
| **Useful (Non-blocking)** | Affects optimization (e.g., exact enclosure dimensions, secondary telemetry format). | Proceed using an explicit, conservative assumption (`provenance.kind: "assumption"`) and flag it clearly. |
| **Optional / Premature** | Belongs to a later refinement (e.g., silkscreen naming, final test fixture details during early architecture). | Defer cleanly; do not burden the engineer with premature questions. |

- **Localized blockers never freeze independent work:** If an RF transceiver or sensor choice is blocked awaiting stakeholder input, continue modeling the verified power tree, core MCU architecture, or unrelated interfaces—marking the blocked branch explicitly as pending.
- **Never present partial/assumed outputs as validated:** State explicitly which bounds are provisional assumptions and which engine checks remain `MISSING`, `STALE`, or `notEvaluableChecks`.
