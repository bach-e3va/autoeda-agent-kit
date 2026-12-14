# Representative Workflow Examples

> Load this reference when you want concrete examples of how `autoeda-workflow` handles common engineering scenarios without over-engineering or violating governance.

## Scenario 1: Greenfield Project ("Design a 24 V industrial sensor node")
- **Triage:** Multi-domain greenfield -> load `autoeda-requirements` (plus `industrial-24v-plc.md` domain pack on demand, without injecting pack rules unconfirmed).
- **Execution:** Call `get_workspace_info()`, clarify essential unknowns (bus protocol, isolated vs non-isolated, environmental temp, batch size `MFG-REQ-*`), persist `system_definition` + initial `REQ-*` via `create_proposal` (or `mutate_project` if `edit`), then transition to `autoeda-architecture`.

## Scenario 2: Resuming a Partially Developed Project
- **Triage:** Continuation -> avoid re-interviewing the engineer.
- **Execution:** `get_workspace_info({ projectId })` -> `get_tasks({ projectId, compact: true })` -> `get_proposals({ projectId, status: "pending" })` -> `get_validation_report({ projectId })` -> `get_requirements_context({ projectId, sections: ["fsd"] })`. Summarize current baseline, pending proposals, stale modules, and resume the highest-priority unblocked branch.

## Scenario 3: Component Substitution ("Replace U2 LDO with a buck regulator")
- **Triage:** Bounded cross-domain impact (`components`, `power`, `pinout`, `bom`).
- **Execution:** Inspect existing `U2` via `get_entities` + `get_power_budget` -> check candidate ratings/provenance -> run `analyze_impact({ kind: "replacement", projectId, currentComponentId, candidateComponentId })` -> check `bomDeltaUsd`, thermal margin (`PWR-*`), and pin/package compatibility -> submit coherent `create_proposal` (or present trade-offs first if cost/architecture changes materially).

## Scenario 4: Electrical Validation Error ("Fix PWR-014 / ARC-015")
- **Triage:** Targeted error resolution.
- **Execution:** Read `get_validation_report({ projectId, module })` -> inspect cited entities via `get_entities({ entityIds })` -> diagnose root cause (e.g., missing pull-up or `Vin_min` headroom) -> apply/propose targeted fix -> recompute **only** that module (`compute_context` / `validate_project({ module })`) to confirm resolution.

## Scenario 5: Touching an Approved Decision or Baseline
- **Triage:** Governance boundary check.
- **Execution:** Detect `requirement.state === "Aprobado"`, approved FSD baseline, or approved `pin_matrix_revisions`. Do **not** silently overwrite or force `Aprobado`/`human_verified`. Run `analyze_impact`, explain the conflict against the approved baseline, ask the engineer to confirm the change, and submit via `create_proposal` for human re-approval.

## Scenario 6: Simple Query ("What is the current BOM cost for 10 boards?")
- **Triage:** Localized read-only query.
- **Execution:** Call `get_bom({ projectId, boards: 10 })` (or `compute_context({ projectId, module: "bom", boards: 10 })` only if `MISSING`/`STALE`). Answer directly with `accessStatus` / unknown-stock caveats. Do **not** load `autoeda-requirements`, run `validate_project`, or propose changes.

## Scenario 7: Cross-Agent / Cross-Session Handoff
- **Triage:** Continuity without chat history.
- **Execution:** Recover state strictly from AutoEDA D1 (`get_workspace_info`, `get_tasks`, `get_proposals`, `list_comments`, `get_validation_report`). When finishing a turn with unresolved work, leave concise technical rationale in `add_comment` / `create_proposal.description` and suggest bounded follow-up tasks via `manage_task({ action: "suggest", ... })`.

## Scenario 8: Incomplete Information ("User hasn't chosen connector or enclosure yet")
- **Triage:** Information triage (essential vs non-blocking).
- **Execution:** Do not stall core MCU/power design. Record non-blocking unknowns as explicit `assumptions` / `openQuestions` (`blocking: false` if not blocking current scope) and label derived margins as provisional until confirmed.

## Scenario 9: Costly Operation Choice
- **Triage:** Efficiency optimization.
- **Execution:** Instead of fetching all entities (`compact: false`) + calling `refresh_supplier_parts` + running global `validate_project({ force: true })`: call `get_entities({ entityIds: [...] })`, read `get_supplier_snapshot`, check existing `FRESH` validation via `get_validation_report`, and only refresh/compute what is actually missing or stale.

## Scenario 10: Inconclusive Validation (`STALE`, `notEvaluableChecks`, `budget_exhausted`)
- **Triage:** Epistemic honesty.
- **Execution:** Report the exact engine verdict (`STALE`, `data_required`, `notEvaluableChecks > 0`, `solver.termination: "budget_exhausted"`, or `render_document` overview `not_evaluated`). Never declare the design "validated" or "impossible"; list the exact missing inputs or compute steps required to close the check.

## Scenario 11: Audit Request ("Audit the architecture and power budget")
- **Triage:** Read-only review (`autoeda-review` posture).
- **Execution:** Read `get_validation_report`, `get_architecture_overview`, `get_power_budget`, and `list_relations({ onlySuspect: true })`. Present classified **Blocker / Warning / Observation** findings. Do **not** call `mutate_project` or `create_proposal` unless the user explicitly asks you to create proposals/comments/tasks.

## Scenario 12: Localized Subsystem Blocker
- **Triage:** Parallel unblocked progress.
- **Execution:** Suppose the analog front-end sensor is awaiting stakeholder confirmation (`openQuestions` with `blocking: true` for AFE). Document the AFE blocker clearly, avoid guessing the sensor, and proceed with unblocked work (e.g., primary power input protection, MCU decoupling/programming header, or digital communications architecture) if requested.
