---
name: autoeda-review
description: >-
  Conduct independent engineering gate reviews across AutoEDA modules: combine
  deterministic checks (REQ-Q*, ARC-*, PWR-*) with cross-module semantic audits,
  classified findings, comments, and task suggestions without self-approving.
license: MIT
compatibility: AutoEDA MCP >= 4.0.0 (Streamable HTTP + OAuth 2.1). Requires a server
  exposing the Readiness section of `get_requirements_context`.
metadata:
  author: AutoEDA
  version: "3.6.0"
---

# AutoEDA Independent Review & Gates

Perform structured, independent design reviews and pre-baseline gate checks using `toolset=review` (read/compute/comment/task-suggest plus governed technical resolution via `resolve_requirement_issue`, without `mutate_project` or `create_proposal`) and `autoeda-mcp`.

## 1. Reuse Existing Materialized Results First

1. Check existing materialized reports first via `get_validation_report({ projectId, detail: "actionable" })` and `get_validation_report({ projectId, section: "missing_data" })`.
2. Run `validate_project({ projectId, execution: "incremental" })` (advances 1 dirty DAG module per Free-Tier invocation) or scoped `module` **only** when `MISSING`, `STALE`, or coverage is incomplete. Do not re-run individual module validations when a current global `FRESH` report already covers them. Paginate findings cleanly with `limit`/`offset`, `ruleIds`, `entityIds`, or `verdict`.
3. Read domain contexts (`get_requirements_context`, `get_architecture_overview`, `get_power_budget`, `get_bom`, `get_pinout_context`, `get_cad_context`, `get_firmware_context`, `get_supplier_snapshot`, `get_sync_status`) and compute only missing/stale views (`compute_context`, `check_fsd_readiness`, `compute_pinout`, `analyze_impact`, `render_document`).
4. Inspect open discussions and work via `get_entities` (`component`, `risk`), `list_relations` (`onlySuspect: true`), `get_proposals`, `list_comments`, and `get_tasks`.
5. Call efficiency: do not repeat `get_workspace_info` when project/identity/permissions are already established; request only the sections needed (e.g. `reviews`, `readiness`); reuse ids/versions from materialized reports and successful responses instead of re-reading entities; do not record a semantic observation that already exists uncovered in the current `reviews`/`pending_actions` projection; and never run validations of modules unrelated to the review scope.

## 2. Two-Layer Gate Model

1. **Layer A — Deterministic Backend Checks (Facts):**
   - Global & cross-module (`XMOD-001..XMOD-017`, `XMOD-PIN-BOM`, `RSK-001..RSK-004` with **AIAG-VDA 2019 Action Priority `H/M/L`** over `ratingScale: "1-5" | "1-10"` — `rpn` is informative only, `suspectRelations`, `stalePinsSummary`, `missingDataRequests`, `notEvaluableChecks`, `overallVerdict`, `compliance.physicallyVerified` vs. `waived`, and orthogonal `evaluabilityRatio`/`passRate`) via `get_validation_report` / `validate_project`
   - `REQ-Q001..REQ-Q020` (`req-rules-2.0.0`) via `check_fsd_readiness`; read Requirements eligibility from `get_requirements_context({ projectId, sections: ["readiness"] })` with a `FRESH` envelope, interpreting each finding's `gateImpact` (G1–G4) and `resolutionOwner` — severity is not a gate verdict, and a finding may block G4 without blocking G2. Use each requirement's `effectiveProfile` and derived states (`approvalReadiness`, `designReadiness`, `baselineReadiness`), keeping specification, design, and verification separate.
   - `ARC-001..ARC-023` via `get_architecture_overview`
   - `PWR-001..PWR-036` via `get_power_budget` and `BOM-001..BOM-005` + `BOM-LIBTYPE-UNKNOWN` + `BOM-MODE-COMPAT` via `get_bom`
   - `COMP-001..COMP-007`, `COMP-REQ-001..COMP-REQ-003`, `COMP-PKG-MISMATCH`, `COMP-RATINGS`, `COMP-PROVENANCE` via `validate_project({ module: "components" })`
   - `PIN-001..PIN-026` (`pin-rules-2.4.0`) via `compute_pinout({ operation: "evaluate", ... })`
   - `CAD-001..CAD-015` via `get_cad_context` and `FW-001..FW-016` via `get_firmware_context`
   - Preview consolidated deliverables via `render_document({ kind: "design_package", ... })` (note: metadata-only `overview` has `not_evaluated` validation and is never a gate pass).
2. **Layer B — Independent Semantic Audit (Judgment):**
   Verify cross-module consistency (see [Gate Checks & Severity Criteria](references/gate-checks.md)):
   - Power rails & worst-case autonomy vs `REQ-*` battery/thermal/environment limits.
   - Architecture interfaces, voltage domains, isolation, and protections vs domain pack risks.
   - Component `ratings`, `lifecycleStatus` (`active`, avoiding `nrnd`/`eol`/`obsolete`), package match, and `provenance` (including non-expired `get_supplier_snapshot` observations).
   - `state === "Aprobado"` requirements backed by real `verification` plans and unambiguous metrics (distinct from `implementationStatus === "implemented"` and human `verification.status === "passed"`).
   - Treat `solverStatus: "SEARCH_BUDGET_EXCEEDED"` (or `"INSUFFICIENT_DATA"`), `MISSING`/`STALE` snapshots, and pending revalidation as incomplete evidence, never as pass or `PROVEN_UNSAT`. Never treat `compliance.waived` exemptions as `physicallyVerified`.

## 3. Reporting, Reconciliation & Governance

- Classify findings as **Blocker**, **Warning**, or **Observation** with exact entity codes (`REQ-xxx`, `BLK-xxx`, `PWR-xxx`), observed vs expected evidence, and remediation. In Requirements, reconcile semantic findings against the effective review state (`open`, `pending_confirmation`, `technically_resolved`, `technical_resolution`, `valid`, `resolved`, stale, `unknown`) from `get_requirements_context({ sections: ["pending_actions", "reviews"] })`: a human-resolved observation is history; an agent correction closed with evidence via `resolve_requirement_issue` is `technically_resolved` only while its fingerprint remains current (technical closure, not a dictamen — a later material change makes it stale and the observation reopens as one pending item); an agent correction without that resolution stays `pending_confirmation`, a human decision — none of these is a new blocker by itself. Version-only staleness is not evidence; use the semantic fingerprint freshness the backend reports.
- Publish review notes via `add_comment`, record semantic requirement observations via `record_semantic_review` (observations/pending reviews only — it never closes anything, at any permission), suggest follow-up tasks via `manage_task({ action: "suggest", ... })`, and reconcile research tasks only against a `FRESH` full-coverage snapshot via `sync_missing_data_tasks`. Technical closure of an agent observation belongs exclusively to `resolve_requirement_issue` (`edit`, mandatory `expectedVersion` + `idempotencyKey`) and applies only to other agents' admissible observations — never human dictámenes — on the content fingerprint it was registered on.
- **Human independence is not yours to declare:** an AI audit is assistive evidence; it never equals the human independent semantic review. The backend determines `semanticReviewCurrent` and `independentReviewSatisfied`, and G3 in `standard`/`critical` additionally requires those human controls. Never declare a human control satisfied when the engine does not recognize it. The same applies to waivers: they exist only for G3/G4 (never G2), never under effective `critical` nor for `REQ-Q008`/`REQ-Q020`, are exposed per finding as `allowedWaiverGates`, and are granted/revoked only by humans.
- **Hard Boundary:** Never approve proposals, FSD baselines, pin revisions, or `sync_diff_sets`; never mark `human_verified`, `waived`, or `passed`; never self-assign tasks. For Pinout release checks, verify both `reviewState` (`missing`, `stale`, `provisional`, `validated`) and electrical status via `compute_pinout({ operation: "evaluate" })`.
