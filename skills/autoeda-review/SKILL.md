---
name: autoeda-review
description: >-
  Conduct independent engineering gate reviews across AutoEDA modules: combine
  deterministic checks (REQ-Q*, ARC-*, PWR-*) with cross-module semantic audits,
  classified findings, comments, and task suggestions without self-approving.
license: MIT
compatibility: AutoEDA MCP >= 3.0.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "3.0.0"
---

# AutoEDA Independent Review & Gates

Perform structured, independent design reviews and pre-baseline gate checks using `toolset=review` (read/compute/comment/task-suggest only, without `mutate_project` or `create_proposal`) and `autoeda-mcp`.

## 1. Reuse Existing Materialized Results First

1. Check existing materialized reports first via `get_validation_report({ projectId })` and `get_validation_report({ projectId, section: "missing_data" })`.
2. Run `validate_project({ projectId })` (or `module: "cross_module"` / specific module) **only** when `MISSING`, `STALE`, or coverage is incomplete. Do not re-run individual module validations when a current global `FRESH` report already covers them. Paginate findings cleanly with `limit`/`offset` whenever `hasMore` is true.
3. Read domain contexts (`get_requirements_context`, `get_architecture_overview`, `get_power_budget`, `get_bom`, `get_pinout_context`, `get_cad_context`, `get_firmware_context`, `get_supplier_snapshot`, `get_sync_status`) and compute only missing/stale views (`compute_context`, `check_fsd_readiness`, `compute_pinout`, `analyze_impact`, `render_document`).
4. Inspect open discussions and work via `get_entities` (`component`, `risk`), `list_relations` (`onlySuspect: true`), `get_proposals`, `list_comments`, and `get_tasks`.

## 2. Two-Layer Gate Model

1. **Layer A — Deterministic Backend Checks (Facts):**
   - Global & cross-module (`XMOD-001..XMOD-016`, `XMOD-PIN-BOM`, `RSK-001..RSK-004`, `suspectRelations`, `stalePinsSummary`, `missingDataRequests`, `notEvaluableChecks`, `coreHardwareCoverageRatio`, `moduleCoverageRatio`) via `get_validation_report` / `validate_project`
   - `REQ-Q001..REQ-Q019` via `check_fsd_readiness`
   - `ARC-001..ARC-016` via `get_architecture_overview`
   - `PWR-001..PWR-024` via `get_power_budget` and `BOM-001..BOM-005` + `BOM-LIBTYPE-UNKNOWN` + `BOM-MODE-COMPAT` via `get_bom`
   - `COMP-001..COMP-007`, `COMP-PKG-MISMATCH`, `COMP-RATINGS`, `COMP-PROVENANCE` via `validate_project({ module: "components" })`
   - `PIN-001..PIN-026` (`pin-rules-2.3.0`) via `compute_pinout({ operation: "evaluate", ... })`
   - `CAD-001..CAD-015` via `get_cad_context` and `FW-001..FW-016` via `get_firmware_context`
   - Preview consolidated deliverables via `render_document({ kind: "design_package", ... })` (note: metadata-only `overview` has `not_evaluated` validation and is never a gate pass).
2. **Layer B — Independent Semantic Audit (Judgment):**
   Verify cross-module consistency (see [Gate Checks & Severity Criteria](references/gate-checks.md)):
   - Power rails & worst-case autonomy vs `REQ-*` battery/thermal/environment limits.
   - Architecture interfaces, voltage domains, isolation, and protections vs domain pack risks.
   - Component `ratings`, `lifecycleStatus` (`active`, avoiding `nrnd`/`eol`/`obsolete`), package match, and `provenance` (including non-expired `get_supplier_snapshot` observations).
   - `state === "Aprobado"` requirements backed by real `verification` plans and unambiguous metrics (distinct from `implementationStatus === "implemented"` and human `verification.status === "passed"`).
   - Treat `solver.termination: "budget_exhausted"`, `MISSING`/`STALE` snapshots, and pending revalidation as incomplete evidence, never as pass or infeasibility.

## 3. Reporting, Reconciliation & Governance

- Classify findings as **Blocker**, **Warning**, or **Observation** with exact entity codes (`REQ-xxx`, `BLK-xxx`, `PWR-xxx`), observed vs expected evidence, and remediation.
- Publish review notes via `add_comment`, record semantic requirement observations via `record_semantic_review`, suggest follow-up tasks via `manage_task({ action: "suggest", ... })`, and reconcile research tasks only against a `FRESH` full-coverage snapshot via `sync_missing_data_tasks`.
- **Hard Boundary:** Never approve proposals, FSD baselines, pin revisions, or `sync_diff_sets`; never mark `human_verified`, `waived`, or `passed`; never self-assign tasks.
